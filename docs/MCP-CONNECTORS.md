# Your tools, connected

In **MCP connections**, choose **Add MCP server**. For normal remote setup you
do not need JSON: give it a display name, paste the MCP server URL, choose a
scope and authentication, then save. Saving does not connect or run a new server.

## Choose authentication

| Option | Use it when | Next step |
|---|---|---|
| None | The server is public and explicitly requires no sign-in | Save → Connect |
| API key · Bearer token | The server gives you an API key or personal access token | Paste its key → save → Connect |
| OAuth 2.0 · browser sign-in | The server supports OAuth discovery | Save → Connect → Sign in → authorize in your browser |

Connector keys are **not model-provider keys**. CollectivIQ remains the only model
gateway. A GitHub token, for example, is used only for that MCP connector.

Bearer keys and custom OAuth client secrets can be encrypted with OS credential
storage. Session-only credentials are available when secure storage is unavailable.
The form shows whether an existing credential is kept, replaced, missing or locked.
Secrets are never returned as saved field values or written to project configuration.
For safety, do not embed credentials in URLs, executable arguments, descriptions
or imported JSON. Advanced environment/header secrets use `{env:VARIABLE}`.

New credentials may require restarting the owned local engine so they are injected
into its process environment. Finish active work first; saved conversations remain.

## Choose scope

- **This computer · personal:** available across local projects for your OS user.
- **One project only:** the connector remains disabled outside the assigned project.

These are desktop scopes. They do **not** create an organization connector, grant
team access, or sync to CollectivIQ's cloud. The web app's “Whole workspace”,
promotion and admin permission controls require its server-side organization system.

## Catalog and local tools

**Browse catalog** offers local setup templates for DeepWiki, Context7 and GitHub.
Choosing a template fills the form; it does not authorize or enable the service.
This is not a copy or synchronized view of your organization's private catalog.
Endpoints and instructions come from the services' public documentation:

- DeepWiki: https://docs.devin.ai/work-with-devin/deepwiki-mcp
- Context7: https://context7.com/docs
- GitHub: https://github.com/github/github-mcp-server

**Local command** separates the executable from its JSON argument array and
working directory. The process runs as your user; review it before connecting.
Required runtimes must already be installed. No automatic npm/Python installation
or administrator elevation is performed by the app itself.

**Paste JSON** supports named server maps, `mcpServers`, and native `mcp.servers`.
Review the parsed list before importing. Duplicate names and unsupported fields
are errors, not permission to overwrite existing connectors. Imports stay disabled.

Automatic project `opencode.json(c)` discovery is disabled inside Just Develop it
to prevent an unreviewed project MCP from starting before local scope checks.
Import the intended MCP block with Paste JSON. This also means other settings in
project `opencode.json(c)` are not automatically applied by this app; your separate
OpenCode installation and files are not changed.

## OAuth client settings

Automatic OAuth discovery is the normal path. When a provider needs a registered
client, expand its settings for client ID, optional client secret, scopes,
authorization-server metadata URL and local callback port.

The desktop callback is loopback HTTP. **Do not register CollectivIQ's cloud
callback for this app.** This runtime does not support arbitrary separate custom
authorize/token URL fields or the SaaS form's resource override; use standards
discovery/metadata when supported. A server requiring unsupported OAuth behavior
will need a compatible setup rather than an invented field that silently does nothing.

## Check and troubleshoot

Connection cards show the configured transport/auth/scope, actual engine status,
and any error. **Re-check** reads current connection health; it is not a tool call
or an instruction to connect a disabled server. Reconnect using the explicit
Connect/Disconnect control. “Saved” never means “connected”.

- **Sign-in needed:** choose Sign in, open the browser page and authorize there.
- **Client setup needed:** edit OAuth client settings using the provider's docs.
- **Credential missing/unavailable:** edit and reconnect the connector key.
- **Another project:** switch to its assigned project, or edit its scope.
- **Connection failed:** check the full MCP endpoint, credential permissions,
  runtime path and server availability. The app shows the engine's reported result.

Editing disconnects a connector. Removing it removes its own saved credential,
not server files or project data. Tool execution approvals remain enabled.

## CollectivIQ comparison (observed November 26, 2026)

The signed-in web form was inspected read-only: Display name, Server URL,
Whole workspace/Just me scope, None/API key (Bearer)/OAuth 2.0 auth, optional OAuth
fields and the connector catalog. No connector was added, authorized, promoted,
removed or health-checked in the live account. This app implements analogous
desktop controls; it does not claim feature parity with organization administration
or services not exercised in fixtures. Real remote OAuth remains provider-dependent.
