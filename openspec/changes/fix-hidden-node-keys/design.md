# Design

## Context

`moveUp` / `moveDown` call `swap` with the adjacent sibling; `indent` calls `indentList` (under the previous
sibling) or `shiftHeading` (one level deeper, which nests the heading under whatever heading precedes it). None of
them know about hidden nodes. `reload` carries the selection over with `keyOf(path, text)`; the hide comment is not
part of `text`, so hiding does not change the key.

## Goals / Non-Goals

**Goals:**
- Keyboard moves and indents act relative to the nodes the map shows.
- The selection is never on a node the map does not draw.

**Non-Goals:**
- Changing outdent, add, delete or drag and drop (drops only target drawn nodes already).

## Decisions

1. **Flag on the op.** `moveUp`, `moveDown` and `indent` take `skipHidden?: boolean`; the view sets it when hidden
   nodes are not shown. The core stays independent of view state.
2. **Reuse drop.** When the adjacent sibling in the key's direction is hidden, the core finds the nearest shown
   sibling and performs the move as a drop: before it (up), after it (down), or inside it as last child (indent).
   `dropInto` already reindents lists and shifts heading levels; its kind rules (siblings of the same kind, no
   heading into a list) apply. When the adjacent sibling is shown, the existing `swap` / `indentList` /
   `shiftHeading` run unchanged, so notes without hidden nodes edit exactly as before.
3. **Selection.** `shownAncestor(root, n, isHidden)` walks the path from the root and returns the last node before
   the first hidden one (`n` itself when nothing on the path is hidden). `reload` applies it after carrying the
   selection over, when hidden nodes are not shown.

## Risks / Trade-offs

- [Moving past hidden siblings changes their order relative to the moved node] → they keep their order among
  themselves; only the moved node jumps over them, which is what the map shows.
