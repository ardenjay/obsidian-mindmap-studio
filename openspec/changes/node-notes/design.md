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
- A rich editor in the drawer (it is a plain text box; the rendered view is Obsidian's).
- Deleting the note file from the map.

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
6. **Drawer.** A panel over the right side of the map (`NoteDrawer`), 380px wide, with the note's name, **Edit** /
   **Done**, **Open in tab** and ✕. Reading mode renders with `MarkdownRenderer.render`; internal links in it open
   with `openLinkText`. Edit mode is a textarea with the file's text; input is saved 400ms after typing stops and
   on Done, close or switching notes. A change to the file from elsewhere re-renders reading mode. Keys typed in the
   drawer do not reach the map; Esc closes it. The drawer closes when the map's note is unloaded or its file is
   deleted.
7. **Menu.** Node menu: *Add note* when it has none (creates, links, opens the drawer in edit mode); otherwise *Open
   note* and *Unlink note*.

## Risks / Trade-offs

- [The 📝 link is visible in the editor] → that is the point: it is a real link Obsidian maintains.
- [A node whose own text ends with a 📝 link written by hand] → treated as its note, which is what that link means.
- [Typing while the file changes elsewhere] → the textarea wins on the next save; the drawer does not merge.
