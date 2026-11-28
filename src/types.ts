export type Model = { id: string; providerID: string; name: string; provider: string; tools: boolean | null; context: number | null }
export type Session = { id: string; title: string; model: string; created: number; archived?: boolean }
export type SavedItem = { id: string; title: string; text: string }
export type Project = { id: string; name: string; directory: string; memory: string; memoryEnabled: boolean; sessions: Session[]; activeSessionID?: string; closed?: boolean; pinned?: boolean; opened?: number; recipes?: SavedItem[]; prompts?: SavedItem[] }
export type Mcp = {
  name: string; displayName?: string; description?: string; scope?: 'personal' | 'project'; projectID?: string
  authentication?: 'none' | 'bearer' | 'oauth'; credentialStatus?: 'saved' | 'session' | 'missing' | 'unavailable'; hasCredential?: boolean
  oauthClient?: { clientID?: string }; credentialKind?: 'bearer' | 'oauth'
  config: { type: 'local' | 'remote'; url?: string; command?: string[]; disabled?: boolean; environment?: Record<string, string>; headers?: Record<string, string>; cwd?: string; oauth?: boolean | { client_id?: string; client_secret?: string; scope?: string; callback_port?: number; auth_server_metadata_url?: string; redirect_uri?: string }; codemode?: boolean; timeout?: Record<string, number> }
}
export type UpdateInfo = {
  currentVersion: string; lastCheck: number; intervalDays: number; skippedVersion: string; autoDownload: boolean
  downloading: boolean; progress: number; ready: boolean; installing: boolean; error: string
  downloaded: { version: string; file: string; sha256: string; size: number } | null
  latest: null | { version: string; tag: string; notes: string; publishedAt: string; page: string; install: string; asset: { name: string; url: string; size: number } }
}
export type Workspace = {
  projects: Project[]; activeProjectID?: string; connected: boolean; secureStorage: boolean; models: Model[]; selectedModel: string
  cadence: 'daily' | 'weekly' | 'manual'; lastRefresh: number; toolsConfirmed: boolean; mcps: Mcp[]; newModels?: string[]
  gateway: string; modelsAvailable: boolean; updates: UpdateInfo; credentialStatus?: string; credentialError?: string; theme?: string
}
export type EngineError = string | { type?: string; message?: string; status?: number; response?: unknown }
export type Content = { type: string; text?: string; name?: string; id?: string; state?: { status: string; input?: unknown; content?: { type: string; text?: string }[]; error?: EngineError } }
export type Message = { id: string; type: string; text?: string; metadata?: { ciqDisplayText?: string }; content?: Content[]; model?: { id: string }; error?: EngineError; time?: { created: number } }
export type Permission = { id: string; sessionID: string; action: string; resources: string[]; message?: string }
export type Field = { key: string; type: string; title?: string; description?: string; required?: boolean; hidden?: boolean; options?: { label: string; value: string }[]; default?: string | boolean | string[] | number; when?: { key: string; op: 'eq' | 'neq'; value: unknown }[] }
export type AgentForm = { id: string; title: string; sessionID: string; fields: Field[] }
export type Event = { type: string; data: Record<string, any> }
export type McpStatus = { name: string; status: { status: string; error?: string; message?: string }; integrationID?: string }
export type Bridge = { invoke: (command: string, payload?: Record<string, unknown>) => Promise<any>; onEvent: (callback: (event: Event) => void) => () => void }
declare global { interface Window { ciq?: Bridge } }
