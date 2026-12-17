## 1. The block (pure)

- [x] 1.1 Failing tests: read and write the block, CRLF, unknown keys, broken JSON, missing link, text after the block, add, change and remove, last object removes the block
- [x] 1.2 `src/core/objects.ts`
- [x] 1.3 Failing tests: the block is in no node's range; add, delete, move and drop at the end of the tree leave it last and unchanged
- [x] 1.4 `src/core/parse.ts`, `src/core/edit.ts`

## 2. Attaching (pure)

- [x] 2.1 Failing tests: the id comment among the other trailing comments; new id; duplicate id; missing id; deleting a subtree removes its objects
- [x] 2.2 Id in the parser and edits; resolve positions from node boxes; folded and hidden nodes

## 3. Snapping and resizing (pure)

- [x] 3.1 Failing tests: snap to edges and centres, grid, off with Alt, tolerance by zoom; resize from each edge and corner keeps the ratio and the opposite side
- [x] 3.2 `src/core/snap.ts`

## 4. Object layer

- [x] 4.1 Failing tests: elements are kept across redraws; missing file placeholder; follows pan and zoom; fit on open includes objects
- [x] 4.2 `src/view/ObjectLayer.ts`, styles
- [x] 4.3 Failing tests: select, move, resize, Esc, Delete, undo
- [x] 4.4 Mouse and keyboard; video playing

## 5. Adding

- [x] 5.1 Failing tests: drop from the desktop and from the file explorer, paste without a selection, menu; ordinary note shows the notice and is unchanged
- [x] 5.2 Implement; object menu with Attach, Detach, Open file, Remove

## 6. Turn a note into a map file

- [x] 6.1 Failing tests: marker added to a note with and without frontmatter, CRLF, another value, already marked; command from the editor with unsaved text and from the map; not offered on a map file
- [x] 6.2 `markAsMap` and the command; the notice on ordinary notes names it

## 7. Check

- [x] 7.1 e2e in real Obsidian: drop, move, resize, attach and fold, rename the file, play a video, undo, source note unchanged
- [x] 7.2 README; typecheck, unit tests, full e2e; deploy for the user's test
