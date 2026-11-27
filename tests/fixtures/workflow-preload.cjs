const { contextBridge } = require('electron')
const listeners = new Set()
const state = {
  projects: [
    { id: 'alpha', name: 'Alpha', directory: '/fixture/alpha', memory: '', memoryEnabled: true, opened: 2,
      sessions: [{ id: 'alpha-chat', title: 'Fix renderer crash', model: 'collectiviq/fixture', created: 1 }], activeSessionID: 'alpha-chat' },
    { id: 'beta', name: 'Beta', directory: '/fixture/beta', memory: '', memoryEnabled: true, opened: 1, sessions: [] },
  ], activeProjectID: 'alpha', connected: true, secureStorage: false,
  models: [{ id: 'fixture', providerID: 'collectiviq', provider: 'CollectivIQ', name: 'Fixture', tools: true, context: null }],
  selectedModel: 'collectiviq/fixture', cadence: 'manual', lastRefresh: 1, toolsConfirmed: false,
  mcps: [
    { name: 'fixture-docs', displayName: 'Project Docs', scope: 'personal', authentication: 'none', config: { type: 'remote', url: 'https://example.com/mcp', disabled: false, oauth: false } },
    { name: 'beta-docs', displayName: 'Beta private docs', scope: 'project', projectID: 'beta', authentication: 'oauth', config: { type: 'remote', url: 'https://example.org/mcp', disabled: true } },
  ],
  gateway: '', modelsAvailable: true, theme: 'black',
  updates: { currentVersion: '0.8.0-test', lastCheck: 1, intervalDays: 3.5, skippedVersion: '', autoDownload: false,
    downloading: false, progress: 0, ready: false, installing: false, error: '', downloaded: null, latest: null },
}
let reads = 0
let guarded = false
contextBridge.exposeInMainWorld('ciq', {
  async invoke(command, payload = {}) {
    if (command === 'state') return state
    if (command === 'workspace.guard') { guarded = payload.dirty === true; return }
    if (command === 'test.guard') return guarded
    if (command === 'settings.save') { if (payload.theme !== undefined && payload.theme !== 'black') throw new Error('Only black is supported.') }
    else if (command === 'project.select') state.activeProjectID = payload.projectID
    else if (command === 'project.pin') state.projects.find(project => project.id === payload.projectID).pinned = payload.pinned
    else if (command === 'session.select') state.projects.find(project => project.id === payload.projectID).activeSessionID = payload.sessionID
    else if (command === 'session.model') state.projects.find(project => project.id === payload.projectID).sessions.find(session => session.id === payload.sessionID).model = payload.model
    else if (command === 'session.messages') return { data: [], active: false, cursor: { next: null } }
    else if (['permission.list', 'form.list'].includes(command)) return { data: [] }
    else if (command === 'mcp.list') return { data: state.mcps.map(server => ({ name: server.name, status: { status: server.config.disabled ? 'disabled' : 'connected' } })) }
    else if (command === 'mcp.check') return { data: { name: payload.name, status: { status: 'connected' } } }
    else if (command === 'mcp.toggle') state.mcps.find(server => server.name === payload.name).config.disabled = !payload.enabled
    else if (command === 'shell.run') { reads = 0; return { data: { id: 'shell-fixture' } } }
    else if (command === 'shell.output') {
      reads++
      return { status: 'exited', exit: 0, data: { output: reads === 1 ? 'final output after process exit' : '', cursor: reads } }
    } else if (command === 'session.agent') return {}
    else if (command === 'session.prompt') {
      await new Promise(resolve => setTimeout(resolve, 400))
      for (const listener of listeners) listener({ type: 'session.execution.succeeded', data: { sessionID: payload.sessionID } })
      return {}
    } else throw new Error(`Unsupported workflow-test command: ${command}`)
    for (const listener of listeners) listener({ type: 'ciq.state', data: state })
    return state
  },
  onEvent(callback) { listeners.add(callback); return () => listeners.delete(callback) },
})
