import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowRight, ChatCircle, Folder, FolderPlus, MagnifyingGlass, PushPin } from '@phosphor-icons/react'
import { Modal } from './components'
import { searchProjects } from './workspace'
import type { Project } from './types'

export function WorkspaceSwitcher({ projects, projectsOnly, close, choose, open }: { projects: Project[]; projectsOnly: boolean; close: () => void; choose: (projectID: string, sessionID?: string) => void; open: () => void }) {
  const [query, setQuery] = useState('')
  const results = searchProjects(projects, query, projectsOnly)
  const list = useRef<HTMLDivElement>(null)
  const navigate = (event: KeyboardEvent) => {
    const buttons = [...(list.current?.querySelectorAll<HTMLButtonElement>('button') || [])]
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      buttons[index < 0 ? event.key === 'ArrowDown' ? 0 : buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus()
    }
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) { event.preventDefault(); buttons[0]?.click() }
  }
  return <Modal title={projectsOnly ? 'Switch project' : 'Search workspace'} close={close}>
    <div onKeyDown={navigate}><label className="model-search modal-search"><MagnifyingGlass size={19} /><input autoFocus aria-label={projectsOnly ? 'Search projects' : 'Search workspace'} value={query} onChange={event => setQuery(event.target.value)} placeholder={projectsOnly ? 'Find a project by name or path…' : 'Search projects, paths and conversations…'} /></label>
      <div className="search-results" ref={list}>{results.map(({ project, sessions }) => <div key={project.id}>
        <button className="switcher-project" title={project.directory} onClick={() => choose(project.id)}><Folder size={18} /><span><strong>{project.name}</strong><small>{project.directory}</small></span>{project.pinned && <PushPin size={14} weight="fill" />}<ArrowRight size={15} /></button>
        {sessions.map(session => <button key={session.id} className="search-session" onClick={() => choose(project.id, session.id)}><ChatCircle size={17} /><span>{session.title}</span></button>)}
      </div>)}{!results.length && <p className="muted search-empty">{projects.some(project => !project.closed) ? 'No matches. Try a different name or folder path.' : 'Open a folder to start your workspace.'}</p>}</div>
    </div><div className="switcher-footer"><button className="button" onClick={open}><FolderPlus size={17} />Open another project</button><span>↑ ↓ to navigate · Enter to open</span></div>
  </Modal>
}
