import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowDown, ArrowRight, ArrowUp, ArrowClockwise, ArrowSquareOut, Archive, Brain, CaretDown, CaretRight,
  ChatCircle, Check, CheckCircle, Circle, Code, Command, Cube, DownloadSimple, Folder, FolderOpen, FolderPlus,
  GearSix, GitBranch, Key, Lightning, MagnifyingGlass, PencilSimple, PlugsConnected, Plus, ShieldCheck,
  SidebarSimple, Sparkle, Square, TerminalWindow, Trash, WarningCircle, X, PushPin,
} from '@phosphor-icons/react'
import { bridge, isDesktop } from './bridge'
import { AgentQuestion, Mark, MessageView, Modal } from './components'
import { ImportDialog } from './ImportDialog'
import { coalescedRefresh } from './refresh'
import { Diagnostics } from './Diagnostics'
import { McpDialog } from './McpDialog'
import { McpConnections } from './McpConnections'
import { WorkspaceSwitcher } from './WorkspaceSwitcher'
import { draftKey, sortedProjects } from './workspace'
import { errorMessage } from './errors'
import { KeyOnboarding } from './KeyOnboarding'
import { Story } from './Story'
import { CommandPalette, DeveloperTools, TerminalOutput, type ToolTab } from './DeveloperTools'
import type { AgentForm, Mcp, McpStatus, Message, Model, Permission, Workspace } from './types'

type Page = 'chat' | 'connections' | 'memory' | 'models' | 'settings'
const emptyUpdate = {
  currentVersion: '0.9.0', lastCheck: 0, intervalDays: 3.5, skippedVersion: '', autoDownload: true,
  downloading: false, progress: 0, ready: false, installing: false, error: '', downloaded: null, latest: null,
}
const empty: Workspace = {
  projects: [], connected: false, secureStorage: false, models: [], selectedModel: '', cadence: 'daily',
  lastRefresh: 0, toolsConfirmed: false, mcps: [], gateway: '',
  modelsAvailable: false, theme: 'black', updates: emptyUpdate,
}
const titles: Record<Page, string> = { chat: 'Workspace', connections: 'MCP connections', memory: 'Project memory', models: 'CollectivIQ models', settings: 'Settings' }
const modelKey = (model: Model) => `${model.providerID}/${model.id}`
const findModel = (models: Model[], key: string) => models.find(model => modelKey(model) === key) || (!key.includes('/') ? models.find(model => model.id === key) : undefined)


