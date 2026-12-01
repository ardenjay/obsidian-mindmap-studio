# Tasks

## 1. Reveal only in other panes

- [x] 1.1 Write failing tests: a note tab in the map's pane is not revealed and the map is not re-activated, but a loaded one still follows; with tabs in both, the one in the other pane is revealed — verify with `npm test` (fails)
- [x] 1.2 Skip the map's tab group when revealing in `followInEditors` — verify with `npm test` and `npm run typecheck` (passes)

## 2. Manual test

- [x] 2.1 `npm run deploy`, reload Obsidian: with the note and the map as tabs of one pane, clicking a node keeps the map shown; with the note in another pane's background tab, it is still brought forward
