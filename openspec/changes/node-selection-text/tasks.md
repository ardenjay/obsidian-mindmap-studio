## 1. Subtree Markdown

- [ ] 1.1 Write failing tests for `subtreeMarkdown`: list item with children returns its line and children without the final line break; a heading returns its section; the root returns the whole note; untouched whitespace is kept — verify with `npm test` (fails)
- [ ] 1.2 Implement `subtreeMarkdown` in `src/core/` — verify with `npm test` (passes)

## 2. Selection in the view

- [ ] 2.1 Write failing e2e checks: clicking a node makes `document.getSelection().toString()` equal its subtree Markdown and the selection is inside the view's `containerEl`; clicking empty space clears it; while renaming, the input's selection is kept — verify with `node --check e2e/run.mjs` (e2e runs on Linux only)
- [ ] 2.2 Add the hidden selectable element and style; fill and select it in `select()`, skip while an editor is open, refresh after `reload` — verify with `npm test`, `npm run typecheck`

## 3. Manual test

- [ ] 3.1 `npm run deploy`, reload Obsidian, click a node: Claudian shows the selection with the node's subtree; click empty space: it clears; Ctrl+C copies the subtree; double-click still edits; arrow keys still move the selection and update what Claudian sees
