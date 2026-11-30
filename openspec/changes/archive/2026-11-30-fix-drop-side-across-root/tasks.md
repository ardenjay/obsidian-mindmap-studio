# Tasks

## 1. Side rule and slot key

- [x] 1.1 Write failing tests for `dropSide` (inside the root: left or right half; before/after a first-level node: its side; deeper target: none; direction `right`: none) and `slotKey` (same path and position with different sides give different keys) — verify with `npm test` (fails)
- [x] 1.2 Implement both in `src/core/dropzone.ts` and use them in the drag `update`, computing the side before comparing keys — verify with `npm test` (passes) and `npm run typecheck`

## 2. Manual test

- [x] 2.1 `npm run deploy`, reload Obsidian: drag 全貌 from the left over the root to below 進度 (preview and drop on the right, `mindmap-right` lists it); drag back to the left half before releasing (stays left)
