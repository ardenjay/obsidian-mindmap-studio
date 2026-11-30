# Tasks

## 1. Node line

- [ ] 1.1 Write failing tests for `sourceLine`: a list item and a heading give their own line, the root gives 0, a note with front matter keeps the real line — verify with `npm test` (fails)
- [ ] 1.2 Implement `sourceLine` in `src/core/selection.ts` — verify with `npm test` (passes)

## 2. Follow open editors

- [ ] 2.1 Write failing view tests (stubbed `obsidian` with a `MarkdownView` and markdown leaves): following a node sets the cursor to its line start and scrolls it into view in an editor of the same note; leaves an editor of another note alone; uses `applyScroll` in reading mode; clamps the line to the editor's last line; does not focus the editor — verify with `npm test` (fails)
- [ ] 2.2 Add `followInEditors` and call it after a plain click selects a node and after arrow-key selection — verify with `npm test` (passes) and `npm run typecheck`

## 3. End-to-end check

- [ ] 3.1 Add an e2e check: open the note beside the map, click a node, assert the editor cursor line and that the mindmap still has focus; edit the note and assert the cursor did not move — verify with `node --check e2e/run.mjs` (e2e runs on Linux only)

## 4. Manual test

- [ ] 4.1 `npm run deploy`, reload Obsidian: with the note open beside the map, click nodes and use arrow keys (editor follows, focus stays on map, Claudian still sees the selection); reading mode scrolls; type in the note (cursor not yanked); close the note and click (nothing opens)
