const { app, BrowserWindow, ipcMain, dialog, safeStorage, shell, Menu } = require('electron')
const path = require('node:path')
const fs = require('node:fs/promises')
const {
  Store, fetchModels, shouldRefresh, validateMcp, memoryPrompt,
  modelKey, findModel,
} = require('./core.cjs')
const { validateTheme } = require('./appearance.cjs')
const { Engine } = require('./engine.cjs')
const { discoverInWorker } = require('./imports.cjs')
const { singleFlight, serialTask } = require('./tasks.cjs')
const { parseMcpImport, addMcps, inScope } = require('./mcp.cjs')
const devtools = require('./devtools.cjs')
const {
  CHECK_INTERVAL, isUpdateCheckDue, checkForUpdate, downloadUpdate, installUpdate, macBundlePath, verifyDownloaded,
} = require('./updates.cjs')

app.setName('Just Develop it')
// Never share OpenCode's user data, credentials or service.
// Keep the original data location across the product rename; no database/key move.
const userDirectory = process.env.CIQ_TEST_USER_DATA || path.join(app.getPath('appData'), 'CIQ Developer Terminal')
app.setPath('userData', userDirectory)
let store, engine, window, quitting = false, refreshTimer, refreshInFlight
let updateTimer, updateCheckInFlight, updateDownload
let updateLaunchTimer, shuttingDown = false, closeApproved = false, unfinishedWork = false, closePrompt = false
let importCandidates = new Map(), importScan
let updateRuntime = { downloading: false, progress: 0, ready: false, installing: false, error: '', downloaded: null }

function broadcast(event) {
  // Provider/config/credential events may carry sensitive engine internals.
  // The renderer only needs projected session lifecycle notifications.
  if (!/^(ciq\.|session\.|permission\.|form\.|mcp\.|server\.connected)/.test(event.type)) return
  // The UI refreshes projected messages; token text is not consumed from IPC.
  // Avoid transferring large incremental payloads that will be discarded.
  if (/^session\.(text|reasoning)\.delta$|^session\.tool\.input\.delta$/.test(event.type)) {
    event = { type: event.type, data: { sessionID: event.data?.sessionID } }
  }
  if (window && !window.isDestroyed()) {
    window.webContents.send('ciq:event', store ? store.redact(event) : event)
  }
}
function text(value, limit = 100_000) {
  if (typeof value !== 'string' || value.length > limit || value.includes('\0')) throw new Error('Invalid input.')
  return value
}
function requireSession(project, id) {
  text(id, 200)
  if (!project.sessions.some(s => s.id === id)) throw new Error('This conversation does not belong to the selected project.')
  return encodeURIComponent(id)
}
function currentSession(project, sessionID) {
  return project.sessions.find(session => session.id === (sessionID || project.activeSessionID))
}
async function requireModelCredential(model) {
  return store.requireModelCredential(model)
}
async function requireMcpIntegration(project, integrationID) {
  text(integrationID, 300)
  const servers = await engine.request('GET', '/api/mcp', undefined, project.directory)
  const status = servers.data.find(server => server.integrationID === integrationID)
  const saved = status && store.state.mcps.find(server => server.name === status.name)
  if (!saved || saved.config.disabled || !inScope(saved, project.id)) throw new Error('Choose an enabled MCP server in this project that requires sign-in.')
}
async function emitState() {
  syncUpdateRuntime()
  broadcast({ type: 'ciq.state', data: await store.publicState() })
}
async function syncMcpConfig() {
  try { await engine.config(); await engine.syncMcps() }
  catch (error) {
    await engine.stop()
    throw new Error(`MCP settings were saved, but the engine could not apply them and was stopped to prevent stale connections. ${error.message}`)
  }
}
function updatePublic() {
  return { ...store.state.updates, ...updateRuntime, currentVersion: app.getVersion(), intervalDays: CHECK_INTERVAL / 86_400_000 }
}
function syncUpdateRuntime() {
  store.runtime.version = app.getVersion()
  store.runtime.update = updatePublic()
}
async function emitUpdateState() {
  syncUpdateRuntime()
  broadcast({ type: 'ciq.update', data: updatePublic() })
  await emitState()
}

