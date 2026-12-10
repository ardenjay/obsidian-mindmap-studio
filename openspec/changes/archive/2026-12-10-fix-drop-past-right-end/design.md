## Context

A drop is decided in two steps. `findSlot` picks where the node goes **in the note's order** (before or
after a node, or inside one). `dropSide` picks the side **the node is pinned to** in the frontmatter.
Until now `dropSide` read the side off the slot: inside the root, the pointer's half; before or after a
first-level node, that node's side.

## Root cause

The slot says where the node goes in the note, not where the user dropped it. Past the last right-side
node, `findSlot` inserts "before the first left node" — correct for the note's order (the node sits
between the right and the left groups) — but that node is on the left, so the dropped node was pinned
left. fix-drop-side-across-root fixed one form of the same mistake (inside the root, the half at the
start of the drag) without removing the rule that derives the side from the slot.

## Decisions

### 1. The side of a first-level drop is the pointer's half, always

When the drop makes the node a first-level node (inside the root, or before or after a first-level
node), `dropSide` returns the half of the root the pointer is on, and never looks at the slot node's
side. Pointing at a node puts the pointer on that node's half anyway (left nodes end left of the root,
right nodes start right of it), so this only changes the cases where the two disagree, which were the
bugs. The insertion point is unchanged.

### 2. An end-to-end test on the reported map

`findSlot` → `dropSide` → `applyEdit` on the `RAG Overview` layout (one node right, three pinned left),
checking the frontmatter, so a change to either step that brings the bug back fails the test.
