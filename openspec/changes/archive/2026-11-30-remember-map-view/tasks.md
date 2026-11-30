## 1. Saved state helpers

- [x] 1.1 Write failing tests for `mapState` / `readMapState`: round-trip of zoom, pan and fold keys; non-finite or missing numbers ignored; zoom clamped to the wheel limits 0.2–3; non-string folds dropped; a state with only `file` yields nothing to restore — verify with `npm test` (fails)
- [x] 1.2 Implement the helpers in `src/core/` — verify with `npm test` (passes)

## 2. View

- [x] 2.1 Write failing tests in `test/file-view.test.ts` (stubbed `obsidian`): `getState()` includes `file`, `zoom`, `pan` and `folds`; `setState` with saved zoom and pan restores them and does not re-centre; `setState` with only `file` keeps today's centring — verify with `npm test` (fails)
- [x] 2.2 Override `getState`, restore in `setState` after the note loads, and call `requestSaveLayout` after pan, zoom and fold changes — verify with `npm test` (passes) and `npm run typecheck`

## 3. End-to-end check

- [x] 3.1 Add an e2e check: zoom and fold a map, follow a link to another map, go Back, and compare zoom, pan and visible node count — verify with `node --check e2e/run.mjs` (e2e runs on Linux only)

## 4. Manual test

- [x] 4.1 `npm run deploy`, reload Obsidian: arrange a map, follow a link and go Back (restored); restart Obsidian with the map open (restored); open a note with the command (still centred/fitted); delete a folded node in the editor, then go Back (no error)
