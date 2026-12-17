## Why

An image can only sit inside a node's box, and a video cannot be on a map at all. The user wants to place
images and videos anywhere on a map, as on a Canvas, while the tree keeps its automatic layout. Map files
(standalone-map-files) now give a map a file of its own to store this in.

This is step 2 of 3. Step 3 adds web pages, YouTube and lines between objects.

## What Changes

- In a **map file**, images and videos can be placed in empty space: drop a file there, paste an image
  with no node selected, or use **Add image or video…** in the right-click menu.
- An object can be moved and resized. While doing so it snaps to nodes, other objects and a grid.
- An object can be **attached to a node**: it then moves, folds and hides with that node.
- Videos play on the map.
- Positions and sizes are stored in one commented block at the end of the map file. Files are recorded
  there as ordinary links, so Obsidian updates them when a file is renamed or moved.
- On the map of an ordinary note nothing changes: the note is not given such a block, and the map says how
  to make a map file instead.
- **Turn current note into a map file** marks the active note as a map file, for a note that was only ever used
  as a map. No copy is made.
- Images inside nodes work as before.

## Capabilities

### New Capabilities
- `map-objects`: storing, drawing, placing, moving, resizing and attaching free images and videos.

### Modified Capabilities
- `map-files`: a command that turns a note into a map file in place.

## Impact

- New pure modules for the block and for snapping; `src/core/parse.ts` and `src/core/edit.ts` (keep the
  block out of the tree); `src/view/MindmapView.ts` plus a new object layer; `styles.css`; tests, e2e, README.
