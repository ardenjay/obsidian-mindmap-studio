## Why

The full e2e run (`npm run e2e`) had not completed for a while: it stopped at 31/33 and every check after
that point never ran. Once fix-rename-root cleared the first stop, three more test-side problems
surfaced, each one stopping the run:

1. **Leftover empty pane.** After "Delete note" (node-notes), the note's pane stays open as an empty tab
   beside the map, narrows the map and covers the node clicked next (`訪談`).
2. **Folding the root.** remember-map-view folds "the first fold handle", which is the root's on
   `旅行.md` (its nodes have no children), so the whole map folds away and the node it then follows
   (`看 行李`) is not on screen.
3. **Zoomed in afterwards.** The same check zooms in and Back restores that zoom, so the next check's
   node (`行李清單 或 行程`) is off screen.

No plugin behaviour is wrong in these three; the tests left the workspace in a state later steps did
not expect. (The empty pane after deleting a node's note is real behaviour, worth a separate decision.)

## What Changes

- e2e: after "Delete note", close the empty pane left in the main area and refocus the map (already on
  main with fix-rename-root).
- e2e: `旅行.md` gets a child under `普通`; remember-map-view folds that branch instead of the root.
- e2e: after the remember-map-view check, zoom back out at the same point.
- Result: `npm run e2e` runs to the end, 127/127, in 4 consecutive runs.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none: tests only -->

## Impact

- `e2e/run.mjs` only.
