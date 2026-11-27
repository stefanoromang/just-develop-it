# CollectivIQ Just Develop it

Kind: software — an installed developer workspace, not a marketing landing page.

## Product direction

- One left sidebar: projects, conversations, MCP connections, memory, models and settings.
- A quiet, readable chat canvas and command composer; neon accents, not neon body text.
- Official assets: CollectivIQ mark and Inter / Plex Mono from www.collectiviq.ai.
- Brand source: https://www.collectiviq.ai/assets/css/site.css?v=36f3d079 and the product stylesheet at https://collectiviq.ai.
- Official blue #0284c7, pink #d6336c, purple #7048a8 and deep blue #1c5a87; bright product accents #f6339a and #ad46ff. The user's explicit branding takes precedence over generic palette suggestions.
- The UI/UX search returned an irrelevant FAQ landing pattern twice. That pattern is rejected; its dark-mode, visible-focus and reduced-motion recommendations fit a developer app. No generated landing system is persisted.

## Architecture

Electron with sandboxed renderer + narrowly scoped preload IPC. React is bundled locally; no remote renderer scripts or analytics. Pinned, MIT-licensed OpenCode 2.2.6 engine runs as an owned child process, with an app-specific config/data/cache/state tree. Never alter the installed OpenCode app or its configuration. Keep model credentials in Electron safeStorage and never send them to the renderer after saving. Reject Linux's insecure basic_text fallback; offer session-only credentials instead.

A CollectivIQ Developer/Gateway key is required for model use. No other model providers, built-in keyless models or fallback. Endpoint: https://api.prod.collectiviq.ai/v1. GET /models is authoritative; no fabricated model catalog or Best of the Best capability. Standard keys are a distinct platform API and not assumed compatible.

Model refresh: manual, daily or weekly while the app is open, plus catch-up on next launch. Never silently switch an existing conversation's model. Persistent project notes are explicit and editable, scoped to the project, and sent only with that project's prompts.

## Packaging

- macOS: ~/Applications/CollectivIQ Just Develop it.app; no system /Applications write.
- Debian/Linux: portable tarball installed under ~/.local/opt/ciq-developer-terminal, launcher and desktop entry under ~/.local. No .deb install or sudo requirement. Chromium sandbox must remain enabled; do not recommend --no-sandbox.
- Windows: per-user NSIS (perMachine:false, allowElevation:false), or portable executable. Existing OS WebView/runtime/Chromium support can still impose platform prerequisites.
- OS builds must run on their respective CI runners. macOS can be tested locally; Linux/Windows are not verified by a successful macOS build.
- Release publication requires both Mac CPU variants, Windows x64 per-user and portable, and Linux x64 portable; checks include Ubuntu 22.04/24.04 and Debian 12/13 container userland. A missing target blocks publication rather than silently shipping an incomplete platform set.

## 0.4.0 scope

- MCP parsing/validation is shared in `electron/mcp.cjs`; UI, native IPC, preload
  allowlist, types and tests cover import, edit and safe disabled defaults.
- Workspace sorting/search is shared in `src/workspace.ts`; persistent pins and
  canonical project selection live in Store. Drafts remain memory-only per
  project/conversation; the renderer projects unfinished state to a native close
  guard so canceling quit never shuts down the engine first.
- Preserve official brand assets and existing workflows. No speculative PTY,
  cloud sync, account system or dependency upgrade is included.

## 0.6.0 visual direction

Jan-inspired quiet console, not a landing-page hero: one sidebar, open chat canvas,
centered composer, compact model selector, real macOS controls. Full evidence and
boundaries in `docs/DESIGN-0.6.0.md`. Seven semantic-token color styles persist
through native settings. Third-party model provider UI, IPC and credential loading
are removed; legacy vault files remain untouched. MCP tools stay independent.

## Validation boundary

Current 0.7.0: the supplied developer logo is centered on a black-only console.
Theme switching and the old About panel are removed. Application display name,
package/download names and GitHub repository are renamed. Internal app identity,
user-data location and Linux executable name remain stable for upgrade safety.

0.8.0 adds connector display metadata, personal/project runtime scopes, a separate
encrypted MCP credential vault, explicit None/Bearer/OAuth setup and UI catalog
templates. Global engine config keeps MCPs disabled; location-scoped runtime
overrides enable approved connectors. Automatic project `opencode.json(c)` discovery
is disabled to prevent a pre-filter auto-connection. Other app configs are untouched.

No live model generation without a user-supplied key. Validate gateway behavior with local fixtures. Test real engine startup, API schemas, sessions, memory, MCP persistence and permission controls without paid requests. No claim of full OpenCode feature parity or better memory/performance until measured.
