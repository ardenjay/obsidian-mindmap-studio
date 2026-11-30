# Tasks

## 1. Node line

- [x] 1.1 Write failing tests for `sourceLine`: a list item and a heading give their own line, the root gives 0, a note with front matter keeps the real line — verify with `npm test` (fails)
- [x] 1.2 Implement `sourceLine` in `src/core/selection.ts` — verify with `npm test` (passes)

## 2. Follow open editors

- [x] 2.1 Write failing view tests (stubbed `obsidian` with a `MarkdownView` and markdown leaves): following a node sets the cursor to its line start and scrolls it into view in an editor of the same note; leaves an editor of another note alone; uses `applyScroll` in reading mode; clamps the line to the editor's last line; does not focus the editor — verify with `npm test` (fails)
- [x] 2.2 Add `followInEditors` and call it after a plain click selects a node and after arrow-key selection — verify with `npm test` (passes) and `npm run typecheck`

- [x] 2.3 Write failing view tests: when the note's only editor is a background tab, or a deferred tab whose view is not loaded, it is revealed, then followed, and the map takes focus back; when an editor of the note is shown, nothing is revealed — verify with `npm test` (fails)
- [x] 2.4 Match editors by view state file, reveal the first one when none is shown, and refocus the map — verify with `npm test` (passes) and `npm run typecheck`

## 3. Section box

- [x] 3.1 Write failing tests: `sectionRange` gives a list item's line through its last child, a heading's whole section, and drops trailing blank lines; the flash field boxes those lines with first/last classes, a newer flash replaces it, a stale clear leaves the newer box, a matching clear removes it; the CSS has the box and fade rules — verify with `npm test` (fails)
- [x] 3.2 Implement `sectionRange`, `src/view/flash.ts`, register it in `main.ts`, flash in `followInEditors` (editing mode, not the root), and the CSS — verify with `npm test` (passes) and `npm run typecheck`

## 4. End-to-end check

- [x] 4.1 Add an e2e check: open the note beside the map, click a node, assert the editor cursor line and that the mindmap still has focus; edit the note and assert the cursor did not move — verify with `node --check e2e/run.mjs` (e2e runs on Linux only)

## 5. Manual test

- [x] 5.1 `npm run deploy`, reload Obsidian: with the note open beside the map, click nodes and use arrow keys (editor follows, focus stays on map, Claudian still sees the selection); reading mode scrolls; type in the note (cursor not yanked); close the note and click (nothing opens); the section is boxed for about two seconds, then fades
