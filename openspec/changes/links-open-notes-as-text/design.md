## Context

`follow` set the mindmap view itself for every Markdown target. Links elsewhere in Obsidian already open map
files as maps and other notes as text, through the wrapper in `src/view/open-map-files.ts`.

## Goals / Non-Goals

**Goals:** a link on a map opens the same thing as that link in a note.

**Non-Goals:** a setting for the old behaviour; any change to the open commands.

## Decisions

1. **The target decides, read from its frontmatter in Obsidian's cache.** This is the test used everywhere else
   for map files.
2. **Ordinary notes go through `leaf.openFile`,** with the heading in `eState.subpath` as Obsidian's own links
   pass it, so scrolling to it and Back/Forward work as usual.
3. **Map files keep the present path,** which also restores their zoom, position and folds from this session.

## Risks / Trade-offs

- Someone who links ordinary notes to browse them as maps has to turn them into map files, or run *Show current
  note as mindmap in this tab*.
