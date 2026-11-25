# CIQ Developer Terminal 0.4.0 — projects, connections and safer work

Created by Stefano Roman Gunness. An independent CollectivIQ-branded workspace,
powered by the MIT-licensed OpenCode 2.2.6 engine.

## Projects you can find quickly

- **⌘/Ctrl P** opens the project switcher. Search names or paths, use ↑/↓,
  and press Enter to open. **⌘/Ctrl K** also searches conversation titles.
- Pin frequently used projects, filter the sidebar, and see recently opened
  projects first. Missing directories produce an error without changing projects.
- A persistent context bar shows the selected project and full folder path,
  with a shortcut to Finder, Explorer or the Linux file manager.
- Separate unsent drafts for each project/conversation during the current window
  session. Sending one prompt cannot clear a newly typed draft. Closing with drafts
  or running work asks for confirmation. Drafts are not saved to disk.

## Easier MCP setup

- Add remote URLs, local JSON command arrays, or paste a **JSON/JSONC configuration**.
  Import supports Claude/Cursor-style `mcpServers`, OpenCode V2 `mcp.servers`, and
  named server maps. `stdio` and `http` transport aliases are normalized.
- Review the validated server list before importing. Import is all-or-nothing;
  duplicate names and unsupported fields are reported instead of silently dropped.
- Edit an existing connection without deleting/recreating it. Saving disconnects
  it until you explicitly choose Connect again.
- Advanced working directory, environment references, HTTP header references,
  OAuth on/off, Code Mode, and startup/catalog/execution timeouts.
- Literal environment/header values are deliberately rejected. Use `{env:NAME}`
  (or `Bearer {env:NAME}` for headers); those variables must be in the app's
  launch environment. Automatic OAuth remains preferred for supported servers.
- No secrets in URL credentials, query strings or fragments. Commands and
  arguments are visible for review and must not contain embedded secrets.
- Every imported or edited server starts **disconnected**. No automatic runtime
  installation, approval bypass, or administrator prompt has been added.

## Stability and responsiveness

- Drain final command output after process exit; display status/exit code and
  the command's original project even when the selected project changes.
- Bound terminal output consistently and guard against accidental duplicate sends.
- Concurrent UI operations retain their pending state until all finish.
- Active conversations periodically reconcile missed events; idle conversations
  are not polled. Engine restart clears stale running indicators.
- Memoize message rendering so typing a draft does not re-render unchanged Markdown.
- Existing official CollectivIQ logo, local fonts and blue/pink/purple accents are
  retained, with a compact context bar and keyboard-accessible project switcher.

## Platform release contract

Every tagged release must pass checks and contain all five downloads:

| Platform | Download | Privileges |
|---|---|---|
| macOS Apple Silicon | `mac-arm64.zip` | Extract into `~/Applications` |
| macOS Intel | `mac-x64.zip` | Extract into `~/Applications` |
| Windows x64 | `windows-x64-setup.exe` | Per-user NSIS; no elevation |
| Windows x64 portable | `windows-x64-portable.exe` | No installation; user-level execution |
| Debian / Ubuntu x64 | `linux-x64.tar.gz` | Extract and run in a user-owned directory |

Native packaging runs on separate macOS/Windows/Ubuntu runners. The Linux download
must also launch on Ubuntu 24.04 and Debian 12/13 non-root containers, with the
renderer sandbox enabled. Main-branch updates and pull requests run the checks too.
The publish job refuses an incomplete platform set or mismatched checksums.

**Check the linked Actions run for actual results.** Workflow configuration alone
does not establish a successful Windows, Intel Mac, Ubuntu or Debian build.
Debian containers test userland/libraries, not every bare-metal kernel and policy.

## Validation and known limits

Local macOS arm64: TypeScript/Vite build, unit/engine/fixture tests, responsive
desktop checks, native IPC including MCP import/edit, saved-history checks,
workflow interaction tests, packaged engine verification and actual packaged
application launch. See [VALIDATION.md](VALIDATION.md) for the current record.

- Downloads remain unsigned; macOS is not notarized. Managed security policies
  may block unsigned software. Do not disable OS protection to run the preview.
- Windows x64 and Linux x64 are the release targets; ARM Windows/Linux builds
  are not part of this release contract.
- Linux needs desktop libraries and a working unprivileged Chromium sandbox.
  CIQ does not install system packages or use `--no-sandbox`.
- The command panel remains non-interactive (not a PTY), with a two-minute timeout.
- Live gateway generation and third-party MCP OAuth are not proven by fixtures.
- Runtime npm audit is clean at validation time; six moderate build-toolchain
  findings remain in electron-builder's minimatch dependency chain.
- No claim that this app is faster/lighter than OpenCode has been benchmarked.

Existing project files, notes, conversations, encrypted provider keys and the
installed production app are not replaced by these source changes.
