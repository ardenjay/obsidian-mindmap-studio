# Tasks

## 1. Parse the callout comment

- [x] 1.1 Write failing tests: a callout without offset, with offset (negative and decimal), with `:` in the text, together with edge and hide comments in any order; a line without it has no callout — verify with `npm test` (fails)
- [x] 1.2 Add `callout` to `MindNode` and peel the comment in `split` — verify with `npm test` (passes)

## 2. Callout edit

- [x] 2.1 Write failing tests for `setCallout`: adds the comment after an edge comment and before a hide comment and trailing spaces; writes `dx`/`dy` rounded; blank text or `null` removes it; the root is invalid; `setEdge`, `setHidden` and `rename` keep it — verify with `npm test` (fails)
- [x] 2.2 Implement `setCallout` and pass the callout through `rewriteTail` — verify with `npm test` (passes)

## 3. Geometry

- [x] 3.1 Write failing tests for `calloutShape`: default spot above the node; offset moves the box centre; the tail tip lies on the node border towards the box; no tail when the boxes overlap — verify with `npm test` (fails)
- [x] 3.2 Implement `src/core/callout.ts` — verify with `npm test` (passes)

## 4. View

- [x] 4.1 Write a failing CSS test for the callout style, then draw callouts in their own layer, add the menu items, the inline editor, double-click to edit, and dragging with one `setCallout` on release — verify with `npm test` and `npm run typecheck`
- [x] 4.2 Add an e2e check: add a callout from the menu, the line gets the comment and a bubble is drawn; drag it, the comment gets `dx`/`dy` — verify with `node --check e2e/run.mjs` (e2e runs on Linux only)
- [x] 4.3 Add callouts to the README
- [x] 4.4 Write failing tests that callout text is smaller than the deepest node text, regular weight, muted, and scales with the font size setting; then shrink it — verify with `npm test`

## 5. Manual test

- [x] 5.1 `npm run deploy`, reload Obsidian: add a callout to 視覺量測怎麼變成殘差, drag it, reload the note (stays), double-click to edit, Ctrl+Z, remove it
