# Just Develop it 0.9.0 — your workspace, within reach

The app is now **Just Develop it**, with the supplied terminal-and-AI artwork as
its app icon, sidebar identity and centered workspace image. Still black-only,
free to use, and powered exclusively by your CollectivIQ Developer/Gateway key.

## Ten new everyday tools

1. **Command palette:** search actions with ⌘/Ctrl Shift P; arrow keys and Enter
   open files, search, Git, prompts, commands, export and workspace actions.
2. **File explorer and previews:** browse local folders and read text files without
   editing. Private paths, symlinks and generated folders are excluded.
3. **Project text search:** literal, case-insensitive results with file/line previews.
   Bounded scanning reports partial results instead of freezing large projects.
4. **Git changes:** read-only branch/status, working-tree and staged diffs. No
   commits, checkout, staging, hooks, external diff programs or text converters.
5. **Command recipes:** create, edit, remove and reuse up to 100 commands per project.
   Selecting fills the command input. Nothing runs until you press Run.
6. **Searchable command history:** last 100 unique commands per project in this
   window only. Search, reuse or clear. Not written to disk.
7. **Terminal output search:** filter matching output lines without losing the
   captured output or changing a running command.
8. **Markdown export:** export the full conversation through a native Save dialog.
   Private reasoning, tool results and injected project memory are omitted. No
   partial exports above the safety limit and no overwriting existing files.
9. **Prompt library:** create, edit, remove and reuse project-specific prompts.
   Insert into the composer; review before sending. No automatic model call.
10. **Focus mode:** ⌘/Ctrl Shift F hides navigation and workspace chrome while
    retaining the composer and a visible Exit focus control.

Saved recipes/prompts are local plain text, not a secrets vault. Do not save tokens.
File previews are limited to 256 KB; search to 100 matches, 1,000 files/folders,
about 8 MB and four seconds. Safety filters are not a universal secret detector.
Git requires an installed Git executable and the repository root. The command
panel remains non-interactive, not a PTY emulator, and retains its two-minute limit.

## Safe upgrade and repository

The application ID, original `CIQ Developer Terminal` data folder and Linux
executable remain unchanged. Existing projects, notes, credentials and conversation
links are retained. The GitHub repository is now
https://github.com/stefanoromang/just-develop-it; older URLs redirect. The updater
understands current and previous artifact names. New preview downloads require
manual installation because automatic updates deliberately exclude prereleases.

## Downloads and validation

Apple Silicon Mac ZIP, Windows x64 portable EXE and Debian/Ubuntu x64 tarball.
Checksums accompany the downloads. Windows/Linux are cross-build previews until
native checks for this exact version pass. GitHub Actions dispatch is available
again; a configured workflow alone is not evidence of a passing run.
No Intel Mac or Windows setup installer is included in this preview. Downloads are
unsigned; macOS is not notarized. No OS protection bypass or admin installation.

Screenshots in the README are real UI captures with labeled inert test data, not
claims of a live model or remote connector session. See [validation](VALIDATION.md).
