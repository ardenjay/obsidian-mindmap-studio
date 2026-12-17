## 1. Addresses (pure)

- [ ] 1.1 Failing tests: what counts as one address; YouTube forms with start time, look-alike hosts; the address shown on the card
- [ ] 1.2 `src/core/web.ts`

## 2. The block and sizes (pure)

- [ ] 2.1 Failing tests: write and read an address with brackets, spaces, `%2F` and `%%`; files unaffected; resizing without a ratio from each edge and corner, minimum size, snapping
- [ ] 2.2 `src/core/objects.ts`, `src/core/snap.ts`

## 3. Pages on the map

- [ ] 3.1 Failing tests: paste an address, text with more than an address, with a node selected; ordinary note shows the notice and is unchanged
- [ ] 3.2 `iframe` in the object layer: sandbox, load when in view, card, active state, YouTube play and pause
- [ ] 3.3 Paste, drop, *Add web page…*, object menu

## 4. Check

- [ ] 4.1 e2e with a local server: add in all three ways, sandbox, wheel and drag over an inactive page, activate and leave, loaded only in view, not reloaded by a change to the tree, attach and fold, undo
- [ ] 4.2 README with the network statement; full e2e; deploy for the user's test
