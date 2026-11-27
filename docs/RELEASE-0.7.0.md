# CollectivIQ Just Develop it 0.7.0

**Free to use. Built for your workflow.**

Big idea? Small fix? Bring your CollectivIQ key, pick a project, and just develop it.

## Your console, with a new name

- Renamed the program, native window/menu, project title, packages and repository
  to **CollectivIQ Just Develop it**.
- Black appearance only. Removed all color-style selectors; legacy theme settings
  move to black automatically.
- Centered the supplied **CollectivIQ for Developers** logo on the console.
- Removed the old About/creator/engine links panel. The app is free for personal
  and business use; permission is required to reuse, modify or redistribute its
  original code and design. CollectivIQ API charges remain separate.
- Model access accepts only CollectivIQ Developer/Gateway API keys. No OpenCode
  Zen, keyless online models or third-party model-provider setup.

## Portable packages

- **Windows x64 portable EXE:** launch as your regular user. No installer,
  administrator credentials, Node or separate engine installation required.
- **Debian / Ubuntu x64 tarball:** extract into a user-owned directory and run
  `ciq-developer-terminal`. Normal desktop libraries and unprivileged sandbox
  support must already be available; no sandbox bypass is included.
- **macOS Apple Silicon ZIP:** extract `CollectivIQ Just Develop it.app` into
  `~/Applications`. This local preview is unsigned/not notarized.

Windows/Linux packages cross-built on macOS are not proof of native runtime
compatibility. GitHub Actions dispatch reports **Actions has been disabled for
this user**. Native verification remains blocked until that is resolved. Any
manually shared preview must be labeled as such, not as a fully validated release.

## Your work stays where it is

The internal app ID and existing `CIQ Developer Terminal` data directory remain
unchanged. No project/history database or key vault is moved or deleted. Legacy
model identities remain readable and never switch to a different model silently.
The Linux command also keeps its existing name for launcher/updater compatibility.
Updater recognizes the new download names and historical names; repository URLs
now point to `stefanoromang/collectiviq-just-develop-it`.
Prereleases are excluded from automatic updates so cross-built previews do not
silently replace an installed stable version.

See [validation](VALIDATION.md) for the actual package checks and installation
record. Required component notices are retained with the distribution.
