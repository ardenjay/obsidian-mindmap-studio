## Context

`findSlot`: past the last right-side first-level node the slot is "before the first left node", so in
the note the node lands between the right and the left groups. `dropSide` gives a slot before or after a
first-level node that node's side.

## Decisions

### 1. Before a node on the other half: the pointer's half

When the slot is before or after a first-level node whose side differs from the half of the root the
pointer is on, `dropSide` returns the pointer's half. Pointing at a left node itself puts the pointer
on the left half (left nodes end left of the root), so this only changes the past-the-end case.
The insertion point stays as it is: between the two groups is the right order for both sides.
