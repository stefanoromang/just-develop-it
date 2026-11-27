const { parse } = require('jsonc-parser')
const { createHash } = require('node:crypto')

function object(value) { return value && typeof value === 'object' && !Array.isArray(value) }
function string(value, limit = 8192) { return typeof value === 'string' && value.length > 0 && value.length <= limit && !/[\x00-\x1f]/.test(value) }

function references(value, label, allowPlain = false) {
  if (!object(value) || Object.keys(value).length > 100) throw new Error(`${label} must be a JSON object with at most 100 entries.`)
  for (const [key, entry] of Object.entries(value)) {
    if (!/^[A-Za-z_][A-Za-z0-9_-]{0,99}$/.test(key) || !string(entry) || (!/^(?:Bearer )?\{env:[A-Za-z_][A-Za-z0-9_]*\}$/.test(entry) && (!allowPlain || /key|token|secret|password|auth|credential/i.test(key)))) {
      throw new Error(`${label} values must use {env:VARIABLE} references (or Bearer {env:VARIABLE}), not literal credentials.`)
    }
  }
  return value
}

function mcpEnv(name, field) { return `CIQ_MCP_${createHash('sha256').update(name).digest('hex').slice(0, 24).toUpperCase()}_${field}` }
function safeURL(value, label, loopbackOnly = false) {
  let url
  try { if (!string(value)) throw new Error(); url = new URL(value) } catch { throw new Error(`${label} must be a complete URL.`) }
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  if (url.username || url.password || url.hash || url.search || (loopbackOnly ? !loopback || url.protocol !== 'http:' : url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback))) throw new Error(`${label} must use ${loopbackOnly ? 'loopback HTTP' : 'HTTPS (or loopback HTTP)'} without credentials, query strings or fragments.`)
  return url.href
}
function oauthConfig(value) {
  if (value === false) return false
  if (value === true) return {} // Legacy automatic OAuth flag.
  if (!object(value) || Object.keys(value).some(key => !['client_id', 'client_secret', 'scope', 'callback_port', 'redirect_uri', 'auth_server_metadata_url'].includes(key))) throw new Error('Custom OAuth supports only client_id, client_secret, scope, callback_port, redirect_uri and auth_server_metadata_url.')
  const result = { ...value }
  for (const key of ['client_id', 'client_secret']) if (value[key] !== undefined) references({ [key]: value[key] }, 'Custom OAuth credentials')
  if (value.scope !== undefined && !string(value.scope, 4096)) throw new Error('OAuth scopes must be a nonempty text value.')
  if (value.callback_port !== undefined && (!Number.isInteger(value.callback_port) || value.callback_port < 1 || value.callback_port > 65535)) throw new Error('OAuth callback port must be between 1 and 65535.')
  if (value.redirect_uri !== undefined) result.redirect_uri = safeURL(value.redirect_uri, 'OAuth redirect URI', true)
  if (value.auth_server_metadata_url !== undefined) result.auth_server_metadata_url = safeURL(value.auth_server_metadata_url, 'OAuth metadata URL')
  return result
}
function inScope(server, projectID) { return server.scope !== 'project' || server.projectID === projectID }