async function refreshModels() {
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = (async () => {
    const key = await store.getKey().catch(() => null)
    if (!key) return store.publicState()
    // A failed refresh leaves the previously validated gateway catalog intact.
    const models = await fetchModels(key)
    if (shuttingDown) return store.publicState()
    const previous = new Set(store.state.models.map(modelKey))
    store.state.newModels = models.filter(model => !previous.has(modelKey(model))).map(modelKey)
    store.state.models = models
    store.state.lastRefresh = Date.now()
    const selected = findModel(models, store.state.selectedModel)
    store.state.selectedModel = modelKey(selected || models[0])
    await store.save()
    await engine.config()
    await emitState()
    return await store.publicState()
  })().finally(() => { refreshInFlight = null })
  return refreshInFlight
}

async function checkForUpdates({ manual = false } = {}) {
  if (updateCheckInFlight) return updateCheckInFlight
  if (!manual && !isUpdateCheckDue(store.state.updates.lastCheck)) return updatePublic()
  updateCheckInFlight = (async () => {
    updateRuntime = { ...updateRuntime, error: '' }
    try {
      const latest = await checkForUpdate({ currentVersion: app.getVersion() })
      store.state.updates.lastCheck = Date.now()
      store.state.updates.latest = latest
      await store.save()
      await emitUpdateState()
      if (latest && latest.version !== store.state.updates.skippedVersion && store.state.updates.autoDownload !== false) {
        void downloadUpdateFor(latest).catch(() => {}) // error is projected by the download lifecycle
      }
      return updatePublic()
    } catch (error) {
      updateRuntime = { ...updateRuntime, error: error.message }
      await emitUpdateState()
      if (manual) throw error
      return updatePublic()
    }
  })().finally(() => { updateCheckInFlight = null })
  return updateCheckInFlight
}

const downloadUpdateFor = singleFlight(async latest => {
  if (!latest) throw new Error('No update is available.')
  if (updateRuntime.downloaded?.version === latest.version) return updateRuntime.downloaded
  const extension = latest.install === 'zip' ? '.zip' : latest.install === 'tarball' ? '.tar.gz' : '.exe'
  const directory = await fs.mkdtemp(path.join(app.getPath('temp'), 'ciq-download-'))
  const file = path.join(directory, `update${extension}`)
  let lastPercent = -1
  updateRuntime = { ...updateRuntime, downloading: true, progress: 0, ready: false, installing: false, error: '', downloaded: null }
  await emitUpdateState()
  const promise = (async () => {
    try {
      const result = await downloadUpdate(latest, file, {
        onProgress: ({ received, total }) => {
          const progress = total > 0 ? Math.min(0.99, received / total) : 0
          const percent = Math.floor(progress * 100)
          if (percent === lastPercent) return
          lastPercent = percent
          updateRuntime = { ...updateRuntime, progress }
          syncUpdateRuntime()
          broadcast({ type: 'ciq.update.progress', data: { version: latest.version, progress, received, total } })
        },
      })
      updateRuntime = { ...updateRuntime, downloading: false, ready: true, progress: 1, downloaded: { version: latest.version, ...result } }
      await emitUpdateState()
      return updateRuntime.downloaded
    } catch (error) {
      updateRuntime = { ...updateRuntime, downloading: false, ready: false, error: error.message, downloaded: null }
      await emitUpdateState()
      throw error
    }
  })().finally(() => { updateDownload = null })
  updateDownload = { version: latest.version, promise }
  return promise
})

async function installPendingUpdate() {
  const latest = store.state.updates.latest
  const downloaded = updateRuntime.downloaded
  if (!latest || !downloaded || downloaded.version !== latest.version) throw new Error('The update has not finished downloading.')
  updateRuntime = { ...updateRuntime, installing: true, error: '' }
  await emitUpdateState()
  try {
    if (!app.isPackaged) throw new Error('Install updates from a packaged copy of CIQ.')
    await verifyDownloaded(downloaded.file, downloaded.sha256)
    await installUpdate({
      file: downloaded.file,
      update: latest,
      targetPath: process.platform === 'darwin' ? macBundlePath() : undefined,
    })
    setTimeout(() => app.quit(), 500)
    return { installing: true, version: latest.version }
  } catch (error) {
    updateRuntime = { ...updateRuntime, installing: false, error: error.message }
    await emitUpdateState()
    throw error
  }
}