function niceError(error: unknown) {
  const message = errorMessage(error).replace(/^Error invoking remote method '[^']+': Error: /, '')
  if (/free usage limit|FreeUsageLimitError/i.test(message)) {
    return 'Your CollectivIQ usage limit was reached. Check your account quota or try again later.'
  }
  if (/spend_limit/i.test(message)) return 'Your CollectivIQ spending limit was reached. Check your account quota before continuing.'
  return message
}
function relativeDate(time: number) {
  const days = Math.floor((Date.now() - time) / 86_400_000)
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : new Date(time).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
function Button({ children, onClick, primary, disabled = false, className = '', type = 'button' }: { children: ReactNode; onClick?: () => void; primary?: boolean; disabled?: boolean; className?: string; type?: 'button' | 'submit' }) {
  return <button type={type} onClick={onClick} disabled={disabled} className={`button ${primary ? 'primary' : ''} ${className}`}>{children}</button>
}

export default function App() {
  const [state, setState] = useState<Workspace>(empty)
  const [ready, setReady] = useState(false)
  const [page, setPage] = useState<Page>('chat')
  const [onboarding, setOnboarding] = useState(false)
  const [mcpModal, setMcpModal] = useState(false)
  const [mcpInitialTab, setMcpInitialTab] = useState<'remote' | 'catalog'>('remote')
  const [editingMcp, setEditingMcp] = useState<Mcp | undefined>()
  const [projectsOnly, setProjectsOnly] = useState(false)
  const [searchModal, setSearchModal] = useState(false)
  const [rename, setRename] = useState(false)
  const [renameTitle, setRenameTitle] = useState('')
  const [sidebar, setSidebar] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pendingCount, setPendingCount] = useState(0)
  const pending = pendingCount > 0
  const [messages, setMessages] = useState<Message[]>([])
  const [olderCursor, setOlderCursor] = useState<string | null>(null)
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [forms, setForms] = useState<AgentForm[]>([])
  const [busy, setBusy] = useState<Record<string, boolean>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const sending = useRef(false)
  const [agent, setAgent] = useState<'build' | 'plan'>('build')
  const [modelSearch, setModelSearch] = useState('')
  const [memory, setMemory] = useState('')
  const [memoryEnabled, setMemoryEnabled] = useState(true)
  const [mcpStatuses, setMcpStatuses] = useState<McpStatus[]>([])
  const [terminal, setTerminal] = useState(false)
  const [terminalCommand, setTerminalCommand] = useState('')
  const [terminalOutput, setTerminalOutput] = useState('')
  const [terminalRun, setTerminalRun] = useState<{ id: string; projectID: string; projectName: string } | null>(null)
  const [toolTab, setToolTab] = useState<ToolTab | null>(null)
  const [palette, setPalette] = useState(false), [focusMode, setFocusMode] = useState(false)
  const [storyOpen, setStoryOpen] = useState(false)
  const [commandHistory, setCommandHistory] = useState<Record<string, string[]>>({})
  const [historyOpen, setHistoryOpen] = useState(false), [historyQuery, setHistoryQuery] = useState('')
  const [oauth, setOauth] = useState<{ integrationID: string; attemptID: string; url: string; instructions: string; mode: string; paste?: boolean; projectID: string } | null>(null)
  const [oauthCode, setOauthCode] = useState('')
  const [mcpRevision, setMcpRevision] = useState(0)
  const [importModal, setImportModal] = useState(false)
  const [modelPicker, setModelPicker] = useState(false)
  const [projectFilter, setProjectFilter] = useState('')
  const promptRef = useRef<HTMLTextAreaElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  const pagedHistory = useRef(false)
  const project = state.projects.find(p => p.id === state.activeProjectID && !p.closed)
  const session = project?.sessions.find(s => s.id === project.activeSessionID && !s.archived)
  const composerKey = draftKey(project?.id, session?.id)
  const prompt = drafts[composerKey] || ''
  const setPrompt = (value: string) => setDrafts(previous => ({ ...previous, [composerKey]: value }))
  const projects = sortedProjects(state.projects).filter(item => `${item.name} ${item.directory}`.toLowerCase().includes(projectFilter.toLowerCase()))
  const modifier = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'
  const activeRef = useRef({ projectID: project?.id, sessionID: session?.id })
  activeRef.current = { projectID: project?.id, sessionID: session?.id }
  const currentModel = session?.model || state.selectedModel
  const model = findModel(state.models, currentModel)
  const canChat = state.modelsAvailable && state.models.length > 0
  const hasProvider = state.connected
  const visibleModels = state.models.filter(m => `${m.id} ${m.name} ${m.provider}`.toLowerCase().includes(modelSearch.toLowerCase()))
  const isBusy = Boolean(session && busy[session.id])
  const hasDrafts = Object.values(drafts).some(value => value.trim())
  useEffect(() => {
    if (isDesktop) void bridge.invoke('workspace.guard', { dirty: hasDrafts || Boolean(terminalRun) || Object.values(busy).some(Boolean) }).catch(e => setError(niceError(e)))
  }, [hasDrafts, terminalRun, busy])

  const run = useCallback(async (task: () => Promise<any>) => {
    setError(''); setPendingCount(value => value + 1)
    try { return await task() }
    catch (e) { setError(niceError(e)); return undefined }
    finally { setPendingCount(value => value - 1) }
  }, [])
  const callState = useCallback(async (command: string, payload: Record<string, unknown> = {}) => {
    const next = await bridge.invoke(command, payload)
    if (next?.projects) setState(next)
    return next
  }, [])
  const historySession = useRef<string | undefined>(undefined)
  const refreshConversation = useMemo(() => coalescedRefresh(async () => {
    const selected = { ...activeRef.current }
    if (!selected.sessionID) return
    const [result, perms, questions] = await Promise.all([
      bridge.invoke('session.messages', selected),
      bridge.invoke('permission.list', selected), bridge.invoke('form.list', selected),
    ])
    if (activeRef.current.sessionID !== selected.sessionID) return
    const retainHistory = historySession.current === selected.sessionID
    historySession.current = selected.sessionID
    setMessages(previous => {
      const incoming: Message[] = [...(result.data || [])].reverse()
      if (!retainHistory) return incoming
      const ids = new Set(incoming.map(message => message.id))
      return [...previous.filter(message => !ids.has(message.id) && (!incoming.length || (message.time?.created || 0) < (incoming[0].time?.created || 0))), ...incoming]
    })
    setBusy(value => ({ ...value, [selected.sessionID!]: result.active === true }))
    if (!pagedHistory.current) setOlderCursor(result.cursor?.next || null)
    if (activeRef.current.sessionID !== selected.sessionID) return
    setPermissions(perms.data || [])
    setForms(questions.data || [])
  }), [])

  useEffect(() => {
    void bridge.invoke('state').then(next => { setState(next); setReady(true) }).catch(e => { setError(niceError(e)); setReady(true) })
  }, [])
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = bridge.onEvent(event => {
      if (event.type === 'ciq.state') { setState(event.data as Workspace); return }
      if (event.type === 'ciq.update') { setState(value => ({ ...value, updates: event.data as Workspace['updates'] })); return }
      if (event.type === 'ciq.update.progress') { setState(value => ({ ...value, updates: { ...value.updates, downloading: true, progress: event.data.progress as number } })); return }
      if (event.type === 'ciq.engine.restarted') { setBusy({}); setTerminalRun(null); void refreshConversation().catch(e => setError(niceError(e))); return }
      if (['ciq.engine.error', 'ciq.refresh.error'].includes(event.type)) { setError(niceError(event.data.message)); if (event.type === 'ciq.engine.error') setBusy({}); return }
      if (event.type === 'session.execution.started') setBusy(b => ({ ...b, [event.data.sessionID]: true }))
      if (['session.execution.succeeded', 'session.execution.failed', 'session.execution.interrupted', 'session.idle'].includes(event.type)) setBusy(b => ({ ...b, [event.data.sessionID]: false }))
      if (event.type === 'session.status') setBusy(b => ({ ...b, [event.data.sessionID]: event.data.status?.type !== 'idle' }))
      if (event.type === 'session.execution.failed' && event.data.sessionID === activeRef.current.sessionID) setError(niceError(event.data.error || 'The model request failed.'))
      if (event.data.sessionID === activeRef.current.sessionID || ['server.connected', 'mcp.status.changed'].includes(event.type)) {
        if (!timer) timer = setTimeout(() => { timer = undefined; void refreshConversation().catch(e => setError(niceError(e))) }, 250)
      }
    })
    return () => { unsubscribe(); clearTimeout(timer) }
  }, [refreshConversation])
  useEffect(() => {
    setMessages([]); setPermissions([]); setForms([]); setOlderCursor(null)
    pagedHistory.current = false
    pinned.current = true
    void refreshConversation().catch(e => setError(niceError(e)))
  }, [session?.id, refreshConversation])
  useEffect(() => {
    if (!session || !isBusy) return
    // Recover missed stream notifications without polling idle conversations.
    const timer = setInterval(() => { void refreshConversation().catch(e => setError(niceError(e))) }, 4000)
    return () => clearInterval(timer)
  }, [session?.id, isBusy, refreshConversation])
  useEffect(() => {
    setMemory(project?.memory || ''); setMemoryEnabled(project?.memoryEnabled ?? true)
  }, [project?.id, project?.memory, project?.memoryEnabled])
  useEffect(() => {
    if (pinned.current) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'instant' })
  }, [messages, permissions, forms])
  useEffect(() => {
    setMcpStatuses([])
    if (page !== 'connections' || !project || !isDesktop || mcpModal || pending) return
    let disposed = false, loading = false
    const load = async () => {
      if (loading) return
      loading = true
      try { const result = await bridge.invoke('mcp.list', { projectID: project.id }); if (!disposed) setMcpStatuses(result.data || []) }
      catch (e) { if (!disposed) setError(niceError(e)) }
      finally { loading = false }
    }
    void load()
    const timer = setInterval(() => { void load() }, 4000)
    return () => { disposed = true; clearInterval(timer) }
  }, [page, project?.id, state.mcps, mcpRevision, mcpModal, pending])
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setProjectsOnly(false); setSearchModal(value => !value) }
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 'p') { event.preventDefault(); setProjectsOnly(true); setSearchModal(value => !value) }
      if ((event.metaKey || event.ctrlKey) && event.key === '`') { event.preventDefault(); setTerminal(value => !value) }
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'o') { event.preventDefault(); void run(() => callState('project.open')) }
      if ((event.metaKey || event.ctrlKey) && event.key === ',') { event.preventDefault(); setPage('settings') }
      if ((event.metaKey || event.ctrlKey) && event.key === '\\') { event.preventDefault(); setSidebar(value => !value) }
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'p') { event.preventDefault(); setSearchModal(false); setPalette(value => !value) }
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'f') { event.preventDefault(); setFocusMode(value => !value) }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [run, callState])
  useEffect(() => {
    if (!oauth) return
    let disposed = false, loading = false
    const timer = setInterval(() => {
      if (loading) return
      loading = true
      void bridge.invoke('mcp.authStatus', oauth).then(result => {
        if (disposed) return
        if (result.data?.status === 'complete') { setOauth(null); setOauthCode(''); setNotice('MCP sign-in completed. Checking connection…'); setMcpRevision(value => value + 1); setPage('connections') }
        else if (['failed', 'expired'].includes(result.data?.status)) { setError(result.data.message || 'The sign-in attempt expired. Start sign-in again.'); setOauth(null) }
      }).catch(e => { if (!disposed) { setError(niceError(e)); setOauth(null) } }).finally(() => { loading = false })
    }, 1800)
    return () => { disposed = true; clearInterval(timer) }
  }, [oauth])
  useEffect(() => {
    if (!terminalRun) return
    let cursor = 0, loading = false, disposed = false
    const load = async () => {
      if (loading) return; loading = true
      try {
        const result = await bridge.invoke('shell.output', { projectID: terminalRun.projectID, shellID: terminalRun.id, cursor })
        cursor = result.data.cursor
        if (!disposed && result.data.output) setTerminalOutput(value => (value + result.data.output).slice(-200_000))
        if (!disposed && result.status && result.status !== 'running' && !result.data.output) {
          setTerminalOutput(value => `${value}\n[${terminalRun.projectName} · ${result.status}${typeof result.exit === 'number' ? ` · exit ${result.exit}` : ''}]\n`.slice(-200_000))
          setTerminalRun(null)
        }
      } catch (e) { if (!disposed) { setError(niceError(e)); setTerminalRun(null) } }
      finally { loading = false }
    }
    void load()
    const timer = setInterval(() => { void load() }, 600)
    return () => { disposed = true; clearInterval(timer) }
  }, [terminalRun])

  const openProject = () => void run(() => callState('project.open'))
  const createSession = async () => {
    if (!canChat) { if (hasProvider) setPage('models'); else setOnboarding(true); return }
    if (!project) { openProject(); return }
    await run(async () => { await callState('session.create', { projectID: project.id }); setPage('chat'); promptRef.current?.focus() })
  }
  const send = async (event?: FormEvent) => {
    event?.preventDefault()
    if (!prompt.trim() || pending || isBusy || sending.current) return
    if (!canChat) { if (hasProvider) setPage('models'); else setOnboarding(true); return }
    if (session && !model) { setModelPicker(true); return }
    if (!project) { openProject(); return }
    const message = prompt
    let sentKey = composerKey
    sending.current = true
    await run(async () => {
      let id = session?.id
      if (!id) {
        const next = await callState('session.create', { projectID: project.id })
        id = next.projects.find((p: { id: string }) => p.id === project.id).activeSessionID
        sentKey = draftKey(project.id, id)
        setDrafts(previous => { const next = { ...previous }; delete next[composerKey]; next[sentKey] = message; return next })
        if (activeRef.current.projectID === project.id) activeRef.current = { projectID: project.id, sessionID: id }
      }
      await bridge.invoke('session.agent', { projectID: project.id, sessionID: id, agent })
      setBusy(value => ({ ...value, [id!]: true }))
      try { await bridge.invoke('session.prompt', { projectID: project.id, sessionID: id, text: message }) }
      catch (error) { setBusy(value => ({ ...value, [id!]: false })); throw error }
      setDrafts(previous => { if (previous[sentKey] !== message) return previous; const next = { ...previous }; delete next[sentKey]; return next })
      pinned.current = true
      await refreshConversation()
    })
    sending.current = false
  }
  const selectModel = async (id: string) => {
    await run(async () => {
      await (session ? callState('session.model', { projectID: project?.id, sessionID: session.id, model: id }) : callState('settings.save', { selectedModel: id }))
      setModelPicker(false)
      setNotice(session ? 'Model updated for this conversation.' : 'Default model selected for new conversations.')
    })
  }
  const checkUpdates = () => void run(async () => { await bridge.invoke('updates.check'); setNotice('Update check complete.') })
  const downloadUpdate = () => void run(() => bridge.invoke('updates.download'))
  const installUpdate = () => void run(() => bridge.invoke('updates.install'))
  const choosePage = (next: Page) => { setPage(next); setError(''); if (window.innerWidth < 900) setSidebar(false) }
  const promptStarter = (text: string) => { setPrompt(text); setPage('chat'); promptRef.current?.focus() }
  const switchProject = async (projectID: string, sessionID?: string) => {
    await run(async () => {
      await callState('project.select', { projectID })
      if (sessionID) await callState('session.select', { projectID, sessionID })
      setPage('chat'); setSearchModal(false)
      if (window.innerWidth < 900) setSidebar(false)
    })
  }
  const openSwitcher = (onlyProjects = false) => { setProjectsOnly(onlyProjects); setSearchModal(true) }
  const addMcp = (catalog = false) => { setEditingMcp(undefined); setMcpInitialTab(catalog ? 'catalog' : 'remote'); setMcpModal(true) }
  const authenticateMcp = (status: McpStatus) => void run(async () => {
    if (!project || !status.integrationID) return
    const result = await bridge.invoke('mcp.auth', { projectID: project.id, integrationID: status.integrationID })
    setOauthCode('')
    setOauth({ ...result.data, integrationID: status.integrationID, projectID: project.id })
  })
  const chooseModel = () => { setModelSearch(''); if (canChat) setModelPicker(true); else if (hasProvider) setPage('models'); else setOnboarding(true) }

  const openTools = (tab: ToolTab) => { if (!project) { setNotice('Choose a project before opening developer tools.'); return }; setToolTab(tab) }
  const exportConversation = () => void run(async () => { const result = await bridge.invoke('session.export', { projectID: project?.id, sessionID: session?.id }); if (result.exported) setNotice('Conversation exported as Markdown. Tool results and private reasoning were omitted.') })
  const useCommand = (text: string) => { if (terminalCommand.trim() && terminalCommand !== text && !window.confirm('Replace the command currently typed in the terminal?')) return; setTerminalCommand(text); setTerminal(true); setToolTab(null); setHistoryOpen(false); setNotice('Command ready to review. Press Run when you are ready.') }
  const paletteActions = [
    { title: 'Open project folder', hint: 'Choose a local workspace', run: openProject },
    { title: 'Switch project', hint: `${modifier} P`, run: () => openSwitcher(true) },
    { title: 'New conversation', hint: 'Start with your selected CollectivIQ model', run: () => void createSession() },
    ...(['files', 'search', 'git', 'recipes', 'prompts'] as const).map(tab => ({ title: ({ files: 'Browse project files', search: 'Search project text', git: 'Inspect Git changes', recipes: 'Saved command recipes', prompts: 'Prompt library' })[tab], hint: project?.name || 'Choose a project first', run: () => openTools(tab), disabled: !project })),
    { title: 'Command history', hint: 'Session-only, per-project history', run: () => setHistoryOpen(true), disabled: !project },
    { title: 'Export conversation', hint: 'Save Markdown · full conversation', run: exportConversation, disabled: !session },
    { title: 'Toggle command terminal', hint: `${modifier} backtick`, run: () => setTerminal(value => !value) },
    { title: focusMode ? 'Exit focus mode' : 'Enter focus mode', hint: `${modifier} Shift F`, run: () => setFocusMode(value => !value) },
    { title: 'MCP connections', hint: 'Connect your tools', run: () => choosePage('connections') },
    { title: 'Settings', hint: `${modifier} ,`, run: () => choosePage('settings') },
    { title: 'The story behind it', hint: 'Why Stefano Roman Gunness built Just Develop It', run: () => setStoryOpen(true) },
  ]
  return <div className={`app ${!sidebar || focusMode ? 'sidebar-hidden' : ''} ${focusMode ? 'focus-mode' : ''} ${isDesktop && modifier === '⌘' ? 'native-mac' : ''}`}>
    <aside className="sidebar" aria-label="Workspace navigation">
      <div className="window-drag"><span className="app-channel">JUST DEVELOP IT</span><button className="icon-button" aria-label="Collapse sidebar" onClick={() => setSidebar(false)}><SidebarSimple size={17} /></button></div>
      <div className="brand-row"><img className="app-icon" src="./brand/just-develop-it.png" alt="" /><div><strong>Just Develop it</strong><span>Powered by CollectivIQ</span></div></div>
      <div className="sidebar-actions"><button className="new-conversation" onClick={() => void createSession()} disabled={pending}><Plus size={18} /><span>New conversation</span><span className="shortcut">+</span></button>
        <button className="search-button" onClick={() => openSwitcher()}><MagnifyingGlass size={17} /><span>Search workspace</span><kbd>{modifier} K</kbd></button></div>
      <nav className="main-nav">
        <button className={page === 'chat' ? 'active' : ''} onClick={() => choosePage('chat')}><ChatCircle size={19} />Workspace</button>
        <button className={page === 'connections' ? 'active' : ''} onClick={() => choosePage('connections')}><PlugsConnected size={19} />MCP connections<span className="nav-count">{state.mcps.length}</span></button>
        <button className={page === 'memory' ? 'active' : ''} onClick={() => choosePage('memory')}><Brain size={19} />Project memory</button>
        <button className={page === 'models' ? 'active' : ''} onClick={() => choosePage('models')}><Key size={19} />CollectivIQ models{Boolean(state.newModels?.length) && <span className="new-dot" />}</button>
      </nav>
      <div className="developer-shortcuts"><button onClick={() => setPalette(true)}><Command size={16} />Command palette<kbd>{modifier} ⇧ P</kbd></button><div><button disabled={!project} onClick={() => openTools('files')}><Folder size={15} />Files</button><button disabled={!project} onClick={() => openTools('git')}><GitBranch size={15} />Git</button><button disabled={!project} onClick={() => openTools('recipes')}><TerminalWindow size={15} />Commands</button></div></div>
      <div className="sidebar-projects"><div className="section-label"><span>PROJECTS</span><button className="icon-button" aria-label="Open project folder" onClick={openProject}><Plus size={15} /></button></div>
        <label className="project-filter"><MagnifyingGlass size={14} /><input aria-label="Filter projects" placeholder="Filter projects…" value={projectFilter} onChange={event => setProjectFilter(event.target.value)} /></label>
        <button className="import-projects-button" onClick={() => setImportModal(true)}><FolderPlus size={17} />Import projects</button>
        {state.projects.filter(p => !p.closed).length === 0 ? <button className="open-project-blank" onClick={openProject}><FolderPlus size={21} /><span>Open your first project<small>A folder. A fresh workspace.</small></span><Plus size={15} /></button>
        : projects.map(p => <div className={`project-tree ${project?.id === p.id ? 'selected' : ''}`} key={p.id}>
          <div className="project-row"><button className="project-select" title={p.directory} aria-current={project?.id === p.id ? 'true' : undefined} onClick={() => void switchProject(p.id)}>{project?.id === p.id ? <CaretDown size={13} /> : <CaretRight size={13} />}<Folder size={17} /><span>{p.name}</span></button><button className={`icon-button project-pin ${p.pinned ? 'pinned' : ''}`} aria-label={`${p.pinned ? 'Unpin' : 'Pin'} ${p.name}`} aria-pressed={Boolean(p.pinned)} onClick={() => void run(() => callState('project.pin', { projectID: p.id, pinned: !p.pinned }))}><PushPin size={13} weight={p.pinned ? 'fill' : 'regular'} /></button><button className="icon-button project-close" aria-label={`Close ${p.name}`} onClick={() => void run(() => callState('project.close', { projectID: p.id }))}><X size={13} /></button></div>
          {project?.id === p.id && <div className="session-tree">{p.sessions.filter(s => !s.archived).map(s => <button className={session?.id === s.id ? 'active' : ''} key={s.id} onClick={() => void run(async () => { await callState('session.select', { projectID: p.id, sessionID: s.id }); setPage('chat') })}><span className={`session-dot ${busy[s.id] ? 'good' : ''}`} /><span>{s.title}</span></button>)}<button className="tree-new" onClick={() => void createSession()}><Plus size={13} />New conversation</button></div>}
        </div>)}
        {projectFilter && !projects.length && <p className="project-no-match">No matching projects.</p>}
      </div>
      <div className="sidebar-bottom">
        <div className={`gateway-card ${hasProvider ? 'connected' : ''}`}><div className="gateway-card-top"><span className={`status-dot ${canChat ? 'good' : ''}`} /><span>{state.connected ? 'CollectivIQ connected' : 'Connect CollectivIQ'}</span><Key size={15} /></div><p>{hasProvider ? `${state.models.length} models · ${state.credentialStatus === 'saved' ? 'key saved securely' : 'session-only key'}` : 'One API key. Your account’s models.'}</p><button onClick={() => hasProvider ? choosePage('models') : setOnboarding(true)}>{hasProvider ? 'Manage connection' : 'Add CollectivIQ API key'}<ArrowRight size={15} /></button></div>
        <button className={`settings-link ${page === 'settings' ? 'active' : ''}`} onClick={() => choosePage('settings')}><GearSix size={19} /><span>Settings</span><kbd>{modifier} ,</kbd></button>
        <button className="story-link" onClick={() => setStoryOpen(true)}>The story behind it<ArrowRight size={14} aria-hidden="true" /></button>
        <div className="sidebar-signoff"><Mark /><span>FREE TO USE</span><span>{state.updates.currentVersion}</span></div>
      </div>
    </aside>
    {sidebar && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setSidebar(false)} />}
    <main className="main">
      <header className="topbar"><div className="breadcrumb">{!sidebar && !focusMode && <button className="icon-button" aria-label="Open sidebar" onClick={() => setSidebar(true)}><SidebarSimple size={20} /></button>}<button className="header-model" onClick={chooseModel}><Mark /><span>{model?.name || 'CollectivIQ'}</span><CaretDown size={12} /></button><span className="breadcrumb-slash">/</span><strong>{page === 'chat' && session ? session.title : titles[page]}</strong></div><div className="topbar-actions">{!isDesktop && <span className="preview-label">UI preview · desktop features unavailable</span>}<button className="icon-button" aria-label="Command palette" title="Command palette" onClick={() => setPalette(true)}><Command size={18} /></button><button className="focus-button" aria-pressed={focusMode} onClick={() => setFocusMode(value => !value)}>{focusMode ? 'Exit focus' : 'Focus'}</button><button className="icon-button" title="Search workspace" aria-label="Search workspace" onClick={() => openSwitcher()}><MagnifyingGlass size={18} /></button><button className={`icon-button ${terminal ? 'selected-icon' : ''}`} aria-label="Toggle command terminal" title="Command terminal" onClick={() => setTerminal(value => !value)}><TerminalWindow size={19} /></button></div></header>
      {error && <div className="alert error" role="alert"><span>{error}</span><button className="icon-button" aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button></div>}
      {state.credentialError && <div className="alert error" role="status"><span>{state.credentialError} Your projects and conversation history are unchanged.</span><button className="text-button" onClick={() => setOnboarding(true)}>Reconnect key</button></div>}
      {notice && <div className="alert notice" role="status"><CheckCircle size={18} /><span>{notice}</span><button className="icon-button" aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={16} /></button></div>}
      {state.updates?.latest && state.updates.latest.version !== state.updates.skippedVersion && !state.updates.installing && <div className="update-banner" role="status"><DownloadSimple size={19} /><div><strong>Just Develop it {state.updates.latest.version}</strong><span>{state.updates.ready ? 'Downloaded and checksum-verified. Restart to finish.' : state.updates.downloading ? `Downloading update… ${Math.round(state.updates.progress * 100)}%` : 'A newer version is ready to download.'}</span></div>{state.updates.ready ? <Button primary onClick={installUpdate}>Restart &amp; install</Button> : state.updates.downloading ? <span className="update-progress">{Math.round(state.updates.progress * 100)}%</span> : <Button onClick={downloadUpdate}>Download update</Button>}<button className="text-button" onClick={() => void run(() => bridge.invoke('updates.skip', { version: state.updates.latest!.version }))}>Skip</button><button className="icon-button" aria-label="Open release notes" onClick={() => void bridge.invoke('external.open', { url: state.updates.latest!.page || 'https://github.com/stefanoromang/collectiviq-just-develop-it/releases' })}><ArrowSquareOut size={15} /></button></div>}
      <div className="workspace-context"><button className="project-switch" aria-label="Switch project" title={`${modifier} P · switch project`} onClick={() => openSwitcher(true)}><FolderOpen size={17} /><span>{project?.name || 'Select a project'}</span><CaretDown size={13} /><kbd>{modifier} P</kbd></button>{project && <><code title={project.directory}>{project.directory}</code><button className="icon-button" aria-label="Show project in file manager" onClick={() => void run(() => bridge.invoke('project.reveal', { projectID: project.id }))}><ArrowSquareOut size={16} /></button></>}<span className="workspace-privacy"><ShieldCheck size={13} />User-level workspace</span></div>
      {!ready ? <div className="loading-state"><Mark /><p>Opening your workspace…</p></div> : page === 'chat' ? <>
        <div className={`chat-stage ${!messages.length ? 'empty-chat' : ''}`}>
        <div className="conversation-scroll" ref={scrollRef} onScroll={() => { const element = scrollRef.current; if (element) pinned.current = element.scrollHeight - element.scrollTop - element.clientHeight < 120 }}>
          {!messages.length ? <div className="welcome"><div className="welcome-logo"><img className="developer-logo" src="./brand/just-develop-it.png" alt="Just Develop it" /></div><h1>{hasProvider && project ? 'What would you like to build?' : 'Your next idea starts here.'}</h1><p className="welcome-description">{hasProvider ? project ? `Your workspace is ${project.name}. Let’s make something useful.` : 'Choose a project folder. Your CollectivIQ models are ready.' : 'Your code and conversations, with intelligence from CollectivIQ.'}</p>
            <div className="welcome-actions">{!hasProvider && <Button primary onClick={() => setOnboarding(true)}><Key size={15} />Connect CollectivIQ<ArrowRight size={15} /></Button>}{!project && <Button primary={hasProvider} onClick={openProject}><FolderOpen size={15} />Open a project</Button>}</div>
          </div> : <div className="message-list">{olderCursor && <button className="load-older" disabled={pending} onClick={() => void run(async () => { const selected = { ...activeRef.current }; const result = await bridge.invoke('session.messages', { ...selected, cursor: olderCursor }); if (activeRef.current.sessionID !== selected.sessionID) return; pinned.current = false; pagedHistory.current = true; setMessages(value => { const ids = new Set(value.map(message => message.id)); return [...result.data.reverse().filter((message: Message) => !ids.has(message.id)), ...value] }); setOlderCursor(result.cursor?.next || null) })}>Load earlier messages</button>}
            <div className="conversation-title"><span>{session?.created ? relativeDate(session.created) : 'Conversation'}</span><div><button className="icon-button" aria-label="Export conversation as Markdown" disabled={pending} onClick={exportConversation}><DownloadSimple size={16} /></button><button className="icon-button" aria-label="Rename conversation" onClick={() => { setRenameTitle(session?.title || ''); setRename(true) }}><PencilSimple size={16} /></button><button className="icon-button" aria-label="Archive conversation" onClick={() => void run(() => callState('session.archive', { projectID: project?.id, sessionID: session?.id }))}><Archive size={16} /></button></div></div>
            {messages.filter(m => ['user', 'assistant', 'synthetic', 'compaction'].includes(m.type)).map(message => message.type === 'synthetic' || message.type === 'compaction' ? <div className="timeline-note" key={message.id}>{message.type === 'compaction' ? 'Conversation context compacted' : 'Project context added'}</div> : <MessageView message={message} key={message.id} />)}
            {isBusy && <div className="working-status" role="status"><Lightning size={16} />CIQ is working<span /> <button onClick={() => void run(() => bridge.invoke('session.interrupt', { projectID: project?.id, sessionID: session?.id }))}>Stop</button></div>}
            {permissions.map(permission => <div key={permission.id} className="permission-card"><div><ShieldCheck size={23} /><div><h3>Permission needed</h3><p>{permission.message || `Allow ${permission.action}?`}</p></div></div><pre>{permission.resources.join('\n')}</pre><div className="button-row"><Button disabled={pending} onClick={() => void run(async () => { await bridge.invoke('permission.reply', { projectID: project?.id, sessionID: session?.id, requestID: permission.id, decision: 'reject' }); await refreshConversation() })}>Reject</Button><Button primary disabled={pending} onClick={() => void run(async () => { await bridge.invoke('permission.reply', { projectID: project?.id, sessionID: session?.id, requestID: permission.id, decision: 'once' }); await refreshConversation() })}><Check size={15} />Allow once</Button></div></div>)}
            {forms.map(form => <AgentQuestion key={form.id} form={form} answer={answer => void run(async () => { await bridge.invoke('form.reply', { projectID: project?.id, sessionID: session?.id, formID: form.id, answer }); await refreshConversation() })} cancel={() => void run(async () => { await bridge.invoke('form.cancel', { projectID: project?.id, sessionID: session?.id, formID: form.id }); await refreshConversation() })} />)}
          </div>}
        </div>
        <div className="composer-area">
          {session && !model && <div className="model-reconnect" role="status"><WarningCircle size={17} /><span>This conversation’s model is unavailable. History is preserved; choose a CollectivIQ model to continue.</span><button onClick={chooseModel}>Choose model</button></div>}
          <form className="composer" onSubmit={send}><textarea ref={promptRef} aria-label="Message CIQ" placeholder={!hasProvider ? 'Connect an API key to start. Your draft can wait here.' : project ? `What would you like to build in ${project.name}?` : 'Open a project folder to start building…'} value={prompt} rows={2} onChange={event => setPrompt(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send() } }} /><div className="composer-toolbar"><div className="composer-options"><label className="mode-select"><Code size={16} /><select aria-label="Agent mode" value={agent} disabled={isBusy || pending} onChange={event => setAgent(event.target.value as 'plan' | 'build')}><option value="build">Build</option><option value="plan">Plan</option></select></label><span className="toolbar-divider" /><button type="button" className="model-button" aria-label="Choose model" onClick={chooseModel}><span className="model-symbol"><Cube size={14} /></span><span>{model?.name || 'Choose a model'}</span><CaretDown size={12} /></button></div><div className="composer-send"><span className="enter-hint">↵ to send</span>{isBusy ? <button type="button" className="send-button stop" aria-label="Stop generation" onClick={() => void run(() => bridge.invoke('session.interrupt', { projectID: project?.id, sessionID: session?.id }))}><Square size={16} weight="fill" /></button> : <button className="send-button" type="submit" aria-label="Send message" disabled={!prompt.trim() || pending}><ArrowUp size={21} weight="bold" /></button>}</div></div></form><div className="composer-footnote"><span><ShieldCheck size={12} />{project?.memoryEnabled && project.memory ? 'Project notes included' : 'Tools ask for your permission'}</span><span>Shift + Enter for a new line</span></div></div>
        {!messages.length && <div className="prompt-suggestions"><button onClick={() => promptStarter('Explore this codebase. Explain the architecture and how to run it. Do not change files.')}><Code size={15} />Explore this project</button><button onClick={() => promptStarter('Help me plan a new feature for this project. Ask what I want to build before changing files.')}><Sparkle size={15} />Plan something new</button><button onClick={() => promptStarter('Review the current project changes for bugs, security issues and missing tests. Explain findings before editing.')}><GitBranch size={15} />Review changes</button></div>}
        </div>
      </> : <div className="page-scroll"><div className="settings-page"><div className="page-heading"><div className="eyebrow">YOUR WORKSPACE</div><h1>{titles[page]}</h1><p>{page === 'connections' ? 'Connect the tools you need. Stay in control of what runs.' : page === 'memory' ? 'Project notes you can read, edit and choose to share.' : page === 'models' ? 'One CollectivIQ key. The models your account can access.' : 'Make this space feel like yours.'}</p></div>
        {page === 'connections' && <McpConnections servers={state.mcps} statuses={mcpStatuses} projects={state.projects} project={project} pending={pending} add={addMcp} chooseProject={() => openSwitcher(true)} edit={server => { setEditingMcp(server); setMcpModal(true) }} connect={(server, enabled) => void run(async () => {
          await callState('mcp.toggle', { projectID: project?.id, name: server.name, enabled })
          if (enabled && project) {
            const result = await bridge.invoke('mcp.list', { projectID: project.id })
            setMcpStatuses(result.data || [])
            const current: McpStatus | undefined = result.data?.find((item: McpStatus) => item.name === server.name)
            setNotice(current?.status.status === 'connected' ? `${server.displayName || server.name} connected.` : current?.status.status === 'needs_auth' ? 'Connector added. Choose Sign in to authorize your account.' : 'Connection requested. Check the connector status for the result.')
          }
        })} recheck={server => void run(async () => {
          const result = await bridge.invoke('mcp.check', { name: server.name, projectID: project?.id })
          if (result.data?.name) setMcpStatuses(previous => [...previous.filter(item => item.name !== server.name), result.data])
          setNotice(result.data?.status.status === 'connected' ? `${server.displayName || server.name} is connected.` : 'Health check finished. Review the connector’s current status.')
        })} signIn={authenticateMcp} remove={server => { if (window.confirm(`Remove ${server.displayName || server.name}? This disconnects it and removes its saved credential. The local engine may restart, stopping running work. Server files and project data are not deleted.`)) void run(() => callState('mcp.remove', { name: server.name })) }} />}
        {page === 'memory' && (!project ? <div className="empty-panel"><Brain size={44} weight="light" /><h2>Every project gets its own context.</h2><p>Open a project to save decisions, coding conventions, and useful notes.</p><Button primary onClick={openProject}><FolderOpen size={17} />Open a project</Button></div> : <><div className="memory-project"><div className="connection-icon"><Folder size={23} /></div><div><strong>{project.name}</strong><code>{project.directory}</code></div><label className="toggle-label"><input type="checkbox" checked={memoryEnabled} onChange={event => setMemoryEnabled(event.target.checked)} /><span>Include in prompts</span></label></div><label className="field memory-field"><span>Project notes</span><textarea value={memory} maxLength={16_000} onChange={event => setMemory(event.target.value)} placeholder={'What should CIQ remember about this project?\n\nArchitecture decisions, preferred tools, coding conventions, or the next thing to work on.'} /><small>{memory.length.toLocaleString()} / 16,000 characters · Saved locally, separate from your repository</small></label><div className="button-row"><Button primary disabled={pending} onClick={() => void run(async () => { await callState('memory.save', { projectID: project.id, memory, enabled: memoryEnabled }); setNotice('Project notes saved.') })}><Check size={16} />Save project notes</Button></div><div className="info-strip"><Brain size={19} /><span>These are explicit notes you control—not hidden automatic memory. When enabled, they are sent to your selected model with each new prompt for this project. Conversation history is stored by the local engine.</span></div></>)}
        {page === 'models' && <><div className="model-summary"><div><span className={`status-dot ${canChat ? 'good' : ''}`} /><strong>Your API-connected models</strong><span className="tag">{state.models.length} MODELS</span></div><Button disabled={pending || !hasProvider} onClick={() => void run(async () => { await callState('models.refresh'); setNotice('Models refreshed. Existing conversations keep their selected model.') })}><ArrowClockwise size={16} />Refresh models</Button></div>
          <div className="provider-cards"><div className={`provider-card collectiviq-provider ${state.connected ? 'active' : ''}`}><div className="provider-card-head"><Mark /><div><strong>CollectivIQ</strong><span>{state.connected ? (state.credentialStatus === 'saved' ? 'Key saved securely' : 'Session-only key') : 'One gateway. Your account’s models.'}</span></div><span className="tag">{state.connected ? 'CONNECTED' : 'START HERE'}</span></div><p>Connect your Developer / Gateway API key. We load only the models your account exposes.</p><div className="button-row"><Button primary={!state.connected} onClick={() => setOnboarding(true)}>{state.connected ? 'Replace key' : 'Connect CollectivIQ'}</Button>{state.connected && <Button disabled={pending} onClick={() => void run(() => callState('key.disconnect'))}>Disconnect</Button>}</div></div>
            </div>
          <div className="refresh-row"><div><strong>Keep your options current</strong><p>Checks run while CIQ is open, with catch-up on next launch.</p></div><select aria-label="Model refresh schedule" value={state.cadence} onChange={event => void run(() => callState('settings.save', { cadence: event.target.value }))}><option value="daily">Check daily</option><option value="weekly">Check weekly</option><option value="manual">Manual only</option></select></div>
          <label className="model-search"><MagnifyingGlass size={18} /><input aria-label="Search models" placeholder="Search models by name or provider…" value={modelSearch} onChange={event => setModelSearch(event.target.value)} /><kbd>{state.models.length}</kbd></label>
          <div className="model-filter-row"><span>{session ? 'Selection applies to this conversation' : 'Selection sets your default for new conversations'}</span><span>Served through CollectivIQ</span></div>
          {state.models.length ? <div className="model-list">{visibleModels.map(m => <button key={modelKey(m)} className={`model-row ${currentModel === modelKey(m) ? 'selected' : ''}`} disabled={isBusy || pending} onClick={() => void selectModel(modelKey(m))}><div className="model-icon"><Cube size={21} /></div><div><strong>{m.name}{state.newModels?.includes(modelKey(m)) && <span className="tag new">NEW</span>}</strong><code>{m.id}</code><span>CollectivIQ{m.context ? ` · ${(m.context / 1000).toLocaleString()}k context` : ''} · {m.tools === true ? 'Coding tools supported' : m.tools === false ? 'Chat only' : 'Tool support not declared'}</span></div><span className="model-radio">{currentModel === modelKey(m) ? <CheckCircle size={22} weight="fill" /> : <Circle size={22} />}</span></button>)}</div> : <div className="empty-panel"><Key size={36} weight="light" /><h2>{hasProvider ? 'No models loaded yet.' : 'Connect your CollectivIQ account.'}</h2><p>{hasProvider ? 'Refresh models, or check model access in your CollectivIQ account.' : 'Add your Developer API key above to see your available models. Other provider keys are not accepted.'}</p></div>}
          {state.models.length > 0 && visibleModels.length === 0 && <p className="muted">No matching models.</p>}
          <div className="quiet-note">{state.lastRefresh ? `Last checked ${new Date(state.lastRefresh).toLocaleString()}` : 'Not checked yet'}<span>Selections never change automatically.</span></div>
          <div className="info-strip"><ShieldCheck size={18} /><span>Only CollectivIQ model access is enabled. Your key stays in OS-protected storage or session memory. Billing, quotas and model availability follow your CollectivIQ account.</span></div></>}
        {page === 'settings' && <><section className="settings-section"><h2>CollectivIQ connection</h2><div className="settings-card"><div className="setting-row"><div className="setting-icon"><Key size={21} /></div><div><strong>One gateway. Your models.</strong><p>Only CollectivIQ Developer API keys are accepted. Manage your key and default model in one place.</p></div><Button onClick={() => choosePage('models')}>Manage connection</Button></div></div></section>
          <section className="settings-section"><h2>Updates</h2><div className="settings-card"><div className="setting-row"><div className="setting-icon"><DownloadSimple size={21} /></div><div><strong>Just Develop it {state.updates.currentVersion}</strong><p>{state.updates.lastCheck ? `Last checked ${new Date(state.updates.lastCheck).toLocaleString()}.` : 'Not checked yet.'} Updates are checked about twice a week, with catch-up on launch.</p></div><Button disabled={pending || state.updates.downloading} onClick={checkUpdates}>Check now</Button></div><label className="setting-row toggle-setting"><div className="setting-icon"><ArrowClockwise size={21} /></div><div><strong>Download updates automatically</strong><p>Downloads are checksum-verified before installation. You choose when to restart.</p></div><input type="checkbox" checked={state.updates.autoDownload} onChange={event => void run(() => callState('updates.settings', { autoDownload: event.target.checked }))} /></label>{state.updates.latest && <div className="setting-row"><div className="setting-icon"><DownloadSimple size={21} /></div><div><strong>Version {state.updates.latest.version} is available</strong><p>{state.updates.ready ? 'Downloaded and checksum-verified. Restart to finish installing.' : state.updates.downloading ? `Downloading… ${Math.round(state.updates.progress * 100)}%` : 'A newer version is ready to download.'}</p></div>{state.updates.ready ? <Button primary onClick={installUpdate}>Restart &amp; install</Button> : state.updates.downloading ? <span className="update-progress">{Math.round(state.updates.progress * 100)}%</span> : <Button onClick={downloadUpdate}>Download</Button>}</div>}{state.updates.error && <p className="inline-error">{state.updates.error}</p>}</div></section>
          <section className="settings-section"><h2>Model tools</h2><div className="settings-card"><label className="setting-row toggle-setting"><div className="setting-icon"><Code size={21} /></div><div><strong>Enable tools for models with unknown capability</strong><p>Only enable if your gateway supports OpenAI tool calls. Unsupported models may reject requests; declared chat-only models remain chat-only.</p></div><input type="checkbox" checked={state.toolsConfirmed} onChange={event => void run(() => callState('settings.save', { toolsConfirmed: event.target.checked }))} /></label></div></section>
          <section className="settings-section"><h2>Privacy by design</h2><div className="settings-card privacy-grid"><div><ShieldCheck size={23} /><strong>Local workspace</strong><p>Notes and conversation history stay on this computer. Prompts and required context go to your selected gateway model.</p></div><div><Key size={23} /><strong>{state.secureStorage ? 'OS-protected credentials' : 'Session-only available'}</strong><p>{state.secureStorage ? 'Saved keys are encrypted using Electron safeStorage backed by the operating system.' : 'Secure OS storage is unavailable. Use a session-only key; no plaintext fallback.'}</p></div></div></section>
          <section className="settings-section"><h2>Keyboard shortcuts</h2><div className="settings-card keyboard-list"><div><span>Search projects and conversations</span><kbd>⌘ / Ctrl K</kbd></div><div><span>Switch project</span><kbd>⌘ / Ctrl P</kbd></div><div><span>Open project folder</span><kbd>⌘ / Ctrl Shift O</kbd></div><div><span>Toggle sidebar</span><kbd>⌘ / Ctrl \</kbd></div><div><span>Open settings</span><kbd>⌘ / Ctrl ,</kbd></div><div><span>Send prompt</span><kbd>Enter</kbd></div></div></section>
          <section className="settings-section usage-note"><h2>Free to use. Built for your workflow.</h2><p>Enjoy the app at no cost, for personal or business use. Reusing, modifying or redistributing the original app requires permission.</p><small>CollectivIQ model usage is billed separately through your account.</small></section></>}
          {page === 'settings' && <Diagnostics />}
      </div></div>}
      {terminal && <section className="terminal-panel" aria-label="Command terminal"><div className="terminal-heading"><span><TerminalWindow size={15} />COMMAND TERMINAL<span className="terminal-directory">{terminalRun ? `${terminalRun.projectName} · running` : project?.name || 'No project'}</span></span><div><button className="terminal-text-button" disabled={!project} onClick={() => openTools('recipes')}>Saved</button><button className="terminal-text-button" disabled={!project} onClick={() => setHistoryOpen(true)}>History</button>{terminalRun && <button className="icon-button" aria-label="Stop command" onClick={() => void run(async () => { await bridge.invoke('shell.stop', { projectID: terminalRun.projectID, shellID: terminalRun.id }) })}><Square size={13} /></button>}<button className="icon-button" aria-label="Clear terminal output" onClick={() => setTerminalOutput('')}><Trash size={14} /></button><button className="icon-button" aria-label="Close terminal" onClick={() => setTerminal(false)}><X size={15} /></button></div></div><TerminalOutput output={terminalOutput} /><form onSubmit={event => { event.preventDefault(); if (!project || terminalRun || pending || !terminalCommand.trim()) return; void run(async () => { setTerminalOutput(value => (value + `\n[${project.name}] ❯ ${terminalCommand}\n`).slice(-200_000)); const result = await bridge.invoke('shell.run', { projectID: project.id, command: terminalCommand }); setCommandHistory(previous => ({ ...previous, [project.id]: [terminalCommand, ...(previous[project.id] || []).filter(command => command !== terminalCommand)].slice(0, 100) })); setTerminalRun({ id: result.data.id, projectID: project.id, projectName: project.name }); setTerminalCommand('') }) }}><span>❯</span><input aria-label="Local shell command" placeholder={project ? 'Enter a command and press Return to run…' : 'Open a project to run commands'} disabled={!project || Boolean(terminalRun) || pending} value={terminalCommand} onChange={event => setTerminalCommand(event.target.value)} /><button aria-label="Run shell command" disabled={!project || !terminalCommand.trim() || Boolean(terminalRun) || pending}><ArrowRight size={16} /></button></form></section>}
      <footer className="statusbar"><span><span className={`status-dot ${canChat ? 'good' : ''}`} />{model ? `CollectivIQ · ${model.name}` : hasProvider ? 'Choose a CollectivIQ model to continue' : 'Connect your CollectivIQ Developer API key'}</span><div>{project && <span><Folder size={12} />{project.name}</span>}<span><ShieldCheck size={12} />Local workspace</span><span className="status-ciq">CIQ</span></div></footer>
    </main>
    {palette && <CommandPalette actions={paletteActions} close={() => setPalette(false)} />}
    {storyOpen && <Modal title="The story behind it" wide close={() => setStoryOpen(false)}><Story /><div className="button-row story-actions"><button className="button primary" onClick={() => { setStoryOpen(false); choosePage('chat'); promptRef.current?.focus() }}>Back to building<ArrowRight size={15} aria-hidden="true" /></button></div></Modal>}
    {toolTab && project && <DeveloperTools key={project.id} project={project} initialTab={toolTab} close={() => setToolTab(null)} update={setState} useCommand={useCommand} usePrompt={text => { if (prompt.trim() && prompt !== text && !window.confirm('Replace the unsent draft with this saved prompt?')) return; setToolTab(null); promptStarter(text) }} />}
    {historyOpen && <Modal title="Command history" close={() => setHistoryOpen(false)}><p className="modal-description">{project?.name} · Last 100 unique commands, kept only in this window. Commands may contain sensitive text. Selecting one never runs it.</p><input className="palette-search" autoFocus aria-label="Search command history" placeholder="Find a command…" value={historyQuery} onChange={event => setHistoryQuery(event.target.value)} /><div className="devtool-list">{(commandHistory[project?.id || ''] || []).filter(command => command.toLowerCase().includes(historyQuery.toLowerCase())).map(command => <button key={command} onClick={() => useCommand(command)}><code>{command}</code><ArrowRight size={15} /></button>)}</div><div className="button-row"><button className="button" onClick={() => { if (project) setCommandHistory(previous => ({ ...previous, [project.id]: [] })) }}>Clear history</button></div></Modal>}
    {onboarding && <KeyOnboarding state={state} close={() => setOnboarding(false)} connect={async payload => { await callState('key.connect', payload); setOnboarding(false); setNotice('CollectivIQ connected. Choose a model below.'); setPage('models') }} />}
    {modelPicker && <Modal title="Choose a model" close={() => setModelPicker(false)}><p className="modal-description">{session ? 'Change the model for this conversation. Your messages stay here.' : 'Set the default model for new conversations.'}</p><label className="model-search"><MagnifyingGlass size={18} /><input autoFocus aria-label="Search available models" placeholder="Search your CollectivIQ models…" value={modelSearch} onChange={event => setModelSearch(event.target.value)} /></label><div className="quick-models">{visibleModels.map(item => <button key={modelKey(item)} disabled={pending || isBusy} aria-pressed={currentModel === modelKey(item)} onClick={() => void selectModel(modelKey(item))}><Cube size={19} /><span><strong>{item.name}</strong><small>CollectivIQ · {item.tools === false ? 'Chat only' : item.tools ? 'Coding tools' : 'Tools not declared'}</small></span>{currentModel === modelKey(item) && <CheckCircle size={20} weight="fill" />}</button>)}{!visibleModels.length && <p className="muted">No matching models. Refresh your catalog in CollectivIQ models.</p>}</div><Button onClick={() => { setModelPicker(false); choosePage('models') }}>Manage CollectivIQ connection</Button></Modal>}
    {importModal && <ImportDialog close={() => setImportModal(false)} update={setState} />}
    {mcpModal && <McpDialog server={editingMcp} initialTab={mcpInitialTab} projects={state.projects} project={project} secureStorage={state.secureStorage} close={() => setMcpModal(false)} save={async (command, payload) => { await callState(command, payload); setMcpModal(false); setNotice('Connector saved, disconnected. Choose Connect when you are ready.'); setMcpRevision(value => value + 1) }} />}
    {searchModal && <WorkspaceSwitcher projects={state.projects} projectsOnly={projectsOnly} close={() => setSearchModal(false)} choose={(projectID, sessionID) => void switchProject(projectID, sessionID)} open={() => { setSearchModal(false); openProject() }} />}
    {rename && <Modal title="Rename conversation" close={() => setRename(false)}><form onSubmit={event => { event.preventDefault(); void run(async () => { await callState('session.rename', { projectID: project?.id, sessionID: session?.id, title: renameTitle }); setRename(false) }) }}><label className="field"><span>Conversation name</span><input autoFocus required maxLength={140} value={renameTitle} onChange={event => setRenameTitle(event.target.value)} /></label><Button primary type="submit">Save name</Button></form></Modal>}
    {oauth && <Modal title="Sign in to your MCP server" close={() => setOauth(null)}><p className="muted">{oauth.instructions}</p><Button primary onClick={() => void bridge.invoke('external.open', { url: oauth.url })}><ArrowSquareOut size={16} />Open sign-in page</Button><p className="quiet-note">Waiting for authorization. This app does not ask for your server password.</p>{(oauth.mode === 'code' || oauth.paste) && <form onSubmit={event => { event.preventDefault(); void run(() => bridge.invoke('mcp.authComplete', { ...oauth, code: oauthCode })) }}><label className="field"><span>Authorization code or callback URL</span><input required value={oauthCode} onChange={event => setOauthCode(event.target.value)} /></label><Button type="submit">Complete sign-in</Button></form>}</Modal>}
  </div>
}
