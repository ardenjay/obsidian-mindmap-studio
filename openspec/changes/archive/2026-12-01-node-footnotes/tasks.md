# Tasks

## 1. Finding footnotes

- [x] 1.1 Write failing tests for `findFootnotes` and `footnoteDefs` (definitions are not references, continuation lines, fenced code) — verify with `npm test` (fails)
- [x] 1.2 Implement `src/core/footnotes.ts` — verify with `npm test` (passes)

## 2. Footnote segments

- [x] 2.1 Write failing tests: `labelSegments` yields footnote segments, also next to links and math — verify with `npm test` (fails)
- [x] 2.2 Extend `labelSegments` — verify with `npm test` (passes)

## 3. Drawing

- [x] 3.1 Write failing tests: measure counts a reference at `FOOTNOTE_SCALE`; the CSS draws it at the same scale as a superscript — verify with `npm test` (fails)
- [x] 3.2 Read definitions on reload, measure and draw references with their tooltip, add CSS — verify with `npm test`, `npm run typecheck` (passes)

## 4. Manual test

- [x] 4.1 `npm run deploy`, reload Obsidian: `[^1]` shows as a superscript 1, hovering shows the footnote text, a missing definition is faded
