import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, FileText, Folder, MagnifyingGlass, Plus, Trash } from '@phosphor-icons/react'
import { bridge } from './bridge'
import { Modal } from './components'
import { errorMessage } from './errors'
import type { Project, SavedItem } from './types'

export type ToolTab = 'files' | 'search' | 'git' | 'recipes' | 'prompts'
export function DeveloperTools({ project, initialTab, close, update, useCommand, usePrompt }: { project: Project; initialTab: ToolTab; close: () => void; update: (state: any) => void; useCommand: (text: string) => void; usePrompt: (text: string) => void }) {
  const [tab, setTab] = useState(initialTab)
  const [folder, setFolder] = useState(''), [entries, setEntries] = useState<{ name: string; path: string; directory: boolean }[]>([])
  const [file, setFile] = useState(''), [content, setContent] = useState('')
  const [query, setQuery] = useState(''), [matches, setMatches] = useState<{ path: string; line: number; text: string }[]>([])
  const [git, setGit] = useState<{ branch: string; files: { path: string; status: string }[] } | null>(null)
  const [staged, setStaged] = useState(false), [selectedDiff, setSelectedDiff] = useState('')
  const [error, setError] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false)
  const [title, setTitle] = useState(''), [text, setText] = useState(''), [editing, setEditing] = useState('')
  const requestID = useRef(0)
  const invoke = (command: string, payload = {}) => bridge.invoke(command, { projectID: project.id, ...payload })
  const run = async (task: () => Promise<void>) => { setBusy(true); setError(''); try { await task() } catch (failure) { setError(errorMessage(failure)) } finally { setBusy(false) } }
  useEffect(() => {
    let disposed = false
    requestID.current++
    setError(''); setNote(''); setFile(''); setContent(''); setSelectedDiff('')
    if (!['files', 'git'].includes(tab)) return
    setBusy(true)
    void invoke(tab === 'files' ? 'files.list' : 'git.status', { path: folder }).then(result => {
      if (disposed) return
      if (tab === 'files') setEntries(result.entries)
      else setGit(result)
      setNote(result.truncated ? 'Results limited for safety. Open a smaller folder to see more.' : '')
    }).catch(failure => { if (!disposed) setError(errorMessage(failure)) }).finally(() => { if (!disposed) setBusy(false) })
    return () => { disposed = true }
  }, [tab, folder, project.id])
  const preview = (path: string) => { const id = ++requestID.current; void run(async () => { const result = await invoke('files.read', { path }); if (id === requestID.current) { setFile(path); setContent(result.text) } }) }
  const diff = (path: string, cached: boolean) => { const id = ++requestID.current; void run(async () => { const result = await invoke('git.diff', { path, staged: cached }); if (id === requestID.current) { setSelectedDiff(path); setFile(path); setContent(result.text || 'No changes in this view. Try Staged / Working tree.'); setStaged(cached) } }) }
  const kind = tab === 'recipes' ? 'recipes' : 'prompts'
  const items = project[kind] || []
  return <Modal title="Developer tools" wide close={close}>
    <p className="modal-description">{project.name} · Local tools. File and Git inspection never change your project.</p>
    <div className="segmented-control devtool-tabs">{(['files', 'search', 'git', 'recipes', 'prompts'] as const).map(value => <button type="button" key={value} aria-pressed={tab === value} className={tab === value ? 'active' : ''} onClick={() => { setTab(value); setTitle(''); setText(''); setEditing('') }}>{({ files: 'Files', search: 'Search files', git: 'Git changes', recipes: 'Commands', prompts: 'Prompts' })[value]}</button>)}</div>
    {error && <p className="inline-error" role="alert">{error}</p>}{note && <p className="quiet-note" role="status">{note}</p>}
    {tab === 'files' && <><div className="devtool-toolbar"><button className="button" disabled={!folder || busy} onClick={() => setFolder(folder.replace(/[\\/][^\\/]+$|^[^\\/]+$/, ''))}><ArrowLeft size={14} />Parent</button><code>{folder || './'}</code></div><div className="devtool-split"><div className="devtool-list">{entries.map(entry => <button disabled={busy} key={entry.path} onClick={() => entry.directory ? setFolder(entry.path) : preview(entry.path)}>{entry.directory ? <Folder size={16} /> : <FileText size={16} />}<span>{entry.name}</span></button>)}{!busy && !entries.length && <p>No visible files.</p>}</div><FilePreview file={file} content={content} /></div><p className="quiet-note">Read-only · Private-key and .env files, symlinks and generated folders excluded. Text previews up to 256 KB. Other files may still contain sensitive information.</p></>}
    {tab === 'search' && <><form className="devtool-search" onSubmit={event => { event.preventDefault(); void run(async () => { const result = await invoke('files.search', { query }); setMatches(result.results); setNote(`${result.results.length} matches · ${result.scanned} files checked${result.truncated ? ' · safety limit reached; results are partial' : ''}`) }) }}><input autoFocus aria-label="Search project text" value={query} maxLength={200} onChange={event => setQuery(event.target.value)} placeholder="Find text across project files…" /><button className="button" disabled={busy || !query.trim()}><MagnifyingGlass size={15} />Search</button></form><div className="devtool-list search-results">{matches.map((match, index) => <button key={index} onClick={() => preview(match.path)}><span><strong>{match.path}:{match.line}</strong><code>{match.text}</code></span></button>)}</div>{file && <FilePreview file={file} content={content} />}<p className="quiet-note">Literal, case-insensitive search · max 100 matches / 1,000 files / 8 MB / 4 seconds. Private and generated paths excluded.</p></>}
    {tab === 'git' && <><div className="devtool-toolbar"><strong>{git?.branch || 'Repository status'}</strong><label><input type="checkbox" checked={staged} onChange={event => { setStaged(event.target.checked); if (selectedDiff) diff(selectedDiff, event.target.checked) }} /> Staged changes</label><button className="button" disabled={busy} onClick={() => void run(async () => { setGit(await invoke('git.status')) })}>Refresh</button></div><div className="devtool-split"><div className="devtool-list">{git?.files.map(entry => <button disabled={busy} key={entry.path} onClick={() => diff(entry.path, staged)}><code>{entry.status}</code><span>{entry.path}</span></button>)}{git && !git.files.length && <p>Working tree clean.</p>}</div><FilePreview file={file} content={content} /></div><p className="quiet-note">Read-only status/diff · no staging, commits, checkout, hooks or external diff programs. Requires Git and the repository root.</p></>}
    {['recipes', 'prompts'].includes(tab) && <><p className="quiet-note">{tab === 'recipes' ? 'Save repeatable commands. Choosing one fills the terminal; review it and press Run yourself.' : 'Keep useful prompts with this project. Insert one into the composer, then review before sending.'} Saved locally as plain text—never store credentials.</p><div className="saved-items">{items.map((item: SavedItem) => <article key={item.id}><div><strong>{item.title}</strong><pre>{item.text}</pre></div><div><button className="button" onClick={() => tab === 'recipes' ? useCommand(item.text) : usePrompt(item.text)}>Use<ArrowRight size={14} /></button><button className="text-button" onClick={() => { setEditing(item.id); setTitle(item.title); setText(item.text) }}>Edit</button><button className="icon-button" aria-label={`Delete ${item.title}`} onClick={() => { if (window.confirm(`Delete saved ${tab === 'recipes' ? 'command' : 'prompt'} “${item.title}”?`)) void run(async () => update(await invoke('library.remove', { kind, id: item.id }))) }}><Trash size={15} /></button></div></article>)}</div><form onSubmit={event => { event.preventDefault(); void run(async () => { update(await invoke('library.save', { kind, id: editing || crypto.randomUUID(), title, text })); setTitle(''); setText(''); setEditing('') }) }}><label className="field"><span>Title</span><input required maxLength={100} value={title} onChange={event => setTitle(event.target.value)} /></label><label className="field"><span>{tab === 'recipes' ? 'Command' : 'Prompt'}</span><textarea required rows={3} maxLength={16_000} value={text} onChange={event => setText(event.target.value)} /></label><div className="button-row">{editing && <button type="button" className="button" onClick={() => { setEditing(''); setTitle(''); setText('') }}>Cancel edit</button>}<button className="button primary" disabled={busy}><Plus size={14} />{editing ? 'Save changes' : 'Save to project'}</button></div></form></>}
    {busy && <p className="quiet-note" role="status">Reading local project…</p>}
  </Modal>
}
function FilePreview({ file, content }: { file: string; content: string }) {
  return <div className="file-preview"><strong>{file || 'Choose a file to preview'}</strong><pre tabIndex={0} aria-label="Read-only file preview">{content || 'Nothing selected. Your project stays unchanged.'}</pre></div>
}

