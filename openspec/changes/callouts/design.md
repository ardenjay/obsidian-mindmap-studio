# Design

## Context

Per-node metadata already lives in trailing Obsidian comments: `%%edge: …%%` (edge-labels) and `%%mindmap: hide%%`
(hide-nodes). `split` in `parse.ts` peels them in any order, and `rewriteTail` in `edit.ts` writes them back. The
view draws edges, then nodes, inside one panned and zoomed stage; it already has a right-click menu on nodes and an
inline input for edge labels (`startEdgeEdit`).

## Goals / Non-Goals

**Goals:**
- One callout per node (not the root, which has no line), stored in the note.
- The user places it by dragging; the position survives reloads and works in other copies of the note.

**Non-Goals:**
- Several callouts on one node, multi-line text, Markdown or links inside a callout.
- Callouts on the root.
- Reserving layout space or avoiding overlaps automatically.

## Decisions

1. **Comment.** `%%callout: <text>%%`, or `%%callout dx=<n> dy=<n>: <text>%%` with integers or decimals, possibly
   negative. The text cannot contain `%%`; it may contain `:`. `split` peels edge, callout and hide comments in any
   order; writing puts them in the order edge, callout, hide. `MindNode.callout` is
   `{ text, dx?, dy? } | null`, with `dx`/`dy` both present or both absent.
2. **Position.** `dx`/`dy` is the offset of the callout's centre from the node box's centre, in map units, so it
   does not depend on the callout's own size. Without it the callout sits centred above the node with a 28px gap.
   Dragging rounds the offset to whole numbers. Alternative: offset from the top-left corner, rejected: editing the
   text would shift the box.
3. **Geometry.** A pure `calloutShape(node, size, offset)` in `src/core/callout.ts` returns the box rectangle and a
   three-point tail: the tip on the node box's border where the line between the two centres crosses it, and a base
   10px wide across that line at the callout centre. When the boxes overlap there is no tail.
4. **Drawing.** Callouts are drawn in their own layer above the nodes (so dragging a bubble never starts a node
   drag): an outline pass (box and tail stroked) under a fill pass (box and tail filled, no stroke), which merges the
   two outlines into one bubble. Text is one line at 11px, regular weight, in a muted colour, below the deepest
   node text (13.5px) so it reads as a side note; it, the 7px padding and the 22px height scale with the font size
   setting like the nodes. A callout is drawn only when its node is drawn; on a faded hidden node it is faded too.
5. **Edit.** `setCallout { path, expect, callout: { text, dx?, dy? } | null }` rewrites the node's line through
   `rewriteTail`; `null` or blank text removes the comment. `setEdge` and `setHidden` pass the existing callout
   through. Focus stays on the node.
6. **Interaction.** The node menu gets *Add callout* when there is none, otherwise *Edit callout* and *Remove
   callout*. Add and edit open an inline input over the callout (over the default spot when adding); Enter or blur
   commits, Esc cancels. Double-clicking a callout edits it. Pressing on a callout selects its node; moving more than
   3px drags the callout (the live offset is drawn without re-laying out), and release applies `setCallout` with the
   new offset in one edit, so Ctrl+Z puts it back.

## Risks / Trade-offs

- [A callout can cover other nodes] → the user moves it; there is no automatic placement.
- [The comment makes the source line longer] → Obsidian dims `%%` comments and hides them in reading view.
- [Offsets are in map units] → they stay right when zooming, but a later layout change (siblings added) moves the
  node and the callout with it, which is what the user expects.
