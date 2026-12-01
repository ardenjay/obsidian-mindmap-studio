## Context

The math state in the view is `mathReady`, `mathLoading`, `mathCache`, `mathQueue`, `mathFlushing` and `mathHost`, used by `formula`, `flushMath` and `measureFormula`. Its only links to the view are where to put the hidden measuring element (`contentEl`) and the redraw (`render`). The canvas context `measureCtx` is shared by node labels, edge labels and callouts, and each sets `font` before measuring.

## Goals / Non-Goals

**Goals:** a smaller view; the math logic testable on its own; no measuring call that depends on an earlier call's font.

**Non-Goals:** any visible change. The other review points (a list of inline-token finders in `labelSegments`, caching segments per draw) are left for when they are needed.

## Decisions

1. **`MathRenderer(host, onChange)`.** `host()` gives the element to measure in; `onChange()` is called when MathJax has loaded and after formulas were measured, so the owner redraws.
   - `get(src)` returns `{ el, em }` for a measured formula, else null. It starts loading MathJax on first use, renders and queues new sources, and caches failures.
   - `flush()` measures the queue after `finishRenderMath()` and `document.fonts.ready`. It shares one run while busy and resolves at once when the queue is empty.
   - `measure(el)` is a method, so tests can replace the DOM measuring.
2. **Fonts are arguments.** `nodeFont(tier)`, `EDGE_FONT` and the callout font become strings built in one `font(size, weight)` helper. `textWidth(text, font)` sets `measureCtx.font` only when it differs from the last font it set, so a run of measures in one font costs nothing extra.

## Risks / Trade-offs

- A pure refactor can still break drawing, which unit tests do not see; the manual test covers labels with math, footnotes and links, edge labels and callouts.
