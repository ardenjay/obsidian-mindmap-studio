## 1. Version line last

- [x] 1.1 Write failing test `test/settings.test.ts`: with `obsidian` stubbed by `vi.mock`, `display()` creates settings whose names end with `Version`, and `Version` appears once — verify with `npm test` (fails)
- [x] 1.2 Move the `Version` setting to the end of `display()` in `src/settings.ts`; update the e2e show-version check to read the last `.setting-item` — verify with `npm test` (passes) and `npm run typecheck`

## 2. Verify

- [x] 2.1 `npm run deploy`, open Settings → Mindmap Studio, and check `Version` is the last line
