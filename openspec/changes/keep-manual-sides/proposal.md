## Why

The user's rule: a map is balanced automatically until the user sets a side by hand; after that it is
never balanced again. Dragging a node to a side already pins every first-level node, but two kinds of
first-level nodes are still unpinned afterwards and are balanced by height, so they jump sides when
nodes are folded or unfolded:

- a first-level node added later (Enter in the map, or a new heading typed in the note);
- a first-level node renamed in the editor: the frontmatter lists sides by text, so it no longer matches.

## What Changes

- While any first-level node is pinned, the map does no height balancing at all: an unpinned first-level
  node goes on the side of the nearest first-level node before it in the note, or, when there is none,
  of the first one after it.
- A map with nothing pinned is balanced as today.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: "手動固定左右" — unpinned nodes follow their neighbour instead of being balanced.

## Impact

- `src/core/layout.ts` (side assignment), `test/layout.test.ts`.
