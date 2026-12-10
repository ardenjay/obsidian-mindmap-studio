## Why

"Open current note as mindmap" opens the map where the *Open in* setting says (a split by default),
and switches to an existing map of the note instead. The user also wants a command that turns the tab
they are in into the map, whatever the setting says.

## What Changes

- New command **Show current note as mindmap in this tab** (id `mindmap-studio:open-current-note-here`).
- It replaces the active Markdown tab with the mindmap view of that note, in the same tab, ignoring
  the *Open in* setting and any map of the note already open elsewhere.
- It is offered only when the active view is a Markdown note.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: new requirement "Show the note as a mindmap in its own tab".

## Impact

- `src/main.ts` (new command), a new test, README.
