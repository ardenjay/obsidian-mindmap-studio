## 1. Label geometry

- [ ] 1.1 Write failing tests in `test/edge-labels.test.ts`: `edgeLabelBox({x:100,y:50}, 40)` is `{x:77,y:42,w:46,h:16}` (centred, 3px side padding, height 16); `edgeLabelSpace(40)` is 58 (box plus 6px margin each side) — verify with `npm test` (fails)
- [ ] 1.2 Implement `edgeLabelBox` and `edgeLabelSpace` in `src/core/layout.ts` and use them in `MindmapView.drawEdgeLabel` / `edgeWidth`, dropping the rect's `rx` — verify with `npm test` (passes) and `npm run typecheck`

## 2. Style

- [ ] 2.1 Write failing test: `styles.css` rule for `.mindmap-studio-edge-label rect` has `stroke: none`, the label text uses `var(--text-normal)`, and label hover changes the text fill — verify with `npm test` (fails)
- [ ] 2.2 Update `styles.css` accordingly — verify with `npm test` (passes)

## 3. Verify

- [ ] 3.1 `npm run deploy`, reload the plugin in Obsidian, and check a labelled line shows plain text cutting the line with no box
