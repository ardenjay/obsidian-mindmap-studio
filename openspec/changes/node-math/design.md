## Context

Node labels are SVG `<text>`, measured with a canvas `measureText` before layout. SVG `<text>` cannot hold other elements, and Obsidian's `renderMath(source, false)` returns an `<mjx-container>` that wraps an `<svg>` (MathJax SVG output). `loadMathJax()` must finish before `renderMath` works.

## Goals / Non-Goals

**Goals:** readable math in node labels; sizes known before layout, without reading the DOM.

**Non-Goals:** math in edge labels or callouts; display (block) math on its own line; Unicode approximations of LaTeX.

## Decisions

1. **Finding math (pure).** `findMath(text)` follows Obsidian's inline rules:
   - `$$…$$` is matched first, then `$…$`.
   - The opening `$` is not followed by a space, and the closing `$` is not preceded by one.
   - The closing `$` is not followed by a digit (so `$5 and $6` stays text).
   - `\$` is literal, and nothing inside a `` `code` `` span counts.
   - Math that overlaps a wikilink is ignored.
2. **Segments.** `labelSegments` already hides links behind private-use characters before `displayText`. Math spans get their own private-use range in the same pass, so emphasis stripping never touches LaTeX (`_`, `*`). A segment is `{text, link?}` or `{text: "", math: source}`.
3. **Sizing from the viewBox.** MathJax's viewBox uses 1000 units per em, with the baseline at y = 0. `mathSize(viewBox, fontPx)` gives `{w, h}` in px. The view sets the inner `<svg>`'s `width`/`height` itself (ignoring MathJax's `ex` sizes), so measure and draw agree.
4. **Drawing.** A node whose label has math is drawn as a row of pieces at computed x positions:
   - Each text run is its own `<text>`, with link runs kept as `tspan.mindmap-studio-link`.
   - Each formula is a cloned `<svg class="mindmap-studio-math">`, centred vertically in the node.
   - Nodes without math are drawn exactly as before.
5. **Height.** The node height is `max(tier height, tallest formula + 8)`.
6. **Colour.** MathJax paints with `currentColor`, so CSS sets `color` on `.mindmap-studio-math` with the same variables the tier's text `fill` uses, including the colourful theme and done tasks.
7. **Loading.** The first draw that meets math with MathJax not ready calls `loadMathJax()` once and draws the raw text. When loading finishes, the map redraws.
   - Rendered formulas are cached by source.
   - A formula that throws, or yields no `<svg>`, is cached as failed and drawn as its raw text.
   - `finishRenderMath()` is called after a draw that rendered new math.

## Risks / Trade-offs

- MathJax glyphs may use a document-level font cache (`<use href>`). This works inside Obsidian, but would not survive copying the SVG elsewhere; the plugin has no SVG export today.
- Text widths come from the canvas, so a run next to a formula may sit a pixel off the real glyph advance. This is acceptable.
