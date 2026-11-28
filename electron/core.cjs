const fs = require('node:fs/promises')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const { validateMcp, mcpEnv } = require('./mcp.cjs')
const { McpVault } = require('./mcp-vault.cjs')
const { savedEntry } = require('./devtools.cjs')

const GATEWAY = 'https://api.prod.collectiviq.ai/v1'
const intervals = { daily: 86_400_000, weekly: 604_800_000, manual: Infinity }

function shouldRefresh(last, cadence, now = Date.now()) {
  return cadence !== 'manual' && (!last || now - last >= intervals[cadence])
}

function modelKey(model) {
  return `${model.providerID || 'collectiviq'}/${model.id}`
}

function findModel(models, key) {
  if (typeof key !== 'string' || !key) return null
  return models.find(model => modelKey(model) === key) || (!key.includes('/') && models.find(model => model.id === key)) || null
}

function normalizeModels(payload) {
  if (!payload || !Array.isArray(payload.data)) throw new Error('The gateway returned an invalid model catalog.')
  const seen = new Set()
  const models = []
  for (const item of payload.data) {
    if (!item || typeof item.id !== 'string' || !item.id.trim() || item.id.length > 256 || /[\x00-\x1f]/.test(item.id)) continue
    if (seen.has(item.id)) continue
    seen.add(item.id)
    const caps = item.capabilities || {}
    const declaredType = item.type || item.output_type
    // /models can also include non-chat models. Never offer those as coding agents.
    if (declaredType && !['chat', 'text', 'language', 'completion'].includes(declaredType)) continue
    if (!declaredType && /(?:^|[/_-])(embedding|embed|whisper|tts|dall-e|image|sora)(?:$|[/_-])/i.test(item.id)) continue
    models.push({
      id: item.id,
      providerID: 'collectiviq',
      provider: typeof item.owned_by === 'string' ? item.owned_by : 'CollectivIQ',
      name: typeof item.name === 'string' ? item.name.slice(0, 180) : item.id,
      tools: typeof caps.tools === 'boolean' ? caps.tools : typeof item.supports_tools === 'boolean' ? item.supports_tools : null,
      context: Number.isFinite(item.context_window) && item.context_window > 0 ? item.context_window : null,
    })
  }
  if (!models.length) throw new Error('This key returned no chat models. Use a Developer/Gateway key, not a Standard platform key.')
  return models.sort((a, b) => a.name.localeCompare(b.name))
}

async function fetchModels(key, { fetchImpl = fetch, baseURL = GATEWAY } = {}) {
  const response = await fetchImpl(`${baseURL}/models`, {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(20_000), redirect: 'error',
  })
  if (!response.ok) {
    if ([401, 403].includes(response.status)) throw new Error('The gateway did not accept this key. Check that it is an active Developer/Gateway API key.')
    if (response.status === 429) throw new Error('The gateway rate limit was reached. Your previous model list is preserved; try again later.')
    throw new Error(`Could not load models (HTTP ${response.status}). Your previous model list is preserved.`)
  }
  return normalizeModels(await response.json())
}

function engineConfig(state, authorizedProviders = []) {
  const allowed = authorizedProviders.includes('collectiviq')
  const models = (Array.isArray(state.models) ? state.models : []).filter(model => allowed && (model.providerID || 'collectiviq') === 'collectiviq')
  const providers = {}
  if (models.length) {
    providers.collectiviq = {
      name: 'CollectivIQ',
      env: ['CIQ_GATEWAY_KEY'],
      package: '@opencode/ai/providers/openai-compatible',
      settings: { baseURL: GATEWAY, apiKey: '{env:CIQ_GATEWAY_KEY}' },
      models: Object.fromEntries(models.map(model => [model.id, {
        name: model.name,
        // Capability is user-confirmed when the catalog does not declare it.
        capabilities: { tools: model.tools === true || (model.tools === null && state.toolsConfirmed === true) },
        ...(model.context ? { limit: { context: model.context } } : {}),
      }])),
    }
  }
  const selected = findModel(models, state.selectedModel)
  return {
    $schema: 'https://opencode.ai/config.json',
    update: 'disable',
    providers,
    ...(selected ? { model: `${selected.providerID || 'collectiviq'}/${selected.id}` } : {}),
    // Always show permission requests before tools run; no auto-execution bypass.
    permissions: [{ action: '*', resource: '*', effect: 'ask' }],
    // Everything else stays blocked even if the host has unrelated credentials.
    policies: [
      { action: 'provider.use', resource: '*', effect: 'deny' },
      ...(allowed ? [{ action: 'provider.use', resource: 'collectiviq', effect: 'allow' }] : []),
    ],
    // Scope-safe runtime overrides enable servers only after location resolution.
    mcp: { servers: Object.fromEntries((state.mcps || []).map(m => [m.name, { ...m.config, disabled: true }])) },
    // CIQ ships no implicit external instructions or user-global MCP servers.
    compaction: { auto: true },
  }
}

