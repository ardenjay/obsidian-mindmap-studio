## 1. Parse

- [ ] 1.1 Write failing tests: trailing image embeds (wiki, wiki with width, Markdown) are peeled into `node.image` in any order with edge/callout/hide/note; non-image embeds and mid-text embeds stay text; lines round-trip
- [ ] 1.2 Implement `src/core/images.ts` helpers and the peel in `parse`

## 2. Edit

- [ ] 2.1 Write failing tests for `setImage`: add, replace, resize, Original (no width), remove, root invalid, stale, other parts and lines unchanged, rename keeps the image
- [ ] 2.2 Implement `setImage`

## 3. Sizes

- [ ] 3.1 Write failing tests for the pure box-size helper (default cap 240, explicit width, aspect ratio, placeholder)
- [ ] 3.2 Implement it and the view's image size cache with batched re-render

## 4. View

- [ ] 4.1 Draw images above node text; placeholder while loading / missing
- [ ] 4.2 Paste handler (image clipboard items → attachment → `setImage`)
- [ ] 4.3 Drop handler for image files onto nodes
- [ ] 4.4 Menu: Image size (Small/Medium/Large/Original), Remove image
- [ ] 4.5 E2E in a temporary vault: existing embed drawn, paste creates file and embed, resize, remove, undo

## 5. Docs and deploy

- [ ] 5.1 README: node images
- [ ] 5.2 Build and deploy to the vault plugin folder