export function CommandPalette({ actions, close }: { actions: { title: string; hint: string; run: () => void; disabled?: boolean }[]; close: () => void }) {
  const [query, setQuery] = useState(''), [index, setIndex] = useState(0)
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => { search.current?.focus() }, [])
  useEffect(() => { document.getElementById(`palette-${index}`)?.scrollIntoView({ block: 'nearest' }) }, [index])
  const filtered = actions.filter(action => `${action.title} ${action.hint}`.toLowerCase().includes(query.toLowerCase()))
  return <Modal title="Command palette" close={close}><input ref={search} className="palette-search" autoFocus aria-label="Search commands" aria-controls="palette-actions" aria-activedescendant={filtered[index] ? `palette-${index}` : undefined} role="combobox" aria-expanded="true" value={query} onChange={event => { setQuery(event.target.value); setIndex(0) }} onKeyDown={event => { if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); setIndex(value => Math.max(0, Math.min(filtered.length - 1, value + (event.key === 'ArrowDown' ? 1 : -1)))) } if (event.key === 'Enter' && filtered[index] && !filtered[index].disabled) { event.preventDefault(); close(); filtered[index].run() } }} placeholder="Type a command…" /><div id="palette-actions" className="palette-actions" role="listbox">{filtered.map((action, position) => <button id={`palette-${position}`} role="option" aria-selected={position === index} disabled={action.disabled} key={action.title} onMouseEnter={() => setIndex(position)} onClick={() => { close(); action.run() }}><strong>{action.title}</strong><small>{action.hint}</small></button>)}{!filtered.length && <p>No matching commands.</p>}</div><p className="quiet-note">↑ ↓ to choose · Enter to open · Esc to close</p></Modal>
}

export function TerminalOutput({ output }: { output: string }) {
  const [query, setQuery] = useState('')
  const lines = output.split('\n'), filtered = query ? lines.filter(line => line.toLowerCase().includes(query.toLowerCase())) : lines
  return <><div className="terminal-search"><MagnifyingGlass size={13} /><input aria-label="Search terminal output" value={query} onChange={event => setQuery(event.target.value)} placeholder="Filter output…" />{query && <small role="status">{filtered.length} matching lines</small>}</div><pre className="terminal-output" tabIndex={0}>{output ? filtered.join('\n') || 'No matching output.' : 'Commands run locally with your user permissions. Output panel, not an interactive PTY. Commands time out after two minutes.'}</pre></>
}