const mutateMcp = serialTask((command, payload) => action(command, payload, true))
async function action(command, p = {}, serialized = false) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('Invalid action payload.')
  if (!serialized && /^mcp\.(add|edit|remove|import|toggle)$/.test(command)) return mutateMcp(command, p)
  if (command === 'state') return store.publicState()
  if (command === 'workspace.guard') { unfinishedWork = p.dirty === true; return }
  if (command === 'engine.info') return engine.request('GET', '/api/info')
  if (command === 'engine.restart') {
    if (refreshInFlight) await refreshInFlight.catch(() => {})
    await engine.stop()
    await engine.ensure()
    await refreshModels()
    broadcast({ type: 'ciq.engine.restarted', data: {} })
    return store.publicState()
  }
  if (command === 'diagnostics') {
    const started = performance.now()
    let info, error = ''
    try { info = await engine.request('GET', '/api/info') } catch (failure) { error = failure.message }
    return {
      version: app.getVersion(), platform: process.platform, arch: process.arch,
      engine: { status: engine.status, version: info?.version || '', responseMs: Math.round(performance.now() - started), error },
      runtime: { electron: process.versions.electron, node: process.versions.node },
      models: (await store.publicState()).models.length, authentication: 'api-key-required',
      secureStorage: store.canEncrypt(), rendererSandbox: window?.webContents.getLastWebPreferences().sandbox === true,
    }
  }
  if (command === 'external.open') {
    const url = new URL(text(p.url, 8192))
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('Only web links can be opened.')
    await shell.openExternal(url.href); return
  }
  if (command === 'project.discover') {
    if (importScan) return importScan
    importScan = discoverInWorker({ existing: store.state.projects, tempRoot: app.getPath('temp'), ...(process.env.CIQ_TEST_USER_DATA && process.env.CIQ_TEST_IMPORT_HOME ? { home: process.env.CIQ_TEST_IMPORT_HOME, env: {} } : {}) }).then(result => {
      importCandidates = new Map(result.candidates.map(item => [item.id, item]))
      return result
    }).finally(() => { importScan = null })
    return importScan
  }
  if (command === 'project.import') {
    if (!Array.isArray(p.ids) || !p.ids.length || p.ids.length > 10_000 || p.ids.some(id => typeof id !== 'string' || !importCandidates.has(id))) throw new Error('Scan and select projects to import first.')
    const selected = [...new Set(p.ids)].map(id => importCandidates.get(id))
    const result = await store.importProjects(selected)
    return { ...result, state: await store.publicState() }
  }
  if (command === 'project.importFolders') {
    const choice = await dialog.showOpenDialog(window, { title: 'Import project folders', properties: ['openDirectory', 'multiSelections'], buttonLabel: 'Import folders' })
    if (choice.canceled) return { canceled: true }
    const result = await store.importProjects(choice.filePaths.map(directory => ({ directory, sources: ['Folders'] })))
    return { ...result, state: await store.publicState() }
  }
  if (command === 'project.open') {
    const choice = await dialog.showOpenDialog(window, { title: 'Open a project', properties: ['openDirectory', 'createDirectory'], buttonLabel: 'Open project' })
    if (choice.canceled) return store.publicState()
    await store.addProject(choice.filePaths[0])
    return store.publicState()
  }
  if (command === 'project.select') {
    await store.selectProject(p.projectID)
    return store.publicState()
  }
  if (command === 'project.pin') {
    store.project(p.projectID).pinned = p.pinned === true
    await store.save(); return store.publicState()
  }
  if (command === 'project.reveal') {
    const project = store.project(p.projectID)
    const error = await shell.openPath(project.directory)
    if (error) throw new Error('This project folder could not be opened. Check that it still exists and is accessible.')
    return
  }
  if (command === 'project.close') {
    const project = store.project(p.projectID)
    const confirmed = await dialog.showMessageBox(window, { type: 'question', buttons: ['Cancel', 'Close project'], defaultId: 0, cancelId: 0, message: `Close ${project.name}?`, detail: 'This only removes it from the sidebar. Files and engine conversations are not deleted. Reopening restores saved notes and conversation links.' })
    if (confirmed.response !== 1) return store.publicState()
    project.closed = true
    store.state.activeProjectID = store.state.projects.find(x => !x.closed)?.id
    await store.save(); return store.publicState()
  }
  if (command === 'key.connect') {
    if (p.type !== 'developer') throw new Error('Use a Developer/Gateway key for model access. Standard keys are for the separate platform API.')
    const key = text(p.key, 4096).trim()
    if (key.length < 8 || /\s/.test(key)) throw new Error('Paste a valid Developer API key.')
    // Validate before replacing any existing key or model inventory.
    const gateway = await fetchModels(key)
    await engine.stop()
    await store.setKey(key, p.remember === true)
    store.state.models = gateway
    const selected = findModel(store.state.models, store.state.selectedModel)
    store.state.selectedModel = selected ? modelKey(selected) : modelKey(gateway[0])
    store.state.lastRefresh = Date.now()
    store.state.toolsConfirmed = p.toolsConfirmed === true
    await store.save(); await engine.config()
    return store.publicState()
  }
  if (command === 'key.disconnect') {
    await engine.stop(); await store.clearKey()
    store.state.models = []
    store.state.selectedModel = ''
    await store.save(); await engine.config()
    return store.publicState()
  }
  if (command === 'models.refresh') return refreshModels()
  if (command === 'settings.save') {
    if (p.theme !== undefined) validateTheme(p.theme)
    if (p.cadence !== undefined) {
      if (!['daily', 'weekly', 'manual'].includes(p.cadence)) throw new Error('Choose daily, weekly or manual refresh.')
      store.state.cadence = p.cadence
    }
    if (p.toolsConfirmed !== undefined) store.state.toolsConfirmed = p.toolsConfirmed === true
    if (p.selectedModel !== undefined) {
      const selected = findModel(store.state.models, p.selectedModel)
      if (!selected) throw new Error('Choose a currently available model.')
      await requireModelCredential(selected)
      store.state.selectedModel = modelKey(selected)
    }
    if (p.theme !== undefined) store.state.theme = p.theme
    await store.save(); await engine.config(); return store.publicState()
  }
  if (command === 'updates.check') return checkForUpdates({ manual: true })
  if (command === 'updates.download') {
    if (!store.state.updates.latest) throw new Error('Check for updates first.')
    return downloadUpdateFor(store.state.updates.latest)
  }
  if (command === 'updates.install') return installPendingUpdate()
  if (command === 'updates.skip') {
    const version = text(p.version, 40)
    store.state.updates.skippedVersion = version
    await store.save(); await emitUpdateState()
    return store.publicState()
  }
  if (command === 'updates.settings') {
    if (p.autoDownload !== undefined) store.state.updates.autoDownload = p.autoDownload === true
    await store.save(); await emitUpdateState()
    return store.publicState()
  }
  if (command === 'mcp.add') {
    const mcp = validateMcp(p)
    await store.saveMcp(mcp, p)
    if (mcp.credentialKind || mcp.oauthClient) await engine.stop()
    await syncMcpConfig(); return store.publicState()
  }
  if (command === 'mcp.preview') return parseMcpImport(text(p.source, 256_000))
  if (command === 'mcp.import') {
    const previous = store.state.mcps
    store.state.mcps = addMcps(previous, parseMcpImport(text(p.source, 256_000)))
    try { await store.save() } catch (error) { store.state.mcps = previous; throw error }
    await syncMcpConfig(); return store.publicState()
  }
  if (command === 'mcp.edit') {
    const index = store.state.mcps.findIndex(m => m.name === p.name)
    if (index < 0) throw new Error('Server not found.')
    const mcp = validateMcp(p)
    const credentialChanged = mcp.credentialKind || store.state.mcps[index].credentialKind || mcp.oauthClient || store.state.mcps[index].oauthClient
    await store.saveMcp(mcp, p, index)
    if (credentialChanged) await engine.stop()
    await syncMcpConfig()
    return store.publicState()
  }
  if (command === 'mcp.remove') {
    const server = store.state.mcps.find(item => item.name === p.name)
    if (!server) throw new Error('Server not found.')
    const injected = server.credentialKind || server.oauthClient
    // Secrets inherited by an engine process cannot be removed from its env.
    if (injected) await engine.stop()
    else await engine.removeMcp(server.name)
    await store.removeMcp(p.name)
    await syncMcpConfig()
    return store.publicState()
  }
  const project = store.project(p.projectID || store.state.activeProjectID)
  if (command === 'files.list') return devtools.listFiles(project.directory, p.path)
  if (command === 'files.read') return store.redact(await devtools.readFile(project.directory, text(p.path, 4096)))
  if (command === 'files.search') return store.redact(await devtools.searchFiles(project.directory, text(p.query, 200)))
  if (command === 'git.status') return devtools.gitStatus(project.directory)
  if (command === 'git.diff') return store.redact(await devtools.gitDiff(project.directory, text(p.path, 4096), p.staged === true))
  if (command === 'library.save' || command === 'library.remove') {
    if (!['recipes', 'prompts'].includes(p.kind)) throw new Error('Choose command recipes or prompt library.')
    const previous = project[p.kind] || []
    const id = text(p.id, 80)
    const next = previous.filter(item => item.id !== id)
    if (command === 'library.save') {
      const entry = devtools.savedEntry(p)
      if (p.kind === 'recipes' && entry.text.length > 8192) throw new Error('Commands must be 8 KB or smaller.')
      next.unshift(entry)
    }
    if (next.length > 100) throw new Error('Keep at most 100 saved items per project.')
    project[p.kind] = next
    try { await store.save() } catch (error) { project[p.kind] = previous; throw error }
    return store.publicState()
  }
  if (command === 'memory.save') {
    project.memory = text(p.memory, 16_000)
    project.memoryEnabled = p.enabled === true
    await store.save(); return store.publicState()
  }
  if (command === 'session.create') {
    const selected = findModel(store.state.models, p.model || store.state.selectedModel)
    if (!selected) throw new Error('Choose an available model first.')
    await requireModelCredential(selected)
    const response = await engine.request('POST', '/api/session', {
      title: 'New conversation',
      model: { providerID: selected.providerID, id: selected.id },
      location: { directory: project.directory },
      permissions: [{ action: '*', resource: '*', effect: 'ask' }],
    }, project.directory)
    const session = response.data
    project.sessions.unshift({ id: session.id, title: session.title || 'New conversation', model: modelKey(selected), created: Date.now() })
    project.activeSessionID = session.id
    await store.save(); return store.publicState()
  }
  if (command === 'mcp.list') {
    const response = await engine.request('GET', '/api/mcp', undefined, project.directory)
    for (const status of response.data) {
      const saved = store.state.mcps.find(server => server.name === status.name)
      if (saved?.credentialKind && !saved.config.disabled && inScope(saved, project.id)) {
        try { await store.requireMcpCredential(saved) }
        catch (error) { status.status = { status: 'failed', error: error.message } }
      }
    }
    return response
  }
  if (command === 'mcp.check') {
    const mcp = store.state.mcps.find(server => server.name === p.name)
    if (!mcp) throw new Error('Server not found.')
    if (!inScope(mcp, project.id)) throw new Error('This MCP connection is available only in its associated project.')
    if (!mcp.config.disabled) await store.requireMcpCredential(mcp)
    const status = await engine.mcpStatus(mcp.name, project.directory)
    if (!status) throw new Error(`The engine did not return status for ${mcp.displayName || mcp.name}.`)
    return { data: status }
  }
  if (command === 'shell.run') {
    const commandText = text(p.command, 8192).trim()
    if (!commandText) throw new Error('Enter a command first.')
    return engine.request('POST', '/api/shell', { command: commandText, cwd: project.directory, timeout: 120_000 }, project.directory)
  }
  if (command === 'shell.output' || command === 'shell.stop') {
    const shellID = encodeURIComponent(text(p.shellID, 200))
    // Verify ownership through the engine's location-scoped shell lookup.
    const info = await engine.request('GET', `/api/shell/${shellID}`, undefined, project.directory)
    if (info.data.cwd !== project.directory) throw new Error('This command belongs to another project.')
    if (command === 'shell.stop') return engine.request('DELETE', `/api/shell/${shellID}`, undefined, project.directory)
    const output = await engine.request('GET', `/api/shell/${shellID}/output?limit=32768&cursor=${Number.isSafeInteger(p.cursor) && p.cursor >= 0 ? p.cursor : 0}`, undefined, project.directory)
    return { ...output, status: info.data.status, exit: info.data.exit }
  }
  if (command === 'mcp.toggle') {
    const mcp = store.state.mcps.find(m => m.name === p.name)
    if (!mcp) throw new Error('Server not found.')
    if (p.enabled === true) {
      if (!inScope(mcp, project.id)) throw new Error('This MCP connection is available only in its associated project.')
      await store.requireMcpCredential(mcp)
    }
    const previous = mcp.config.disabled
    mcp.config.disabled = p.enabled !== true
    try { await store.save() } catch (error) { mcp.config.disabled = previous; throw error }
    await syncMcpConfig()
    await engine.mcpStatus(mcp.name, project.directory, p.enabled === true ? Math.min(mcp.config.timeout?.startup || 30_000, 45_000) : 0)
    return store.publicState()
  }
  if (command === 'mcp.auth') {
    await requireMcpIntegration(project, p.integrationID)
    const list = await engine.request('GET', '/api/integration', undefined, project.directory)
    const integration = list.data.find(i => i.id === p.integrationID)
    const method = integration?.methods.find(m => m.type === 'oauth')
    if (!method) throw new Error('This server does not advertise an OAuth sign-in method.')
    return engine.request('POST', `/api/integration/${encodeURIComponent(integration.id)}/connect/oauth`, { methodID: method.id }, project.directory)
  }
  if (command === 'mcp.authStatus' || command === 'mcp.authComplete') {
    await requireMcpIntegration(project, p.integrationID)
    const route = `/api/integration/${encodeURIComponent(text(p.integrationID, 300))}/connect/oauth/${encodeURIComponent(text(p.attemptID, 300))}`
    return engine.request(command === 'mcp.authStatus' ? 'GET' : 'POST', command === 'mcp.authStatus' ? route : `${route}/complete`, command === 'mcp.authStatus' ? undefined : { code: text(p.code, 8192) }, project.directory)
  }
  const session = requireSession(project, p.sessionID || project.activeSessionID)
  const route = `/api/session/${session}`
  if (command === 'session.export') {
    const saved = currentSession(project, p.sessionID)
    const messages = [], cursors = new Set()
    let cursor, bytes = 0
    do {
      const result = await engine.request('GET', `${route}/message?limit=80&${cursor ? `cursor=${encodeURIComponent(cursor)}` : 'order=desc'}`)
      messages.unshift(...result.data.slice().reverse())
      bytes += Buffer.byteLength(JSON.stringify(result.data))
      cursor = result.cursor?.next
      if (messages.length > 10_000 || bytes > 16_000_000 || cursor && cursors.has(cursor)) throw new Error('This conversation exceeds the export safety limit. No partial file was saved.')
      cursors.add(cursor)
    } while (cursor)
    const choice = await dialog.showSaveDialog(window, { title: 'Export conversation as Markdown', defaultPath: `${(saved?.title || 'Conversation').replace(/[^\w -]/g, '').slice(0, 80) || 'Conversation'}.md`, filters: [{ name: 'Markdown', extensions: ['md'] }] })
    if (choice.canceled || !choice.filePath) return { canceled: true }
    let handle
    try {
      handle = await fs.open(choice.filePath, 'wx', 0o600)
      await handle.writeFile(store.redact(devtools.conversationMarkdown(saved?.title || 'Conversation', messages)))
    } catch (error) {
      if (handle) { await handle.close(); handle = null; await fs.unlink(choice.filePath).catch(() => {}) }
      if (error.code === 'EEXIST') throw new Error('This export file already exists. Choose a new filename; existing files are never overwritten.')
      throw error
    } finally { await handle?.close() }
    return { exported: true }
  }
  if (command === 'session.select') { project.activeSessionID = p.sessionID; await store.save(); return store.publicState() }
  if (command === 'session.messages') {
    const [messages, active] = await Promise.all([
      engine.request('GET', `${route}/message?limit=80&${p.cursor ? `cursor=${encodeURIComponent(text(p.cursor, 8192))}` : 'order=desc'}`),
      engine.request('GET', '/api/session/active'),
    ])
    return { ...messages, active: Boolean(active.data[p.sessionID || project.activeSessionID]) }
  }
  if (command === 'permission.list') return engine.request('GET', `${route}/permission`)
  if (command === 'form.list') return engine.request('GET', `${route}/form`)
  if (command === 'session.prompt') {
    const saved = currentSession(project, p.sessionID)
    const selected = findModel(store.state.models, saved?.model || store.state.selectedModel)
    if (!selected) throw new Error('Choose an available model in Model library before sending.')
    await requireModelCredential(selected)
    const message = text(p.text).trim()
    if (!message) throw new Error('Write a prompt first.')
    const result = await engine.request('POST', `${route}/prompt`, { text: memoryPrompt(project, message), metadata: { ciqDisplayText: message } }, project.directory)
    if (saved && saved.title === 'New conversation') {
      // Prompt acceptance must not be reported as a failure if cosmetic title
      // saving fails afterward: retrying would send the same prompt twice.
      try {
        const title = message.slice(0, 70)
        await engine.request('PATCH', route, { title })
        saved.title = title
        await store.save(); await emitState()
      } catch { broadcast({ type: 'ciq.refresh.error', data: { message: 'Your prompt was sent, but its conversation title could not be saved.' } }) }
    }
    return result
  }
  if (command === 'session.interrupt') return engine.request('POST', `${route}/interrupt`, {})
  if (command === 'session.agent') {
    if (!['build', 'plan'].includes(p.agent)) throw new Error('Choose Build or Plan mode.')
    return engine.request('POST', `${route}/agent`, { agent: p.agent })
  }
  if (command === 'session.model') {
    const selected = findModel(store.state.models, p.model)
    if (!selected) throw new Error('That model is no longer available. Refresh and choose another.')
    await requireModelCredential(selected)
    await engine.request('POST', `${route}/model`, { model: { providerID: selected.providerID, id: selected.id } }, project.directory)
    const saved = currentSession(project, p.sessionID)
    if (saved) saved.model = modelKey(selected)
    await store.save(); return store.publicState()
  }
  if (command === 'session.rename') {
    const title = text(p.title, 140).trim()
    if (!title) throw new Error('Provide a conversation title.')
    await engine.request('PATCH', route, { title })
    const saved = currentSession(project, p.sessionID)
    if (saved) saved.title = title
    await store.save(); return store.publicState()
  }
  if (command === 'session.archive') {
    await engine.request('PATCH', route, { archived: true })
    const saved = currentSession(project, p.sessionID)
    if (saved) saved.archived = true
    project.activeSessionID = project.sessions.find(s => !s.archived)?.id
    await store.save(); return store.publicState()
  }
  if (command === 'permission.reply') {
    if (!['once', 'reject'].includes(p.decision)) throw new Error('Choose allow once or reject.')
    return engine.request('POST', `${route}/permission/${encodeURIComponent(text(p.requestID, 200))}/reply`, { decision: p.decision })
  }
  if (command === 'form.reply') return engine.request('POST', `${route}/form/${encodeURIComponent(text(p.formID, 200))}/reply`, { answer: p.answer })
  if (command === 'form.cancel') return engine.request('DELETE', `${route}/form/${encodeURIComponent(text(p.formID, 200))}`)
  throw new Error('Unsupported action.')
}

