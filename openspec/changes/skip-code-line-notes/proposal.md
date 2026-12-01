## Why

Notes about code often explain a snippet line by line in list items such as `- Line 4：焦距 500 像素…`. These belong next to the code in the note, not on the map, where they crowd out the ideas. The vault has about 1,900 such lines.

## What Changes

- A list item whose text starts with `Line <number>:` or `Line <number>：` is left out of the map, together with everything under it, as if it were hidden. The note is not changed.
- *Show hidden nodes* shows them faded like hidden nodes. The right-click menu offers no *Hide*/*Show* item for them, because their place comes from their text.
- Keyboard moves, folding dots and the layout treat them like hidden nodes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `mindmap-view`: code-line notes are left out of the map.

## Impact

- `src/core/parse.ts`: a `skipped` flag on list items that start with `Line N:`, and `offMap(n)` for "hidden or skipped".
- `src/core/edit.ts`: moves past hidden siblings also pass skipped ones.
- `src/view/MindmapView.ts`: uses `offMap` wherever it uses `hidden` to leave nodes out, and drops the menu item for skipped nodes.
