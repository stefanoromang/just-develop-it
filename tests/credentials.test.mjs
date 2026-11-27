import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { Store, migrateState, engineConfig } = require('../electron/core.cjs')
const { Engine } = require('../electron/engine.cjs')

test('upgrade removes all external catalogs/settings but retains conversation identities and notes', () => {
  const session = { id: 's', title: 'Keep history', model: 'opencode/legacy' }
  const state = { models: [{ id: 'legacy', providerID: 'opencode', free: true }, { id: 'key-model', providerID: 'collectiviq' }, { id: 'external', providerID: 'openai' }], selectedModel: 'opencode/legacy', freeEnabled: true, freeProvider: 'opencode', providers: [{ id: 'opencode', env: [] }, { id: 'openai', name: 'OpenAI', env: ['OPENAI_API_KEY'], key: 'fixture-secret' }], newModels: ['opencode/legacy', 'openai/external', 'collectiviq/key-model'], projects: [{ memory: 'Keep notes', sessions: [session] }] }
  migrateState(state)
  assert.deepEqual(state.models.map(model => model.id), ['key-model'])
  assert.equal(state.selectedModel, '')
  assert.equal(state.projects[0].sessions[0], session)
  assert.equal(session.model, 'opencode/legacy')
  assert.equal(state.projects[0].memory, 'Keep notes')
  assert.equal('freeEnabled' in state, false)
  assert.deepEqual(state.newModels, ['collectiviq/key-model'])
  assert.deepEqual(state.providers, [{ id: 'openai', name: 'OpenAI', disabled: true }])
  for (const providerID of ['openai', 'anthropic', 'opencode']) {
    const collision = { models: [{ id: 'shared', providerID }, { id: 'shared', providerID: 'collectiviq' }], selectedModel: 'shared', projects: [{ sessions: [{ model: 'shared' }, { model: `${providerID}/shared` }, { model: 'collectiviq/shared' }] }] }
    migrateState(collision)
    assert.equal(collision.selectedModel, '')
    assert.deepEqual(collision.projects[0].sessions.map(session => session.model), [`${providerID}/shared`, `${providerID}/shared`, 'collectiviq/shared'])
    assert.equal(require('../electron/core.cjs').findModel(collision.models, `${providerID}/shared`), null)
    migrateState(collision)
    assert.equal(collision.projects[0].sessions[0].model, `${providerID}/shared`, 'Repeated migration must not redirect old sessions')
  }
})

test('only gateway models with a gateway key are authorized; old provider vaults are never read or changed', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ciq-key-required-'))
  t.after(() => fs.rm(root, { recursive: true, force: true }))
  const providerVault = path.join(root, 'provider-keys.bin')
  const providerBytes = Buffer.from('old encrypted or corrupt provider vault bytes')
  await fs.writeFile(providerVault, providerBytes)
  const readFile = fs.readFile
  const readSpy = t.mock.method(fs, 'readFile', (...args) => {
    assert.notEqual(String(args[0]), providerVault, 'External provider vault must not even be read')
    return readFile(...args)
  })
  const store = await new Store(root, { isEncryptionAvailable: () => true, decryptString() { throw new Error('Unexpected decryption') } }).load()
  const gateway = { id: 'gateway', providerID: 'collectiviq' }, external = { id: 'other', providerID: 'openai', provider: 'OpenAI' }
  store.state.models = [gateway, external, { id: 'legacy', providerID: 'opencode', free: true }]
  store.state.providers = [{ id: 'openai', name: 'OpenAI', env: ['OPENAI_API_KEY'] }]
  assert.equal((await store.publicState()).modelsAvailable, false)
  assert.equal(store.getProviderKey, undefined)
  assert.equal(store.providerEnv, undefined)
  await assert.rejects(store.requireModelCredential(gateway), /API key/)
  await assert.rejects(store.requireModelCredential(external), /API key/)
  await assert.rejects(store.requireModelCredential({ providerID: 'opencode', free: true }), /Only CollectivIQ/)
  await assert.rejects(store.requireModelCredential(null), /Only CollectivIQ/)
  await store.setKey('fixture-gateway-key', false)
  await store.requireModelCredential(gateway)
  assert.deepEqual((await store.publicState()).models.map(model => model.id), ['gateway'])
  await assert.rejects(store.requireModelCredential(external), /Only CollectivIQ/)
  assert.deepEqual((await store.publicState()).providers, [{ id: 'openai', name: 'OpenAI', disabled: true, connected: false, credentialStatus: 'disabled' }])
  await store.save()
  const restored = await new Store(root, store.secureStorage).load()
  assert.equal((await restored.publicState()).modelsAvailable, false)
  assert.deepEqual(restored.state.models.map(model => model.providerID), ['collectiviq'])
  await store.clearKey()
  assert.equal((await store.publicState()).modelsAvailable, false)
  assert.equal(store.state.models.length, 3, 'Offline catalog remains cached without granting access')
  assert.deepEqual(engineConfig(store.state, []).policies, [{ action: 'provider.use', resource: '*', effect: 'deny' }])
  readSpy.mock.restore()
  assert.deepEqual(await fs.readFile(providerVault), providerBytes)
})

test('real engine defaults to deny-all and enables only the gateway with a gateway key', { timeout: 90_000 }, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ciq-engine-policy-'))
  t.after(() => fs.rm(root, { recursive: true, force: true }))
  const store = await new Store(root, { isEncryptionAvailable: () => false }).load()
  store.state.models = [{ id: 'fixture-model', providerID: 'collectiviq', name: 'Fixture', tools: false }, { id: 'external', providerID: 'openai', name: 'External' }]
  const engine = new Engine(store)
  try {
    const config = JSON.parse(await fs.readFile(await engine.config(), 'utf8'))
    assert.deepEqual(config.policies, [{ action: 'provider.use', resource: '*', effect: 'deny' }])
    assert.deepEqual(config.providers, {})
    const models = await engine.request('GET', '/api/model')
    assert.deepEqual(models.data, [])
    await store.setKey('fixture-not-a-live-key', false)
    const updated = JSON.parse(await fs.readFile(await engine.config(), 'utf8'))
    assert.equal(updated.providers.collectiviq.settings.apiKey, '{env:CIQ_GATEWAY_KEY}')
    assert.deepEqual(updated.policies.filter(policy => policy.effect === 'allow').map(policy => policy.resource), ['collectiviq'])
    assert.deepEqual(Object.keys(updated.providers), ['collectiviq'])
    await engine.stop()
    const enabledModels = await engine.request('GET', '/api/model')
    assert.equal(enabledModels.data.length > 0, true)
    assert.equal(enabledModels.data.every(model => model.providerID === 'collectiviq'), true)
  } finally { await engine.stop() }
})
