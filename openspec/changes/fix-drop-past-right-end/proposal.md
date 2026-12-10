## Why

Dragging a left first-level node to the right side, below the last node on the right, sends it back to
the left. Reproduced on `RAG Overview`: Introduction on the right, Index Phase, Query Phase and 評估
pinned on the left; Index Phase dropped below Introduction is previewed and dropped as the first node
on the left, and stays pinned there.

Below the last right-side node, `findSlot` inserts "before the first left node" — the right place in
the note's order. `dropSide` then takes the side of that slot node, which is on the left, so the node
is pinned left. fix-drop-side-across-root only covered the case with no other left node (the slot is
then "inside the root" and follows the pointer).

## What Changes

- The side a node is pinned to after a drop is always the half of the root the pointer is on, never the
  side of the node it is dropped next to.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-editing`: "The drop side follows the pointer across the root" gains the case with other
  nodes still on the left.

## Impact

- `src/core/dropzone.ts` (`dropSide`), `test/drop-side.test.ts`.