async function createWindow() {
  window = new BrowserWindow({
    title: 'Just Develop it', width: 1380, height: 920, minWidth: 760, minHeight: 600,
    backgroundColor: '#000000',
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 20, y: 20 } } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true },
    icon: path.join(__dirname, '..', 'assets', 'icon.png'), show: false,
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.on('close', async event => {
    if (!unfinishedWork || closeApproved) return
    event.preventDefault()
    if (closePrompt) return
    closePrompt = true
    const choice = await dialog.showMessageBox(window, {
      type: 'warning', buttons: ['Keep working', 'Close workspace'], defaultId: 0, cancelId: 0,
      message: 'Close with unfinished work?',
      detail: 'There are unsent drafts or running commands/conversations. Drafts are kept only while this window stays open. Closing stops the local engine.',
    })
    closePrompt = false
    if (choice.response === 1) { closeApproved = true; app.quit() }
  })
  window.webContents.on('render-process-gone', async (_event, details) => {
    if (shuttingDown || details.reason === 'clean-exit') return
    const choice = await dialog.showMessageBox(window, { type: 'error', buttons: ['Reload workspace', 'Quit'], defaultId: 0, message: 'The workspace display stopped.', detail: 'Saved projects and conversations are intact. Reload the display to reconnect.' })
    if (choice.response === 0) window.webContents.reload()
    else app.quit()
  })
  window.webContents.on('will-navigate', (event, target) => {
    if (target !== window.webContents.getURL()) event.preventDefault()
  })
  window.webContents.session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
  window.once('ready-to-show', () => window.show())
  await window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  if (process.env.CIQ_SMOKE_SCREENSHOT) {
    const image = await window.webContents.capturePage()
    await fs.writeFile(process.env.CIQ_SMOKE_SCREENSHOT, image.toPNG())
  }
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus() } })
  app.whenReady().then(async () => {
    store = await new Store(userDirectory, safeStorage).load()
    store.runtime.version = app.getVersion()
    engine = new Engine(store, broadcast)
    syncUpdateRuntime()
    ipcMain.handle('ciq:action', async (event, command, payload) => {
      if (shuttingDown) throw new Error('CIQ is shutting down.')
      if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) throw new Error('Unauthorized sender.')
      try { return store.redact(await action(command, payload)) }
      catch (error) { throw new Error(store.redact(error.message || 'The action failed.')) }
    })
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Just Develop it', submenu: [{ role: 'hide' }, { role: 'quit' }] },
      { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
      { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] },
      { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'zoom' }] },
    ]))
    await createWindow()
    if (process.env.CIQ_TEST_USER_DATA && process.env.CIQ_SMOKE_REPORT) {
      await refreshModels()
      const report = await action('diagnostics')
      // A healthy engine alone does not establish that React rendered a workspace.
      // Fail packaged launch checks when the error boundary replaced the app.
      report.rendererReady = await window.webContents.executeJavaScript(`new Promise(resolve => {
        let attempts = 0
        const check = () => {
          if (document.querySelector('.recovery-screen')) return resolve(false)
          if (document.querySelector('.app') && !document.querySelector('.loading-state')) return resolve(true)
          if (++attempts >= 100) return resolve(false)
          setTimeout(check, 50)
        }
        check()
      })`)
      await fs.writeFile(process.env.CIQ_SMOKE_REPORT, JSON.stringify(report))
      app.quit(); return
    }
    const catchUp = async () => {
      if (shuttingDown) return
      const key = await store.getKey().catch(() => null)
      const needsModels = !store.state.models.length
      const due = shouldRefresh(store.state.lastRefresh, store.state.cadence)
      if ((needsModels || due) && key) {
        await refreshModels().catch(error => broadcast({ type: 'ciq.refresh.error', data: { message: error.message } }))
      }
    }
    const backgroundError = error => broadcast({ type: 'ciq.refresh.error', data: { message: error.message } })
    void catchUp().catch(backgroundError)
    refreshTimer = setInterval(() => { void catchUp().catch(backgroundError) }, 60_000)
    updateLaunchTimer = setTimeout(() => { void checkForUpdates().catch(backgroundError) }, 6000)
    updateTimer = setInterval(() => { void checkForUpdates().catch(backgroundError) }, 6 * 60 * 60 * 1000)
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) void createWindow() })
  }).catch(error => { dialog.showErrorBox('CIQ could not start', error.message); app.quit() })
  app.on('window-all-closed', () => { app.quit() })
  app.on('before-quit', event => {
    if (quitting) return
    event.preventDefault()
    // Ask about unfinished work before stopping owned processes.
    if (window && !window.isDestroyed() && !closeApproved) { window.close(); return }
    quitting = true; shuttingDown = true
    clearInterval(refreshTimer); clearInterval(updateTimer); clearTimeout(updateLaunchTimer)
    Promise.allSettled([engine?.stop(), store?.queue]).finally(() => app.quit())
  })
}
