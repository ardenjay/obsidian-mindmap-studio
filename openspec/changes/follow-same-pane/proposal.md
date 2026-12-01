## Why

When the note and its mindmap are tabs in the same pane, clicking a node brings the note's tab to the front, which hides the map the user is clicking in. Bringing a hidden note forward only helps when it is in another pane, where it then shows beside the map.

## What Changes

- Selecting a node brings a hidden tab of the note to the front only when that tab is in a different pane from the map.
- When every tab of the note shares the map's pane, no tab switches. An editor that is already loaded still moves to the node's line, so it is there when the user switches to it.

## Capabilities

### New Capabilities

### Modified Capabilities
- `mindmap-view`: following a selection no longer switches tabs in the map's own pane.

## Impact

- `src/view/MindmapView.ts`: `followInEditors` skips leaves in the map's tab group when revealing.
- `test/obsidian-stub.ts`: leaves carry a tab group (`parent`).
