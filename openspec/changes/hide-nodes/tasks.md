# Tasks

## 1. Parse the hide comment

- [x] 1.1 Write failing tests: `# 進度 %%mindmap: hide%%` is hidden with text `進度`; edge and hide comments in either order; spaces inside the comment; a line without it is not hidden — verify with `npm test` (fails)
- [x] 1.2 Add `hidden` to `MindNode` and peel the comment in `split` — verify with `npm test` (passes)

## 2. Hide and show edit

- [x] 2.1 Write failing tests for `setHidden`: adds the comment before trailing spaces and after an edge comment; removing it restores the line; heading and list item; hiding focuses the parent; the root is invalid; `setEdge` and `rename` keep the comment — verify with `npm test` (fails)
- [x] 2.2 Implement `setHidden` and keep the comment in `setEdge` — verify with `npm test` (passes)

## 3. Layout and navigation

- [x] 3.1 Write failing tests: `layout` gives no box to a hidden node or its subtree and balances sides without it; `navigate` skips hidden siblings and children — verify with `npm test` (fails)
- [x] 3.2 Add `isHidden` to `layout` and `navigate` — verify with `npm test` (passes)

## 4. View

- [x] 4.1 Write a failing CSS test for the faded hidden node style, then add the context menu (hide / show in mindmap / show hidden nodes toggle), pass `isHidden` to layout, navigation and fold dots, draw hidden nodes faded when shown, and the CSS — verify with `npm test` and `npm run typecheck`
- [x] 4.2 Add an e2e check: hide a node from the menu, the line gets the comment and the node is gone; toggle show hidden, show it again — verify with `node --check e2e/run.mjs` (e2e runs on Linux only)

## 5. Manual test

- [x] 5.1 `npm run deploy`, reload Obsidian: hide 進度 from the menu (gone, line has the comment), Ctrl+Z (back), hide again, Show hidden nodes (faded), Show in mindmap (back), arrow keys skip hidden nodes
