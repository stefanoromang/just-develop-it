# Just Develop it

**Your code. Your tools. Your next good idea.**

Just Develop it is a free-to-use desktop developer workspace that brings
CollectivIQ-powered coding conversations, local project tools, a command panel,
Git inspection and MCP connections into one focused black interface.

Bring your CollectivIQ Developer/Gateway API key, open a project folder, choose
one of the models available to your account, and work in **Build** or **Plan**
mode. Inspect files, find text, review changes, reuse commands and keep project
context close—without automatically running a saved command or sending a prompt.

This is an AI-assisted project workspace with a non-interactive command panel,
**not a full terminal emulator or a replacement for every feature of an IDE**.

Use the app at no cost, for personal or business work. Reusing, modifying or
redistributing the original app or its design requires permission. CollectivIQ
API usage is separate and follows your account's pricing and quotas.

**Quick start:** connect CollectivIQ → open a folder → choose a model → build.

**Source version: 0.9.0** · [Published downloads](https://github.com/stefanoromang/just-develop-it/releases)
· [Build status](https://github.com/stefanoromang/just-develop-it/actions/workflows/build.yml)
· [Developer tools](docs/DEVELOPER-TOOLS.md) · [MCP guide](docs/MCP-CONNECTORS.md)
· [Security](SECURITY.md)

> **Release status:** 0.9.0 is implemented in source and locally tested on Apple
> Silicon macOS. Its distribution checks are still in progress; there is no
> published 0.9.0 download yet. The most recent published preview is
> [0.8.0](https://github.com/stefanoromang/just-develop-it/releases/tag/v0.8.0).

![Just Develop it with the supplied app icon and a focused black developer workspace](docs/images/just-develop-it-workspace-0.9.0.png)

## The story behind it

**Why Stefano Roman Gunness built Just Develop It, in 3 steps.**

### More freedom. Less friction.

Stefano Roman Gunness built Just Develop It around a simple belief: developers
should spend their energy creating, not managing the tools that are supposed to
help them.

### 1. Give developers their focus back.

A good idea deserves momentum. Moving between AI platforms, rebuilding context
and juggling separate subscriptions can interrupt it. The starting point was clear:
bring projects, conversations and everyday developer tools into one focused
workspace. Less setup between you and your next useful change.

### 2. Let the work choose the model.

No single model needs to be your answer to every task. Choose from the models
available through your CollectivIQ account: explore an approach with one, switch
to another for a fresh perspective, or use different models in separate
conversations within the same project. Move to a different project with its own
conversations, model choices and notes. Your workflow should adapt to the work—not
the other way around.

### 3. Make freedom part of the workflow.

The goal is fewer separate AI subscriptions and platforms to manage, not another
place to start over. One CollectivIQ connection brings your available models into
a workspace where you decide what to use, what to connect and when to run it.
Keep your projects organized, carry your ideas forward and spend more time turning
decisions into working software.

**Build with the model that fits. Switch when the work changes. Keep moving.**

The app is free to use. Model availability, API usage charges and limits depend on
your CollectivIQ account. Access is not unlimited, and individual model
subscriptions are not included or required by this app.

*In the app, choose **The story behind it** in the sidebar or command palette.*

![The three-step story behind Just Develop It](docs/images/story-behind-it-0.9.0.png)

## Ten new everyday developer tools in 0.9.0

| Feature | What you can do | Control and scope |
|---|---|---|
| **Command palette** | Search workspace actions; use arrow keys and Enter to open them | ⌘/Ctrl Shift P; project-only actions require a selected folder |
| **File explorer and previews** | Browse folders and read local text without leaving the workspace | Read-only; excludes symlinks, known private paths and generated folders |
| **Project text search** | Find literal text across files, with filenames and line numbers | Case-insensitive; click to preview; bounded scanning reports partial results |
| **Git status and diffs** | Inspect branch/status, working-tree changes, staged changes and untracked text | Read-only; no staging, commits, checkout or revert; Git must be installed |
| **Saved command recipes** | Create, edit, delete and reuse named commands for each project | Selecting fills the command input; you separately press Run |
| **Searchable command history** | Find, reuse or clear the last 100 unique submitted commands per project | Window-session only; not written to disk |
| **Terminal output search** | Show only lines matching your search without losing captured output | Local filtering; does not change the running command |
| **Markdown conversation export** | Save the complete conversation through a native Save dialog | Omits tool results, private reasoning and injected notes; refuses overwrites |
| **Project prompt library** | Create, edit, delete and insert reusable prompts into the composer | Project-specific; you review and Send; existing drafts get replacement confirmation |
| **Focus mode** | Hide navigation, context/status bars and starter suggestions | ⌘/Ctrl Shift F; visible Exit focus control; no change to permissions |

Recipes never auto-run and prompts never auto-send. Saved items are plain text,
not credential storage. [Guide and safety limits](docs/DEVELOPER-TOOLS.md).

<details>
<summary>Screenshots: command palette, files, Git and saved commands</summary>

![Keyboard-first command palette](docs/images/just-develop-it-palette-0.9.0.png)
![Read-only project file explorer](docs/images/just-develop-it-files-0.9.0.png)
![Read-only Git changes and diff viewer](docs/images/just-develop-it-git-0.9.0.png)
![Project-specific saved command recipes](docs/images/just-develop-it-commands-0.9.0.png)

</details>

*Actual UI captures using inert test fixtures. “Fixture” is not a live model;
example Git contents and connector statuses are controlled test data.*

## Downloads and platform status

Use files actually attached to a [GitHub Release](https://github.com/stefanoromang/just-develop-it/releases).
GitHub's automatically generated source-code ZIP is **not** a ready-to-run app.
Historical downloads retain the product name used when they were released.

| Platform | Distribution | Current status |
|---|---|---|
| **macOS Apple Silicon** | ZIP; extract the app into `~/Applications` | 0.9.0 native CI and local package launch passed; publication pending |
| **macOS Intel** | ZIP target | 0.9.0 native CI and package launch passed; publication pending |
| **Windows x64 portable** | EXE; no installer or administrator installation | Native checks for 0.9.0 not complete; 0.8.0 cross-built preview is published |
| **Windows x64 setup** | Optional per-user installer target | No 0.9.0 installer published; portable remains the no-install choice |
| **Debian / Ubuntu x64** | Tarball; extract and run `ciq-developer-terminal` | Ubuntu 22.04 package launch passed; Ubuntu 24.04 and Debian checks pending; 0.8.0 preview is published |

The complete release gate covers both Mac architectures, Windows user packages,
Ubuntu 24.04 launch checks and Debian 12/13 non-root container checks. A configured
workflow is not proof of a passing release: see the
[actual Actions results](https://github.com/stefanoromang/just-develop-it/actions).
Local macOS success does not establish Windows or Linux compatibility.

Downloads are **unsigned**, and macOS previews are **not notarized**. Do not disable
OS security protections to install them. SHA-256 checksums establish download
integrity, not a separate publisher signature. Prereleases require manual
installation; the automatic updater excludes them.

See [download instructions](docs/DOWNLOADS.md),
[0.9.0 release notes](docs/RELEASE-0.9.0.md) and [validation](docs/VALIDATION.md).

> **Updating from 0.1.2:** 0.1.2 has no updater. Install the latest release once manually.
> From 0.2.0 onward, CIQ checks its GitHub releases about twice a week and can
> download and install newer versions itself.

## Features

- **CollectivIQ only.** Connect your CollectivIQ Developer/Gateway key before
  using a model. No third-party provider keys, keyless models or silent fallback.
- **Black-only console:** the supplied Just Develop it artwork is centered above
  the composer and used as the app icon. No theme switching or light-mode fallback.
- **A quieter console:** centered composer, compact model picker, readable chat,
  native macOS titlebar controls and separate CollectivIQ gateway branding. Inspired by Jan's
  published app layout, not a copy of its assets or code.
- **Simple setup:** connect CollectivIQ → open a project → choose a model. Keys
  stay in CIQ's encrypted vault or memory and are injected only into its engine.
- One left sidebar for projects, conversations, models, MCPs and memory.
- **Fast project switching:** ⌘/Ctrl P, keyboard navigation, path search, pinned
  projects, sidebar filtering and a persistent project context bar.
- **MCP setup without guesswork:** name, URL, personal/project scope and clear
  None / Bearer key / OAuth choices. Secure credential storage, local catalog
  templates, health rechecks and clear connection cards. JSON import and local
  commands remain available. New/edited/imported servers start disconnected.

  ![MCP connection cards showing actual status, personal and project scopes, search and connection controls](docs/images/mcp-connections-0.8.0.png)
  *UI test fixture shown; this is not a live connection to example.com.*
- **Safer unfinished work:** per-conversation drafts for the window session,
  close confirmation, and command output drained through the final exit status.
- **Import projects in bulk** from Claude Code, Codex, Cursor, OpenCode,
  VS Code and Windsurf. Discover local folders, select all or search/filter,
  and bring them into the sidebar. Choose folders from any other app too.
- Keys are **saved securely by default** when OS encryption is available.
  The connection card distinguishes saved keys from session-only access.
- Daily, weekly or manual model checks, without changing conversation models automatically.
- Persistent local conversations and explicit, editable per-project notes.
- Permission requests before agent tools execute.
- **Automatic update checks** against this repository's releases, with
  checksum verification and a user-triggered restart.
- User-level installation; no administrator installer elevation.

### What you can use it for

- **Explore an unfamiliar project:** inspect files/search results yourself, or ask
  your selected model to explain architecture and how to run it.
- **Plan before editing:** choose Plan mode, describe the change, and use editable
  project notes to keep conventions and decisions available in later prompts.
- **Implement and review:** use Build mode, approve agent tool actions explicitly,
  inspect Git diffs and run a saved test command when you are ready.
- **Keep repetitive work close:** save project-specific test/build commands and
  review prompts instead of repeatedly retyping them.
- **Connect project tools:** add documentation, repository and custom MCP servers,
  with authentication and local project scope under your control.

Example prompts: “Explain this repository without changing files”, “Plan the
smallest fix and ask before editing”, or “Review my changes for bugs and missing
tests”. Prompt suggestions are starting points, not guarantees of model behavior.

### MCP connections in detail

Add a remote URL, configure a local executable/argument array, or review an
imported Claude/Cursor/OpenCode JSON/JSONC server map. Remote setup supports:

- **None**, **Bearer API key**, or **OAuth browser sign-in**.
- **Personal on this computer** or **one project only** local scope.
- Separate OS-encrypted connector credentials, or explicit session-only storage.
- Discovery-based OAuth with supported custom client/scopes/metadata/callback settings.
- Local catalog templates for **DeepWiki**, **Context7** and **GitHub**.
- Connection search/filter, actual reported health, re-check, connect/disconnect,
  edit and removal controls.

Saving/importing does not authorize a new connection. Editing disconnects a
connector until you explicitly reconnect. Catalog entries are setup templates,
not a synchronized organization catalog. Desktop scopes do not grant team access
or create cloud organization connectors. Arbitrary separate OAuth authorize/token
URLs and resource overrides are unsupported. See the [MCP guide](docs/MCP-CONNECTORS.md).

## First five minutes

1. Download a published package for your platform, or build the current source.
2. Open a local project folder, or import existing folders from another coding app.
3. For AI work, connect your **CollectivIQ Developer/Gateway key** and choose a
   model exposed by your account. Local file/search/Git tools need no model call.
4. Open the **Command palette** to inspect files, search, view Git changes, or save
   a command/prompt for that project.
5. Review a prompt or command before Send/Run. Add MCP tools only when needed and
   approve model-requested tool actions in the interface.

## What you need

- A **CollectivIQ Developer/Gateway API key**. Other provider keys are not accepted.
  You can browse projects and existing conversations without a key,
  but generation requires a key connected inside CIQ. CollectivIQ charges apply.
- macOS, a desktop Debian/Linux environment, or Windows supported by Electron 45 and the bundled engine.
- Local MCP commands may need separately installed runtimes. No npm, Python, Git or system-library installation happens silently.

The CollectivIQ endpoint is preconfigured as `https://api.prod.collectiviq.ai/v1`.
When a key is supplied, the app validates it with `GET /models`. **Standard
platform keys are not model gateway keys.** Best of the Best is offered only if
the catalog exposes it. No model IDs are invented or hard-coded.

## Build

Use Node 24 or newer, on the OS and architecture you are packaging:

```sh
npm ci
npm run build
npm test
npm run test:desktop
npm run test:workflow
npm run test:devtools
npm start
```

If your npm installation blocks dependency lifecycle scripts, review `node_modules/@opencode/cli/postinstall.mjs`, then run it explicitly. It selects and verifies the pinned native engine for the current OS/CPU:

```sh
node node_modules/@opencode/cli/postinstall.mjs
```

## User-only installation

### macOS

```sh
npm run package:mac
npm run install:user
open "$HOME/Applications/Just Develop it.app"
```

The installer creates `~/Applications/Just Develop it.app`, never writes to system `/Applications`, and refuses to overwrite an existing app. For distribution, build the ZIP on macOS and have the developer sign and notarize it. **This local preview is unsigned/not notarized**; Gatekeeper can warn. Do not disable Gatekeeper or strip quarantine as an installation step.

### Debian / Ubuntu Linux

```sh
npm run package:linux
npm run install:user
```

Produces a portable tarball, with user installation under `~/.local/opt/ciq-developer-terminal`, a `~/.local/bin` launcher, and a user desktop entry. No `apt`, `.deb` installation, root or `sudo`. Electron still needs normal desktop system libraries and a working unprivileged Chromium sandbox. Restricted systems without those prerequisites may need IT support; **CIQ does not fall back to `--no-sandbox`**.

For a downloaded Linux tarball, extract it to a new directory and run `./ciq-developer-terminal` there; no installation is required. User desktop-entry installation is optional.

### Windows

```powershell
npm run package:win
```

Run the generated NSIS setup as a normal user, choosing a folder inside your profile, or use the portable executable. `perMachine:false` and `allowElevation:false` prohibit installer elevation. Unsigned builds can trigger SmartScreen. Windows packaging must be validated on Windows; a macOS build does not establish Windows support.

For **no installation at all**, choose `windows-x64-portable.exe`: double-click
it as your normal user. No administrator credentials are requested. To build only
that package on Windows, run `npm run package:win:portable`.

For Debian/Ubuntu, the `linux-x64.tar.gz` download is likewise portable: extract
into a folder you own and run `ciq-developer-terminal`. No installer or root login.

The workflow in `.github/workflows/build.yml` builds native artifacts on separate OS runners. A configured workflow is not evidence that every target has passed validation; check the Actions results and release notes.

## Workflow

1. Click **Connect CollectivIQ**. Paste your CollectivIQ Developer/Gateway key.
2. Open a project folder. In **CollectivIQ models**, manage the connection;
   choose a model directly from the composer’s model picker.
3. Optionally enable tools for gateway models whose catalog omits capability
   metadata, **only if your gateway supports OpenAI tool calls**. Unknown models
   otherwise start chat-only; declared chat-only models never get tools forced on.
4. Choose a model, then open a project folder. Each project has its own
   conversation list and editable notes.
5. In **MCP connections**, choose **Add MCP server** or **Browse catalog**. Give it
   a display name, full endpoint, local scope and authentication. Save, then
   explicitly Connect/Sign in. Bearer credentials and optional OAuth client
   secrets can use OS-protected storage or memory only. Advanced headers/env use
   `{env:NAME}` references. Local commands execute as your user. See the
   [connector guide](docs/MCP-CONNECTORS.md) for limits and troubleshooting.
6. Choose daily, weekly or manual model refresh. Checks happen while CIQ is open and catch up after relaunch. The previous successful inventory survives failures. Existing conversation selections never change automatically.
7. CIQ checks this repository's GitHub releases about twice a week, catches up
   on launch, and downloads a newer version when one exists. The download is
   SHA-256 verified. CIQ asks before restarting to install; it does not silently
   replace itself mid-session.

### Import existing projects

Click **Import projects** under Projects in the sidebar, then **Find projects**.
CIQ reads local project metadata in a background worker, merges duplicate paths,
and lets you import the selected directories together. **Choose folders…** also
supports multiple folders from any editor. Existing CIQ notes and conversations
are preserved when a project is reopened.

Files stay in their original directories, including Git history and local
instruction files. This is folder import, not conversion of proprietary chat
histories or cloud-only Claude Projects. Remote-only workspaces must be available
locally. App metadata formats can vary; manual folder selection is always available.
See [supported import sources](docs/RELEASE-0.3.0.md#import-your-projects).

Use **⌘/Ctrl P** to switch projects by name/path, with ↑/↓ and Enter, or
**⌘/Ctrl K** to include conversation titles. Pin frequent projects and filter the
sidebar. Each conversation keeps its own unsent draft while the window stays open;
drafts do not persist after quitting. The context bar shows the selected folder
before you send a prompt or run a command. **⌘/Ctrl `** toggles the command panel.

## Keyboard shortcuts

| Action | macOS | Windows / Linux |
|---|---|---|
| Command palette | ⌘ Shift P | Ctrl Shift P |
| Search projects and conversations | ⌘ K | Ctrl K |
| Switch project | ⌘ P | Ctrl P |
| Open project folder | ⌘ Shift O | Ctrl Shift O |
| Toggle command panel | ⌘ + backtick | Ctrl + backtick |
| Toggle sidebar | ⌘ + backslash | Ctrl + backslash |
| Focus mode / exit focus | ⌘ Shift F | Ctrl Shift F |
| Settings | ⌘ , | Ctrl , |
| Send prompt | Enter | Enter |
| New line in prompt | Shift Enter | Shift Enter |

Searchable pickers support arrow keys and Enter. Escape closes a dialog; visible
focus indicators and native modal focus handling are retained.

## Local storage, credentials and data flow

| Information | Where it lives | Important boundary |
|---|---|---|
| Project folders and Git repositories | Their original filesystem locations | Import links folders; it does not move source files |
| Conversations | The app's isolated local coding-engine data | Model prompts/context still travel to the selected CollectivIQ gateway model |
| Project notes, command recipes and prompt library | Local workspace metadata | Plain text; never use recipes/prompts as credential storage |
| CollectivIQ gateway key | OS-protected encrypted vault, or session memory | Separate from connector credentials; no third-party model key fallback |
| MCP Bearer/client secrets | Separate encrypted connector vault, or session memory | Renderer receives credential status, not saved secret field values |
| Drafts and command history | Current window memory | Forgotten when the window closes; history can be cleared explicitly |
| Exported Markdown | File you choose in the native Save dialog | May contain sensitive conversation text; review before sharing |

The renderer is sandboxed and the owned local engine uses a random loopback API
password with isolated config/data/cache paths. This does **not** sandbox local
tools from your OS account: approved processes run with your user permissions.
No telemetry or cloud history sync is implemented by this app.

### Deliberate limits

| Tool | Limit / behavior |
|---|---|
| Text preview | Regular text files up to 256 KB; known private paths and symlinks excluded |
| Folder listing | Up to 500 visible entries per folder |
| Project search | Up to 100 matches / 1,000 files and folders / about 8 MB / four seconds; partial results labeled |
| Git inspection | Repository root required; output up to 2 MB / ten seconds; no write actions |
| Saved entries | Up to 100 commands and 100 prompts per project; commands 8 KB, prompts 16 KB |
| Command panel | Non-interactive; two-minute execution limit; captured output bounded in memory |
| Command history | Last 100 unique submitted commands per project/window |
| Markdown export | Up to 10,000 messages / 16 MB; no partial export above the limit and no overwrite |

Filename filters are not a universal secret detector. Files with other names can
still contain credentials, and model responses/exports can contain private data.

### Memory and privacy

- Conversation history persists in the isolated local OpenCode database. The visible timeline loads the latest 80 messages and can page earlier messages; this is separate from model context compaction.
- Project memory is **explicit user-edited notes**, not an unbounded or hidden automatic memory system. Notes can be disabled per project. Enabled notes are included in that project's new model prompts.
- Saved gateway keys are encrypted through Electron `safeStorage`. macOS uses Keychain-backed protection; Windows uses DPAPI; Linux requires a secure available backend. `basic_text` is rejected. Session-only mode keeps the key in memory and requires reconnection after quitting. Legacy third-party key vaults are left untouched, never loaded or injected.
- MCP Bearer keys and optional client secrets use a separate encrypted vault or
  session memory; they are not model-provider credentials. Local project scope
  does not create or share a connector in your CollectivIQ organization.
- This preview has no telemetry or cloud history sync. Prompt content, project context required by tools, and enabled notes are sent to the selected gateway model; connected remote MCP servers receive their tool inputs.
- Filesystem, shell and MCP tool requests require explicit permission in the interface. A subprocess still runs with the current user's OS permissions: this is **not an OS filesystem sandbox**. The renderer is sandboxed.
- The command panel executes commands you explicitly submit. It is a non-interactive shell output panel, not a PTY terminal emulator.
- The private engine uses its own config/data/cache/state paths and a loopback
  API password. The existing OpenCode installation and global config are not
  changed. Automatic project `opencode.json(c)` discovery is disabled in this
  app so project files cannot connect an MCP before its scope is applied. Import
  intended MCP configuration through the UI instead. Open only trusted projects;
  approval prompts are not an OS process/filesystem sandbox.

## Current limitations

### Stability and troubleshooting

Open **Settings → Engine health & recovery** to check runtime versions,
engine responsiveness, available model counts and renderer sandbox status.
**Restart engine** reconnects the isolated coding service while retaining
saved conversations. Restart stops any currently running engine requests.
The interface also offers recovery after rendering errors.

The release workflow requires native Windows/macOS (Intel and Apple Silicon)/Ubuntu
packages, Ubuntu 24.04 launch checks and Debian 12/13 non-root desktop-container checks. See the Actions run for actual
pass/fail status; the matrix alone is not evidence of a passing release.
Debian containers exercise Debian libraries and userland under the host kernel,
not every bare-metal desktop setup. Linux packages target glibc desktop systems.

### Scope

- Not full OpenCode parity: Git diffs are read-only; no revert controls, PTY emulator, file attachment UI, provider OAuth/account manager, automatic project-memory extraction, or team sync.
- No automatic keyless fallback. Upgrades remove old keyless catalogs while retaining history and notes. Choose a key-connected replacement to continue a legacy conversation; it is never switched silently.
- Third-party model providers are disabled. Models from multiple families may still appear through your CollectivIQ account's catalog; all model requests use its gateway.
- Automatic updates install only releases that contain a matching platform asset and a SHA-256 checksum file. 0.1.2 users must install 0.2.0 manually once.
- No latency, RAM, or package-size improvement over OpenCode has been established. Electron and the native engine are substantial dependencies. The frontend itself is bundled locally without remote scripts or analytics.
- Live generation depends on your provider. Fixtures and local engine tests do not establish live provider compatibility, pricing, account entitlement, or consensus availability.
- Release signing/notarization, Debian-host validation and native Windows/Linux checks remain release tasks. Current x64 previews are cross-built until the exact version's native checks pass.

The app icon is cropped from the artwork supplied by the owner. CollectivIQ gateway
marks remain sourced from its official site. See `THIRD-PARTY-NOTICES.md`.

## Use the app, make it your workspace

The application is free to run. The original code and design are not offered for
copying, modification, rebranding or redistribution without permission. Ordinary
installation and personal backup are allowed. Component notices are kept with the
distribution files; this statement does not change their separate permissions.

See [security and privacy](SECURITY.md) and [validation](docs/VALIDATION.md).

## Architecture and verification

The app uses **Electron 45**, **React 19**, **TypeScript** and **Vite**, with a
pinned **OpenCode engine 2.2.6**. The interface is bundled locally; models are
discovered from your CollectivIQ account rather than a hard-coded catalog.

| Path | Responsibility |
|---|---|
| `src/` | Desktop interface, composer, connection forms, project tools and dialogs |
| `electron/main.cjs` / `electron/preload.cjs` | Native lifecycle and allowlisted renderer actions |
| `electron/core.cjs` / `electron/engine.cjs` | Workspace persistence and isolated local engine |
| `electron/devtools.cjs` | Bounded read-only file/search/Git tools and export projection |
| `electron/mcp*.cjs` | Connector validation and separate protected credentials |
| `tests/` | Unit, real local-engine, fixture, desktop and native IPC/UI checks |
| `scripts/` | Package inspection, checksum generation and user-level installation |

Local verification for 0.9.0 includes **80 passing tests**, TypeScript/Vite build,
desktop/responsive checks, all ten developer-tool workflows, saved-history reopening,
and packaged Apple Silicon native IPC/launch checks. Local fixtures use no paid
model call. Run `npm test`, `npm run test:desktop`, `npm run test:native`,
`npm run test:history`, `npm run test:workflow` and `npm run test:devtools` to repeat
the source checks. Platform CI results and known limits are documented separately
in [validation](docs/VALIDATION.md); do not infer all-platform success from this list.

## Help and reporting problems

- Start with **Settings → Engine health & recovery → Check engine**.
- Restarting the engine stops active work but preserves saved conversation history.
- A missing CollectivIQ model needs a catalog refresh or account access check—not
  a different provider key pasted into the app.
- Connector authentication, callbacks and scope troubleshooting are covered in the
  [MCP guide](docs/MCP-CONNECTORS.md).
- Include app version, OS/architecture, redacted diagnostics and reproduction
  steps in a [GitHub issue](https://github.com/stefanoromang/just-develop-it/issues).
  Never attach keys, OAuth codes, private project files or unredacted exports.

**Usage terms:** free to run for personal or business use does not mean unrestricted
source reuse. Modification, rebranding and redistribution of the original app or
design require permission. See [LICENSE](LICENSE), [third-party notices](THIRD-PARTY-NOTICES.md)
and [security reporting](SECURITY.md). CollectivIQ model usage and third-party
connector services may be billed separately.

## Upgrading from CIQ Developer Terminal

The program is now named **Just Develop it**. Its internal application
identity and original `CIQ Developer Terminal` user-data folder are deliberately
retained, so projects, notes, saved keys and conversation history stay in place.
The GitHub repository has been renamed too; old repository URLs redirect.
The Linux command stays `ciq-developer-terminal` for launcher/update compatibility.
