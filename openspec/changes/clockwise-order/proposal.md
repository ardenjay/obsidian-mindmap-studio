## Why

The first-level nodes of a balanced map are drawn top to bottom on both sides. Reading the map in the note's
order means going down the right side and then jumping to the top of the left side. The user wants one order to
read by: clockwise, so top right, bottom right, bottom left, top left.

## What Changes

- The first-level nodes follow the note clockwise from the top right: down the right side, then up the left side.
  The last one in the note is at the top left.
- Only the first level changes. Nodes below it still go top to bottom on both sides.
- On the left side, dropping a first-level node above another puts it after that one in the note, and dropping it
  below puts it before, so it lands where it was dropped.
- On a first-level node on the left, ↑ / ↓ and Alt + ↑ / ↓ go the way they point on the map.
- Unchanged: which nodes are on which side, pinned sides, the "Right only" layout, and the notes themselves.
  Existing maps show their left side the other way up.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: the order of first-level nodes on the left side.
- `mindmap-editing`: drops and up/down keys on first-level nodes on the left side.

## Impact

- `src/core/layout.ts`, `src/core/dropzone.ts`, `src/core/keymap.ts`, the key handling in `src/view/MindmapView.ts`;
  unit tests, e2e, README.
