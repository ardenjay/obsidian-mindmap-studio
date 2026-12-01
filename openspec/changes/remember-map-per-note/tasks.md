# Tasks

## 1. RecentMaps

- [ ] 1.1 Write failing tests for `RecentMaps`: remember and recall, copies, rename, forget, oldest dropped past the limit — verify with `npm test` (fails)
- [ ] 1.2 Implement `src/core/recent-maps.ts` — verify with `npm test` (passes)

## 2. Views record and links recall

- [ ] 2.1 Write failing tests: leaving a note records its state; following a link passes the target's remembered state, with the subpath — verify with `npm test` (fails)
- [ ] 2.2 Record in `saveLayout` and `onUnloadFile`, recall in `follow`; create the store in `main.ts`, move it on rename and drop it on delete — verify with `npm test` and `npm run typecheck` (passes)

## 3. Manual test

- [ ] 3.1 `npm run deploy`, reload Obsidian: A → link → B, zoom and fold B, Back, follow the link again: B is as left; Back/Forward still work; the open command still starts centred
