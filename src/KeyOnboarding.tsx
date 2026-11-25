import { useState } from 'react'
import { ArrowRight, Eye, EyeSlash, Key, ShieldCheck } from '@phosphor-icons/react'
import { Mark, Modal } from './components'
import { errorMessage } from './errors'
import type { Workspace } from './types'

export function KeyOnboarding({ state, close, connect, otherProvider }: { state: Workspace; close: () => void; connect: (payload: Record<string, unknown>) => Promise<void>; otherProvider: () => void }) {
  const [key, setKey] = useState(''), [remember, setRemember] = useState(state.secureStorage)
  const [tools, setTools] = useState(state.toolsConfirmed), [showKey, setShowKey] = useState(false)
  const [error, setError] = useState(''), [working, setWorking] = useState(false)
  return <Modal title={state.connected ? 'Manage CollectivIQ key' : 'Connect CollectivIQ'} close={() => { if (!working) close() }}>
    <div className="onboarding-brand"><Mark /><span>YOUR MODELS. YOUR API KEY.</span></div>
    <p className="modal-description">One Developer API key gives you the models available to your CollectivIQ account. Your key is never included in prompts.</p>
    <form onSubmit={async event => {
      event.preventDefault(); setError(''); setWorking(true)
      try { await connect({ key, type: 'developer', remember, toolsConfirmed: tools }); setKey('') }
      catch (failure) { setError(errorMessage(failure).replace(/^Error invoking remote method '[^']+': Error: /, '')) }
      finally { setWorking(false) }
    }}>
      <label className="field"><span>Developer / Gateway API key</span><span className="key-input"><input autoFocus type={showKey ? 'text' : 'password'} autoComplete="off" spellCheck={false} required disabled={working} value={key} onChange={event => setKey(event.target.value)} placeholder="Paste your CollectivIQ Developer API key" /><button type="button" className="icon-button" aria-label={showKey ? 'Hide API key' : 'Show API key'} onClick={() => setShowKey(value => !value)}>{showKey ? <EyeSlash size={18} /> : <Eye size={18} />}</button></span><small>Create a key in CollectivIQ → Settings → Developer Access. Standard platform keys do not provide model access.</small></label>
      <div className="endpoint-display"><ShieldCheck size={15} /><code>api.prod.collectiviq.ai/v1</code><span>OFFICIAL GATEWAY</span></div>
      <label className="checkbox-row"><input type="checkbox" disabled={!state.secureStorage || working} checked={remember} onChange={event => setRemember(event.target.checked)} /><span>{state.secureStorage ? 'Save securely on this computer' : 'Session only — secure OS storage unavailable'}<small>{state.secureStorage ? 'Encrypted by your operating system and restored on launch.' : 'Reconnect after quitting. No plaintext fallback.'}</small></span></label>
      <details className="mcp-advanced"><summary>Advanced · coding tool compatibility</summary><label className="checkbox-row tools-consent"><input type="checkbox" disabled={working} checked={tools} onChange={event => setTools(event.target.checked)} /><span>Enable tools when the gateway does not declare support<small>Only enable if your gateway supports OpenAI tool calls. Declared chat-only models stay chat-only.</small></span></label></details>
      {error && <p className="inline-error" role="alert">{error}</p>}
      <button className="button primary connect-button" disabled={working || !key.trim()}>{working ? 'Checking key & loading models…' : 'Connect & load models'}<ArrowRight size={17} /></button>
      <p className="key-help">Model usage is billed by your provider. No built-in keyless model access.</p>
    </form>
    <div className="credential-alternatives"><button className="button" disabled={working} onClick={otherProvider}><Key size={16} />Use another provider’s API key</button><button className="text-button" disabled={working} onClick={close}>Set up later</button></div>
  </Modal>
}
