## 1. The block (pure)

- [ ] 1.1 Failing tests: read and write the block, CRLF, unknown keys, broken JSON, missing link, text after the block, add, change and remove, last object removes the block
- [ ] 1.2 `src/core/objects.ts`
- [ ] 1.3 Failing tests: the block is in no node's range; add, delete, move and drop at the end of the tree leave it last and unchanged
- [ ] 1.4 `src/core/parse.ts`, `src/core/edit.ts`

## 2. Attaching (pure)

- [ ] 2.1 Failing tests: the id comment among the other trailing comments; new id; duplicate id; missing id; deleting a subtree removes its objects
- [ ] 2.2 Id in the parser and edits; resolve positions from node boxes; folded and hidden nodes

## 3. Snapping and resizing (pure)

- [ ] 3.1 Failing tests: snap to edges and centres, grid, off with Alt, tolerance by zoom; resize from each edge and corner keeps the ratio and the opposite side
- [ ] 3.2 `src/core/snap.ts`

## 4. Object layer

- [ ] 4.1 Failing tests: elements are kept across redraws; missing file placeholder; follows pan and zoom; fit on open includes objects
- [ ] 4.2 `src/view/ObjectLayer.ts`, styles
- [ ] 4.3 Failing tests: select, move, resize, Esc, Delete, undo
- [ ] 4.4 Mouse and keyboard; video playing

## 5. Adding

- [ ] 5.1 Failing tests: drop from the desktop and from the file explorer, paste without a selection, menu; ordinary note shows the notice and is unchanged
- [ ] 5.2 Implement; object menu with Attach, Detach, Open file, Remove

## 6. Check

- [ ] 6.1 e2e in real Obsidian: drop, move, resize, attach and fold, rename the file, play a video, undo, source note unchanged
- [ ] 6.2 README; typecheck, unit tests, full e2e; deploy for the user's test
