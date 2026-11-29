## Context

Nodes are SVG `<text>` elements whose content is `displayText(n.text)`. Mouse handling is custom: a
mousedown starts a possible drag, mouseup without movement selects, a second mousedown
(`detail >= 2`) edits. The view is an `ItemView` with state `{ file }`.

## Goals / Non-Goals

**Goals:** follow `[[links]]` between maps without breaking select, edit or drag; the link stays plain
Markdown.

**Non-Goals:** drawing links between maps (a graph of maps); embedding the target map inside a node
(`![[Note]]` is treated as an ordinary link); Markdown-style links `[x](Note.md)` (follow-up if
needed); mobile.

## Decisions

1. **Opening needs a modifier or the badge, not a plain click.** A plain click must keep selecting:
   a node that is only `[[Note]]` would otherwise be impossible to select, drag or edit.
   Ctrl/Cmd+click matches Obsidian's Canvas and the editor's "Ctrl+click to follow" in source mode;
   the ↗ badge is for mouse users who do not know the shortcut.
2. **Same tab plus history.** Following a link calls `leaf.setViewState({ type: VIEW_TYPE, state:
   { file, subpath } })` on the current leaf. The view sets `navigation = true`, so Obsidian records
   the previous state and Back returns to the previous map, including after a restart (`getState`
   already persists `file`).
3. **Resolve with Obsidian.** `metadataCache.getFirstLinkpathDest(linkpath, sourcePath)` decides
   resolved vs unresolved and which file, so the result matches the rest of Obsidian (aliases,
   folders, same-name notes). Missing targets go through `workspace.openLinkText`, which creates the
   note in the user's configured "new note" folder; after that the leaf switches to the mindmap view.
4. **Pure link parser.** `links.ts` returns `{ start, end, linkpath, subpath, alias, display }` for each
   link and the label as segments. `displayText` keeps working for plain text; link segments get the
   same `#` → ` > ` display rule as today. Inline-markup stripping still applies to the plain parts.
5. **Heading target.** On `setState` with a subpath, select the first node whose (heading) text matches
   the heading, expand its ancestors and centre it. If none matches, open normally.
6. **Width measurement.** A badge adds a fixed width to linked nodes, measured in `measure()`, so the
   layout and the "text fits the card" e2e check stay correct.

## Risks / Trade-offs

- A user who expects a plain click to follow (like Reading view) needs to learn Ctrl/Cmd+click or the
  badge. The tooltip on the badge says so.
- `navigation = true` also makes "Open in current tab" from a note replace the map with history. That
  is the normal Obsidian behaviour for navigable views.
