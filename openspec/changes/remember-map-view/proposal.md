## Why

Zoom, position and folds are lost whenever a map is shown again: going to another mindmap and pressing
Back re-centres (or re-fits) the map and expands every node. The same happens when Obsidian restarts
with a map open. A user who arranged the map has to do it again each time.

## What Changes

- The mindmap tab's view state includes zoom, pan offset and which nodes are folded, next to the note's
  path.
- Back/Forward to a map restores the zoom, position and folds it had when the user left it.
- Restarting Obsidian restores open maps the same way (the workspace saves the view state).
- Opening a note as a mindmap anew (the open command, a new tab) still starts centred or fitted, as now.
- A fold that no longer matches a node (the note changed meanwhile) is dropped, like folds after a reload.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: adds a requirement that zoom, position and folds are restored on Back/Forward and
  after restarting Obsidian.

## Impact

- `src/core/`: pure helpers to write and to validate the saved view state.
- `src/view/MindmapView.ts`: `getState` adds zoom, pan and fold keys; `setState` restores them after the
  note loads; pan, zoom and fold changes ask Obsidian to save the layout.
- No change to the note's Markdown: the state lives in Obsidian's workspace, not in the note.
