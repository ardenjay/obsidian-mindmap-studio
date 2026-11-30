# Proposal

## Why

Dragging a first-level node from the left side of the root to the right side can drop it back on the left.
While dragging, the view recomputes the drop only when the target node or position changes. "Inside the root"
is the same target on both halves, so the side chosen when the pointer first crossed the root's left half stays,
and the preview and the drop keep the left side. Found with 全貌 in a study note: dragged below 進度 on the right,
it returned to the left.

## What Changes

- The drop is recomputed when the side under the pointer changes, not only the target node or position, so the
  preview and the drop follow the pointer to the other half of the root.
- The side rule (root half for a drop inside the root, the target's side for a drop before or after a first-level
  node, none when the map only grows to the right) moves into a pure, tested function.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-editing`: add a requirement that the side of a drop follows the pointer across the root.

## Impact

- `src/core/dropzone.ts`: `dropSide` and `slotKey`.
- `src/view/MindmapView.ts`: drag handling uses them.
