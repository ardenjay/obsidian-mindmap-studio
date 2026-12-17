## Context

Map files have a block at their end with one JSON entry per object, and nodes can carry an id on their line
(`%%mindmap: id=n1%%`), both from free-media. 0.8.0 ignores entries it does not know and writes them back
unchanged, and keeps a node id while any entry names it.

## Goals / Non-Goals

**Goals:** show cause, flow and reference across branches, without touching the tree.

**Non-Goals:** colours and line styles (a separate backlog item); bending an arrow by hand; arrows that start or end in
empty space; routes that avoid nodes; arrows on ordinary notes.

## Decisions

1. **An arrow is one entry in the block:** `"a1": { "from": "n1", "to": "m2", "label": "causes" }`, with `"heads": "both"`
   or `"none"` when it is not the usual head at the end. Ends are node ids, object ids, or `"root"`, whose node has
   no line to carry an id. A node gets its id when the first arrow needs it and loses it with the last use.
2. **Only map files have arrows,** for the same reason as objects. On another note's map the menu item is not offered.
3. **Drawing takes two steps, like attaching:** the menu item, then a click on the target; Esc cancels. Dots on the
   edges to drag from, as on Canvas, were rejected: the user found handles ugly, and dragging a node already moves
   it. The same pair can be joined only once per direction.
4. **A curve between facing sides.** It leaves each box from the side that faces the other. Boxes above one another, such
   as two siblings, are joined by a curve that bows out on the side away from the root, so it does not run
   through the nodes between them. The middle of the curve is the place of the label.
   When a node or object is in the way (the root, for an arrow between its two sides), the arrow would run behind it
   and could hide its label or seem to start there. It then goes round: of a fixed set of curves, the one that is
   shortest, with each box still crossed counting as a detour.
5. **Drawn over the tree's lines and behind nodes and objects,** in the theme's accent colour, so that it is not taken for
   a branch (solid, dark) or an attachment (thin, dashed).
6. **Selecting and editing as for line labels:** a wide invisible stroke makes it easy to click. Double-click edits the
   label in place, an empty label removes it, Delete removes the arrow. The menu has *Edit label*, *Reverse
   direction*, *Heads* (end, both, none) and *Remove arrow*.
7. **An arrow is drawn only when both ends are.** Folding one end away hides it. Pointing it at the nearest visible
   parent was rejected: it would claim a relation that is not there.
8. **Losing an end.** Deleting a node or an object on the map removes its arrows, also those of its descendants and of
   objects deleted with it, in the same undo step. If an id disappears by an edit elsewhere, the arrow is not drawn
   but its data is kept.

## Risks / Trade-offs

- Arrows can cross nodes that lie between their ends → they run behind nodes, whose text stays readable.
- Many arrows make a map hard to read → nothing is added automatically.
- The menu is slower than dragging from an edge → no handles, no accidental arrows.
