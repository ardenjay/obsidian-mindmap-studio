## Context

`getState` returns `{ file, zoom, pan, folds }`, and `restoreMapState` applies whatever state `setState` receives. Back and Forward hand back the history entry's state. `follow` calls `setViewState` with only `{ file, subpath }`, so the map starts centred.

## Goals / Non-Goals

**Goals:** a link to a map seen earlier in the session opens it as the user left it.

**Non-Goals:** saving the state to disk; changing the open command, which the spec keeps centred.

## Decisions

1. **`RecentMaps` (pure).** `remember(path, state)`, `recall(path)`, `rename(from, to)` and `forget(path)`. It keeps at most 100 notes; the least recently remembered note goes first. A recalled state is a copy, so later changes do not alter it.
2. **One store per plugin.** `main.ts` creates it and passes it to every `MindmapView`, as it does the settings. A view built without one (tests) gets its own. Vault `rename` moves the entry and `delete` drops it.
3. **When to record.** The view records its state wherever it already asks Obsidian to save the layout (pan, zoom, fold changes), and in `onUnloadFile` before it leaves a note.
4. **Using it.** `follow` adds the recalled state to `setViewState`: `{ file, subpath, ...recall(path) }`. `restoreMapState` already applies it, and the heading reveal then centres the heading.
