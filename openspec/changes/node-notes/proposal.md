# Proposal

## Why

A node is a few words, and a callout is one line. Some nodes need real writing behind them: paragraphs, lists,
formulas, images. The user wants an icon on such a node that opens a panel beside the map where they can read and
write more, without that text crowding the mindmap note.

## What Changes

- A node can have its own note: a separate Markdown file, linked from the end of the node's line with a link whose
  text is 📝, for example `## 視覺量測怎麼變成殘差 [[視覺量測怎麼變成殘差|📝]]`. Obsidian keeps the link up to date on
  rename, it shows in backlinks, and in reading view it is a clickable 📝.
- The map does not show that link as node text; it draws a 📝 icon on the node instead.
- Clicking the icon opens a drawer on the right of the map showing the note rendered. **Edit** switches to a text box
  that saves as you type; **Open in tab** opens the note normally; ✕ or Esc closes the drawer.
- Right-clicking a node offers **Add note** (creates the note in Obsidian's default folder for new notes, named after
  the node, links it, and opens the drawer in edit mode), or **Open note** and **Unlink note** (removes the link only;
  the file stays).

## Capabilities

### New Capabilities
- `node-notes`: a separate note per node, its link on the node line, the icon, and the drawer.

### Modified Capabilities
<!-- none -->

## Impact

- `src/core/parse.ts`: `note` on `MindNode`; peel the 📝 link with the trailing comments.
- `src/core/edit.ts`: `setNote` edit; the other tail edits keep the link.
- `src/core/notes.ts` (new): note link target, file name for a node, unique path.
- `src/view/NoteDrawer.ts` (new): the drawer.
- `src/view/MindmapView.ts`: icon, menu items, opening and creating notes.
- `styles.css`, `README.md`.
