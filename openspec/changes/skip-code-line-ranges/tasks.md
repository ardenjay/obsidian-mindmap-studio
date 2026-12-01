# Tasks

## 1. Ranges and lists

- [ ] 1.1 Write failing tests: ranges (`5-8`, `5–8`, `5~8`, `2 到 6`, `2 至 6`), lists (`4、7`, `3, 9`, `1,2,3`), `Lines`, a parenthetical before the colon are skipped; `Line 3 的 bias`, `Line four:`, `See Line 4:` are not — verify with `npm test` (fails)
- [ ] 1.2 Widen `CODE_LINE_NOTE` — verify with `npm test` and `npm run typecheck` (passes)

## 2. Manual test

- [ ] 2.1 `npm run deploy`, reload Obsidian: the range items in [[clockevent]] and [[GPIO 子系統]] are gone from the map
