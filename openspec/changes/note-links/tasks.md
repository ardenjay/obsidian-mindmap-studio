## 1. Link parsing (core)

- [x] 1.1 Write failing tests for `links.ts`: find links (plain, alias, heading, embed, several, none), label segments, display rules shared with `displayText`
- [x] 1.2 Implement `src/core/links.ts`

## 2. Drawing links

- [ ] 2.1 Write failing e2e checks: link colour, unresolved style, badge present, text still fits the card
- [ ] 2.2 Draw link segments as `<tspan>`, add the badge, include it in node width; styles per theme

## 3. Following links

- [ ] 3.1 Write failing e2e checks: Ctrl/Cmd+click opens in the same tab, Back returns, plain click only selects, badge click, new tab, several-links menu, non-Markdown target, missing note created
- [ ] 3.2 Implement open logic (`navigation = true`, `setViewState`, `getFirstLinkpathDest`, `openLinkText` for missing notes)
- [ ] 3.3 Write failing tests for heading targets (core: find the node for a heading; e2e: selected and centred)
- [ ] 3.4 Implement subpath handling in `setState`
- [ ] 3.5 Hover preview via the `hover-link` workspace event

## 4. Autocomplete

- [ ] 4.1 Write failing e2e check: typing `[[pack` and choosing a suggestion inserts `[[Packing list]]`
- [ ] 4.2 Implement the `[[` suggester on the node editor

## 5. Wrap up

- [ ] 5.1 README: document following links and autocomplete (English, short)
- [ ] 5.2 `npm test`, `npm run e2e`, `openspec validate note-links`; deploy to the vault for the user to try