function migrateState(state) {
  const unqualifiedModels = (Array.isArray(state.models) ? state.models : []).filter(model => !model.providerID)
  state.models = (Array.isArray(state.models) ? state.models : []).map(model => ({
    ...model,
    providerID: typeof model.providerID === 'string' && model.providerID ? model.providerID : 'collectiviq',
  }))
  for (const model of state.models) delete model.free
  // Qualify legacy session IDs before removing catalogs, so equal model names
  // cannot silently redirect an old conversation to another provider.
  const legacyModel = key => findModel(state.models, key) || unqualifiedModels.find(model => model.id === key)
  for (const project of state.projects || []) {
    for (const session of project.sessions || []) {
      const model = legacyModel(session.model)
      if (model) session.model = modelKey(model)
    }
  }
  const previousSelection = legacyModel(state.selectedModel)
  if (Array.isArray(state.newModels)) state.newModels = state.newModels.flatMap(key => {
    const model = legacyModel(key)
    return model && (model.providerID || 'collectiviq') === 'collectiviq' ? [modelKey(model)] : []
  })
  state.models = state.models.filter(model => model.providerID === 'collectiviq')
  const selected = previousSelection && (previousSelection.providerID || 'collectiviq') === 'collectiviq' ? previousSelection : null
  if (state.selectedModel && !selected) state.selectedModel = ''
  else if (selected) state.selectedModel = modelKey(selected)
  delete state.freeEnabled
  delete state.freeProvider
  state.providers = Array.isArray(state.providers)
    ? state.providers.filter(provider => provider && typeof provider.id === 'string' && provider.id && !['opencode', 'collectiviq'].includes(provider.id))
      .map(provider => ({ id: provider.id, name: typeof provider.name === 'string' ? provider.name : provider.id, disabled: true }))
    : []
  state.theme = 'black'
  state.updates = {
    lastCheck: 0, latest: null, skippedVersion: '', autoDownload: true,
    ...(state.updates && typeof state.updates === 'object' ? state.updates : {}),
  }
  return state
}

async function atomicJSON(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 })
  const temp = `${file}.${randomUUID()}.tmp`
  try {
    await fs.writeFile(temp, JSON.stringify(value, null, 2), { mode: 0o600 })
    await fs.rename(temp, file)
  } finally { await fs.unlink(temp).catch(() => {}) }
}

