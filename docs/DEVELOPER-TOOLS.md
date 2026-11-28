# Everyday developer tools

Open **Command palette** (⌘/Ctrl Shift P) from the sidebar or top bar. Choose a
project first for local tools; none requires a model API call.

## Inspect, without editing

- **Browse project files:** folder list and text preview. Parent goes up within the
  selected project only. No symlink traversal, `.git`, `.env`/private-key paths,
  dependency directories or build outputs. Other files may contain sensitive text.
- **Search project text:** case-insensitive literal search with filenames and line
  numbers. Click a result to preview it. No regex or replace operation.
- **Inspect Git changes:** open the repository root, refresh status and select a
  changed file. Toggle Staged changes to inspect the index rather than the worktree.
  Untracked text previews are shown too. No Git write actions are provided.

Limits: text preview 256 KB; 500 visible entries per directory; search up to 100
matches, 1,000 files/folders, approximately 8 MB/four seconds; Git output 2 MB/ten
seconds. Skipped/unreadable paths and limits are reported as partial results.
Inspection runs locally and never adds file contents to a model prompt automatically.
This is for trusted project folders, not an OS filesystem sandbox.

## Reuse work

**Saved command recipes** and **Prompt library** keep up to 100 named entries of
each kind per project. Add, edit, delete or choose Use. Commands fill the terminal;
prompts fill the composer. You must separately Run/Send. Both replace current input,
so save your unfinished text before selecting a different entry. Stored locally in
plain text beside project metadata, not in project source and not encrypted.
Do not store passwords, keys or tokens. Commands are limited to 8 KB, prompts 16 KB.

The terminal's **History** lists the last 100 unique submitted commands per project
for the window session. Search/reuse/clear is available. Quitting forgets history.
Command output stays in the current window; its **Filter output** field shows
matching lines without discarding the original captured text. Clearing output
is explicit. This remains a non-interactive command panel, not a shell/PTY emulator.

## Export and focus

Choose **Export conversation** in the palette or the conversation's download icon.
The app pages the full timeline before offering a native Save dialog, omits tools,
private reasoning and injected memory, and refuses existing filenames. The output
can still contain sensitive conversation text: review it before sharing. Conversations
above 10,000 messages/16 MB are rejected without writing a partial export.

**Focus mode** (⌘/Ctrl Shift F) hides the sidebar, context/status bars and starter
suggestions. Exit focus remains in the top bar and the shortcut works both ways.
The mode affects presentation only and does not change permissions or model access.