function validateMcp(input) {
  if (!object(input) || typeof input.name !== 'string' || !/^[a-zA-Z0-9_-]{1,60}$/.test(input.name) || ['__proto__', 'constructor', 'prototype'].includes(input.name)) throw new Error('Use a unique server name with letters, digits, dashes or underscores.')
  for (const key of ['remember', 'keepCredential']) if (input[key] !== undefined && typeof input[key] !== 'boolean') throw new Error(`${key} must be true or false.`)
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
      config.oauth = oauthConfig(input.oauth)
    }
  } else if (input.type === 'local') {
    let command = input.command
    if (typeof command === 'string') {
      try { command = JSON.parse(command) } catch { throw new Error('Command must be a JSON array, such as ["npx", "-y", "your-server"].') }
    }
    if (!Array.isArray(command) || !command.length || command.length > 256 || command.some(x => typeof x !== 'string' || x.length > 8192 || x.includes('\0')) || !command[0].trim()) throw new Error('Provide an executable and arguments as a JSON array.')
    config = { type: 'local', command }
    if (input.environment !== undefined) config.environment = references(input.environment, 'Environment', true)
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
  const metadata = {}
  for (const [key, limit] of [['displayName', 180], ['description', 2000]]) if (input[key] !== undefined) {
    if (typeof input[key] !== 'string' || input[key].length > limit || /[\x00-\x1f]/.test(input[key])) throw new Error(`${key} must be text up to ${limit} characters.`)
    metadata[key] = input[key]
  }
  if (input.scope !== undefined) {
    if (!['personal', 'project'].includes(input.scope)) throw new Error('Choose this computer or project scope.')
    metadata.scope = input.scope
    if (input.scope === 'project') {
      if (!string(input.projectID, 200)) throw new Error('Choose a project for this connection.')
      metadata.projectID = input.projectID
    }
  }
  if (input.authentication !== undefined) {
    if (input.type !== 'remote' || !['none', 'bearer', 'oauth'].includes(input.authentication)) throw new Error('Choose none, bearer or OAuth authentication for a remote server.')
    metadata.authentication = input.authentication
    config.oauth = input.authentication === 'oauth' ? (config.oauth || {}) : false
    if (input.authentication === 'bearer') {
      if (Object.keys(config.headers || {}).some(key => key.toLowerCase() === 'authorization')) throw new Error('Use the API key field, not a custom Authorization header, for Bearer authentication.')
      config.headers = { ...config.headers, Authorization: `Bearer {env:${mcpEnv(input.name, 'API_KEY')}}` }
      metadata.credentialKind = 'bearer'
    }
    if (input.oauthClient !== undefined) {
      if (input.authentication !== 'oauth' || !object(input.oauthClient)) throw new Error('OAuth client settings require OAuth authentication.')
      const client = input.oauthClient
      if (Object.keys(client).some(key => !['clientID', 'clientSecret', 'scope', 'callbackPort', 'metadataURL'].includes(key))) throw new Error('Unsupported OAuth client setting.')
      for (const key of ['clientID', 'clientSecret', 'scope', 'metadataURL']) if (client[key] !== undefined && (typeof client[key] !== 'string' || client[key].length > 8192 || /[\x00-\x1f]/.test(client[key]))) throw new Error(`OAuth ${key} must be valid text.`)
      if (client.clientID) {
        if (!string(client.clientID, 4096)) throw new Error('Enter a valid OAuth client ID.')
        if (/^\{env:[A-Za-z_][A-Za-z0-9_]*\}$/.test(client.clientID)) config.oauth.client_id = client.clientID
        else {
          metadata.oauthClient = { clientID: client.clientID }
          config.oauth.client_id = `{env:${mcpEnv(input.name, 'CLIENT_ID')}}`
        }
      }
      if (client.clientSecret || input.keepCredential) {
        if (!client.clientID) throw new Error('A custom OAuth secret requires a client ID.')
        config.oauth.client_secret = `{env:${mcpEnv(input.name, 'CLIENT_SECRET')}}`
        metadata.credentialKind = 'oauth'
      }
      for (const [from, to] of [['scope', 'scope'], ['callbackPort', 'callback_port'], ['metadataURL', 'auth_server_metadata_url']]) if (client[from] !== undefined && client[from] !== '') config.oauth[to] = client[from]
      config.oauth = oauthConfig(config.oauth)
    }
  } else if (input.oauthClient !== undefined || input.apiKey !== undefined) throw new Error('Choose authentication before supplying credentials.')
  // Saving or importing a command never authorizes executing it.
  return { name: input.name, ...metadata, config: { ...config, disabled: true } }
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

module.exports = { validateMcp, parseMcpImport, addMcps, mcpEnv, inScope }
