## Why

XMind lets you paste a picture into a topic; Mindmap Studio nodes can only hold text. Notes such as the
VIO study maps refer to figures ("牆角 (下圖藍色點)") that the user wants to see on the node itself.

## What Changes

- A node can carry one image, stored as a trailing Obsidian embed on its line:
  `- 牆角 ![[Pasted image 20261207101500.png]]`, optionally with a width: `![[corner.png|200]]`.
  Markdown image embeds `![](path.png)` are read too.
- The image is drawn inside the node box, above the text (as XMind does). Default width is at most
  240 px; the `|width` sets it exactly.
- **Paste:** with a node selected, Ctrl/Cmd+V of an image saves it as an attachment (Obsidian's
  "attachment folder" setting) and attaches it to the node, replacing any image it had.
- **Drop:** dropping an image file from the desktop onto a node does the same.
- Right-click menu on a node with an image: Small / Medium / Large / Original size, and Remove image
  (the file itself is kept).
- The image is not part of the node's text: renaming keeps it; the node editor does not show it.

## Capabilities

### New Capabilities
- `node-images`: storing, drawing, pasting, dropping, resizing and removing an image on a node.

### Modified Capabilities
<!-- none -->

## Impact

- `src/core/parse.ts`: peel a trailing image embed into `node.image` (same loop as edge/callout/hide/note).
- `src/core/images.ts` (new): pure helpers — embed regex, image extensions, width parsing, embed text.
- `src/core/edit.ts`: `setImage` operation (set, resize, remove), undoable.
- `src/core/layout.ts`: none — node size already comes from the view's `measure`.
- `src/view/MindmapView.ts`, `styles.css`: image size cache, drawing, paste/drop handlers, menu items.
