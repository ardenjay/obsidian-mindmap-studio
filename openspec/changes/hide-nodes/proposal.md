# Proposal

## Why

Some sections of a note are bookkeeping, not ideas, for example the 進度 (progress) heading of a study note with
review dates and tasks. They crowd the mindmap, but they belong in the note. The user wants to choose nodes that
the mindmap leaves out, without deleting them from the note.

## What Changes

- A heading or list item whose line ends with the comment `%%mindmap: hide%%` is hidden from the mindmap, with its
  whole subtree. Obsidian does not show `%%` comments in reading view; the note is otherwise unchanged.
- Right-clicking a node opens a menu with **Hide from mindmap**, which writes the comment (undoable like other
  edits). The root cannot be hidden.
- Right-clicking empty space (or any node) offers **Show hidden nodes**, a per-tab toggle. While it is on, hidden
  nodes are drawn faded, and right-clicking one offers **Show in mindmap**, which removes the comment.
- Layout, side balancing, arrow-key moves and fold dots ignore hidden nodes; the comment survives renaming a node
  and editing its edge label.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `markdown-tree`: a trailing `%%mindmap: hide%%` comment marks a node hidden and is not part of its text.
- `mindmap-view`: hidden nodes are left out of the map; a context menu hides and shows them; a toggle shows them faded.

## Impact

- `src/core/parse.ts`: `hidden` on `MindNode`; peel the hide comment next to the edge comment.
- `src/core/edit.ts`: `setHidden` edit; `setEdge` keeps the hide comment.
- `src/core/layout.ts`, `src/core/keymap.ts`: skip hidden children.
- `src/view/MindmapView.ts`: context menu, show-hidden toggle, faded drawing.
- `styles.css`: faded hidden nodes.
