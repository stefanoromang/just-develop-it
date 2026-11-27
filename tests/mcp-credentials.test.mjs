import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
const require = createRequire(import.meta.url)
const { Store, validateMcp } = require('../electron/core.cjs')
const { mcpEnv } = require('../electron/mcp.cjs')

const encryptionKey = randomBytes(32)
const storage = {
  isEncryptionAvailable: () => true,
  encryptString(value) {
    const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', encryptionKey, iv)
    const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
    return Buffer.concat([iv, cipher.getAuthTag(), body])
  },
  decryptString(value) {
    const decipher = createDecipheriv('aes-256-gcm', encryptionKey, value.subarray(0, 12))
    decipher.setAuthTag(value.subarray(12, 28))
    return Buffer.concat([decipher.update(value.subarray(28)), decipher.final()]).toString('utf8')
  },
}
const remote = { name: 'credential-fixture', type: 'remote', url: 'https://example.com/mcp', authentication: 'bearer' }
async function fixture(run, secure = storage) {
  const root = await fs.mkdtemp(path.join(process.env.TMPDIR || os.tmpdir(), 'ciq-mcp-vault-'))
  try { await run(await new Store(root, secure).load(), root) }
  finally { await fs.rm(root, { recursive: true, force: true }) }
}

test('MCP credentials encrypt separately, restore, redact and remove only their connector', () => fixture(async (store, root) => {
  const input = { ...remote, apiKey: 'fixture-bearer-secret', remember: true }
  await store.saveMcp(validateMcp(input), input)
  const second = { ...input, name: 'other-fixture', apiKey: 'other-fixture-secret' }
  await store.saveMcp(validateMcp(second), second)
  const state = await store.publicState()
  assert.equal(state.mcps[0].credentialStatus, 'saved')
  assert.equal(state.mcps[0].hasCredential, true)
  assert.ok(!JSON.stringify(state).includes(input.apiKey))
  assert.ok(!(await fs.readFile(store.file, 'utf8')).includes(input.apiKey))
  assert.ok(!(await fs.readFile(store.mcpVault.file)).includes(Buffer.from(input.apiKey)))
  const restored = await new Store(root, storage).load()
  assert.deepEqual(await restored.mcpVault.get(remote.name), { apiKey: input.apiKey })
  assert.equal((await restored.mcpEnvironment())[mcpEnv(remote.name, 'API_KEY')], input.apiKey)
  assert.deepEqual(restored.redact({ message: `${input.apiKey} / ${second.apiKey}` }), { message: '[redacted] / [redacted]' })
  await restored.removeMcp(remote.name)
  assert.equal(await restored.mcpVault.get(remote.name), null)
  assert.equal((await restored.mcpVault.get(second.name)).apiKey, second.apiKey)
  assert.equal(restored.redact(input.apiKey), '[redacted]', 'late events containing retired credentials stay masked')
}))

test('session-only MCP secrets never persist and keepCredential preserves the existing secret', () => fixture(async (store, root) => {
  const input = { ...remote, apiKey: 'session-fixture-secret', remember: false }
  await store.saveMcp(validateMcp(input), input)
  assert.equal((await store.publicState()).mcps[0].credentialStatus, 'session')
  await assert.rejects(fs.access(store.mcpVault.file), { code: 'ENOENT' })
  const edited = { ...remote, displayName: 'Edited', keepCredential: true }
  await store.saveMcp(validateMcp(edited), edited, 0)
  assert.equal((await store.mcpVault.get(remote.name)).apiKey, input.apiKey)
  const restored = await new Store(root, storage).load()
  assert.equal((await restored.publicState()).mcps[0].credentialStatus, 'missing')
  await assert.rejects(restored.requireMcpCredential(restored.state.mcps[0]), /missing/)
  await assert.rejects(store.saveMcp(validateMcp(remote), remote, 0), /Enter the connector credential/)
}))

test('changing a connector endpoint cannot implicitly reuse its saved credential', () => fixture(async store => {
  const input = { ...remote, apiKey: 'endpoint-bound-fixture-secret', remember: true }
  await store.saveMcp(validateMcp(input), input)
  const before = await fs.readFile(store.mcpVault.file)
  for (const url of ['https://other.example.com/mcp', 'https://example.com/other']) {
    const edited = { ...remote, url, keepCredential: true }
    await assert.rejects(store.saveMcp(validateMcp(edited), edited, 0), /URL changed.*Re-enter/)
    assert.equal(store.state.mcps[0].config.url, remote.url)
    assert.deepEqual(await fs.readFile(store.mcpVault.file), before)
  }
  const replaced = { ...input, url: 'https://other.example.com/mcp', apiKey: 'explicit-new-endpoint-secret' }
  await store.saveMcp(validateMcp(replaced), replaced, 0)
  assert.equal(store.state.mcps[0].config.url, replaced.url)
  assert.equal((await store.mcpCredential(store.state.mcps[0])).apiKey, replaced.apiKey)
}))

