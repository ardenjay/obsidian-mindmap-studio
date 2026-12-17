## Why

Following a link on a map always showed the target as a mindmap, because any note could be a map. Now that map
files mark which files are maps (standalone-map-files), the user expects a linked note to open as the note it
is, and as a map only when it was made a map file.

## What Changes

- Following a link on a map opens an ordinary note in Obsidian's Markdown editor, at the linked heading if
  there is one. Only a map file opens as a map.
- A note created from an unresolved link opens in the editor too.
- The map the link is on does not matter: the same rule holds on a map file and on an ordinary note's map.
- Unchanged: same tab or new tab, Back, links to a heading of the note already shown, other file types, and
  the remembered zoom and folds of map files.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: what a followed link opens.

## Impact

- `follow` in `src/view/MindmapView.ts`; unit tests, e2e, README.
