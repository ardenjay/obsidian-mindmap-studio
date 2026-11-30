# Tasks

## 1. Parse the note link

- [ ] 1.1 Write failing tests: a trailing `[[x|📝]]`, `[[x#h|📝]]`, `[📝](x.md)` and `[📝](<a b.md>)` become the note and leave the text; in any order with edge, callout and hide comments; other links stay in the text; a line that is only the link keeps it as text — verify with `npm test` (fails)
- [ ] 1.2 Add `note` to `MindNode` and peel it in `split` — verify with `npm test` (passes)

## 2. Note edit

- [ ] 2.1 Write failing tests for `setNote`: adds the link right after the text, before comments and trailing spaces; `null` removes it; the root is invalid; rename, `setEdge`, `setCallout` and `setHidden` keep it — verify with `npm test` (fails)
- [ ] 2.2 Implement `setNote` and put the link first in `rewriteTail` — verify with `npm test` (passes)

## 3. Note helpers

- [ ] 3.1 Write failing tests for `noteLinkpath` (wikilink, heading, Markdown link, angle brackets, `%20`), `noteFileName` (display text, forbidden characters removed, empty → Untitled) and `uniqueNotePath` (adds ` 1`, ` 2`) — verify with `npm test` (fails)
- [ ] 3.2 Implement `src/core/notes.ts` — verify with `npm test` (passes)

## 4. View

- [ ] 4.1 Write a failing CSS test for the icon and drawer, then add the icon (measured), the menu items, creating notes, and `NoteDrawer` (render, edit with autosave, open in tab, close, keys kept from the map) — verify with `npm test` and `npm run typecheck`
- [ ] 4.2 Add an e2e check: Add note creates the file and the link, typing in the drawer saves it, Unlink note removes the link and keeps the file — verify with `node --check e2e/run.mjs` (e2e runs on Linux only)
- [ ] 4.3 Add node notes to the README

## 5. Manual test

- [ ] 5.1 `npm run deploy`, reload Obsidian: Add note on 視覺量測怎麼變成殘差, type in the drawer, Done (rendered), click the icon again, Open in tab, rename the note file (link follows), Unlink note
