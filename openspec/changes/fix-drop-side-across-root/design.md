# Design

## Context

`onMouseDown`'s `update` finds the slot under the pointer (`findSlot`), builds a drop op and redraws the preview.
It returns early when `key` (target path and position) equals the last one. The op's `side` is derived after
that check, from the pointer's x for a drop inside the root.

## Goals / Non-Goals

**Goals:**
- The preview and the drop always use the side the pointer is on.

**Non-Goals:**
- Changing which slot `findSlot` picks.

## Decisions

1. **Side is part of the key.** `slotKey(path, position, side)` joins all three; `update` computes the side first
   and compares the full key, so crossing the root's middle recomputes the op and the preview.
2. **Pure side rule.** `dropSide(root, boxes, slot, point, direction)` returns `left` / `right` for a drop inside
   the root (by the root box's centre) or before/after a first-level node (that node's side), `undefined` for
   deeper drops or when `direction` is `right`. Same rules as before, now unit-tested.

## Risks / Trade-offs

- [More redraws while hovering the root] → only when the pointer crosses the root's centre line.
