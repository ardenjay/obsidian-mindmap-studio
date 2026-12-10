## Context

`layout` splits the first-level nodes into a right and a left group. With nothing pinned it picks the
split where both sides are closest in height (`balanceSplit`). With some pinned, it places the pinned
ones and then balances the rest by height, counting the pinned ones. Heights change when nodes are
folded, so unpinned nodes change sides.

## Decisions

### 1. Pinned anywhere → no balancing; unpinned nodes follow their neighbour

Walk the first-level nodes in note order: a pinned node takes its side; an unpinned one takes the side
of the last node before it. Unpinned nodes before the first pinned one take that pinned node's side.
The result depends only on the note's order and the pins, never on heights, so folding cannot move
anything. A node added next to another lands on its side, which is where it is usually meant to go.
Alternatives: always put new nodes on the right — a new node in the middle of the left group would jump
to the other side of the map, away from its neighbours.

### 2. No pins → unchanged

`balanceSplit` stays for maps with no `mindmap-left`/`mindmap-right`, so untouched maps look the same.
