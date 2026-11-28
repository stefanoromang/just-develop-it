# Validation

## 0.9.0 — Just Develop it, supplied icon and ten everyday tools (November 27, 2026)

- Founder story: matching three-step copy in the README and accessible in-app
  panel, with explicit CollectivIQ availability/billing limits. Sidebar and
  keyboard-palette entry, Escape/close/return actions and 1440/768/390px layouts
  pass desktop checks; no renderer errors. Story parity test brings the local suite
  to **81 passing tests**. The personal “Hello Stefano” greeting stays local.

- App/package/title/menu/artifacts use Just Develop it, keeping the original app ID,
  data folder and Linux executable. Repository renamed to `stefanoromang/just-develop-it`;
  old URLs redirect. Updater accepts the new artifact prefix and prior names.
- Icon source is the user's exact `Downloads/Just Develop it.jpeg`, copied into
  the project; deterministic crop removes the surround and rounds transparent
  corners. No generated substitute. Sidebar/welcome image use the same local PNG.
- **80 tests pass** including file boundaries, private-path/symlink/binary rejection,
  case-insensitive text search, staged/worktree/untracked Git diffs and repository
  root restriction, saved-item validation and private-content export omission.
- Dedicated UI smoke exercises all ten features: palette keyboard selection,
  file preview, project text search, Git diff, recipe save/reuse without execution,
  history/search, output filtering, prompt insertion without send, conversation
  export and focus mode. Developer-tool dialogs checked at 768/390px. Screenshots
  use inert fixtures and are labeled as such, never claimed as live sessions.
- Native IPC tests exercise actual project text/search, private path rejection,
  saved recipe persistence/removal and paged Markdown export projection; existing
  file refuses overwrite. Existing desktop/workflow/native checks pass locally.
- The 0.9.0 Apple Silicon package and its installed user-app copy both launched
  with renderer sandbox enabled, CollectivIQ-key-required model access and engine
  2.2.6. Packaged native IPC and all ten UI feature checks passed against shipped
  app files. Previous app retained in `~/Applications/.ciq-backups/`; data location
  is unchanged. Sample launch/verify/shutdown took about 2.0–2.3 seconds, not a benchmark.
- Native CI exposed classic-scrollbar centering and engine-test startup contention
  not visible with local overlay scrollbars. Stable symmetric scrollbar gutters
  preserve centering; real-engine test files now run serially without weakening
  permissions, credential checks or assertions. Target CI results remain separate
  from successful local validation.
- Search is deliberately bounded and partial results are labeled. Preview is
  plain text, not a file editor; Git has no writes/revert. Command panel is not a
  PTY. Saved recipes/prompts are plain text; history is window-only. No new dependency.
- Native Windows/Linux, Intel Mac and real remote OAuth are not yet established.
  Initial results were incomplete; see the subsequent native-run evidence below.
