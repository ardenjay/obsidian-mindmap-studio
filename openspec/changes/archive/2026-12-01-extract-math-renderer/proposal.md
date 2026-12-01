## Why

`MindmapView.ts` is about 1,500 lines. node-math added six fields and three methods to it that only serve one job: loading MathJax, caching formulas and measuring each once. Separately, measuring text depends on whoever set the canvas font last. `drawPieces` works only if its caller set the node's font first, and that rule lives in a comment.

## What Changes

- Move the MathJax handling into `src/view/MathRenderer.ts`, a small class that wraps Obsidian's math API (`loadMathJax`, `renderMath`, `finishRenderMath`). The view uses two calls: `get(src)` and `flush()`.
- Measure text through one `textWidth(text, font)` helper that takes the font every time, instead of setting `measureCtx.font` in four places. `runWidth` and `drawPieces` take the font as a parameter.
- No change in behaviour: labels, math, footnotes, edge labels and callouts look and measure the same.

## Capabilities

### New Capabilities

### Modified Capabilities
- `mindmap-view`: text is always measured in its own font.

## Impact

- New `src/view/MathRenderer.ts`; `src/view/MindmapView.ts` loses the math state and the font-setting lines.
- `test/node-math.test.ts`: the view tests become `MathRenderer` tests, plus a view test against a stubbed renderer.
