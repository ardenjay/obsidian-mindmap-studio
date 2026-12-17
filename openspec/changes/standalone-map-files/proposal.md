## Why

A map is drawn from a note, so anything added on the map (images, line text, callouts, sides) is written
into that note. The user wants notes and maps to be separate: a note should not have to accommodate its
map, and the two need not stay in sync. Automatic layout and folding must stay, so Canvas is not a fit.

This is step 1 of 3. Step 2 adds freely placed images and videos, step 3 adds web pages, YouTube and
lines between objects. Both need a file that belongs to the map, which this change provides.

## What Changes

- A **map file** is a Markdown file marked as a map in its frontmatter. Opening it shows the map
  directly instead of the Markdown editor.
- New command **Create mindmap from current note**: copies the note's headings and lists into a new map
  file beside it and opens it in the current tab. The note is not changed, and later edits to either
  file do not affect the other.
- New command **Create new mindmap**: makes an empty map file and opens it in the current tab.
- New command **Open current note as mindmap in this tab**: like the existing command, but always in the
  current tab, whatever the "Open in" setting says.
- A map file can still be opened as Markdown with **Open map file as Markdown**.
- Unmarked notes, the existing open command and everything already stored in notes work as before.

## Capabilities

### New Capabilities
- `map-files`: marking, creating and opening standalone map files.

### Modified Capabilities
- `mindmap-view`: new requirement "Open in the current tab".

## Impact

- New pure module `src/core/map-file.ts`; `src/main.ts` (commands, opening marked files as maps);
  `src/view/MindmapView.ts` (opening its own file in an editor); tests, e2e, README.
