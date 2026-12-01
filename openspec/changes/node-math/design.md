## Context

Node labels are SVG `<text>`, measured with a canvas `measureText` before layout. SVG `<text>` cannot hold other elements, and Obsidian's `renderMath(source, false)` is `MathJax.tex2chtml`: it returns HTML (`<mjx-container>` with `mjx-*` elements) whose look comes from a MathJax stylesheet that `finishRenderMath()` adds to the page, debounced. `loadMathJax()` must finish before `renderMath` works.

## Goals / Non-Goals

**Goals:** readable math in node labels; sizes known before layout.

**Non-Goals:** math in edge labels or callouts; display (block) math on its own line; Unicode approximations of LaTeX.

## Decisions

1. **Finding math (pure).** `findMath(text)` follows Obsidian's inline rules:
   - `$$…$$` is matched first, then `$…$`.
   - The opening `$` is not followed by a space, and the closing `$` is not preceded by one.
   - The closing `$` is not followed by a digit (so `$5 and $6` stays text).
   - `\$` is literal, and nothing inside a `` `code` `` span counts.
   - Math that overlaps a wikilink is ignored.
2. **Segments.** `labelSegments` already hides links behind private-use characters before `displayText`. Math spans get their own private-use range in the same pass, so emphasis stripping never touches LaTeX (`_`, `*`). A segment is `{text, link?}` or `{text: "", math: source}`.
3. **Sizing by measuring once.** A rendered formula's size can only be read from the DOM, after the stylesheet is in.
   - A newly rendered formula is drawn as raw text and queued.
   - After the draw, the map awaits `finishRenderMath()` and `document.fonts.ready`. It then measures each queued formula in a hidden element at a 100px reference size, stores the size in em, and redraws.
   - `mathSize(em, fontPx)` turns the stored size into px for a node's font, so measure and draw agree.
   - A formula that measures as empty is treated as failed.
4. **Drawing.** A node whose label has measured math is drawn as a row of pieces at computed x positions:
   - Each text run is its own `<text>`, with link runs kept as `tspan.mindmap-studio-link`.
   - Each formula is a `<foreignObject class="mindmap-studio-math">` holding a clone of the rendered HTML at the node's font size, centred vertically.
   - Nodes without math are drawn exactly as before.
5. **Height.** The node height is `max(tier height, tallest formula + 8)`.
6. **Colour.** CHTML math uses the CSS `color`, so CSS sets `color` on `.mindmap-studio-math` with the same variables the tier's text `fill` uses, including the colourful theme and done tasks.
7. **Loading.** The first draw that meets math with MathJax not ready calls `loadMathJax()` once and draws the raw text. When loading finishes, the map redraws.
   - Rendered formulas are cached by source.
   - A formula that throws is cached as failed and drawn as its raw text.

## Risks / Trade-offs

- Formulas show as raw text for a moment the first time they are seen, until they are measured.
- `foreignObject` HTML would not survive copying the SVG elsewhere; the plugin has no SVG export today.
- Text widths come from the canvas, so a run next to a formula may sit a pixel off the real glyph advance. This is acceptable.
