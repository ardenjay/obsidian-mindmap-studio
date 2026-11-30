## Why

The mindmap tab is a plain view: Obsidian does not know which note it shows. So the active file is empty
while the map is focused, and the outline, backlinks and properties panes, the file explorer highlight,
file commands and other plugins (such as Claudian) do not treat the map as that note. A file view is how
Obsidian's own non-editor views (PDF, Canvas) and plugins like Excalidraw tie a tab to a file.

## What Changes

- The mindmap view becomes a file view of its note: while the map is focused, Obsidian's active file is
  that note, and panes and plugins that follow the active file follow the map.
- The tab's "More options" menu gains Obsidian's standard file actions (rename, move, delete, …).
- Renaming the note updates the map and its tab title; deleting the note is handled the way Obsidian
  handles any file view of a deleted file, instead of by the plugin's own listeners.
- Opening a different note from the file explorer while the map is focused still opens it in the
  editor, not as a mindmap.
- Unchanged: the open command, Back/Forward between maps, following links, `subpath` reveal, F2 renames
  the selected node, the tab title `Mindmap: <note>`.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: adds a requirement that the mindmap tab is a file view of its note.

## Impact

- `src/view/MindmapView.ts`: extend `FileView` instead of `ItemView`; load the note in `onLoadFile`,
  handle rename in `onRename`; drop the custom `rename` / `delete` listeners; keep `setState` for the
  history flag and `subpath`.
- `src/main.ts`: no behaviour change expected; the open command already uses the active file.
- `test/`: unit tests against a stubbed `obsidian` module; `e2e/run.mjs`: active file, rename, delete,
  explorer open.
- Follow-up (separate change): put the selected node's text in a DOM selection so Claudian can pick it up.
