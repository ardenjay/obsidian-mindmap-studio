## Why

The lines between nodes carry no meaning of their own: a map can say *that* two ideas are connected but
not *how* ("causes", "e.g.", "depends on"). draw.io and similar tools let you type text on a connector;
the user wants the same in Mindmap Studio.

## What Changes

- Every parent → child line can carry a short text label, drawn on the middle of the line.
- Double-clicking a line (or its label) opens an input on the line; Enter saves, Esc cancels, an empty
  value removes the label. Shift+F2 does the same for the line leading into the selected node.
- The label is stored in the child's own Markdown line as a trailing Obsidian comment,
  `- child %%edge: label%%`, so it stays hidden in reading view, moves with the node, and needs no
  separate data file.
- Node text no longer includes that comment: renaming a node keeps its label, and the label is not
  shown inside the node box.
- Layout leaves enough horizontal room between a parent and its children for their labels.

## Capabilities

### New Capabilities
- `edge-labels`: storing, drawing and editing text labels on the lines between parent and child nodes.

### Modified Capabilities
<!-- none: node parsing keeps its contract; the label is extra data peeled off the line's tail -->

## Impact

- `src/core/parse.ts`: peel a trailing `%%edge: …%%` off the node text into a new `edge` field (kept in
  `suffix` so untouched lines stay byte-identical).
- `src/core/edit.ts`: new `setEdge` edit operation (undoable like every other edit).
- `src/core/layout.ts`: per-column extra gap for labels.
- `src/core/keymap.ts`: Shift+F2 → `editEdge`.
- `src/view/MindmapView.ts`, `styles.css`: draw labels, hit area on lines, inline editor on the line.
