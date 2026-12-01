# Tasks

## 1. MathRenderer

- [ ] 1.1 Write failing tests for `MathRenderer`: raw until loaded, loads once, `onChange` after load; null until flushed; one `finishRenderMath` per flush, then sizes in em and `onChange`; failures and empty measures stay null — verify with `npm test` (fails)
- [ ] 1.2 Create `src/view/MathRenderer.ts`, move the math state out of `MindmapView`, and update the view tests to stub the renderer — verify with `npm test` and `npm run typecheck` (passes)

## 2. Fonts as arguments

- [ ] 2.1 Write a failing test: `textWidth` measures in the font it is given, whatever font was used before — verify with `npm test` (fails)
- [ ] 2.2 Add `font`, `nodeFont` and `textWidth`; pass the font to `runWidth` and `drawPieces`; remove the other `measureCtx.font` assignments — verify with `npm test` and `npm run typecheck` (passes)

## 3. Manual test

- [ ] 3.1 `npm run deploy`, reload Obsidian: math, footnotes and links in nodes, edge labels and callouts look as before
