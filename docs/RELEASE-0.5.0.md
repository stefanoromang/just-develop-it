# CIQ Developer Terminal 0.5.0 — your API keys, a clearer workspace

## API-key access only

- Removed built-in OpenCode keyless models, enable actions, free-model filters,
  badges, automatic discovery and fallback. **Every model requires your key.**
- CollectivIQ remains the first option, using a Developer/Gateway API key.
  OpenAI, Anthropic, Google and other engine-supported key providers are available
  through **Use another provider’s API key** / **Add another provider**.
- The engine denies model-provider use by default, enabling only providers whose
  keys can be loaded. Native generation and model-selection actions independently
  verify credentials. Cached catalogs never authorize generation.
- An upgrade removes legacy keyless catalog/settings without deleting projects,
  notes or conversations. An old conversation stays readable and asks you to
  choose a key-connected replacement. No silent model switch or paid prompt.

## More intuitive setup and selection

- The workspace shows three actionable steps: **connect API key → open project →
  choose model**, with completion status. Setup can be deferred to browse locally.
- One **Models & API keys** page manages connections, available models and defaults.
- A searchable model picker opens directly from the composer. Changing a model
  keeps you in your conversation; unavailable legacy selections show a clear fix.
- Simplified CollectivIQ key form with show/hide, explicit secure/session storage,
  Developer-vs-Standard guidance, and advanced tool compatibility tucked away.
- Provider dialog puts common providers first. Replacing a key preselects the
  correct provider rather than asking you to find it again.
- Status bar identifies the selected provider/model. Provider cards distinguish
  saved, session-only and disconnected keys. Provider billing and quotas apply.

## Validation and distribution

Unit/engine tests cover deny-by-default policies, mandatory credentials, blocked
keyless providers, safe legacy migration and hidden disconnected catalogs. Desktop
checks cover setup, key visibility/layout, provider selection, quick model picking,
history reopening, project switching, command output, MCP import and native quit.
See [VALIDATION.md](VALIDATION.md) for actual results.

The existing no-admin Windows packaging and required macOS Intel/Apple Silicon,
Debian/Ubuntu x64 release matrix remain. Local macOS validation does not prove
those other platforms passed. Downloads remain unsigned; macOS is not notarized.
No live gateway key was read, copied from another app, or submitted for testing.
