## 1. F2 while editing

- [x] 1.1 Write failing e2e check: F2 in the node editor keeps the editor open and does not start renaming the note
- [x] 1.2 Swallow F2 in the view scope while editing — not needed: the check passed before any change (Obsidian does not run the hotkey while the input has focus); kept as a regression check

## 2. Same-note heading links

- [x] 2.1 Write failing e2e check: after an edit and a fold, following `[[#Day 2]]` selects it, keeps the fold and Ctrl/Cmd+Z still undoes
- [x] 2.2 Reveal in place when the target is the current note

## 3. Link style stays current

- [x] 3.1 Write failing e2e check: creating the target note elsewhere redraws the link as resolved
- [x] 3.2 Redraw on `metadataCache` `resolved`

## 4. Badge modifiers and cleanup

- [x] 4.1 Write failing e2e check: Ctrl/Cmd+click on the badge opens in the same tab
- [x] 4.2 Badge: new tab only with Shift or middle-click
- [x] 4.3 Write failing unit test for a `taskPrefix` helper; use it in `label()` and `drawNode`
- [x] 4.4 Drop the blur delay; keep `LinkSuggest`'s own open flag (Obsidian's `isOpen` is not public API) but rename it `shown` so it does not shadow Obsidian's; autocomplete e2e still green

## 5. Verify

- [x] 5.1 `npm test`, `npm run e2e`, `openspec validate`; deploy
