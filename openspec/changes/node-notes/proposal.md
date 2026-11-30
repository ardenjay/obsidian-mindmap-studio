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
- Clicking the icon opens the note in an Obsidian pane split off to the right of the map, ready to type in, with
  Obsidian's own editor. Later notes open in the same pane.
- Right-clicking a node offers **Add note** (creates the note in Obsidian's default folder for new notes, named after
  the node, links it, and opens it in that pane), or **Open note** and **Delete note** (removes the link and moves
  the file to the trash, following Obsidian's "Deleted files" setting).

## Capabilities

### New Capabilities
- `node-notes`: a separate note per node, its link on the node line, the icon, and the pane beside the map.

### Modified Capabilities
<!-- none -->

## Impact

- `src/core/parse.ts`: `note` on `MindNode`; peel the 📝 link with the trailing comments.
- `src/core/edit.ts`: `setNote` edit; the other tail edits keep the link.
- `src/core/notes.ts` (new): note link target, file name for a node, unique path.
- `src/view/MindmapView.ts`: icon, menu items, opening notes in a split pane, creating and deleting notes.
- `styles.css`, `README.md`.
