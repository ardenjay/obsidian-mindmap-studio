# Design

## Context

Node lines already carry trailing metadata that the map peels off the node text: `%%edge: …%%`, `%%callout …%%`
and `%%mindmap: hide%%`, written back by `rewriteTail`. Obsidian does not track links inside `%%` comments, so a
link to another file there would break on rename. Wikilinks in node text are drawn with a ↗ badge (note-links).

## Goals / Non-Goals

**Goals:**
- Longer writing per node in its own note, reachable from an icon on the node, readable and editable beside the map.
- The link survives renaming and moving the note, and works without the plugin.

**Non-Goals:**
- Notes on the root.
- An editor of our own: the note opens in Obsidian's editor.

## Decisions

1. **Marker.** The node's note is the last link on its line whose text is exactly `📝`: a wikilink
   `[[target|📝]]` (a `#heading` in the target is allowed) or a Markdown link `[📝](target.md)` /
   `[📝](<target with spaces.md>)`, after at least one space of node text. `split` peels it in any order with the
   comments; it is kept as written in `MindNode.note` (the raw link), so the user's link style is preserved.
   Writing puts it first: text, note link, edge, callout, hide. Alternative: a `%%note: [[…]]%%` comment, rejected:
   Obsidian does not update links in comments on rename.
2. **Link text.** New links come from `fileManager.generateMarkdownLink(file, source, undefined, "📝")`, which
   follows the user's wikilink and path settings.
3. **New note.** Created in `fileManager.getNewFileParent(source)`, named from the node's display text with
   characters that are not allowed in file names removed (empty → `Untitled`), and ` 1`, ` 2`… added when the name
   is taken. The file starts empty.
4. **Edit.** `setNote { path, expect, note: string | null }` rewrites the line through `rewriteTail`; `null`
   removes the link. Rename, `setEdge`, `setCallout` and `setHidden` keep it. Focus stays on the node.
5. **Icon.** A 📝 at the right end of the node, left of the ↗ badge when the node also has links; the node is
   measured wider for it. An unresolved link draws the icon faded; clicking it creates the note at the link's path.
   Hovering shows a tinted rounded square behind the icon and enlarges it slightly (an emoji cannot change colour);
   the node's own box styles are scoped to its direct `rect` so they do not paint that square.
6. **Pane.** The note opens in a markdown leaf split off to the right of the map
   (`workspace.createLeafBySplit(mapLeaf, "vertical")`), which becomes active and focused so the user types at once,
   in whatever editing mode they use. The map remembers that leaf and opens later notes in it while it is still in
   the workspace; once the user closes it, the next note splits a new one. Alternatives, shown to the user: a drawer
   over the map with our own reader and a text box (first version), rejected after testing: it needed an Edit button
   and did not look like Obsidian; Obsidian's editor inside the drawer, rejected: it needs internal API that may break
   on updates.
7. **Menu.** Node menu: *Add note* when it has none (creates, links, opens it in the pane); otherwise *Open
   note* and *Delete note*: it applies `setNote` with `null` (undoable), then moves the file to the trash with
   `fileManager.trashFile`, which follows the "Deleted files" setting (`vault.trash(file, true)` before Obsidian
   1.6.6). An unresolved link is only removed. The user chose this over keeping the file: a note made for a node
   belongs to it. Undo brings back the link, not the file; the file is in the trash.

## Risks / Trade-offs

- [The 📝 link is visible in the editor] → that is the point: it is a real link Obsidian maintains.
- [A node whose own text ends with a 📝 link written by hand] → treated as its note, which is what that link means.
- [The note may also be linked from elsewhere] → it goes to the trash, not away, so it can be restored.
- [The map gets narrower while the pane is open] → the user closes the pane like any other, or drags its edge.
