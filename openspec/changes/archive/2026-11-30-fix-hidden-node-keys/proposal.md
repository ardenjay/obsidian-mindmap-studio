# Proposal

## Why

A code review (open-code-review rules) of hide-nodes found two ways the keyboard reaches nodes the map does not
show:

- Alt+↑/↓ and Alt+→ use the node's neighbour in the note, which may be hidden. Indenting `c` in `a`, `b` (hidden),
  `c` makes it a child of the hidden `b`, so `c` vanishes from the map; moving `c` up swaps it with `b`, so nothing
  visibly moves.
- After the note changes, the selection is carried over by path and text. A node hidden from the editor stays
  selected while invisible, and Delete in the map then deletes a section the user cannot see.

## What Changes

- While hidden nodes are not shown, Alt+↑/↓ move a node past the hidden siblings next to it, to the other side of
  the nearest shown sibling, and Alt+→ makes it the last child of the nearest shown sibling above it. With no
  shown sibling in that direction the key does nothing. With *Show hidden nodes* on, behaviour is as before.
- After a reload, a selection on a node that is now hidden (or under a hidden node) moves to its nearest shown
  ancestor.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: keyboard moves and the selection only reach nodes the map shows.

## Impact

- `src/core/edit.ts`: `skipHidden` on `moveUp`, `moveDown` and `indent`.
- `src/core/state.ts`: `shownAncestor`.
- `src/view/MindmapView.ts`: pass `skipHidden`, fix the selection after reload.
