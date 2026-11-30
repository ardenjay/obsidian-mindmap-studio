# Tasks

## 1. All-or-nothing note edits

- [x] 1.1 Write failing tests: Delete note does not trash the file when the edit is refused; Add note deletes the file it created and opens no pane when the edit is refused — verify with `npm test` (fails)
- [x] 1.2 Make `apply` return whether it saved, and use it in `deleteNote` and `addNote` — verify with `npm test` and `npm run typecheck` (passes)

## 2. The icon follows its note

- [x] 2.1 Write a failing test: `linkSignature` changes when a node's note link stops resolving — verify with `npm test` (fails)
- [x] 2.2 Include note links in `linkSignature` — verify with `npm test` (passes)

## 3. Manual test

- [x] 3.1 `npm run deploy`, reload Obsidian: delete a node's note in the file explorer (icon fades); Add note and Delete note still work
