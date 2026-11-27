# CIQ Console — 0.6.0 design direction and evidence

Kind: installed developer workspace, not a company landing page.

## Reference boundary

The requested reference is **https://www.jan.ai/**. REA inspected the public
website, not an installed Jan executable or authenticated chat service. Its
published app screenshot at
`https://www.jan.ai/_next/static/media/app-jan.fe40673b.png` was viewed separately
as the visual reference. No Jan source, artwork, logo or screenshot is shipped in
CIQ. Jan's multi-provider/local-model behavior is not part of this implementation.

REA observations (Chromium 158.0.8127.37, owned temporary profile):

- `ev_e40539c740f1650f8f338f2bea922ee8734bccda1e5e8f58220c57ac64d1ec78`:
  captured public accessibility tree and URL. The attempted image wait failed
  because Jan has two images with the same alt text. Coverage is explicitly
  partial; the tree identifies the published app-image reference and product links.
- `ev_1bf7800349a550b4735fee6f6b4be4701f4e8f369b5dbea1fa9084254bfe2b67`:
  broad heading wait was ambiguous (three h1 elements); URL only, not visual evidence.
- `ev_4f142de7290f3b2916dd85df6cae94051d86b3c2707ed60ff37ea5a1e7cc6174`:
  corrected selector `h1.text-\[40px\]` reached the visible hero. Declared action
  completed; requested URL coverage complete. This does not prove the app's behavior.

All REA-launched browser processes were reported terminated during cleanup.
No account login, download, provider submission, or key access was performed.

## Design decisions (our choices, not inferred Jan features)

- Quiet navigation and project tree, readable chat column, centered empty-state
  composer, small logo, compact model selector and minimal secondary actions.
- macOS uses actual native traffic lights and titlebar dragging. No fake window
  controls or copied ChatGPT/Jan branding. Windows/Linux keep their OS controls.
- Seven deliberate styles: Graphite, Pearl, Midnight, Ocean, Forest, Amber, Rose.
  A single semantic-token stylesheet powers all components; themes are not seven
  duplicated UIs. Native settings validate and persist the choice locally.
- Official CollectivIQ mark and local Inter/Plex Mono fonts are retained.
- Theme chooser is available in the toolbar, sidebar, and Settings. All choices
  have names, previews and a selected checkmark, not color alone.
- Composer stays centered when empty, moves below history during a conversation,
  and remains reachable when the command panel opens. No claims of a full PTY.
- Only CollectivIQ Developer/Gateway keys. Old third-party provider metadata is
  disabled; old encrypted vault bytes are neither loaded nor deleted. Historical
  model identities remain intact until the user explicitly chooses a CIQ model.

## Verification

Use `npm test`, `npm run test:desktop`, `npm run test:workflow`,
`npm run test:native`, and `npm run test:history`.
The desktop test switches through all seven themes and checks semantic text and
primary-button contrast, selected state, screenshots, and responsive dialogs.
The workflow test reloads the fixture UI to verify theme restoration. Native tests
verify actual settings persistence and rejection of unsupported theme IDs.

The marketing-page layout checker is not applicable to a full-height desktop
workspace. Electron's actual renderer/layout tests are used instead. This is not
a claim of WCAG certification, OS-wide UI testing, or superiority over other apps.
