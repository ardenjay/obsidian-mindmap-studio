## Context

Nodes are Markdown lines. Trailing parts that are not node text (edge, callout and hide comments, the
📝 note link) are peeled off by a loop in `parse.split` into node fields and kept in `suffix`, so
untouched lines stay byte-identical and renames keep them. Layout is a pure, synchronous function that
gets each node's size from the view.

## Goals / Non-Goals

**Goals:** one image per node, visible on the map, added by paste or drop, resizable, removable,
stored only in the note's Markdown (plus the attachment file).

**Non-Goals:** several images per node; cropping or free drag-resize; images in callouts or edge
labels; deleting attachment files when an image is removed or undone; images in the middle of the
node text (those stay text, as today).

## Decisions

### 1. Store as a trailing embed

`![[file.png]]`, `![[file.png|200]]` (Obsidian's width syntax) or `![alt](path.png)`, after the node
text and in any order with the other trailing parts. Only image extensions count (png, jpg, jpeg, gif,
webp, svg, bmp, avif); `![[note]]` stays text. Peeled into
`node.image = { raw, linkpath, width | null }`.
Alternatives: a `%%image: …%%` comment — would not render in the note itself; the user wants the note
to show the picture too, which an embed does for free.

### 2. Edit: `setImage`

`{ type: "setImage", path, expect, embed | null }` rewrites only the node line's tail: removes the
current image embed and, when `embed` is given, appends it after the node text (before the other
trailing parts' order is not significant; it goes right after the text). Resize = `setImage` with the
same link and a new `|width` (`null` width = Original). Goes through `apply`, so stale-check and
undo/redo come free.

### 3. Sizes: virtual proxy cache (GoF Proxy)

Layout is synchronous but image sizes are only known after loading. The view keeps an
`ImageSizes` cache keyed by resolved file path + mtime. `get()` returns the natural size when known;
otherwise it returns a placeholder size (160 × 100), starts loading (`vault.getResourcePath` →
`Image`), and when loaded stores the size and schedules one re-render (batched per animation frame).
Box size: width = `width ?? min(natural, 240)`, height by aspect ratio; the node box is
`max(text width, image width) + padding` wide and image height + gap + text height tall.
Unresolved link: a dashed placeholder with the file name.

### 4. Paste and drop

- Paste: `paste` event on the view while a non-root node is selected and no input is open; take the
  first `image/*` item from `clipboardData`. Name `Pasted image YYYYMMDDHHmmss.<ext>` (Obsidian's own
  convention), path from `app.fileManager.getAvailablePathForAttachment(name, notePath)`, written with
  `vault.createBinary`, then `setImage` with `![[<linktext>]]` from `fileManager.generateMarkdownLink`
  semantics (wikilink, shortest path).
- Drop: `dragover`/`drop` with image `Files` over a node; same save-and-attach path, keeping the
  original file name (made unique by `getAvailablePathForAttachment`). Internal node drag-and-drop is
  mouse-based and unaffected.
- Non-image clipboard content is ignored (Obsidian keeps its default handling).

### 5. Menu

On a node with an image: `Image size ▸ Small (120) / Medium (240) / Large (400) / Original`, and
`Remove image`. Implemented as `setImage` ops.

## Risks / Trade-offs

- [Undo after paste leaves the attachment file] → accepted, same as Obsidian's editor; noted in spec.
- [Big images make huge nodes] → default width is capped at 240 px; Original is opt-in.
- [Images load after first paint, the map shifts once] → one batched re-render per load burst.
