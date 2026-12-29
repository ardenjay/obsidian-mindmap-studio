## Why

Folding is one node at a time, by Space or the dot beside a node. On a large map the user wants to fold or unfold
everything at once, with a button.

## What Changes

- Two buttons in the mindmap tab's header, beside its ⋮ menu: **Expand all**, which unfolds every node, and
  **Collapse all**, which folds every node that has children shown, except the root, so the root and its first-level
  nodes stay visible.
- The same two as commands, which can be given hotkeys. They act on the mindmap last used in the main area, also when
  a sidebar has focus, and are offered only when that is a mindmap.
- A selected node that gets folded away passes the selection to its first-level node. The folds are remembered like
  folds made by hand. Nothing is written to the note.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: expanding and collapsing everything.

## Impact

- `src/main.ts`, the tab header in `src/view/MindmapView.ts`, a pure helper in `src/core/state.ts`, `src/view/MindmapView.ts`; unit tests, e2e, README.
