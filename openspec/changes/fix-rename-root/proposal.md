## Why

Renaming **any** note in the vault changes the root text of every open mindmap to that note's new
name. Obsidian calls a file view's `onRename` for every rename, not only for the view's own file, and
`MindmapView.onRename` copies the renamed file's basename into the root without checking. Reproduced in
Obsidian 1.15.1: with the map of `圖片.md` open, renaming `other.md` to `renamed-other.md` made the
root read `renamed-other` while the view's file stayed `圖片.md`. It also stops the full e2e run at
31/33 (`根節點顯示檔名`), so later checks never run.

## What Changes

- `onRename` updates the root text only when the renamed file is the map's own note; other renames
  leave the map alone.
- E2E: renaming another note keeps the root text; the existing own-note rename check stays.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: "The mindmap tab is a file view of its note" gains a scenario — renaming another note
  does not change the map.

## Impact

- `src/view/MindmapView.ts` (`onRename`), `e2e/run.mjs`.
