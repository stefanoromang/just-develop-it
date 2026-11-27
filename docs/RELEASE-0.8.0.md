# CollectivIQ Just Develop it 0.8.0 — good tools, less friction

Add your MCP tools without wrestling with configuration. A familiar form now
handles display name, server URL, scope and None / Bearer key / OAuth sign-in.
Your models still come only from CollectivIQ; connector credentials are separate.

## Easier MCP setup

- Remote form with clear authentication choices, visible local scope, key show/hide,
  saved-credential replacement and secure/session storage status.
- Local executable, arguments and working directory fields. JSON import remains
  available with a review step and duplicate-name protection.
- Searchable developer catalog templates: DeepWiki, Context7 and GitHub. Templates
  fill the form; no silent installation or connection.
- Project-scoped or personal connectors, with scope enforcement in the local runtime.
- Search/filter your connection cards; see actual status, failures and sign-in
  requirements, then connect, disconnect, re-check, edit or remove explicitly.
- Accessible validation summary and field-linked errors preserve your entries.
- OAuth discovery and optional client configuration use the desktop's local callback,
  not the CollectivIQ cloud callback. Current limitations are described below.

## Safer credentials and work

Bearer keys and custom OAuth client secrets are protected with OS encryption when
available, with a session-only alternative and no plaintext fallback. Secrets are
not shown in public state or written to workspace/project config; the engine uses
environment references. New/edited servers stay disconnected until you choose.
Engine restart may be required for credential changes; finish running work first.
Black-only branding, project data, history and explicit tool approvals remain.

Automatic project `opencode.json(c)` discovery is now disabled in this app so a
project file cannot auto-start a connector before scope enforcement. Import the
intended MCP block through Paste JSON. Other project-config settings are likewise
not automatically applied; no existing config file or other app is modified.

## Desktop, not an organization admin console

The flow was compared with the real CollectivIQ custom-connector form. Desktop
scopes are this computer / one project, not cloud team sharing or promotion.
The included catalog is local, not a synchronized private SaaS catalog. Arbitrary
separate OAuth authorize/token endpoints and resource overrides are not supported
by this runtime; discovery/metadata configuration is used instead. No live account
connectors or credentials were changed during comparison.

## Downloads and validation

Mac Apple Silicon ZIP, Windows x64 portable EXE (no install/elevation), and
Debian/Ubuntu x64 portable tarball are the distribution targets. Native Windows,
Linux and Intel Mac verification remains blocked while GitHub Actions is disabled
for the account. Cross-built downloads are labeled prerelease, not natively tested.
Downloads are unsigned; macOS is not notarized. No OS security bypass is included.

The Apple Silicon package passed a real local launch and packaged native IPC/UI
checks. Windows app and portable wrapper manifests both specify `asInvoker`;
this static check does not replace native Windows execution. Intel Mac and a
Windows setup installer are not included in this preview. It is not marked Latest
and is excluded from automatic updates; install previews manually.

See [connector guide](MCP-CONNECTORS.md) and [actual validation](VALIDATION.md).
The app is free to use; model usage and third-party connector services can be billed
separately. Required component notices remain with the distribution files.
