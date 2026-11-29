## 1. F2 while editing

- [ ] 1.1 Write failing e2e check: F2 in the node editor keeps the editor open and does not start renaming the note
- [ ] 1.2 Swallow F2 in the view scope while editing

## 2. Same-note heading links

- [ ] 2.1 Write failing e2e check: after an edit and a fold, following `[[#Day 2]]` selects it, keeps the fold and Ctrl/Cmd+Z still undoes
- [ ] 2.2 Reveal in place when the target is the current note

## 3. Link style stays current

- [ ] 3.1 Write failing e2e check: creating the target note elsewhere redraws the link as resolved
- [ ] 3.2 Redraw on `metadataCache` `resolved`

## 4. Badge modifiers and cleanup

- [ ] 4.1 Write failing e2e check: Ctrl/Cmd+click on the badge opens in the same tab
- [ ] 4.2 Badge: new tab only with Shift or middle-click
- [ ] 4.3 Write failing unit test for a `taskPrefix` helper; use it in `label()` and `drawNode`
- [ ] 4.4 Drop `LinkSuggest`'s own `isOpen`/`open`/`close` and the blur delay; autocomplete e2e still green

## 5. Verify

- [ ] 5.1 `npm test`, `npm run e2e`, `openspec validate`; deploy