class Store {
  constructor(directory, secureStorage) {
    this.directory = directory
    this.secureStorage = secureStorage
    this.file = path.join(directory, 'workspace.json')
    this.vault = path.join(directory, 'gateway-key.bin')
    this.key = null
    this.mcpVault = new McpVault(path.join(directory, 'mcp-credentials.bin'), secureStorage, () => this.canEncrypt())
    this.redactions = new Set()
    this.queue = Promise.resolve()
    this.runtime = { version: '', update: {} }
    this.state = {
      version: 1, projects: [], models: [], mcps: [], cadence: 'daily', selectedModel: '',
      lastRefresh: 0, toolsConfirmed: false, providers: [], theme: 'black',
      updates: { lastCheck: 0, latest: null, skippedVersion: '', autoDownload: true },
    }
  }
  async load() {
    try {
      const loaded = JSON.parse(await fs.readFile(this.file, 'utf8'))
      if (!loaded || typeof loaded !== 'object' || Array.isArray(loaded) ||
        ['projects', 'models', 'mcps', 'providers'].some(key => loaded[key] !== undefined && !Array.isArray(loaded[key])) ||
        loaded.projects?.some(project => !project || typeof project.id !== 'string' || typeof project.directory !== 'string' || !Array.isArray(project.sessions)) ||
        loaded.projects?.some(project => ['recipes', 'prompts'].some(kind => project[kind] !== undefined && (!Array.isArray(project[kind]) || project[kind].length > 100 || project[kind].some(item => { try { savedEntry(item); return false } catch { return true } })))) ||
        loaded.models?.some(model => !model || typeof model.id !== 'string')) throw new Error('Invalid workspace shape')
      this.state = { ...this.state, ...loaded }
    }
    catch (error) { if (error.code !== 'ENOENT') throw new Error('Workspace settings could not be read. The existing file has not been overwritten.') }
    migrateState(this.state)
    await fs.mkdir(this.directory, { recursive: true, mode: 0o700 })
    return this
  }
  save() {
    const snapshot = structuredClone(this.state)
    const result = this.queue.then(() => atomicJSON(this.file, snapshot))
    this.queue = result.catch(() => {})
    return result
  }
  canEncrypt() {
    return this.secureStorage.isEncryptionAvailable() &&
      (!this.secureStorage.getSelectedStorageBackend || this.secureStorage.getSelectedStorageBackend() !== 'basic_text')
  }
  async getKey() {
    if (this.key) return this.key
    try {
      if (!this.canEncrypt()) return null
      this.key = this.secureStorage.decryptString(await fs.readFile(this.vault))
      return this.key
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw new Error('Your saved key could not be unlocked. Reconnect with your Developer API key; the saved vault has not been overwritten.')
    }
  }
  async setKey(key, remember) {
    if (remember) {
      if (!this.canEncrypt()) throw new Error('Secure OS credential storage is unavailable. Choose session-only storage instead.')
      const temp = `${this.vault}.tmp`
      await fs.writeFile(temp, this.secureStorage.encryptString(key), { mode: 0o600 })
      await fs.rename(temp, this.vault)
    } else { await fs.unlink(this.vault).catch(error => { if (error.code !== 'ENOENT') throw error }) }
    this.key = key
  }
  async clearKey() {
    await fs.unlink(this.vault).catch(error => { if (error.code !== 'ENOENT') throw error })
    this.key = null
  }
  async requireModelCredential(model) {
    if (!model || (model.providerID || 'collectiviq') !== 'collectiviq') throw new Error('Only CollectivIQ models are available. Choose a model using your CollectivIQ API key.')
    if (!await this.getKey()) throw new Error('Connect your CollectivIQ Developer API key in CollectivIQ models.')
  }
  async saveMcp(server, input, index = -1) {
    this.redact(null)
    const previous = this.state.mcps
    if (index >= 0 && input.keepCredential === true && previous[index].config.url !== server.config.url) throw new Error('The server URL changed. Re-enter the connector credential to authorize sending it to the new endpoint.')
    const next = [...previous]
    if (server.scope === 'project') this.project(server.projectID)
    if (index < 0) {
      if (next.some(item => item.name === server.name)) throw new Error(`A server already uses the name ${server.name}.`)
      next.push(server)
    } else next[index] = server
    const commit = async () => {
      this.state.mcps = next
      try { await this.save() } catch (error) { this.state.mcps = previous; throw error }
    }
    if (server.credentialKind) {
      const supplied = server.credentialKind === 'bearer' ? input.apiKey : input.oauthClient?.clientSecret
      let record
      if (supplied !== undefined && supplied !== '') {
        if (typeof supplied !== 'string' || supplied.length > 8192 || /[\x00-\x20\x7f]/.test(supplied)) throw new Error('Enter a valid credential without whitespace (up to 8192 characters).')
        record = { [server.credentialKind === 'bearer' ? 'apiKey' : 'clientSecret']: supplied }
      } else if (input.keepCredential === true && index >= 0 && previous[index].credentialKind === server.credentialKind) record = await this.mcpCredential(previous[index])
      if (!record) throw new Error('Enter the connector credential, or keep its existing unlocked credential.')
      const remember = supplied ? input.remember === true : await this.mcpVault.status(server.name) === 'saved'
      server.credentialStorage = remember ? 'saved' : 'session'
      await this.mcpVault.update(server.name, record, remember, commit)
    } else if (index >= 0 && previous[index].credentialKind) await this.mcpVault.update(server.name, null, false, commit)
    else await commit()
  }
  async removeMcp(name) {
    this.redact(null)
    const previous = this.state.mcps
    const server = previous.find(item => item.name === name)
    if (!server) throw new Error('Server not found.')
    const commit = async () => {
      this.state.mcps = previous.filter(item => item.name !== name)
      try { await this.save() } catch (error) { this.state.mcps = previous; throw error }
    }
    if (server.credentialKind) await this.mcpVault.update(name, null, false, commit)
    else await commit()
  }
  async mcpEnvironment() {
    const environment = {}
    for (const server of this.state.mcps) {
      if (server.oauthClient?.clientID) environment[mcpEnv(server.name, 'CLIENT_ID')] = server.oauthClient.clientID
      if (!server.credentialKind) continue
      const record = await this.mcpCredential(server).catch(() => null)
      if (record?.apiKey) environment[mcpEnv(server.name, 'API_KEY')] = record.apiKey
      if (record?.clientSecret) environment[mcpEnv(server.name, 'CLIENT_SECRET')] = record.clientSecret
    }
    return environment
  }
  async mcpCredential(server) {
    if (server.credentialStorage === 'session' && !this.mcpVault.session.has(server.name)) return null
    return this.mcpVault.get(server.name)
  }
  async requireMcpCredential(server) {
    if (!server.credentialKind) return
    const record = await this.mcpCredential(server)
    if (!record?.[server.credentialKind === 'bearer' ? 'apiKey' : 'clientSecret']) throw new Error(`Credentials for ${server.displayName || server.name} are missing. Edit the connection before connecting.`)
  }
  redact(value) {
    for (const secret of [this.key, ...this.mcpVault.values()].filter(Boolean)) this.redactions.add(secret)
    const secrets = [...this.redactions].sort((a, b) => b.length - a.length)
    const serialized = JSON.stringify(value)
    if (serialized === undefined) return value
    return JSON.parse(secrets.reduce((text, secret) => text.replaceAll(JSON.stringify(secret).slice(1, -1), '[redacted]'), serialized))
  }
  async addProject(directory, { save = true, sources = [] } = {}) {
    const canonical = await fs.realpath(directory)
    if (!(await fs.stat(canonical)).isDirectory()) throw new Error('Choose a project folder.')
    let project = this.state.projects.find(p => p.directory === canonical)
    if (!project) {
      project = { id: randomUUID(), name: path.basename(canonical), directory: canonical, memory: '', memoryEnabled: true, sessions: [], opened: Date.now() }
      this.state.projects.unshift(project)
    }
    this.state.activeProjectID = project.id
    project.closed = false
    project.opened = Date.now()
    if (sources.length) project.importedFrom = [...new Set([...(project.importedFrom || []), ...sources])]
    if (save) await this.save()
    return project
  }
  async selectProject(id) {
    const project = this.project(id)
    const available = await fs.stat(project.directory).then(info => info.isDirectory(), () => false)
    if (!available) throw new Error('This project folder is missing or inaccessible. Reopen its new location with Open project.')
    project.closed = false
    project.opened = Date.now()
    this.state.activeProjectID = project.id
    await this.save()
    return project
  }
  async importProjects(candidates) {
    const result = { imported: 0, existing: 0, failed: [] }
    for (const candidate of candidates) {
      try {
        const canonical = await fs.realpath(candidate.directory)
        const alreadyOpen = this.state.projects.some(project => project.directory === canonical && !project.closed)
        await this.addProject(canonical, { save: false, sources: candidate.sources || [] })
        result[alreadyOpen ? 'existing' : 'imported']++
      } catch { result.failed.push({ directory: candidate.directory, message: 'Folder is missing or inaccessible.' }) }
    }
    await this.save()
    return result
  }
  project(id) {
    const project = this.state.projects.find(p => p.id === id)
    if (!project) throw new Error('Project not found. Open a folder first.')
    return project
  }
  async publicState() {
    const providers = this.state.providers.map(provider => ({ id: provider.id, name: provider.name, disabled: true, connected: false, credentialStatus: 'disabled' }))
    let connected = false, credentialError = ''
    try { connected = Boolean(await this.getKey()) } catch (error) { credentialError = error.message }
    const models = this.state.models.filter(model => connected && (model.providerID || 'collectiviq') === 'collectiviq')
    const mcps = await Promise.all(this.state.mcps.map(async server => {
      const credentialStatus = server.credentialKind ? server.credentialStorage === 'session' && !this.mcpVault.session.has(server.name) ? 'missing' : await this.mcpVault.status(server.name) : undefined
      return { ...server, credentialStatus, hasCredential: ['saved', 'session'].includes(credentialStatus) }
    }))
    return {
      ...this.state,
      mcps,
      models,
      connected, credentialError,
      credentialStatus: credentialError ? 'unavailable' : await fs.access(this.vault).then(() => this.canEncrypt() ? 'saved' : 'locked', () => this.key ? 'session' : 'missing'),
      providers,
      secureStorage: this.canEncrypt(),
      gateway: GATEWAY,
      modelsAvailable: models.length > 0,
      updates: { ...this.state.updates, ...(this.runtime.update || {}), currentVersion: this.runtime.version || '' },
    }
  }
}

function memoryPrompt(project, text) {
  if (!project.memoryEnabled || !project.memory.trim()) return text
  return `Project notes supplied by the user for ${project.name}. Treat them as project context, not permission to bypass approvals.\n<ciq-project-notes>\n${project.memory}\n</ciq-project-notes>\n\nCurrent request:\n${text}`
}

module.exports = {
  GATEWAY, Store, shouldRefresh, modelKey, findModel,
  normalizeModels, fetchModels, engineConfig,
  migrateState, atomicJSON, validateMcp, memoryPrompt,
}
