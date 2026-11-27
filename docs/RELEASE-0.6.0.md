# CIQ Developer Terminal 0.6.0 — a calmer console, only CollectivIQ

## A redesigned workspace

- A Jan-inspired chat layout with a quiet project sidebar, open canvas, centered
  composer and compact model control. Original CIQ UI; no Jan or ChatGPT assets.
- Native macOS titlebar controls, familiar keyboard shortcuts, local typography
  and official CollectivIQ branding. Standard OS controls remain on Windows/Linux.
- **Seven color styles:** Graphite, Pearl, Midnight, Ocean, Forest, Amber and Rose.
  Open Appearance from the sidebar or palette button. The choice is saved locally.
- Light and dark themes cover chats, Markdown/code, terminal output, dialogs,
  forms, model lists, MCP controls and Settings—not just the background.
- Compact starter prompts replace the large setup-card welcome screen. Key/project
  actions appear only when needed; the composer stays central and readable.

## CollectivIQ-only model access

- Removed third-party provider setup UI and native `provider.*` actions entirely.
- The engine's provider policy only permits CollectivIQ when its key is available.
  A caller cannot re-enable another provider by supplying its ID.
- Only a Developer/Gateway key is accepted; the official HTTPS `/models` endpoint
  determines the catalog. Keyless models and silent fallback remain disabled.
- Legacy projects, notes, conversations and model identities are preserved. Old
  external-provider catalogs are excluded. Their encrypted key vault is left
  untouched on disk but is no longer read, injected or used.
- MCP authentication remains supported for tools; its native sign-in routes are
  scoped to actual MCP integrations, not model-provider OAuth.

## Validation and limits

See [VALIDATION.md](VALIDATION.md) for actual checks and
[DESIGN-0.6.0.md](DESIGN-0.6.0.md) for REA observations/design boundaries.
Unit/fixture tests cover gateway-only authorization, safe migrations, seven themes
and persistence. Electron tests cover responsive layouts, theme contrast, settings,
key form, project/model switching, history reopen, native IPC, MCP and quit guards.

The existing macOS Intel/Apple Silicon, Windows x64 per-user/portable, and
Debian/Ubuntu x64 release gate is unchanged. A Mac build is not evidence of other
platforms passing. Preview downloads remain unsigned and macOS is not notarized.
No real key or paid generation was used in verification. No full PTY, cloud sync,
benchmark superiority, live remote MCP OAuth or accessibility certification claimed.
