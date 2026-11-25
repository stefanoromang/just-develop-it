import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { validateMcp, parseMcpImport, addMcps } = require('../electron/mcp.cjs')

test('imports Claude/Cursor and OpenCode JSONC without running or enabling servers', () => {
  const imported = parseMcpImport(`{ // copied configuration
    "mcpServers": {
      "docs": { "type": "http", "url": "https://mcp.example/mcp", "enabled": true },
      "local": { "type": "stdio", "command": "node", "args": ["server.js", ""], "env": {"TOKEN": "{env:MCP_TOKEN}"}, "cwd": ".", },
    },
  }`)
  assert.equal(imported.length, 2)
  assert.equal(imported[0].config.disabled, true)
  assert.deepEqual(imported[1].config.command, ['node', 'server.js', ''])
  assert.deepEqual(imported[1].config.environment, { TOKEN: '{env:MCP_TOKEN}' })
  assert.equal(imported[1].config.cwd, '.')
  const native = parseMcpImport('{"mcp":{"servers":{"docs":{"type":"remote","url":"https://example.com/mcp","oauth":false,"headers":{"Authorization":"Bearer {env:TOKEN}"},"timeout":{"startup":1000},"codemode":false}}}}')
  assert.equal(native[0].config.oauth, false)
  assert.equal(native[0].config.headers.Authorization, 'Bearer {env:TOKEN}')
  assert.equal(native[0].config.timeout.startup, 1000)
  assert.equal(native[0].config.codemode, false)
})

test('invalid or lossy MCP imports fail entirely with actionable errors', () => {
  for (const source of ['null', '{}', '[]', '{"mcpServers":[]}', '{broken', '{"bad":null}']) assert.throws(() => parseMcpImport(source))
  assert.throws(() => parseMcpImport('x'.repeat(256001)), /256 KB/)
  assert.throws(() => parseMcpImport('{"docs":{"command":"node","args":"server.js"}}'), /argument array/)
  assert.throws(() => parseMcpImport('{"docs":{"url":"https://example.com","transport":"sse"}}'), /unsupported fields/)
  assert.throws(() => parseMcpImport('{"docs":{"command":"node","env":{},"environment":{}}}'), /both env and environment/)
  assert.throws(() => parseMcpImport('{"docs":{"type":"sse","url":"https://example.com"}}'), /remote URL or local command/)
})

test('MCP boundaries reject credential leaks, unsafe URLs, prototype names and invalid options', () => {
  const remote = { name: 'docs', type: 'remote', url: 'https://example.com/mcp' }
  for (const url of ['file:///etc/passwd', 'https://example.com?key=private', 'https://user:secret@example.com', 'https://example.com/#secret', 'http://example.com']) assert.throws(() => validateMcp({ ...remote, url }))
  for (const name of ['__proto__', 'constructor', 'prototype', {}, 'bad name']) assert.throws(() => validateMcp({ ...remote, name }))
  assert.throws(() => validateMcp({ ...remote, headers: { Authorization: 'Bearer private-value' } }), /references/)
  assert.throws(() => validateMcp({ ...remote, oauth: { client_secret: 'private' } }), /Custom OAuth/)
  assert.throws(() => validateMcp({ ...remote, environment: {} }), /not an option/)
  assert.throws(() => validateMcp({ name: 'local', type: 'local', command: ['node'], environment: { TOKEN: 'secret' } }), /references/)
  for (const timeout of [0, -1, 1.5, 43_200_001]) assert.throws(() => validateMcp({ ...remote, timeout: { startup: timeout } }), /Timeouts/)
  assert.throws(() => validateMcp({ ...remote, timeout: { unknown: 1 } }), /Timeouts/)
  assert.throws(() => validateMcp({ ...remote, codemode: 'true' }), /Code Mode/)
  assert.throws(() => validateMcp({ name: 'local', type: 'local', command: ['node', '\0'] }))
  assert.equal(validateMcp({ ...remote, url: 'http://[::1]:2345/mcp' }).config.url, 'http://[::1]:2345/mcp')
})

test('batch imports never overwrite existing names or partially mutate the workspace', () => {
  const existing = [{ name: 'docs', config: { type: 'remote', url: 'https://example.com', disabled: false } }]
  const before = structuredClone(existing)
  assert.throws(() => addMcps(existing, [{ name: 'new' }, { name: 'docs' }]), /already uses/)
  assert.deepEqual(existing, before)
  assert.throws(() => addMcps([], [{ name: 'new' }, { name: 'new' }]), /already uses/)
  assert.equal(addMcps(existing, [{ name: 'new' }]).length, 2)
})
