import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { Store } = require('../electron/core.cjs')
const { Engine } = require('../electron/engine.cjs')

async function fixture(run) {
  const root = await fs.mkdtemp(path.join(process.env.TMPDIR || os.tmpdir(), 'ciq-mcp-runtime-'))
  const store = await new Store(root, { isEncryptionAvailable: () => false }).load()
  store.state.projects = [{ id: 'a', directory: '/fixture/a' }, { id: 'b', directory: '/fixture/b' }]
  const engine = new Engine(store)
  const calls = []
  engine.send = async (method, route, body, directory) => { calls.push({ method, route, body, directory }); return { data: [] } }
  try { await run({ store, engine, calls }) }
  finally { await fs.rm(root, { recursive: true, force: true }) }
}
const local = name => ({ name, config: { type: 'local', command: ['fixture-only'], disabled: false } })

test('MCP runtime sync changes only the affected connector in every initialized directory', () => fixture(async ({ store, engine, calls }) => {
  store.state.mcps = [local('one'), local('two')]
  await engine.syncLocation('/fixture/a')
  await engine.syncLocation('/fixture/b')
  assert.equal(calls.length, 4)
  calls.length = 0
  engine.url = 'http://fixture.invalid'
  store.state.mcps[0].config.disabled = true
  await engine.syncMcps()
  assert.deepEqual(calls.map(call => [call.route, call.directory, call.body.config.disabled]), [
    ['/api/experimental/mcp/one', '/fixture/a', true], ['/api/experimental/mcp/one', '/fixture/b', true],
  ])
  calls.length = 0
  await engine.syncMcps()
  assert.equal(calls.length, 0)
}))

test('failed MCP sync stops the engine instead of leaving stale connections active', () => fixture(async ({ store, engine }) => {
  store.state.mcps = [local('one')]
  await engine.syncLocation('/fixture/a')
  engine.url = 'http://fixture.invalid'
  engine.send = async () => { throw new Error('Fixture disconnected') }
  let stopped = false
  engine.stop = async () => { stopped = true; engine.url = null }
  store.state.mcps[0].config.disabled = true
  await assert.rejects(engine.syncMcps(), /stopped to prevent stale connections/)
  assert.equal(stopped, true)
}))

test('ordinary removal clears every initialized runtime without restarting unrelated work', () => fixture(async ({ store, engine, calls }) => {
  store.state.mcps = [local('one'), local('two')]
  await engine.syncLocation('/fixture/a')
  await engine.syncLocation('/fixture/b')
  calls.length = 0
  engine.url = 'http://fixture.invalid'
  await engine.removeMcp('one')
  assert.deepEqual(calls.map(call => [call.method, call.route, call.directory]), [
    ['DELETE', '/api/experimental/mcp/one', '/fixture/a'], ['DELETE', '/api/experimental/mcp/one', '/fixture/b'],
  ])
  assert.equal(engine.url, 'http://fixture.invalid')
  assert.equal(engine.locations.get('/fixture/a').has('two'), true)
  assert.equal(engine.locations.get('/fixture/a').has('one'), false)
}))

test('unavailable managed credentials stay disabled and referenced environment secrets are masked', () => fixture(async ({ store, engine, calls }) => {
  store.state.mcps = [{ name: 'locked', authentication: 'bearer', credentialKind: 'bearer', credentialStorage: 'session', config: { type: 'remote', url: 'https://example.com/mcp', disabled: false, oauth: false, headers: { Authorization: 'Bearer {env:MCP_RUNTIME_FIXTURE_SECRET}' } } }]
  const previous = process.env.MCP_RUNTIME_FIXTURE_SECRET
  process.env.MCP_RUNTIME_FIXTURE_SECRET = 'runtime-environment-fixture-secret'
  try {
    await engine.syncLocation('/fixture/a')
    assert.equal(calls[0].body.config.disabled, true)
    assert.equal(store.redact('runtime-environment-fixture-secret'), '[redacted]')
    assert.equal(store.state.mcps[0].config.headers.Authorization, 'Bearer {env:MCP_RUNTIME_FIXTURE_SECRET}')
  } finally {
    if (previous === undefined) delete process.env.MCP_RUNTIME_FIXTURE_SECRET
    else process.env.MCP_RUNTIME_FIXTURE_SECRET = previous
  }
}))
