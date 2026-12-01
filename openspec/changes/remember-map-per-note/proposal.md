## Why

The map of B keeps its zoom, position and folds when the user goes Back and Forward, but not when they follow a link to B again. For example: A links to B, the user zooms B, goes Back to A, and clicks the link again; B opens reset. Obsidian saves the map state in each history entry, and a new link click makes a new entry that names only the file.

## What Changes

- The plugin remembers, for each note, the last zoom, position and folds its map had, for the rest of the Obsidian session.
- Following a link to a map opens it with that remembered state. When the link names a heading, the heading is still revealed, so the position moves to it.
- Back and Forward keep using the history entry's own state. The open command still starts centred, or fitted.
- Renaming a note keeps its remembered state.

## Capabilities

### New Capabilities

### Modified Capabilities
- `mindmap-view`: following a link restores the target map's last zoom, position and folds.

## Impact

- New `src/core/recent-maps.ts`: a bounded store of map states by note path.
- `src/main.ts`: owns the store, gives it to each view, and moves entries on rename.
- `src/view/MindmapView.ts`: records the state when it changes and when the view leaves a note; `follow` passes the remembered state.
- Not covered: keeping the state across Obsidian restarts for maps that are no longer open.
