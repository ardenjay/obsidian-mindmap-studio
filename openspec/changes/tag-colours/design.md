## Context

Node text is the list item or heading text of the note. Obsidian reads tags in it, so a tag written there shows in
the tag pane and in search with no extra syntax. Selection is one node; every key acts on it.

## Decisions

1. **Tags as Obsidian reads them:** `#` at the start or after a space, then letters, digits, `_`, `-` and `/`, not
   only digits. Not inside code, formulas, links or `%%…%%`.
2. **Colour without setup.** A tag's colour comes from a hash of its name into a palette of colours that read in light
   and dark themes, so the same tag has the same colour everywhere. A colour set in the settings wins. Nested tags fall
   back to their parent's set colour, then to their own hashed one.
3. **What is coloured:** the node's border and a light fill, and the tag text. The edge keeps the theme's colour, so
   the branch can still be followed.
4. **Picking is not selecting.** Shift + click adds a node to, or removes it from, a picked set shown with a dashed
   outline. The selected node stays one, so the keys keep their meaning. Picking several nodes to move or delete them
   is still the backlog item.
5. **Writing tags:** at the end of the node's text, before any `%%mindmap…%%` mark, with one space. Removing takes the
   tag and the space before it out. All picked nodes change in one edit, so one undo brings them back.

6. **Choosing a colour on the map.** The node menu has **Colour of #tag…** for each tag the node (or the picked nodes)
   holds. It opens a colour picker with **Use its own colour** to go back to the hashed one, and saves to the same
   setting as the settings tab, so every open map changes at once.

## Risks / Trade-offs

- A hashed colour can come out close to another tag's; the settings can change it.
- A long tag widens the node, as any text does.
