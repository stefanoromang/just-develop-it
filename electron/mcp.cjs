const { parse } = require('jsonc-parser')

function object(value) { return value && typeof value === 'object' && !Array.isArray(value) }
function string(value, limit = 8192) { return typeof value === 'string' && value.length > 0 && value.length <= limit && !/[\x00-\x1f]/.test(value) }

function references(value, label) {
  if (!object(value) || Object.keys(value).length > 100) throw new Error(`${label} must be a JSON object with at most 100 entries.`)
  for (const [key, entry] of Object.entries(value)) {
    if (!/^[A-Za-z_][A-Za-z0-9_-]{0,99}$/.test(key) || !string(entry) || !/^(?:Bearer )?\{env:[A-Za-z_][A-Za-z0-9_]*\}$/.test(entry)) {
      throw new Error(`${label} values must use {env:VARIABLE} references (or Bearer {env:VARIABLE}), not literal credentials.`)
    }
  }
  return value
}

function validateMcp(input) {
  if (!object(input) || typeof input.name !== 'string' || !/^[a-zA-Z0-9_-]{1,60}$/.test(input.name) || ['__proto__', 'constructor', 'prototype'].includes(input.name)) throw new Error('Use a unique server name with letters, digits, dashes or underscores.')
  const options = input.type === 'remote' ? ['headers', 'oauth'] : ['environment', 'cwd']
  for (const key of ['headers', 'oauth', 'environment', 'cwd']) if (input[key] !== undefined && !options.includes(key)) throw new Error(`${key} is not an option for a ${input.type} server.`)
  let config
  if (input.type === 'remote') {
    let url
    try { if (!string(input.url)) throw new Error(); url = new URL(input.url) } catch { throw new Error('Enter a complete HTTPS MCP URL.') }
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))) throw new Error('Use HTTPS for remote MCP servers (HTTP is allowed only on loopback).')
    if (url.username || url.password) throw new Error('Do not put credentials in the URL. Use OAuth.')
    if (url.search || url.hash) throw new Error('MCP URLs must not contain query strings or fragments. Use OAuth or environment-backed headers for credentials.')
    config = { type: 'remote', url: url.href }
    if (input.headers !== undefined) config.headers = references(input.headers, 'Headers')
    if (input.oauth !== undefined) {
      if (typeof input.oauth !== 'boolean') throw new Error('Custom OAuth client settings are not supported here; use automatic OAuth or false.')
      config.oauth = input.oauth
    }
  } else if (input.type === 'local') {
    let command = input.command
    if (typeof command === 'string') {
      try { command = JSON.parse(command) } catch { throw new Error('Command must be a JSON array, such as ["npx", "-y", "your-server"].') }
    }
    if (!Array.isArray(command) || !command.length || command.length > 256 || command.some(x => typeof x !== 'string' || x.length > 8192 || x.includes('\0')) || !command[0].trim()) throw new Error('Provide an executable and arguments as a JSON array.')
    config = { type: 'local', command }
    if (input.environment !== undefined) config.environment = references(input.environment, 'Environment')
    if (input.cwd !== undefined) {
      if (!string(input.cwd, 4096)) throw new Error('Working directory must be a valid path.')
      config.cwd = input.cwd
    }
  } else throw new Error('Choose a remote URL or local command.')
  if (input.timeout !== undefined) {
    if (!object(input.timeout) || Object.entries(input.timeout).some(([key, value]) => !['startup', 'catalog', 'execution'].includes(key) || !Number.isSafeInteger(value) || value < 1 || value > 43_200_000)) throw new Error('Timeouts must be positive milliseconds (up to 12 hours): startup, catalog or execution.')
    config.timeout = input.timeout
  }
  if (input.codemode !== undefined) {
    if (typeof input.codemode !== 'boolean') throw new Error('Code Mode must be true or false.')
    config.codemode = input.codemode
  }
  // Saving or importing a command never authorizes executing it.
  return { name: input.name, config: { ...config, disabled: true } }
}

function parseMcpImport(source) {
  if (typeof source !== 'string' || source.length > 256_000) throw new Error('Paste an MCP JSON configuration smaller than 256 KB.')
  const errors = []
  const parsed = parse(source, errors, { allowTrailingComma: true, disallowComments: false })
  if (errors.length || !object(parsed)) throw new Error('Enter valid JSON or JSONC configuration.')
  const servers = parsed.mcpServers ?? parsed.mcp?.servers ?? parsed
  if (!object(servers) || !Object.keys(servers).length || Object.keys(servers).length > 100) throw new Error('Use mcpServers, mcp.servers, or a named server map (1–100 servers).')
  return Object.entries(servers).map(([name, value]) => {
    if (!object(value)) throw new Error(`Server ${name} must be an object.`)
    const allowed = value.url ? ['type', 'url', 'headers', 'oauth', 'disabled', 'enabled', 'timeout', 'codemode'] : ['type', 'command', 'args', 'env', 'environment', 'cwd', 'disabled', 'enabled', 'timeout', 'codemode']
    const unsupported = Object.keys(value).filter(key => !allowed.includes(key))
    if (unsupported.length) throw new Error(`Server ${name} has unsupported fields: ${unsupported.join(', ')}. No servers were imported.`)
    if (value.env !== undefined && value.environment !== undefined) throw new Error(`Server ${name} has both env and environment; keep one.`)
    if (value.args !== undefined && (!Array.isArray(value.args) || typeof value.command !== 'string')) throw new Error(`Server ${name}: args requires a string executable and an argument array.`)
    const type = value.type === 'stdio' ? 'local' : value.type === 'http' ? 'remote' : value.type || (value.url ? 'remote' : 'local')
    return validateMcp({ ...value, name, type,
      command: typeof value.command === 'string' ? [value.command, ...(value.args || [])] : value.command,
      environment: value.environment ?? value.env })
  })
}

function addMcps(existing, incoming) {
  const names = new Set(existing.map(server => server.name))
  for (const server of incoming) {
    if (names.has(server.name)) throw new Error(`A server already uses the name ${server.name}. Rename it before importing; existing connections were not changed.`)
    names.add(server.name)
  }
  return [...existing, ...incoming]
}

module.exports = { validateMcp, parseMcpImport, addMcps }
