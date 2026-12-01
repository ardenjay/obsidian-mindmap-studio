# Tasks

## 1. Parse

- [x] 1.1 Write failing tests: `Line 4：…`, `Line 12: …` and `Line 1:` list items are skipped; headings, `See Line 4:` and `Lines 3:` are not; `offMap` — verify with `npm test` (fails)
- [x] 1.2 Add `skipped` and `offMap` in `parse.ts` — verify with `npm test` (passes)

## 2. Map and edits

- [x] 2.1 Write failing tests: moving a node down past a skipped sibling jumps over it; the view leaves skipped nodes out of `isHiddenNow` until *Show hidden nodes* — verify with `npm test` (fails)
- [x] 2.2 Use `offMap` in `pastHidden`, `isHiddenNow` and the faded walk; no hide/show menu item for skipped nodes — verify with `npm test` and `npm run typecheck` (passes)

## 3. Manual test

- [x] 3.1 `npm run deploy`, reload Obsidian: the `Line N:` items under 距離和逆深度的誤差 are gone; *Show hidden nodes* shows them faded; arrow keys skip them
