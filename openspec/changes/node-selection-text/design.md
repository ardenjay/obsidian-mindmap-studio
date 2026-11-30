## Context

Claudian polls the active view. For a Markdown editor it reads the editor selection; for any other
`FileView` it reads `document.getSelection()` if the selection's anchor or focus is inside that view's
`containerEl`, and uses the view's `file.path` as the source. After `mindmap-file-view` the map is a
`FileView`, but selecting a node only toggles a CSS class (`select()`), and the SVG is `user-select: none`,
so there is no text selection. Each `MindNode` already carries `line`, `bodyStart` and `end` (subtree end,
exclusive) into the parsed `lines`, and the view keeps the note text in `this.text`.

## Goals / Non-Goals

**Goals:**
- A selected node is a real text selection of its subtree's Markdown inside the map tab.

**Non-Goals:**
- A Claudian-specific API or command (none exists; the page selection is what it reads).
- Multi-node selection.
- Showing the selection on the map (the node's selected style already does that).

## Decisions

1. **Select real text, not fake an API.** A visually hidden, selectable `<div>` (`white-space: pre`,
   clipped off-screen, `user-select: text`, `aria-hidden`) lives in the view's `contentEl`. `select(n)` sets
   its text to the node's Markdown and selects all of it with `getSelection().selectAllChildren(el)`;
   `select(null)` empties it and removes the selection if it is ours. Anything that reads the page
   selection (Claudian, copy) sees the Markdown. Alternative: render node text as selectable SVG text —
   rejected, the selection would follow the drawn label (display text, without bullets or children).
2. **Subtree text from a pure helper.** `subtreeMarkdown(lines, node)` returns
   `lines.slice(start, node.end).join("")` without the final line break, where `start` is `node.line` for
   normal nodes and `0` for the root (whole note). Unit-tested on parsed notes.
3. **Order with focus.** `select()` already focuses `contentEl`; set the DOM selection after focusing so the
   focus change does not collapse it. Keyboard handling stays on `contentEl`; the hidden element is not
   editable, so keys do not change it.
4. **Editors win.** While the node or label input is open, `select()` does not touch the page selection,
   so the input's own text selection is what Claudian and copy see.
5. **Refresh on reload.** After the note changes and the selection is carried over (`reload`), refill the
   hidden element so it matches the current text.

## Risks / Trade-offs

- [Claudian changes how it reads selections] → the selection is a normal page selection, the most
  generic signal; re-check after Claudian updates.
- [Large subtree (root = whole note) puts a lot of text in Claudian's context] → that is what selecting
  the root means; the user can select a smaller node.
- [Browsers collapsing the selection on the next mousedown on the SVG] → we set it after each select; a
  click on empty space clears it on purpose.
