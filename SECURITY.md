# Security and privacy

The developer-tools panel is local and read-only for file/Git inspection.
Private-key/.env paths, symlinks and generated folders are excluded; this is not a
universal secret detector or filesystem sandbox. Saved command/prompt entries use
plain-text local metadata; command history is window-session-only. Do not store
credentials there. Markdown exports omit tools, reasoning and injected notes but
may contain private conversation text. Review before sharing. Export refuses
overwrites and removes failed partial writes.

Never put API keys, passwords, saved workspace data, private project contents,
or OAuth callback codes in GitHub issues or pull requests.

For a sensitive vulnerability, contact the maintainer privately through the
contact options on [Stefano Roman Gunness's GitHub profile](https://github.com/stefanoromang)
before disclosing exploit details. Do not use a public issue to share secrets.

## Preview boundaries

- The renderer is sandboxed, but the coding engine runs as the current OS user.
  Approval prompts are not an OS-level filesystem sandbox.
- Open only trusted project folders. Project `opencode.json(c)` auto-discovery is
  disabled in this app, but instructions, skills and processes can still affect work.
- Saved gateway keys use Electron safeStorage; Linux's insecure `basic_text`
  fallback is rejected. Session-only storage is available.
- Generation requires a CollectivIQ Developer/Gateway key connected inside CIQ.
  The native prompt/model actions check credentials even for cached catalogs.
  Provider policy admits only CollectivIQ, and third-party provider IPC is removed.
  Legacy external-provider vaults are neither loaded nor deleted. MCP OAuth
  routes are scoped to actual MCP integrations, not model-provider accounts.
- Prompt/context data is sent to the selected provider model. MCP tools can send
  their inputs to the configured server.
- The macOS preview is unsigned and not notarized. Do not disable OS security
  protections to install it.
- Run local MCP commands only after reviewing the executable, arguments and
  package provenance.
- MCP Bearer tokens and custom OAuth client secrets use a separate encrypted
  credential vault, or session memory when chosen. Config contains environment
  references; saved secrets are not returned to the renderer. Corrupt vault files
  are not silently reset. Finish running work before saving changed credentials,
  because refreshing the owned engine environment can require a restart.
- Personal/project connector scopes are local, not organization sharing. Project
  scope disables the connector in other local directories; it is not a process
  filesystem sandbox and cannot contain a malicious tool running as your OS user.
- Import discovery reads local folder metadata and read-only SQLite snapshots.
  It does not copy external app credentials or transcripts into CIQ projects.
  Project `opencode.json(c)` settings are not automatically applied; intended MCP
  configuration must be reviewed/imported explicitly through the connection UI.
- Update archives are verified with release SHA-256 checksums, including a
  second file verification before installing. Checksums establish file integrity,
  not a separate developer signature. macOS/Linux installers keep the previous
  app in a sibling staging folder for recovery.

The current validation scope and build-tool audit findings are documented in
[docs/VALIDATION.md](docs/VALIDATION.md).
