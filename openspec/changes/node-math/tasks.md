# Tasks

## 1. Finding and sizing math

- [x] 1.1 Write failing tests for `findMath` (inline rules, `$$`, escapes, code spans, dollar amounts) and `mathSize` (em to px) — verify with `npm test` (fails)
- [x] 1.2 Implement `src/core/math.ts` — verify with `npm test` (passes)

## 2. Math segments

- [x] 2.1 Write failing tests: `labelSegments` yields math segments, keeps LaTeX away from emphasis stripping, and ignores math inside links — verify with `npm test` (fails)
- [x] 2.2 Extend `labelSegments` — verify with `npm test` (passes)

## 3. Drawing

- [x] 3.1 Write failing tests: measure counts formula widths and heights once formulas are measured after `finishRenderMath`; raw text before MathJax loads; the math colour CSS exists — verify with `npm test` (fails)
- [x] 3.2 Load MathJax, cache rendered formulas, measure and draw labels with math; add CSS — verify with `npm test`, `npm run typecheck` (passes)

## 4. Manual test

- [x] 4.1 `npm run deploy`, reload Obsidian: a node with `$U_{C1}$` shows rendered math in the tier colour; dark theme and colourful theme; editing shows raw text
