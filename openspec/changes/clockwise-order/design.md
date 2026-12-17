## Context

`layout` splits the first-level nodes in note order: the first group goes right, the rest left, each stacked top to
bottom. Drops and keys assume that the next sibling in the note is the one below.

## Goals / Non-Goals

**Goals:** one reading order round the root; drops and keys that match what is on screen.

**Non-Goals:** a setting for the old order; a different order below the first level; rewriting notes.

## Decisions

1. **Only the stacking changes.** The left group is stacked in reverse. The split between the sides, pinned sides and
   the order in the note stay as they are, so no note is touched and nothing needs migrating.
2. **First level only.** "Round the root" has a meaning only there. A branch is read from its node outwards and its
   children top to bottom, on either side, as in other mindmap apps.
3. **Drops are turned round where the screen position becomes an order**, in `findSlot`: over a first-level node on
   the left, the upper part means "after" and the lower part "before"; in empty space the slot is before the first node
   whose middle is above the pointer. Above the top one is the end of the note's first level, below the bottom one is
   the boundary between the sides. What a drop writes does not change.
4. **Keys are turned round before they act.** For a first-level node on the left, up and down swap, for selecting and
   for moving, so `navigate` and the edit operations keep working in note order. Going down past the bottom right node
   reaches the bottom left one, and back.
5. **Enter keeps its meaning**: the new node comes next in the note, so on the left it appears above.

## Risks / Trade-offs

- Existing maps look different on the left → intended; notes do not change.
- Alt + → makes a node a child of the sibling before it in the note, which on the left is the one below.
