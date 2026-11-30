## 1. File view contract

- [ ] 1.1 Write failing tests in `test/file-view.test.ts` with `obsidian` stubbed: `MindmapView` is an instance of the stubbed `FileView`, `allowNoFile` is false, `canAcceptExtension("md")` is false, `getDisplayText()` is `Mindmap: <basename>` with a file and `Mindmap` without — verify with `npm test` (fails)
- [ ] 1.2 Make `MindmapView` extend `FileView`, drop the private `file`, set `allowNoFile = false`, keep `getDisplayText` and the icon — verify with `npm test` (passes) and `npm run typecheck`

## 2. Loading, rename and delete

- [ ] 2.1 Write failing tests: `setState` to a second note sets `result.history`; `onLoadFile` resets selection and fold; `onRename` sets the root text to the new basename — verify with `npm test` (fails)
- [ ] 2.2 Move loading into `onLoadFile` / `onUnloadFile`, slim `setState` to history flag + `subpath`, implement `onRename`, remove the custom `rename` / `delete` listeners, keep `modify` — verify with `npm test` (passes) and `npm run typecheck`

## 3. End-to-end checks

- [ ] 3.1 Add e2e checks: with the map focused `workspace.getActiveFile()` is the note; renaming the note keeps the map and updates the tab title; deleting the note closes the map; Back still returns to the previous map — verify with `node --check e2e/run.mjs` (e2e runs on Linux only)

## 4. Manual test

- [ ] 4.1 `npm run deploy`, reload Obsidian, and check: outline/backlinks/properties follow the map; the tab's "More options" shows file actions; rename and delete behave as specified; clicking another note in the explorer opens the editor; following links and Back still work; F2 still renames a node; note what happens when clicking the map's own note in the explorer