test('MCP vault corruption is never overwritten; explicit session override leaves its bytes intact', () => fixture(async (store, root) => {
  const corrupt = Buffer.from('corrupt fixture vault; preserve exact bytes')
  await fs.writeFile(store.mcpVault.file, corrupt)
  const input = { ...remote, apiKey: 'session-override-fixture', remember: true }
  await assert.rejects(store.saveMcp(validateMcp(input), input), /not been overwritten/)
  assert.deepEqual(await fs.readFile(store.mcpVault.file), corrupt)
  assert.equal(store.state.mcps.length, 0)
  input.remember = false
  await store.saveMcp(validateMcp(input), input)
  assert.equal((await store.publicState()).mcps[0].credentialStatus, 'session')
  assert.deepEqual(await fs.readFile(store.mcpVault.file), corrupt)
  const restored = await new Store(root, storage).load()
  assert.equal((await restored.publicState()).mcps[0].credentialStatus, 'missing')
  await assert.rejects(restored.removeMcp(remote.name), /not been overwritten/)
  assert.deepEqual(await fs.readFile(store.mcpVault.file), corrupt)
}))

test('a previously saved connector reports unavailable when its vault becomes corrupt', () => fixture(async (store, root) => {
  const input = { ...remote, apiKey: 'saved-before-corruption-fixture', remember: true }
  await store.saveMcp(validateMcp(input), input)
  const damaged = Buffer.from('damaged encrypted vault fixture')
  await fs.writeFile(store.mcpVault.file, damaged)
  const restored = await new Store(root, storage).load()
  assert.equal((await restored.publicState()).mcps[0].credentialStatus, 'unavailable')
  await assert.rejects(restored.requireMcpCredential(restored.state.mcps[0]), /not been overwritten/)
  await assert.rejects(restored.saveMcp(validateMcp(input), input, 0), /not been overwritten/)
  assert.deepEqual(await fs.readFile(store.mcpVault.file), damaged)
}))

test('MCP credential and workspace changes roll back together when metadata cannot be saved', () => fixture(async store => {
  const input = { ...remote, apiKey: 'previous-fixture-secret', remember: true }
  await store.saveMcp(validateMcp(input), input)
  const before = await fs.readFile(store.mcpVault.file)
  const previousState = structuredClone(store.state.mcps)
  store.save = async () => { throw new Error('Fixture disk failure') }
  const edited = { ...input, apiKey: 'replacement-fixture-secret' }
  await assert.rejects(store.saveMcp(validateMcp(edited), edited, 0), /Fixture disk failure/)
  assert.deepEqual(store.state.mcps, previousState)
  assert.deepEqual(await fs.readFile(store.mcpVault.file), before)
  assert.equal((await store.mcpVault.get(remote.name)).apiKey, input.apiKey)
  await assert.rejects(store.removeMcp(remote.name), /Fixture disk failure/)
  assert.deepEqual(await fs.readFile(store.mcpVault.file), before)
}))

test('secure storage unavailable permits only explicit session-only MCP credentials', () => fixture(async store => {
  const input = { ...remote, apiKey: 'unavailable-fixture-secret', remember: true }
  await assert.rejects(store.saveMcp(validateMcp(input), input), /session-only/)
  input.remember = false
  await store.saveMcp(validateMcp(input), input)
  assert.equal((await store.publicState()).mcps[0].credentialStatus, 'session')
}, { isEncryptionAvailable: () => false }))

test('inherited object property names cannot appear to be saved connector credentials', () => fixture(async store => {
  for (const name of ['toString', 'hasOwnProperty', 'valueOf']) {
    assert.equal(await store.mcpVault.get(name), null)
    assert.equal(await store.mcpVault.status(name), 'missing')
  }
}))

test('custom OAuth client secret uses the same protected vault and validated project metadata', () => fixture(async store => {
  const input = { ...remote, authentication: 'oauth', oauthClient: { clientID: 'public-fixture-client', clientSecret: 'oauth-fixture-secret', scope: 'tools:read', callbackPort: 19876, metadataURL: 'https://auth.example.com/.well-known/oauth-authorization-server' }, remember: true }
  await store.saveMcp(validateMcp(input), input)
  const environment = await store.mcpEnvironment()
  assert.equal(environment[mcpEnv(remote.name, 'CLIENT_ID')], input.oauthClient.clientID)
  assert.equal(environment[mcpEnv(remote.name, 'CLIENT_SECRET')], input.oauthClient.clientSecret)
  assert.ok(!JSON.stringify(await store.publicState()).includes(input.oauthClient.clientSecret))
  const project = { ...input, scope: 'project', projectID: 'nonexistent' }
  await assert.rejects(store.saveMcp(validateMcp(project), project, 0), /Project not found/)
}))
