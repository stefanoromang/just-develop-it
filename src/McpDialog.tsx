import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Check, Code, Eye, EyeSlash, Globe, Key, MagnifyingGlass, PlugsConnected, Plus, ShieldCheck, TerminalWindow } from '@phosphor-icons/react'
import { bridge } from './bridge'
import { Modal } from './components'
import { errorMessage } from './errors'
import { connectorAuth, connectorFieldErrors, connectorID, connectorTemplates } from './mcp-ui'
import type { Mcp, Project } from './types'

type Props = { server?: Mcp; close: () => void; save: (command: string, payload: Record<string, unknown>) => Promise<void>; project?: Project; projects: Project[]; secureStorage: boolean; initialTab?: 'remote' | 'local' | 'import' | 'catalog' }

export function McpDialog({ server, close, save, project, projects, secureStorage, initialTab = 'remote' }: Props) {
  const [mode, setMode] = useState<'remote' | 'local' | 'import' | 'catalog'>(server?.config.type || initialTab)
  const [displayName, setDisplayName] = useState(server?.displayName || server?.name || '')
  const [name, setName] = useState(server?.name || '')
  const [manualID, setManualID] = useState(Boolean(server))
  const [description, setDescription] = useState(server?.description || '')
  const [url, setUrl] = useState(server?.config.url || '')
  const [authentication, setAuthentication] = useState(connectorAuth(server))
  const [apiKey, setApiKey] = useState(''), [clientSecret, setClientSecret] = useState('')
  const [showKey, setShowKey] = useState(false), [replaceCredential, setReplaceCredential] = useState(false)
  const [remember, setRemember] = useState(secureStorage)
  const [scope, setScope] = useState<'personal' | 'project'>(server?.scope || 'personal')
  const [projectID, setProjectID] = useState(server?.projectID || project?.id || '')
  const [executable, setExecutable] = useState(server?.config.command?.[0] || '')
  const [args, setArgs] = useState(JSON.stringify(server?.config.command?.slice(1) || [], null, 2))
  const [cwd, setCwd] = useState(server?.config.cwd || '')
  const oauth = typeof server?.config.oauth === 'object' ? server.config.oauth : undefined
  const [clientID, setClientID] = useState(server?.oauthClient?.clientID || (oauth?.client_id?.startsWith('{env:') ? '' : oauth?.client_id) || '')
  const [oauthScope, setOauthScope] = useState(oauth?.scope || '')
  const [metadataURL, setMetadataURL] = useState(oauth?.auth_server_metadata_url || '')
  const [callbackPort, setCallbackPort] = useState(String(oauth?.callback_port || ''))
  const [timeout, setTimeoutValue] = useState(String((server?.config.timeout?.startup || 30_000) / 1000))
  const { environment, headers, codemode } = server?.config || {}
  const keptHeaders = headers ? Object.fromEntries(Object.entries(headers).filter(([key]) => !(server?.authentication === 'bearer' && key.toLowerCase() === 'authorization'))) : undefined
  const extra = { ...(environment ? { environment } : {}), ...(keptHeaders && Object.keys(keptHeaders).length ? { headers: keptHeaders } : {}), ...(codemode !== undefined ? { codemode } : {}) }
  const [advanced, setAdvanced] = useState(Object.keys(extra).length ? JSON.stringify(extra, null, 2) : '')
  const [source, setSource] = useState(''), [catalogSearch, setCatalogSearch] = useState('')
  const [preview, setPreview] = useState<Mcp[] | null>(null)
  const [error, setError] = useState(''), [working, setWorking] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const errorRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (error) errorRef.current?.focus() }, [error])
  const savedCredential = Boolean(server && (server.hasCredential || ['saved', 'session'].includes(server.credentialStatus || '')))
  const keepCredential = savedCredential && !replaceCredential && connectorAuth(server) === authentication && server?.config.url === url.trim()
  const chooseName = (value: string) => { setDisplayName(value); if (!manualID) setName(connectorID(value)) }
  const updateMode = (value: typeof mode) => { setMode(value); setError(''); setFieldErrors({}); setApiKey(''); setClientSecret('') }
  const inlineError = (id: string) => fieldErrors[id] ? <small className="field-error" id={`${id}-error`}>{fieldErrors[id]}</small> : null
  const focusField = (id: string) => {
    const field = document.getElementById(id)
    const details = field?.closest('details')
    if (details) details.open = true
    field?.focus()
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setWorking(true); setError(''); setFieldErrors({})
    try {
      if (mode === 'import') {
        if (!preview) { setPreview(await bridge.invoke('mcp.preview', { source })); return }
        await save('mcp.import', { source }); return
      }
      if (mode === 'catalog') return
      const invalid = connectorFieldErrors({ displayName, name, mode, url, authentication, apiKey, keepCredential, scope, projectID, executable })
      if (Object.keys(invalid).length) { setFieldErrors(invalid); setError('Check the highlighted fields below.'); return }
      if (advanced.length > 32_000) throw new Error('Advanced options must be smaller than 32 KB.')
      const extras = advanced.trim() ? JSON.parse(advanced) : {}
      if (!extras || Array.isArray(extras) || typeof extras !== 'object' || Object.keys(extras).some(key => !['environment', 'headers', 'timeout', 'codemode'].includes(key))) throw new Error('Advanced options must be an object with environment, headers, timeout or codemode.')
      if (mode === 'remote' && authentication === 'bearer' && !keepCredential && !apiKey.trim()) throw new Error('Paste the connector’s API key, or keep its saved credential.')
      const startup = Number(timeout) * 1000
      if (!Number.isSafeInteger(startup) || startup < 1000 || startup > 600_000) throw new Error('Startup timeout must be between 1 and 600 seconds.')
      let command: string[] | undefined
      if (mode === 'local') {
        const parsed: unknown = JSON.parse(args || '[]')
        if (!Array.isArray(parsed) || parsed.some(value => typeof value !== 'string')) throw new Error('Arguments must be a JSON array of strings.')
        command = [executable.trim(), ...parsed]
      }
      await save(server ? 'mcp.edit' : 'mcp.add', {
        ...extras, name, displayName: displayName.trim(), description: description.trim(), type: mode,
        scope, ...(scope === 'project' ? { projectID } : {}),
        timeout: { ...server?.config.timeout, ...extras.timeout, startup },
        ...(mode === 'remote' ? { url: url.trim(), authentication, keepCredential,
          ...(authentication === 'bearer' ? { apiKey: keepCredential ? undefined : apiKey.trim(), remember } : {}),
          ...(authentication === 'oauth' ? { remember, ...(oauth ? { oauth } : {}), oauthClient: { clientID: clientID.trim(), clientSecret: clientSecret || undefined, scope: oauthScope.trim(), metadataURL: metadataURL.trim(), ...(callbackPort ? { callbackPort: Number(callbackPort) } : {}) } } : {}),
        } : { command, ...(cwd.trim() ? { cwd: cwd.trim() } : {}) }),
      })
    } catch (failure) { setError(errorMessage(failure).replace(/^Error invoking remote method '[^']+': Error: /, '')) }
    finally { setWorking(false) }
  }
  return <Modal title={server ? `Edit ${server.displayName || server.name}` : 'Add MCP servers'} wide close={() => { if (!working) close() }}>
    <p className="modal-description">{server ? 'Update this connection. Saving disconnects it until you explicitly reconnect.' : 'Your tools, connected. Add a server address, choose how to sign in, and keep control of what runs.'}</p>
    <div className="segmented-control mcp-tabs" aria-label="MCP setup method">{(['remote', 'local', ...(!server ? ['import', 'catalog'] : [])] as const).map(item => <button type="button" key={item} disabled={working} aria-pressed={mode === item} className={mode === item ? 'active' : ''} onClick={() => updateMode(item as typeof mode)}>{item === 'remote' ? <Globe size={16} /> : item === 'local' ? <TerminalWindow size={16} /> : item === 'import' ? <Code size={16} /> : <PlugsConnected size={16} />}{item === 'remote' ? 'Remote URL' : item === 'local' ? 'Local command' : item === 'import' ? 'Paste JSON' : 'Browse catalog'}</button>)}</div>
    {error && <div className="mcp-error-summary" tabIndex={-1} role="alert" ref={errorRef}><strong>Let’s fix this first</strong><p>{error}</p>{Object.entries(fieldErrors).map(([id, message]) => <a key={id} href={`#${id}`} onClick={event => { event.preventDefault(); focusField(id) }}>{message}</a>)}</div>}
    {mode === 'catalog' ? <>
      <label className="model-search"><MagnifyingGlass size={17} /><input autoFocus aria-label="Search connector catalog" placeholder="Find a developer connector…" value={catalogSearch} onChange={event => setCatalogSearch(event.target.value)} /></label>
      <div className="mcp-catalog">{connectorTemplates.filter(template => `${template.displayName} ${template.description}`.toLowerCase().includes(catalogSearch.toLowerCase())).map(template => <article key={template.name}><div className="connection-icon"><PlugsConnected size={21} /></div><div><span className="mcp-catalog-category">{template.category}</span><h3>{template.displayName}</h3><p>{template.description}</p><small>{template.authentication === 'none' ? 'No sign-in required' : template.authentication === 'oauth' ? 'Browser sign-in' : 'Your access token required'} · Remote HTTP</small><code>{template.url}</code></div><button type="button" className="button" onClick={() => { setDisplayName(template.displayName); setName(template.name); setManualID(false); setDescription(template.description); setUrl(template.url); setAuthentication(template.authentication); updateMode('remote') }}>Use connector<ArrowRight size={14} /></button></article>)}</div>
      <p className="mcp-scope-note">These are local setup templates, not your CollectivIQ organization’s catalog. Nothing is installed or connected until you choose. Availability and service charges may vary.</p>
    </> : <form onSubmit={submit} noValidate>
      {mode === 'import' ? <>
        <label className="field"><span>MCP configuration</span><textarea autoFocus spellCheck={false} required maxLength={256_000} rows={8} value={source} onChange={event => { setSource(event.target.value); setPreview(null); setError('') }} placeholder={'{\n  "mcpServers": {\n    "docs": { "url": "https://mcp.example.com/mcp" }\n  }\n}'} /><small>Claude / Cursor mcpServers, native mcp.servers, or a named server map. Comments and trailing commas work. Existing names are never overwritten. Imported secrets must use {'{env:VARIABLE}'} references.</small></label>
        {preview && <div className="mcp-import-preview" role="status"><strong>{preview.length} server{preview.length === 1 ? '' : 's'} ready to import</strong>{preview.map(item => <div key={item.name}><Check size={15} /><span>{item.displayName || item.name}<small>{item.config.type} · disconnected</small></span><code>{item.config.url || item.config.command?.join(' ')}</code></div>)}</div>}
      </> : <>
        <div className="mcp-form-grid"><label className="field"><span>Display name</span><input id="mcp-display-name" autoFocus required aria-invalid={Boolean(fieldErrors['mcp-display-name'])} aria-describedby={fieldErrors['mcp-display-name'] ? 'mcp-display-name-error' : undefined} maxLength={100} disabled={working} placeholder="e.g. Company knowledge" value={displayName} onChange={event => chooseName(event.target.value)} />{inlineError('mcp-display-name')}</label><label className="field"><span>Scope</span><select aria-label="Connector scope" disabled={working} value={scope} onChange={event => setScope(event.target.value as typeof scope)}><option value="personal">This computer · personal</option><option value="project" disabled={!projects.some(project => !project.closed)}>One project only</option></select></label></div>
        {scope === 'project' && <label className="field"><span>Project</span><select id="mcp-project" aria-invalid={Boolean(fieldErrors['mcp-project'])} aria-describedby={fieldErrors['mcp-project'] ? 'mcp-project-error' : undefined} required value={projectID} disabled={working} onChange={event => setProjectID(event.target.value)}><option value="">Choose a project…</option>{projects.filter(item => !item.closed).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>{inlineError('mcp-project')}</label>}
        <p className="mcp-scope-note">{scope === 'personal' ? 'Available to your local projects on this computer. Not shared with your organization.' : 'Only this project can connect to the server. Other projects keep it disabled.'}</p>
        {mode === 'remote' ? <>
          <label className="field"><span>Server URL</span><input id="mcp-server-url" aria-invalid={Boolean(fieldErrors['mcp-server-url'])} aria-describedby={fieldErrors['mcp-server-url'] ? 'mcp-server-url-error' : undefined} type="url" required maxLength={8192} disabled={working} value={url} onChange={event => setUrl(event.target.value)} placeholder="https://your-server.example/mcp" />{inlineError('mcp-server-url')}<small>Use the full MCP Streamable HTTP endpoint. HTTPS required, except localhost. No credentials or tokens in the URL.</small></label>
          <label className="field"><span>Authentication</span><select aria-label="Connector authentication" disabled={working} value={authentication} onChange={event => { setAuthentication(event.target.value as typeof authentication); setApiKey(''); setClientSecret(''); setReplaceCredential(false) }}><option value="oauth">OAuth 2.0 · browser sign-in</option><option value="bearer">API key · Bearer token</option><option value="none">None · no authentication</option></select></label>
          {authentication === 'none' && <p className="mcp-auth-hint"><Globe size={16} />No credential will be sent. Only choose this for a server that does not require authentication.</p>}
          {authentication === 'bearer' && <>
            {keepCredential ? <div className="mcp-credential-kept"><ShieldCheck size={19} /><span>Existing credential kept<small>{server?.credentialStatus === 'saved' ? 'Encrypted and saved on this computer.' : 'Available for this session.'}</small></span><button type="button" className="text-button" onClick={() => setReplaceCredential(true)}>Replace key</button></div> : <label className="field"><span>API key</span><span className="key-input"><input id="mcp-api-key" aria-invalid={Boolean(fieldErrors['mcp-api-key'])} aria-describedby={fieldErrors['mcp-api-key'] ? 'mcp-api-key-error' : undefined} type={showKey ? 'text' : 'password'} autoComplete="off" spellCheck={false} required disabled={working} maxLength={8192} value={apiKey} onChange={event => setApiKey(event.target.value)} placeholder="Paste this connector’s API key or access token" /><button type="button" className="icon-button" aria-label={showKey ? 'Hide connector key' : 'Show connector key'} onClick={() => setShowKey(value => !value)}>{showKey ? <EyeSlash size={18} /> : <Eye size={18} />}</button></span>{inlineError('mcp-api-key')}<small>Sent as Authorization: Bearer … only to this connector—not to the model or CollectivIQ gateway.</small></label>}
          </>}
          {authentication === 'oauth' && <>
            <p className="mcp-auth-hint"><Key size={17} />After saving, choose Connect, then Sign in. Authentication happens in your browser; this app never asks for your account password.</p>
            <details className="mcp-advanced"><summary>OAuth client settings · optional</summary><p className="mcp-scope-note">Automatic discovery works for most servers. Add these only when your provider requires a registered client. The desktop callback is a local loopback URL—not CollectivIQ’s cloud callback.</p>
              <label className="field"><span>OAuth client ID</span><input value={clientID} disabled={working} onChange={event => setClientID(event.target.value)} placeholder="Optional client ID" /></label>
              <label className="field"><span>OAuth client secret</span><input type="password" autoComplete="off" spellCheck={false} value={clientSecret} disabled={working} onChange={event => { setClientSecret(event.target.value); setReplaceCredential(Boolean(event.target.value)) }} placeholder={keepCredential ? 'Leave blank to keep the existing client secret' : 'Optional · only if required by your provider'} /></label>
              <label className="field"><span>Scopes</span><input value={oauthScope} disabled={working} onChange={event => setOauthScope(event.target.value)} placeholder="Optional, space-separated" /></label>
              <label className="field"><span>Authorization-server metadata URL</span><input type="url" value={metadataURL} disabled={working} onChange={event => setMetadataURL(event.target.value)} placeholder="Optional HTTPS metadata URL" /><small>Use your provider’s published OAuth metadata endpoint. Separate custom authorize/token URLs are not supported by this runtime.</small></label>
              <label className="field"><span>Local callback port</span><input type="number" min={1} max={65535} value={callbackPort} disabled={working} onChange={event => setCallbackPort(event.target.value)} placeholder="Automatic" /></label>
            </details>
          </>}
          {(authentication === 'bearer' && !keepCredential || authentication === 'oauth' && Boolean(clientSecret)) && <label className="checkbox-row"><input type="checkbox" disabled={!secureStorage || working} checked={remember} onChange={event => setRemember(event.target.checked)} /><span>{secureStorage ? 'Save credential securely on this computer' : 'Session only · secure OS storage unavailable'}<small>{secureStorage ? 'Encrypted by the operating system. Never written to your project files.' : 'Reconnect or enter the credential again after quitting. No plaintext fallback.'}</small></span></label>}
        </> : <>
          <label className="field"><span>Executable</span><input id="mcp-executable" aria-invalid={Boolean(fieldErrors['mcp-executable'])} aria-describedby={fieldErrors['mcp-executable'] ? 'mcp-executable-error' : undefined} required disabled={working} value={executable} onChange={event => setExecutable(event.target.value)} placeholder="npx, uvx, node, or an absolute executable path" />{inlineError('mcp-executable')}<small>Runs as your user. No shell expansion. Install required runtimes yourself; no admin prompt or silent installation.</small></label>
          <label className="field"><span>Arguments (JSON array)</span><textarea rows={3} required spellCheck={false} value={args} onChange={event => setArgs(event.target.value)} placeholder={'["-y", "your-mcp-server"]'} /></label>
          <label className="field"><span>Working directory</span><input value={cwd} onChange={event => setCwd(event.target.value)} placeholder="Optional · defaults to the selected project" /></label>
        </>}
        <details className="mcp-advanced" open={Boolean(fieldErrors['mcp-connector-id']) || undefined}><summary>Advanced options · identifier, timeouts &amp; environment</summary>
          <label className="field"><span>Connector ID</span><input id="mcp-connector-id" aria-invalid={Boolean(fieldErrors['mcp-connector-id'])} aria-describedby={fieldErrors['mcp-connector-id'] ? 'mcp-connector-id-error' : undefined} required disabled={Boolean(server) || working} maxLength={60} pattern="[a-zA-Z0-9_-]{1,60}" value={name} onChange={event => { setManualID(true); setName(event.target.value) }} />{inlineError('mcp-connector-id')}<small>Stable tool identifier. Display name can change later.</small></label>
          <label className="field"><span>Description</span><input maxLength={500} value={description} onChange={event => setDescription(event.target.value)} placeholder="What can this connector help you do?" /></label>
          <label className="field"><span>Startup timeout (seconds)</span><input type="number" required min={1} max={600} value={timeout} onChange={event => setTimeoutValue(event.target.value)} /></label>
          <label className="field"><span>Additional options (JSON)</span><textarea spellCheck={false} rows={4} value={advanced} onChange={event => setAdvanced(event.target.value)} placeholder={mode === 'remote' ? '{"headers": {"X-API-Key": "{env:MY_SERVICE_KEY}"}}' : '{"environment": {"TOKEN": "{env:MY_SERVICE_KEY}"}}'} /><small>Environment/header values must use {'{env:VARIABLE}'} references. Never paste literal secrets into JSON.</small></label>
        </details>
      </>}
      <div className="mcp-save-safety"><ShieldCheck size={18} /><span>Save now, connect when ready. No new server runs and no browser sign-in starts just by saving. {server && 'Editing disconnects this connector.'}{(apiKey || clientSecret) && ' Saving a new secret may restart the local engine. Finish running work first.'}</span></div>
      <div className="button-row"><button type="button" className="button" disabled={working} onClick={close}>Cancel</button><button className="button primary" disabled={working || mode === 'remote' && authentication === 'bearer' && !keepCredential && !apiKey.trim()}><Plus size={16} />{working ? 'Saving…' : mode === 'import' ? preview ? 'Import disconnected servers' : 'Review import' : server ? 'Save & disconnect' : 'Save connector'}</button></div>
    </form>}
  </Modal>
}
