import { useState, type FormEvent } from 'react'
import { Check, Code, PlugsConnected, Plus, TerminalWindow } from '@phosphor-icons/react'
import { bridge } from './bridge'
import { Modal } from './components'
import { errorMessage } from './errors'
import type { Mcp } from './types'

export function McpDialog({ server, close, save }: { server?: Mcp; close: () => void; save: (command: string, payload: Record<string, unknown>) => Promise<void> }) {
  const [mode, setMode] = useState<'remote' | 'local' | 'import'>(server?.config.type || 'remote')
  const [name, setName] = useState(server?.name || '')
  const [url, setUrl] = useState(server?.config.url || '')
  const [command, setCommand] = useState(server?.config.command ? JSON.stringify(server.config.command, null, 2) : '')
  const { type: _type, disabled: _disabled, url: _url, command: _command, ...options } = server?.config || {}
  const [advanced, setAdvanced] = useState(Object.keys(options).length ? JSON.stringify(options, null, 2) : '')
  const [source, setSource] = useState('')
  const [preview, setPreview] = useState<Mcp[] | null>(null)
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setWorking(true); setError('')
    try {
      if (mode === 'import') {
        if (!preview) { setPreview(await bridge.invoke('mcp.preview', { source })); return }
        await save('mcp.import', { source })
      } else {
        if (advanced.length > 32_000) throw new Error('Advanced options must be smaller than 32 KB.')
        const extra = advanced.trim() ? JSON.parse(advanced) : {}
        if (!extra || Array.isArray(extra) || typeof extra !== 'object' || Object.keys(extra).some(key => !['environment', 'headers', 'cwd', 'oauth', 'timeout', 'codemode'].includes(key))) throw new Error('Advanced options must be an object containing environment, headers, cwd, oauth, timeout or codemode.')
        await save(server ? 'mcp.edit' : 'mcp.add', { ...extra, name, type: mode, ...(mode === 'remote' ? { url } : { command }) })
      }
    } catch (failure) { setError(errorMessage(failure).replace(/^Error invoking remote method '[^']+': Error: /, '')) }
    finally { setWorking(false) }
  }
  return <Modal title={server ? `Edit ${server.name}` : 'Add MCP servers'} wide close={() => { if (!working) close() }}>
    <p className="modal-description">Connect your tools, on your terms. Saving and importing never runs a server. {server && 'Saving changes disconnects this server in all projects.'}</p>
    <div className="segmented-control" aria-label="MCP setup method">{(['remote', 'local', ...(!server ? ['import'] : [])] as const).map(item => <button type="button" key={item} disabled={working} aria-pressed={mode === item} className={mode === item ? 'active' : ''} onClick={() => { setMode(item as typeof mode); setError('') }}>{item === 'remote' ? <PlugsConnected size={16} /> : item === 'local' ? <TerminalWindow size={16} /> : <Code size={16} />}{item === 'remote' ? 'Remote URL' : item === 'local' ? 'Local command' : 'Paste JSON'}</button>)}</div>
    <form onSubmit={submit}>
      {mode === 'import' ? <>
        <label className="field"><span>MCP configuration</span><textarea autoFocus spellCheck={false} required maxLength={256_000} rows={8} value={source} onChange={event => { setSource(event.target.value); setPreview(null); setError('') }} placeholder={'{\n  "mcpServers": {\n    "docs": { "url": "https://mcp.context7.com/mcp" }\n  }\n}'} /><small>Claude / Cursor mcpServers, OpenCode mcp.servers, or a named server map. JSON comments and trailing commas are accepted. Existing names are never overwritten.</small></label>
        {preview && <div className="mcp-import-preview" role="status"><strong>{preview.length} server{preview.length === 1 ? '' : 's'} ready to import</strong>{preview.map(item => <div key={item.name}><Check size={15} /><span>{item.name}<small>{item.config.type} · disconnected</small></span><code>{item.config.url || item.config.command?.join(' ')}</code></div>)}</div>}
      </> : <>
        <label className="field"><span>Server name</span><input autoFocus required disabled={Boolean(server) || working} pattern="[a-zA-Z0-9_-]{1,60}" maxLength={60} placeholder="e.g. project-docs" value={name} onChange={event => setName(event.target.value)} /></label>
        {mode === 'remote' ? <label className="field"><span>MCP server URL</span><input type="url" required value={url} onChange={event => setUrl(event.target.value)} placeholder="https://your-server.example/mcp" /><small>HTTPS, or HTTP on localhost. OAuth is automatic when supported. No credentials in URLs.</small></label> : <label className="field"><span>Executable and arguments (JSON array)</span><textarea required spellCheck={false} rows={4} value={command} onChange={event => setCommand(event.target.value)} placeholder={'["npx", "-y", "your-mcp-server"]'} /><small>No shell expansion. Use an absolute executable path if a GUI launch cannot find npx, node or uvx. Required runtimes are never installed silently.</small></label>}
        {!server && mode === 'remote' && <button type="button" className="text-button mcp-example" onClick={() => { setName('context7'); setUrl('https://mcp.context7.com/mcp') }}>Use Context7 documentation example</button>}
        <details className="mcp-advanced" open={advanced.trim() ? true : undefined}><summary>Advanced options · environment, headers &amp; timeouts</summary><label className="field"><span>Additional options (JSON)</span><textarea spellCheck={false} rows={5} value={advanced} onChange={event => setAdvanced(event.target.value)} placeholder={mode === 'remote' ? '{"oauth": false, "headers": {"Authorization": "Bearer {env:MCP_API_KEY}"}}' : '{"environment": {"MCP_API_KEY": "{env:MCP_API_KEY}"}, "cwd": "."}'} /><small>Use environment references, never literal secrets. Header authentication may require oauth: false. Environment variables must be available to the launched application.</small></label></details>
      </>}
      <div className="info-strip"><PlugsConnected size={18} /><span>Local commands run as your user and may download packages when connected. Review every executable, URL and argument. Imported credentials must use {'{env:VARIABLE}'} references; literal environment/header values are rejected.</span></div>
      {error && <p className="inline-error" role="alert">{error}</p>}
      <div className="button-row"><button type="button" className="button" disabled={working} onClick={close}>Cancel</button><button className="button primary" disabled={working}><Plus size={16} />{working ? 'Checking…' : mode === 'import' ? preview ? 'Import disconnected servers' : 'Review import' : server ? 'Save & disconnect' : 'Save server'}</button></div>
    </form>
  </Modal>
}
