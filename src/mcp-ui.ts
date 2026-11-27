import type { Mcp } from './types'

export type ConnectorTemplate = { name: string; displayName: string; description: string; url: string; authentication: 'none' | 'bearer' | 'oauth'; docs: string; category: string }
export const connectorTemplates: ConnectorTemplate[] = [
  { name: 'deepwiki', displayName: 'DeepWiki', description: 'Explore documentation and ask questions about public GitHub repositories.', url: 'https://mcp.deepwiki.com/mcp', authentication: 'none', docs: 'https://docs.devin.ai/work-with-devin/deepwiki-mcp', category: 'Code documentation' },
  { name: 'context7', displayName: 'Context7', description: 'Bring current library documentation and code examples into your project.', url: 'https://mcp.context7.com/mcp', authentication: 'oauth', docs: 'https://context7.com/docs', category: 'Library documentation' },
  { name: 'github', displayName: 'GitHub', description: 'Work with repositories, issues and pull requests using your own access token.', url: 'https://api.githubcopilot.com/mcp/', authentication: 'bearer', docs: 'https://github.com/github/github-mcp-server', category: 'Developer tools' },
]

export function connectorID(label: string) {
  return label.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
}

export function connectorAuth(server?: Mcp): 'none' | 'bearer' | 'oauth' {
  if (server?.authentication) return server.authentication
  if (server?.config.type === 'local') return 'none'
  return server?.config.oauth === false ? 'none' : 'oauth'
}

export function connectorFieldErrors(input: { displayName: string; name: string; mode: string; url: string; authentication: string; apiKey: string; keepCredential: boolean; scope: string; projectID: string; executable: string }) {
  const errors: Record<string, string> = {}
  if (!input.displayName.trim()) errors['mcp-display-name'] = 'Give this connector a display name.'
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(input.name) || ['__proto__', 'constructor', 'prototype'].includes(input.name)) errors['mcp-connector-id'] = 'Choose a connector ID using letters, numbers, dashes or underscores.'
  if (input.scope === 'project' && !input.projectID) errors['mcp-project'] = 'Choose the project allowed to use this connector.'
  if (input.mode === 'remote') {
    try {
      const url = new URL(input.url)
      if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))) throw new Error()
      if (url.username || url.password || url.search || url.hash) throw new Error()
    } catch { errors['mcp-server-url'] = 'Enter an HTTPS MCP URL without credentials, query strings or fragments. HTTP is allowed only on localhost.' }
    if (input.authentication === 'bearer' && !input.keepCredential && !input.apiKey.trim()) errors['mcp-api-key'] = 'Paste this connector’s API key or access token.'
  }
  if (input.mode === 'local' && !input.executable.trim()) errors['mcp-executable'] = 'Enter the program that starts this MCP server.'
  return errors
}

export function connectionState(status?: string) {
  const states: Record<string, { label: string; kind: 'good' | 'warning' | 'quiet'; hint: string }> = {
    connected: { label: 'Connected', kind: 'good', hint: 'The server completed its MCP handshake.' },
    needs_auth: { label: 'Sign-in needed', kind: 'warning', hint: 'Connect your account in the browser to finish setup.' },
    needs_client_registration: { label: 'Client setup needed', kind: 'warning', hint: 'Edit the connector and supply its OAuth client settings.' },
    error: { label: 'Connection failed', kind: 'warning', hint: 'Check the address, credentials and server availability, then retry.' },
    failed: { label: 'Connection failed', kind: 'warning', hint: 'Check the address, credentials and server availability, then retry.' },
    disabled: { label: 'Disconnected', kind: 'quiet', hint: 'Saved safely. Choose Connect when you are ready.' },
    disconnected: { label: 'Disconnected', kind: 'quiet', hint: 'Saved safely. Choose Connect when you are ready.' },
    checking: { label: 'Checking…', kind: 'quiet', hint: 'Waiting for the engine to report this connection.' },
    out_of_scope: { label: 'Another project', kind: 'quiet', hint: 'This connector is only available in its assigned project.' },
  }
  return states[status || ''] || { label: status ? status.replaceAll('_', ' ') : 'Not checked', kind: 'quiet' as const, hint: 'Choose a project to see live connection status.' }
}
