# Tasks

## 1. Moves and indent

- [x] 1.1 Write failing tests: with `skipHidden`, Alt+→ on `c` in `a`, `b` (hidden), `c` makes `c` the last child of `a`; Alt+↑ gives `c`, `a`, `b`; Alt+↓ on `a` gives `b`, `c`, `a`; a heading indents under the shown heading above; no shown sibling → invalid; without `skipHidden`, or with a shown neighbour, the result is unchanged — verify with `npm test` (fails)
- [x] 1.2 Add `skipHidden` to the ops and move through `dropInto` when the neighbour is hidden — verify with `npm test` (passes)

## 2. Selection

- [x] 2.1 Write failing tests for `shownAncestor`: a shown node is itself; a hidden node gives its parent; a node under a hidden node gives the hidden node's parent — verify with `npm test` (fails)
- [x] 2.2 Implement `shownAncestor`, apply it in `reload`, and pass `skipHidden` from the view — verify with `npm test` (passes) and `npm run typecheck`

## 3. Manual test

- [x] 3.1 `npm run deploy`, reload Obsidian: hide a middle sibling, then Alt+→ / Alt+↑ / Alt+↓ on its neighbours (nothing disappears); select a node and hide it from the editor (selection moves to the parent; Delete does not remove it)
