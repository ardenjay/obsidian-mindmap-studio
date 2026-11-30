# Tasks

## 1. Parse the note link

- [x] 1.1 Write failing tests: a trailing `[[x|📝]]`, `[[x#h|📝]]`, `[📝](x.md)` and `[📝](<a b.md>)` become the note and leave the text; in any order with edge, callout and hide comments; other links stay in the text; a line that is only the link keeps it as text — verify with `npm test` (fails)
- [x] 1.2 Add `note` to `MindNode` and peel it in `split` — verify with `npm test` (passes)

## 2. Note edit

- [x] 2.1 Write failing tests for `setNote`: adds the link right after the text, before comments and trailing spaces; `null` removes it; the root is invalid; rename, `setEdge`, `setCallout` and `setHidden` keep it — verify with `npm test` (fails)
- [x] 2.2 Implement `setNote` and put the link first in `rewriteTail` — verify with `npm test` (passes)

## 3. Note helpers

- [x] 3.1 Write failing tests for `noteLinkpath` (wikilink, heading, Markdown link, angle brackets, `%20`), `noteFileName` (display text, forbidden characters removed, empty → Untitled) and `uniqueNotePath` (adds ` 1`, ` 2`) — verify with `npm test` (fails)
- [x] 3.2 Implement `src/core/notes.ts` — verify with `npm test` (passes)

## 4. View

- [x] 4.1 Write a failing CSS test for the icon, then add the icon (measured), the menu items and creating notes — verify with `npm test` and `npm run typecheck`
- [x] 4.2 Add an e2e check: Add note creates the file and the link, the note opens beside the map and typing goes into it, Delete note removes the link and trashes the file — verify with `node --check e2e/run.mjs` (e2e runs on Linux only)
- [x] 4.3 Add node notes to the README
- [x] 4.5 Write failing tests: opening a note splits a pane off the map leaf, opens the file there and focuses it; a second note reuses the pane; a closed pane is replaced by a new split. Then drop the drawer for the split pane — verify with `npm test` and `npm run typecheck`
- [x] 4.6 Write a failing CSS test for the icon's hover highlight and enlargement, then draw the icon as a group with a highlight square and scope node box styles to `> rect` — verify with `npm test`
- [x] 4.4 Write a failing test: Delete note applies `setNote` null and trashes the resolved file (with `vault.trash` on old Obsidian), only unlinks an unresolved link; then replace Unlink note with Delete note in the menu, README and e2e — verify with `npm test` and `npm run typecheck`

## 5. Manual test

- [x] 5.1 `npm run deploy`, reload Obsidian: Add note on 視覺量測怎麼變成殘差, type straight away in the pane beside the map, click another node's icon (same pane), close the pane and click again (new pane), rename the note file (link follows), Delete note (link gone, file in the trash)
