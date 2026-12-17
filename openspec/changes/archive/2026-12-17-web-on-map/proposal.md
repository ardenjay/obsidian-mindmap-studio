## Why

Reference material for a map is often a web page or a YouTube video. Today it can only be a link in a node, so it
has to be opened somewhere else. Canvas shows such pages in place. Free images and videos (free-media) already
gave map files an object layer that pages can use.

This is the first half of step 3 of 3. The second half is `map-arrows`; neither needs the other.

## What Changes

- On a **map file**, a web page or a YouTube video can be placed in empty space: paste its address with no node
  selected, drop a link from a browser, or use **Add web page…** in the right-click menu.
- It shows the live page. It moves, snaps, attaches to a node, folds and is removed like an image. A page can be
  made any shape; a YouTube video keeps 16:9.
- Double-clicking lets the mouse into the page, to scroll and click, or plays the YouTube video. Clicking
  elsewhere on the map ends that, and pauses the video.
- **Open in browser** and **Copy address** in its menu.
- The plugin now loads pages from the internet, but only those the user placed on a map. The README says so.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `map-objects`: web pages and YouTube videos as a further kind of object.

## Impact

- New pure module for addresses (`src/core/web.ts`); `src/core/objects.ts` (addresses in the block);
  `src/core/snap.ts` (resizing without a fixed ratio); `src/view/ObjectLayer.ts`, `src/view/MindmapView.ts`, a
  small address dialog, `styles.css`; tests, e2e, README.
- No change to the file format: the block already holds links by id.
