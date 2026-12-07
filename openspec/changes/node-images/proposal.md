## Why

XMind lets you paste a picture into a topic; Mindmap Studio nodes can only hold text. Notes such as the
VIO study maps refer to figures ("牆角 (下圖藍色點)") that the user wants to see on the node itself.

## What Changes

- A node can carry one image plus its text, stored as an Obsidian embed at the start or the end of
  its line; the order on the line is the order in the box:
  - `- ![[corner.png]] 牆角` → image on top, text below (the default for pasted images, as XMind does)
  - `- 牆角 ![[corner.png]]` → text on top, image below
  A width is optional (`![[corner.png|200]]`); Markdown image embeds `![](path.png)` are read too.
- Default image width is at most 240 px; the `|width` sets it exactly. A node may be image-only.
- The node's text is edited as before (double-click / F2) on an image node; the menu switches
  "Text above image" / "Text below image".
- **Paste:** with a node selected, Ctrl/Cmd+V of an image saves it as an attachment (Obsidian's
  "attachment folder" setting) and attaches it to the node, replacing any image it had.
- **Drop:** dropping an image file from the desktop onto a node does the same.
- Right-click menu on a node with an image: Small / Medium / Large / Original size, Text above / below
  image, and Remove image (the file itself is kept).
- The image is not part of the node's text: renaming keeps it; the node editor does not show it.

## Capabilities

### New Capabilities
- `node-images`: storing, drawing, pasting, dropping, resizing and removing an image on a node.

### Modified Capabilities
<!-- none -->

## Impact

- `src/core/parse.ts`: peel a leading or trailing image embed into `node.image` (trailing: same loop
  as edge/callout/hide/note; leading: kept in `prefix`).
- `src/core/images.ts` (new): pure helpers — embed regex, image extensions, width parsing, embed text.
- `src/core/edit.ts`: `setImage` operation (set, resize, move above/below, remove), undoable.
- `src/core/layout.ts`: none — node size already comes from the view's `measure`.
- `src/view/MindmapView.ts`, `styles.css`: image size cache, drawing, paste/drop handlers, menu items.
