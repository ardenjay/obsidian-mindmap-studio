## Context

`MindmapView` (a `FileView` since `mindmap-file-view`) inherits `getState() → { file }`. Obsidian stores
that state in each Back/Forward history entry and in `workspace.json`, and passes it back to `setState`.
`setState` → `onLoadFile` resets `collapsed`, `selected` and `centered`; the next render centres or fits
the map. Pan and zoom live in `this.pan` / `this.zoom`; folds in `this.collapsed` (a set of nodes) and are
already carried across reloads by key (`keysOf` / `carryOver`, keys are node path + text).

## Goals / Non-Goals

**Goals:**
- Back/Forward and restarts restore zoom, pan and folds.

**Non-Goals:**
- Remembering per note across fresh opens (the open command keeps starting centred).
- Restoring the selected node or undo history.

## Decisions

1. **Keep it in the view state, not plugin data.** `getState()` returns `{ file, zoom, pan, folds }`, where
   `folds` are the existing fold keys. Obsidian already saves view state with history entries and the
   workspace, so Back/Forward and restart need no storage of our own. Alternative: ephemeral state
   (`getEphemeralState`) — rejected, it is not saved with the workspace, so a restart would lose it.
   Alternative: per-note memory in plugin data — out of scope (fresh opens should still centre).
2. **Restore after the note loads.** `setState` calls `super.setState` (which loads the note and resets),
   then applies the saved state: `collapsed = carryOver(folds, root)`; if zoom and pan are valid, set them
   and mark the map centred so the render does not re-centre; then render. A state without these fields
   (the open command, older workspaces) behaves as today.
3. **Validate what comes back.** `workspace.json` can be edited or stale. A pure `readMapState(raw)`
   accepts only finite numbers for zoom (clamped to the wheel's 0.2–3) and pan, and an array of
   strings for folds; anything else is ignored field by field. `mapState(zoom, pan, foldKeys)` builds the
   object `getState` returns. Both are unit-tested.
4. **Ask Obsidian to save.** After a pan, zoom or fold change, call `app.workspace.requestSaveLayout()`
   (Obsidian debounces it) so a restart sees the latest state. History entries capture `getState()` when
   the user navigates away, so they need nothing extra.

## Risks / Trade-offs

- [A history entry is captured before the map finished arranging] → the entry is taken when the user
  leaves, after they arranged it.
- [Window size differs after restart] → pan is restored as saved; the map may sit off-centre in a much
  smaller window, which the user can pan; zoom is still restored.
- [Fold keys are node path + text] → a fold on a renamed or moved node is dropped, the same rule reloads
  already use.
