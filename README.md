# Just Develop it

**Free to use. Built for your workflow.**

**Big idea? Small fix? Just develop it.**

Bring your CollectivIQ API key, pick a project, and turn “what if?” into working
code. A clean black console keeps your conversations, project notes and MCP tools
together—without the clutter. Your code. Your context. Your next good idea.

Use the app at no cost, for personal or business work. Reusing, modifying or
redistributing the original app or its design requires permission. CollectivIQ
API usage is separate and follows your account's pricing and quotas.

**Quick start:** connect CollectivIQ → open a folder → choose a model → build.

**Version 0.9.0** · [Downloads](https://github.com/stefanoromang/just-develop-it/releases)
· [Build and installation](#build)

![Just Develop it with the supplied app icon and a focused black developer workspace](docs/images/just-develop-it-workspace-0.9.0.png)

## Ten more reasons to keep building

1. **Command palette** — ⌘/Ctrl Shift P, searchable actions with keyboard navigation.
2. **File explorer** — read-only local text previews, no file edits.
3. **Project text search** — filenames, line numbers and bounded local scanning.
4. **Git status and diffs** — inspect working-tree/staged changes, without Git writes.
5. **Saved command recipes** — create, edit and reuse commands per project.
6. **Searchable command history** — last 100 unique commands per project/window.
7. **Output search** — filter terminal lines without losing captured output.
8. **Markdown export** — full conversations, without tools/private reasoning.
9. **Prompt library** — reusable, editable project prompts; review before sending.
10. **Focus mode** — ⌘/Ctrl Shift F, less chrome and a visible exit control.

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

Use the [GitHub Releases page](https://github.com/stefanoromang/just-develop-it/releases).
The release workflow requires Windows x64 setup/portable, Linux x64 portable,
and macOS Apple Silicon **and Intel** packages. Publication is blocked until
native checks, Ubuntu 24.04 launch checks and Debian 12/13 container checks pass.
Check the Actions run and attached assets for actual release availability;
workflow configuration is not proof that all target checks passed.
Downloads are **unsigned**, and the macOS preview is **not notarized**.

| Download | Format |
|---|---|
| Windows x64 installer · `windows-x64-setup.exe` | Per-user setup, no installer elevation |
| Windows x64 portable · `windows-x64-portable.exe` | Run without installing |
| Debian / Ubuntu x64 · `linux-x64.tar.gz` | Extract and run as your user |
| macOS Apple Silicon · `mac-arm64.zip` | Extract into `~/Applications` |
| macOS Intel · `mac-x64.zip` | Extract into `~/Applications` |

### 0.9.0 portable preview downloads

| Ready to download | Validation |
|---|---|
| [Mac Apple Silicon](https://github.com/stefanoromang/just-develop-it/releases/download/v0.9.0/Just-Develop-it-0.9.0-mac-arm64.zip) | Built, launched and tested on macOS |
| [Windows x64 portable — no installer](https://github.com/stefanoromang/just-develop-it/releases/download/v0.9.0/Just-Develop-it-0.9.0-windows-x64-portable.exe) | Cross-built; no-elevation manifests checked, native launch pending |
| [Debian / Ubuntu x64 portable](https://github.com/stefanoromang/just-develop-it/releases/download/v0.9.0/Just-Develop-it-0.9.0-linux-x64.tar.gz) | Cross-built; package/ELF/engine checked, native launch pending |

This release is explicitly marked **prerelease**, not stable. Native Windows/Linux/
Intel Mac checks are not yet verified for this version; check the actual Actions run.
The complete stable-release gate above remains unchanged. Older apps may require
a manual install; the new updater excludes prereleases from automatic installs.

See [download instructions](docs/DOWNLOADS.md) and
[0.9.0 release notes](docs/RELEASE-0.9.0.md). Only download packages actually attached to a release.

> **Updating from 0.1.2:** 0.1.2 has no updater. Install the latest release once manually.
> From 0.2.0 onward, CIQ checks its GitHub releases about twice a week and can
> download and install newer versions itself.

## Features

- **CollectivIQ only.** Connect your CollectivIQ Developer/Gateway key before
  using a model. No third-party provider keys, keyless models or silent fallback.
- **Black-only console:** a focused canvas with your CollectivIQ for Developers
  logo centered above the composer. Theme switching has been removed.
- **A quieter console:** centered composer, compact model picker, readable chat,
  native macOS titlebar controls and official CollectivIQ logo. Inspired by Jan's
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

## Upgrading from CIQ Developer Terminal

The program is now named **Just Develop it**. Its internal application
identity and original `CIQ Developer Terminal` user-data folder are deliberately
retained, so projects, notes, saved keys and conversation history stay in place.
The GitHub repository has been renamed too; old repository URLs redirect.
The Linux command stays `ciq-developer-terminal` for launcher/update compatibility.
