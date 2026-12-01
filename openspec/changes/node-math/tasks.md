# Tasks

## 1. Finding and sizing math

- [ ] 1.1 Write failing tests for `findMath` (inline rules, `$$`, escapes, code spans, dollar amounts) and `mathSize` — verify with `npm test` (fails)
- [ ] 1.2 Implement `src/core/math.ts` — verify with `npm test` (passes)

## 2. Math segments

- [ ] 2.1 Write failing tests: `labelSegments` yields math segments, keeps LaTeX away from emphasis stripping, and ignores math inside links — verify with `npm test` (fails)
- [ ] 2.2 Extend `labelSegments` — verify with `npm test` (passes)

## 3. Drawing

- [ ] 3.1 Write failing tests: measure counts formula widths and heights from a stubbed `renderMath`; raw text before MathJax loads; the math colour CSS exists — verify with `npm test` (fails)
- [ ] 3.2 Load MathJax, cache rendered formulas, measure and draw labels with math; add CSS — verify with `npm test`, `npm run typecheck` (passes)

## 4. Manual test

- [ ] 4.1 `npm run deploy`, reload Obsidian: a node with `$U_{C1}$` shows rendered math in the tier colour; dark theme and colourful theme; editing shows raw text
