## Why

Clicking a node moves the cursor of editors that already show the note, but when the note is not open
there is no way from the map to get to the node's line in the note. The user wants a node menu item
that opens the note at that node.

## What Changes

- The node menu gets **Show in editor** on every node, the root included.
- If the map's note is open in a tab of another pane, that tab is brought forward; otherwise the note
  opens in the pane beside the map that node notes use (split off to the right, reused while open).
- The editor's cursor goes to the node's line, the node's section is boxed for a moment (as when
  following a selection), and the editor takes focus.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: new requirement "Show a node in the editor".

## Impact

- `src/view/MindmapView.ts` (menu item, `showInEditor`, `showNote` returns its pane), test stub
  (`createLeafBySplit`), tests, README.
