# Design

## Context

Edge labels already live in a trailing comment, `%%edge: …%%`, peeled off the node text by `split` in
`parse.ts` and rewritten by `setEdge`. Layout (`layout`) and keyboard navigation (`navigate`) take an
`isCollapsed` predicate that hides a node's children. The view has no context menu on nodes yet.

## Goals / Non-Goals

**Goals:**
- Hide chosen nodes and their subtrees from the map, recorded in the note, at any depth.
- Hide and show from the map with a right-click menu; undo restores.

**Non-Goals:**
- Hiding by rule (tags, heading level, patterns).
- Remembering the show-hidden toggle across restarts.

## Decisions

1. **Mark.** A trailing `%%mindmap: hide%%` comment (spaces inside are optional when reading). `split` peels
   trailing edge and hide comments in any order, so `- a %%edge: x%% %%mindmap: hide%%` and the reverse both give
   text `a`, edge `x`, hidden. Writing always puts the hide comment last. Alternative: a front matter list keyed by
   text (like `mindmap-left`), rejected: it breaks on renames in the editor and on duplicate names.
2. **Edit.** `setHidden { path, expect, hidden }` rewrites only the node's line: text, the edge comment if any, the
   hide comment when hidden, then the original trailing spaces. Hiding focuses the parent (the node is gone);
   showing focuses the node. `setEdge` writes the hide comment back when the node is hidden. Rename keeps the
   suffix and so the comment.
3. **Layout and navigation.** `layout` and `navigate` get an `isHidden` predicate. Hidden children are skipped like
   collapsed ones, before side balancing, so the two sides balance on what is shown. The view passes
   `n => n.hidden && !showHidden`. The fold dot and its count use the shown children.
4. **Show hidden.** A per-view flag, off when a tab opens. When on, hidden nodes are laid out and drawn with
   `is-hidden` (faded).
5. **Menu.** A `contextmenu` listener on the SVG opens an Obsidian `Menu`: on a node, *Hide from mindmap* or *Show in
   mindmap* (not on the root), then *Show hidden nodes* as a checked toggle; on empty space only the toggle. The node
   is selected first, like a click.

## Risks / Trade-offs

- [The comment shows in source mode] → it is short, and Obsidian dims `%%` comments.
- [A hidden node is still in the selection text of its parent] → intended: the Markdown is the note's.
