## Why

An `/ocr-review` of note-links found three small defects and some cleanup:

1. While a node is being edited, F2 is handed to Obsidian, whose "Rename file" hotkey now applies to
   this navigable view: a second F2 in the node editor can jump to renaming the note.
2. Following a link to a heading in the **same** note goes through `setState` like opening a new map:
   it clears undo history and fold state.
3. Whether a link is drawn as unresolved is only recomputed when the map's own note changes; creating,
   renaming or deleting the target elsewhere leaves the style stale.

Cleanup: `LinkSuggest` tracks its own `isOpen`, shadowing Obsidian's internal field of the same name
(Obsidian's is not public API, so ours stays, renamed); the suggester closes itself on blur, so the
150 ms blur delay is unnecessary; `drawNode` recovers the task
prefix by slicing `label()`; Ctrl/Cmd+click on the ↗ badge opens a new tab, which the spec does not say
(on the node the same gesture opens in the same tab).

## What Changes

- F2 while editing: guarded by a new e2e check. Verifying showed Obsidian does not run the hotkey
  while the node input has focus, so no code change was needed.
- A same-note heading link (`[[#Heading]]` or `[[ThisNote#Heading]]`) only reveals the heading: undo
  history and folds are kept, and no extra history entry is recorded.
- The map redraws when Obsidian's link resolution changes (`metadataCache` `resolved`), so link styles
  follow created, renamed and deleted targets. Only redraws, never re-reads or resets the view.
- The badge follows the spec: click = same tab, Ctrl/Cmd+Shift+click or middle-click = new tab.
- Cleanup of `LinkSuggest` and the label prefix (no behaviour change).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: "Note links in nodes" (style stays current), "Follow a link to another mindmap"
  (same-note headings, badge modifiers).
- `mindmap-editing`: "Link autocomplete in the node editor" (F2 while editing).

## Impact

`src/view/MindmapView.ts`, `src/view/LinkSuggest.ts`, `src/core/display.ts` (task prefix helper),
unit tests and e2e checks.
