import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import http from 'node:http'
const require = createRequire(import.meta.url)
const { Store } = require('../electron/core.cjs')
const { Engine } = require('../electron/engine.cjs')
const { validateMcp } = require('../electron/mcp.cjs')

test('local MCP connects explicitly, reports status, and persists across engine restart', { timeout: 90_000 }, async () => {
  const root = await fs.mkdtemp(path.join(process.env.TMPDIR || os.tmpdir(), 'ciq-mcp-test-'))
  const directory = path.join(root, 'project')
  await fs.mkdir(directory)
  const store = await new Store(path.join(root, 'user'), { isEncryptionAvailable: () => false }).load()
  await store.addProject(directory)
  const config = { type: 'local', command: [process.execPath, fileURLToPath(new URL('./fixtures/mcp-server.cjs', import.meta.url))], disabled: true }
  store.state.mcps = [{ name: 'local-fixture', config }]
  await store.save()
  const engine = new Engine(store)
  const status = async () => (await engine.request('GET', '/api/mcp', undefined, directory)).data.find(m => m.name === 'local-fixture')
  const until = async expected => {
    for (let n = 0; n < 100; n++) {
      const current = await status()
      if (current?.status.status === expected) return current
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    throw new Error(`MCP did not reach ${expected}: ${JSON.stringify(await status())}`)
  }
  try {
    await until('disabled')
    config.disabled = false
    await store.save(); await engine.config()
    await engine.syncMcps()
    await until('connected')
    await engine.stop()
    await until('connected')
    config.disabled = true
    await store.save(); await engine.config()
    await engine.syncMcps()
    await until('disabled')
  } finally { await engine.stop(); await fs.rm(root, { recursive: true, force: true }) }
})

test('pinned engine receives Bearer credentials in memory only and accepts documented custom OAuth config', { timeout: 90_000 }, async () => {
  const root = await fs.mkdtemp(path.join(process.env.TMPDIR || os.tmpdir(), 'ciq-mcp-bearer-'))
  const directory = path.join(root, 'project')
  await fs.mkdir(directory)
  const store = await new Store(path.join(root, 'user'), { isEncryptionAvailable: () => false }).load()
  await store.addProject(directory)
  const requests = []
  const server = http.createServer(async (request, response) => {
    requests.push(request.headers.authorization)
    if (request.method !== 'POST') { response.writeHead(405).end(); return }
    let body = ''
    for await (const bytes of request) body += bytes
    const message = JSON.parse(body)
    if (message.id === undefined) { response.writeHead(202).end(); return }
    const result = message.method === 'initialize' ? { protocolVersion: '2025-11-25', capabilities: { tools: {} }, serverInfo: { name: 'Bearer fixture', version: '1.0' } } : { tools: [] }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ jsonrpc: '2.0', id: message.id, result }))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const input = { name: 'bearer-fixture', type: 'remote', url: `http://127.0.0.1:${server.address().port}/mcp`, authentication: 'bearer', apiKey: 'fixture-only-bearer-secret-2862', remember: false }
  await store.saveMcp(validateMcp(input), input)
  const oauth = { name: 'oauth-fixture', type: 'remote', url: input.url, authentication: 'oauth', oauthClient: { clientID: 'fixture-client-id', clientSecret: 'fixture-client-secret-9483', scope: 'tools:read', callbackPort: 19876, metadataURL: 'https://auth.example.com/.well-known/oauth-authorization-server' }, remember: false }
  await store.saveMcp(validateMcp(oauth), oauth)
  const engine = new Engine(store)
  try {
    assert.equal((await engine.mcpStatus(input.name, directory)).status.status, 'disabled')
    assert.equal((await engine.mcpStatus(oauth.name, directory)).status.status, 'disabled')
    assert.equal(requests.length, 0)
    store.state.mcps[0].config.disabled = false
    await store.save(); await engine.config(); await engine.syncMcps()
    assert.equal((await engine.mcpStatus(input.name, directory, 10_000)).status.status, 'connected')
    assert.ok(requests.length > 0)
    assert.ok(requests.every(value => value === `Bearer ${input.apiKey}`))
    await engine.stop()
    assert.equal((await engine.mcpStatus(input.name, directory, 10_000)).status.status, 'connected')
    await engine.stop()
    const scan = async folder => {
      for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
        const file = path.join(folder, entry.name)
        if (entry.isDirectory()) await scan(file)
        else if (entry.isFile()) {
          const bytes = await fs.readFile(file)
          for (const secret of [input.apiKey, oauth.oauthClient.clientSecret]) assert.ok(!bytes.includes(Buffer.from(secret)), `Secret must not be persisted in ${file}`)
        }
      }
    }
    await scan(root)
  } finally {
    await engine.stop()
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
    await fs.rm(root, { recursive: true, force: true })
  }
})

test('project MCP stays disabled in other locations, including initial session creation and restarts', { timeout: 90_000 }, async () => {
  const root = await fs.mkdtemp(path.join(process.env.TMPDIR || os.tmpdir(), 'ciq-mcp-scope-'))
  const store = await new Store(path.join(root, 'user'), { isEncryptionAvailable: () => false }).load()
  const projects = []
  for (const name of ['allowed', 'other']) { const directory = path.join(root, name); await fs.mkdir(directory); projects.push(await store.addProject(directory)) }
  const localConfig = { mcp: { servers: { 'unapproved-project-fixture': { type: 'local', command: [process.execPath, fileURLToPath(new URL('./fixtures/mcp-server.cjs', import.meta.url))] } } } }
  await fs.writeFile(path.join(projects[1].directory, 'opencode.json'), JSON.stringify(localConfig))
  store.state.mcps = [{ name: 'scoped-fixture', scope: 'project', projectID: projects[0].id, config: { type: 'local', command: [process.execPath, fileURLToPath(new URL('./fixtures/mcp-server.cjs', import.meta.url))], disabled: false } }]
  const engine = new Engine(store)
  const status = async project => (await engine.request('GET', '/api/mcp', undefined, project.directory)).data.find(server => server.name === 'scoped-fixture').status.status
  try {
    assert.equal((await engine.request('GET', '/api/info')).version, '2.2.6')
    const configured = JSON.parse(await fs.readFile(await engine.config(), 'utf8'))
    assert.equal(configured.mcp.servers['scoped-fixture'].disabled, true)
    await engine.request('POST', '/api/session', { title: 'Scope fixture', location: { directory: projects[1].directory } })
    assert.equal((await engine.request('GET', '/api/mcp', undefined, projects[1].directory)).data.some(server => server.name === 'unapproved-project-fixture'), false)
    assert.equal(await status(projects[1]), 'disabled')
    for (let n = 0; n < 100 && await status(projects[0]) !== 'connected'; n++) await new Promise(resolve => setTimeout(resolve, 30))
    assert.equal(await status(projects[0]), 'connected')
    assert.equal(await status(projects[1]), 'disabled')
    await engine.stop()
    assert.equal(await status(projects[1]), 'disabled')
    store.state.mcps[0].config.disabled = true
    await engine.config(); await engine.syncMcps()
    assert.equal(await status(projects[0]), 'disabled')
  } finally { await engine.stop(); await fs.rm(root, { recursive: true, force: true }) }
})