- [Run 46089873397](https://github.com/stefanoromang/just-develop-it/actions/runs/46089873397)
  on application commit `cd664fa` passed native Apple Silicon and Intel Mac builds,
  desktop/native IPC checks, packaged engine checks and actual app launches. The
  Ubuntu 22.04 job likewise passed unit/UI checks, packaging and sandboxed package
  launch. Later commits at this point changed documentation/test cleanup only,
  not shipped application code.
- That run did not establish Windows package support: its source desktop test
  reported success, then the test process failed to exit and the job was canceled.
  Debian 12/13 and Ubuntu 24.04 downstream checks were skipped by the full-matrix
  dependency. Tests now close the last native dialog and destroy the test window
  before quitting, with watchdogs to report stalls rather than consume a full job.
  The complete gate is being rerun; no stable/all-platform claim is made.
- Downloads remain unsigned/not notarized; preview releases stay excluded from
  automatic updates. Real remote OAuth/provider calls are separate from local
  engine/fixture validation.

## 0.8.0 — familiar MCP setup, protected credentials and scopes (November 26, 2026)

- Compared the actual signed-in CollectivIQ connector form in an agent-owned
  browser tab: name/URL, whole-workspace/personal scope, None/Bearer/OAuth,
  optional OAuth fields, catalog and health controls. No live connector was added,
  enabled, authorized, promoted, deleted or health-checked. Tab closed afterward.
- Just Develop it implements analogous **desktop** controls. Catalog templates
  are local; personal/project scopes do not grant organization access or sync to
  SaaS. Separate authorize/token URL fields and resource overrides are explicitly
  unsupported; the runtime uses discovery/metadata and loopback callback settings.
- TypeScript/Vite build passes. Unit/engine/fixture coverage includes encrypted
  MCP vault restore/remove, explicit session-only mode, corrupted-vault preservation,
  credential/workspace rollback, endpoint-bound keep/re-enter behavior, redaction,
  stable IDs, form validation and catalog/status UI helpers.
- **77 unit/engine/fixture tests pass** locally, with separate desktop, workflow,
  native IPC/UI and saved-history reopen checks. Native Bearer-form add/edit tests
  preserve the stored secret without repopulating it in an input. Tests use inert
  endpoints and local MCP fixtures; no real connector key or paid model call.
- The actual 0.8.0 Apple Silicon package launched with sandbox/renderer ready,
  zero models without a key and engine 2.2.6. A measured launch/verify/shutdown took
  2,283 ms (one smoke run, not a benchmark). Packaged native IPC/UI checks also
  passed against the shipped `app.asar`, including secret add/edit and cleanup.
- The user-installed Mac app was backed up, updated to 0.8.0 and launched; an
  isolated-data smoke run against the installed executable also passed. Existing
  user data paths and credential vaults are unchanged by the installer operation.
- Windows portable wrapper and app both pass `asInvoker`/no-elevation manifest
  inspection, contain the x64 pinned engine and supplied logo, and identify as
  0.8.0. All packaged frontend/native app files match the release source bytes.
- Packaging excludes engines for other operating systems and the CLI shim's
  duplicate executable; a packaging regression test preserves that allowlist.
- A real pinned-engine remote MCP fixture verifies Bearer header delivery only
  after explicit connection and scans generated app/engine files to confirm neither
  the Bearer key nor custom OAuth secret is persisted as plaintext. No paid request.
- Project-scoped MCP is disabled in other locations, including initial session
  creation and after restart; fixture verifies project config cannot auto-start an
  unapproved MCP. Automatic project `opencode.json(c)` discovery is disabled in this
  app and documented as a behavior change, without modifying those project files.
- Desktop tests cover key show/hide, linked/focused error summary, catalog search,
  health/scope cards, retained drafts/history, OAuth form, JSON import, and save
  controls reachable at 1440/768/390px. Native IPC/UI checks include Bearer add/edit
  with existing secret kept, no secret returned, project rejection, disabled health
  checks, MCP OAuth scoping and native quit/cancel behavior. Real remote OAuth is
  not claimed; service availability, token scopes and callback registration vary.
- GitHub workflow dispatch still returns HTTP 422: Actions disabled for this user.
  Windows/Linux distribution stays an explicitly labeled cross-built prerelease,
  not natively tested. Runtime npm audit reports zero findings; existing six
  moderate build-tool findings and unsigned/not-notarized Mac limits remain.

## 0.7.0 — CollectivIQ Just Develop it (November 26, 2026)

- User-facing title, package names, update asset matching and GitHub repository
  are renamed. The original app ID and `CIQ Developer Terminal` data directory
  are preserved for credentials/history continuity; tests assert that boundary.
- Supplied `Downloads/CIQ for Dev.jpeg` is copied to a relative project asset,
  centered in the console and verified loaded at responsive widths. Black is the
  only theme; native settings reject former theme IDs and migrate saved choices.
- The old About/creator/engine panel and links are absent. Free-to-use wording
  distinguishes app access from separately billed API usage; required component
  notices stay bundled. Tests cover both the UI removal and notice inclusion.
- **56 unit/engine/fixture tests pass**, as do desktop/native/history/workflow
  checks locally on macOS arm64. No real key or paid request used.
- The actual renamed Mac package starts, reports sandbox/renderer ready, zero
  models without a key and engine 2.2.6; packaged native IPC checks pass. One
  launch/verify/shutdown run took 2,221 ms (not a benchmark).
- Windows cross-build produces a portable EXE. Static PE resource inspection
  verifies `asInvoker` in both the portable wrapper and actual app executable.
  Bundled app metadata, developer logo, component notices and Windows x64 engine
  are present. Linux package inspection confirms the ELF launcher, executable
  permission and Linux x64 engine. `scripts/inspect-portable.cjs` preserves this
  reproducible static check; it explicitly does not establish native launch.
- Native Windows/Linux CI is blocked: manual workflow dispatch returned HTTP 422,
  **Actions has been disabled for this user**. Cross-built previews must not be
  represented as natively tested. The complete native release gate stays enabled.
- The current Mac app is installed at
  `~/Applications/CollectivIQ Just Develop it.app`, version 0.7.0, with the original
  bundle ID. The former installed 0.3.2 app is preserved at
  `~/Applications/.ciq-backups/before-just-develop-it-20261126-230656/CIQ Developer Terminal.app`.
  Installation used a user-owned folder with no administrator request; the
  original user-data directory and credential files were not moved or deleted.
- The installed app passes the real executable launch/renderer/sandbox/engine
  check; one run took 2,426 ms. GitHub repository and session title are renamed,
  the remote points at `stefanoromang/collectiviq-just-develop-it`, and the local
  project is `~/Documents/CollectivIQ - Just Develop it`.
- Final local deliverables are in `release/CollectivIQ Just Develop it 0.7.0/`:
  Apple Silicon ZIP, Windows x64 portable EXE, Linux x64 tarball, SHA256SUMS and
  a plain-text run/validation guide. Final Windows wrapper/app privilege manifests
  both pass static `asInvoker` checks; final Linux launcher/engine/branding checks
  pass. No native Windows or Linux launch is claimed.
- The packages are attached to an explicitly marked, non-latest
  [v0.7.0 portable prerelease](https://github.com/stefanoromang/collectiviq-just-develop-it/releases/tag/v0.7.0).
  No stable release gate or OS security policy was disabled.

| Final package | SHA-256 |
|---|---|
| Mac arm64 ZIP | `350e6aaa35fd73e003c576774c16e106736df2b17bec85c45dc0dbe413be9b15` |
| Windows x64 portable | `7f283014e82b511a652ce7cf2a0a7b2192969546b73935c7ed8c1e0322a3b167` |
| Linux x64 tarball | `77eb8dab1d7a88d74c55213c224b1e3ccf4d8c28da6d4561a8b35711f7b3b5c0` |

Historical sections below refer to previous names, multicolor styles and releases;
they do not override the current product name, black-only UI or gateway-only access.

## 0.6.0 — console redesign, seven themes, CollectivIQ only (November 26, 2026)

- REA captured Jan's public site and confirmed the declared hero wait. Its
  published app screenshot was visually inspected as a reference. Scope, Evidence
  IDs, failed ambiguous waits and limitations are retained in `DESIGN-0.6.0.md`.
  No installed Jan application, paid provider or account was inspected.
- TypeScript/Vite production build and **53 unit/engine/fixture tests pass** locally.
  Tests include all seven theme IDs and native persistence, semantic-token
  coverage, CollectivIQ-only policy despite caller-supplied provider IDs, legacy
  session identity preservation and untouched/unread third-party vault bytes.
- Electron desktop checks switch all seven themes, verify selected states and
  normal/muted/quiet text against canvas/sidebar/surface at >=4.5:1, plus primary
  button text at >=4.5:1. Responsive workspace and key/import/appearance dialogs
  are checked through 390px. This is targeted testing, not WCAG certification.
- Native IPC rejects all removed `provider.*` routes, checks exact gateway key
  use, catalog failure preservation, model restrictions, actual theme persistence
  and invalid-theme rejection. MCP sign-in is separately checked to remain scoped
  to an MCP integration. No real key or external OAuth was used.
- Saved history opens/reopens; model/project switching, draft isolation, final
  command output, engine restart and native close/cancel behavior pass locally.
- Packaged macOS arm64 0.6.0 is built in `release/0.6.0/` without replacing the
  finished 0.4.0/0.5.0 outputs. Actual launch reports renderer ready, sandbox on,
  OpenCode 2.2.6 and zero models without a key. Packaged native IPC, saved-history
  and workflow tests pass. One launch/verify/shutdown run took 2,400 ms.
- ZIP SHA-256: `48d10fffea5d4f0c16f5791976a9c0931e6aca1d5a987af2b3cc9fc59a16982f`.
- Runtime `npm audit --omit=dev` reports zero vulnerabilities; six moderate
  electron-builder/minimatch-chain build-tool findings remain. No forced downgrade.
- The command panel remains an output panel, not a PTY. No benchmark superiority,
  live gateway generation, notarization or native Windows/Linux execution for
  0.6.0 is established by these Mac checks. Cross-platform release gates remain.

Earlier validation sections are historical and include removed third-party model
setup; the current release allows only CollectivIQ Developer/Gateway keys.

## 0.5.0 — API-key-only workspace, November 25, 2026

- TypeScript/Vite build and **52 unit/engine/fixture tests pass** locally on macOS
  arm64. Added regression checks for removing legacy keyless catalogs without
  losing conversation links/notes; mandatory keys for every provider; hiding
  disconnected catalogs; and real-engine deny-by-default model policies.
- Native startup from a legacy `freeEnabled` fixture shows no available models.
  The removed `free.enable` IPC action and attempts to connect the built-in
  keyless provider are rejected. Provider list excludes it.
- Desktop smoke tests pass at 1440/1024/768/390px, including CollectivIQ setup,
  key visibility toggling and narrow-dialog overflow checks. No captured renderer
  console errors. Browser caches for desktop/history/workflow tests are isolated.
- Workflow checks pass for the inline model picker, search/selection, project
  switching, drafts and final command output. Native checks verify the CollectivIQ
  dialog's alternate-provider flow and key input for Anthropic, MCP preview/import,
  engine restart and cancel/confirm quit. All use fixtures, not real model keys.
- Legacy saved history still opens/reopens with structured errors; its unavailable
  model is clearly identified rather than silently replaced. No user conversations
  or notes are deleted by migration.
- The macOS arm64 ZIP is built under `release/0.5.0/`, leaving the finished 0.4.0
  app/ZIP untouched. Packaged native IPC, saved-history reopen and bundled-engine
  checks pass. An actual app launch reports version 0.5.0, renderer ready, sandbox
  enabled, zero models without credentials and `authentication: api-key-required`.
  One launch/verify/shutdown run took 2,691 ms; not a comparative benchmark.
- ZIP SHA-256: `2552eb0472d0a096283b5d7afe34f12b2d0fdf25eb2ebbc44e0a52ac6ed07d1b`.
- Cross-platform 0.5.0 packaging is not established by these local tests. Existing
  no-admin installer settings and complete release gate remain. Signing/notarization,
  live provider key acceptance and third-party OAuth are not tested.

Historical records below describe earlier behavior, including removed free-model
access, and do not override the current API-key requirement.

## 0.4.0 — November 25, 2026

- TypeScript/Vite production build passes. **49 unit/engine/fixture tests pass**,
  including new MCP import validation, all-or-nothing duplicate protection,
  environment/header reference restrictions, project search and missing folders.
- Local macOS arm64 Electron checks pass: responsive desktop (1440, 1024, 768,
  390px), saved conversation reopen, native IPC, project pin/filter/search,
  keyboard switcher, per-conversation draft isolation, final command-output
  draining/exit status, MCP dialog layouts, and unfinished-work close guard.
- Native quit/cancel regression verifies that canceling close preserves both the
  draft and engine PID; confirming close stops the owned engine cleanly.
- Native IPC validates MCP preview/import/edit/remove using inert disabled remote
  configurations; no third-party MCP is contacted. The existing real local MCP
  fixture still verifies explicit connect/disconnect and restart persistence.
- Packaged macOS app builds and its bundled engine resolves inside
  `app.asar.unpacked`. Actual packaged launch reports app 0.4.0, OpenCode 2.2.6,
  renderer ready, sandbox enabled and 10 free catalog models. One measured
  launch/verify/shutdown run took **3,062 ms**; this is not a comparative benchmark.
- `npm audit --omit=dev`: zero reported runtime dependency findings. Full audit
  still reports six moderate build-only electron-builder/minimatch-chain findings.
  No forced downgrade or unverified dependency override was applied.
- Release workflow now runs on main/PRs and requires native Apple Silicon/Intel
  Mac, Windows x64 and Ubuntu 22.04 packaging; Ubuntu 24.04 packaged launch; Debian
  12/13 non-root containers; and all five checksummed artifacts before publishing.
  **Cross-platform 0.4.0 results are blocked:** no run appeared after the push,
  and manual workflow dispatch returned GitHub HTTP 500. No 0.4.0 release was
  published; the existing complete 0.3.2 release remains available. Previous
  releases do not establish that these source changes passed on other OSes.
- No user production app, user database or credential vault was changed. Drafts
  remain memory-only; close confirmation is not disk persistence. No live paid
  generation, real remote OAuth, signing/notarization or bare-metal Linux check.
- Local deliverable: `release/CIQ-Developer-Terminal-0.4.0-mac-arm64.zip` plus
  `release/SHA256SUMS-darwin-arm64.txt`. No incomplete Mac-only GitHub release
  was substituted for the required cross-platform release.

Earlier validation records below are historical, not current release guarantees.

## 0.3.2 saved-history crash regression

- Reproduced React error #31 from a saved tool error with object keys `type` and
  `message`, using a read-only SQLite snapshot of the affected workspace.
- Before the fix, both the snapshot and a synthetic saved-history fixture
  entered the recovery screen. After the fix, the snapshot rendered 27 messages
  without a renderer error, and the fixture passed opening/reopening checks.
- Structured errors and legacy strings are now explicitly supported in the
  renderer's types and formatted as text. Unit checks include malformed errors
  and confirm raw response bodies are not used as fallback messages.
- Saved-history UI checks are included in source/packaged platform jobs and
  Debian 12/13 jobs. No user database, prompt or API key is included in fixtures.

The earlier stability workflow passed Windows, macOS, Ubuntu, Debian 12 and 13:
[run 42431803521](https://github.com/stefanoromang/ciq-developer-terminal/actions/runs/42431803521).

## 0.3.1 stability work

- 41 tests pass locally. New regression coverage: concurrent engine requests,
  canceling startup on shutdown, locked-key free-mode fallback, avoiding redundant
  config writes, serialized work after failures, and a 100-event refresh burst
  producing two non-overlapping refreshes.
- Local desktop and native bridge checks pass, including diagnostics and sandbox
  assertions. Engine and UI failures have recovery controls.
- The actual packaged macOS executable starts, serves a ready engine, verifies
  sandbox status and exits cleanly. One measured run took 3,986 ms end-to-end.
  Native IPC restart tests verify a new engine PID and preserved projects.
- 0.3.0's Windows and macOS CI jobs passed, but Ubuntu's screenshot capture failed
  with `UnknownVizError`, so release publication was blocked. The Linux test
  harness now uses software rendering and a DBus session under Xvfb, preserving
  Chromium's sandbox. The production app retains normal hardware acceleration.
- 0.3.1 adds actual packaged executable launch checks and Debian 12/13 Docker
  userland tests running as non-root. Consult the new workflow results before
  treating those checks as passed. Container validation is not bare-metal validation.
- Performance changes remove redundant requests/config reloads and parallelize
  independent catalog/permission reads; universal latency or RAM improvements
  have not been benchmarked.

## 0.3.0 local validation

- 35 unit/engine/fixture tests pass on macOS arm64. Coverage includes six import
  sources, multi-root JSONC workspaces, SQLite WAL snapshots, unavailable folders,
  duplicate detection and preservation of existing notes/conversations/files.
- Actual native safeStorage encrypt/decrypt persistence is checked through
  Electron with a non-production fixture key. No fixture key is committed or
  written to workspace JSON. Corrupt-vault preservation and session-only expiry
  are unit tested.
- Import discovery runs in a worker and is exercised through the native IPC/UI
  path. Responsive import-dialog checks pass down to 390px; no renderer errors.
- The local machine's discovery scan found four accessible folders with no
  warnings. This establishes current OpenCode metadata compatibility here;
  other source formats are covered by fixtures, not installed-app validation.
- Update tests cover platform checksums, actual HTTP checksum redirects,
  modified-download rejection, portable selection, and a real staged directory
  replacement preserving the old installation.
- Live free-model generation encountered HTTP 429 from OpenCode. Catalog
  discovery succeeds; live quota and provider availability remain external.
- Cross-platform 0.3.0 evidence is recorded by the tag's Actions run. The workflow
  publishes only after all packaging jobs succeed. No Debian-host test or
  universal end-user updater guarantee is claimed. Signing remains outstanding.

The earlier 0.2.0 tag build passed on macOS ARM64, Windows X64 and Ubuntu X64:
[run 42429517845](https://github.com/stefanoromang/ciq-developer-terminal/actions/runs/42429517845).
The 0.3.0 source includes further import, vault and updater fixes.

## 0.1.2 Windows / Linux native build validation

Build evidence: [GitHub Actions run 42423455785](https://github.com/stefanoromang/ciq-developer-terminal/actions/runs/42423455785),
source commit `30409263d1a310af58d16206ccbd663144ab0bea`.

- **Windows x64 job succeeded:** 13 engine/unit/fixture tests, desktop renderer
  and native IPC smoke tests, NSIS + portable packaging, packaged engine and
  native app smoke tests, silent per-user installation into `LOCALAPPDATA`,
  then engine and native app checks from that installed directory. The hosted
  CI account's privileges do not establish behavior on every managed Windows
  machine; no-elevation configuration is additionally asserted by local tests.
- **Linux x64 job succeeded on Ubuntu 22.04:** the same 13 engine/unit/fixture
  tests, sandbox-enabled desktop/native tests under Xvfb, tarball packaging,
  packaged engine/native checks, and checksum generation.
- **Not tested on a Debian host:** modern Debian desktop environments remain
  subject to shared-library and user-namespace sandbox requirements.
- **macOS job unavailable:** the `macos-14` runner configuration was rejected
  before execution. The overall workflow therefore did not pass as a whole;
  Windows and Linux jobs each passed independently. The existing 0.1.1 local
  macOS validation remains the published Mac download's evidence.
- Two later packaging-configuration assertions pass locally (15 tests total);
  those test-only additions were not in the 13-test CI binary build commit.
- Downloads are unsigned preview artifacts. No real CollectivIQ key or live
  provider generation was used in these checks.

Downloaded CI artifacts were checked against their runner-generated SHA-256
files before release upload:

| File | Bytes | SHA-256 |
|---|---:|---|
| Windows x64 setup | 425,260,012 | `eed7f40c5d1065b598412fe40b6769638134ac6da97b429457f0a441a7cbf4f4` |
| Windows x64 portable | 395,996,098 | `5f8c42381e0fd443eacbf5335434445a32f356a496dda3be9c4eccdecc7349db` |
| Linux x64 tar.gz | 594,110,773 | `cced0b01cd6df362646533ad50b7ddd2a55ac9c65c5af55535bc008c6b3cb259` |

The Linux archive's launcher is mode `0755`, under the top-level folder
`CIQ-Developer-Terminal-0.1.2-linux-x64`; member paths were checked for absolute
paths and `..` traversal. No claim of a smaller footprint than OpenCode is made.

The sections below retain the original macOS delivery record and its then-current
release blockers; they do not override the newer platform evidence above.

## 0.1.1 creator-branded update

- Creator metadata, sidebar credit and Settings attribution identify **Stefano Roman Gunness** as creator of the independent CIQ interface.
- README, Settings and `docs/OPENCODE.md` link to the original OpenCode source and official documentation. OpenCode engine authorship is not attributed to Stefano.
- All 13 tests, desktop renderer checks, native IPC checks and packaged-engine checks were rerun successfully for 0.1.1.
- The updated macOS arm64 app was installed at `~/Applications/CIQ Developer Terminal.app` and confirmed running. Existing app data was left untouched; the previous preview was preserved as a sibling backup.
- `CIQ-Developer-Terminal-0.1.1-mac-arm64.zip`: approximately 220 MiB.
- SHA-256: `9f112cc4a6937cbbbd486b5beca8940be7f637abb171fd10c3930876a5835f34`.
- Public repository: https://github.com/stefanoromang/ciq-developer-terminal
- The following original delivery record concerns 0.1.0; signing and platform limitations still apply.

## Delivered locally

- Source project: `ciq-developer-terminal/`.
- Installed app: `~/Applications/CIQ Developer Terminal.app` on the developer's Mac.
- Built platform: **macOS arm64** only.
- Portable ZIP: `release/CIQ-Developer-Terminal-0.1.0-mac-arm64.zip` (approximately 220 MiB compressed; 481 MiB installed).
- ZIP SHA-256: `790596d5a32177a90199f008e688304f929e2c342bcd7359eccfeb9f44746fa6`.
- Installation ran as the ordinary user, created `~/Applications`, and requested no administrator password. It did not overwrite an existing app or alter system OpenCode.
- App launched with macOS `open`. First-run key entry is user-operated. No real key was read, created, copied from another app, or submitted by this build task.

## Passing checks

`npm test`: **13 tests**, including:

- Dynamic catalog parsing/filtering, authentication errors, credential redaction boundaries and manual/daily/weekly refresh timing.
- Encrypted-vault semantics, session-only keys and rejecting Linux's insecure `basic_text` backend. These vault unit tests use a deterministic encryption fixture; native OS secure storage availability is separately checked below.
- Preservation of corrupt settings, canonical project paths, project-note isolation and reopening.
- MCP input validation and V2 engine configuration.
- Real pinned OpenCode 2.2.6 startup, authentication, app-specific config paths, session persistence, harmless local shell execution and process shutdown.
- **Real engine + local mock OpenAI endpoint:** streaming completion, real engine tool-call decoding, a permission request before `read`, Allow once, tool result and final projected assistant response. No paid gateway call is used or implied.
- **Real engine + local inert MCP server:** initially disabled, explicit connect, connected state, persistence across restart and disconnect.

`npm run test:desktop`:

- Responsive screenshots at 1440×960, 1024×800, 768×1024 and 390×844; no document horizontal overflow at those sizes.
- Font loading, sidebar pages, key onboarding dialog and focused modal control.
- No renderer Node `require`; zero captured renderer console errors.
- Screenshots inspected in `test-results/`. This test runs the honest offline renderer-preview mode; it does not simulate a connected user account.

`npm run test:native`:

- Actual main process + sandboxed preload + renderer.
- Native `state` and `engine.info` IPC succeed; unsupported preload action rejected.
- Renderer has neither `require` nor `process`; no browser-preview badge appears.
- First-run onboarding shown, no saved key exposed, **native macOS secure storage reports available**.
- Owned engine process is gone when the app quits.

`npx electron scripts/verify-package.cjs`:

- Launches the engine through the module inside the packaged ASAR, resolving to the actual executable in `app.asar.unpacked`.
- Confirms version 2.2.6 and owned shutdown. This caught and fixed the npm-bin-shim packaging problem before installation.

`npm audit --omit=dev`: **0 reported runtime dependency vulnerabilities** at validation time.

## Not established / release blockers

- **Live CollectivIQ key validation or generation:** not tested without a user-supplied key. The documented gateway protocol and model-catalog semantics are implemented; exact account entitlement, tool support, pricing and Best of the Best availability remain provider-dependent.
- **Windows and Debian runtime/installer behavior:** build configurations and a multi-OS CI workflow are supplied, but no Windows/Linux artifact has been built or tested here. Debian system desktop libraries/user-namespace sandbox availability can require IT support on restricted machines.
- **Signing/notarization:** no Developer ID identity is available. The macOS build is unsigned/not notarized; distribution security prompts can occur. No Gatekeeper bypass was installed.
- **MCP OAuth against a real provider:** interface and documented API flow implemented, not live-authorized. Header-key MCP credentials are not implemented.
- **Accessibility audit:** focus handling and responsive behavior tested; no claim of complete WCAG certification. The marketing-site checker is not applicable to a full-height installed application with sidebar/dialogs; Electron-native screenshot checks were used instead.
- **Performance versus OpenCode:** not benchmarked. No claim that this Electron-based preview is lighter, faster or fully feature-equivalent. Frontend JS: approximately 475 KiB before gzip; CSS: approximately 38 KiB; the installed app is approximately 481 MiB.
- **Build tooling audit:** full `npm audit` reports six moderate findings, all in electron-builder's build-only minimatch dependency chain. No forced major downgrade or unverified overrides were applied. Review and update the packaging toolchain before public release.

## Request checklist

| Requirement | Status |
|---|---|
| CIQ name, official corner logo, neon CollectivIQ palette | Implemented |
| Left-side projects, conversations, memory, MCPs and model library | Implemented |
| Only CollectivIQ key required, endpoint preconfigured | Implemented; live key flow awaits user |
| Developer vs Standard key distinction | Implemented |
| Dynamic model picker, daily/weekly/manual discovery | Implemented; fixture-tested |
| Persistent project context | Explicit editable local notes + engine history; no automatic semantic memory |
| Tool execution approvals | Implemented and fixture-tested with real engine |
| macOS user installation | Installed and locally tested (arm64) |
| Debian and Windows no-admin packages | Configuration/workflow supplied; builds and platform validation outstanding |
| Faster/lighter than OpenCode, full copy/parity | Not established; preview is intentionally narrower |
