## Context

`MindmapView.drawEdgeLabel` draws an SVG `rect` (rx 4, `stroke: var(--mm-edge)`) plus a `text`, sized
inline from `EDGE_FONT`, `EDGE_PAD_X` and a hard-coded height. `edgeWidth` repeats the padding maths for
layout. Neither is testable: view code needs Obsidian and a canvas to measure text.

## Goals / Non-Goals

**Goals:**
- draw.io look: borderless label, canvas-coloured mask only behind the text.
- Label geometry covered by unit tests.

**Non-Goals:**
- Changing label storage, parsing, editing, or the label editor input.
- Following curved lines (rotating text along the path).

## Decisions

1. **Keep the `rect`, make it a borderless mask.** The rect stays as the background that cuts the line
   (`fill: var(--mm-bg)`, `stroke: none`, no `rx`). Alternative: SVG `paint-order: stroke` halo on the text —
   rejected, the halo follows glyph outlines and leaves the line visible between letters.
2. **Tight padding.** Horizontal padding 3px, vertical 2px (height = font 12 + 4). draw.io's mask hugs the
   text; the old 6px/8px read as a box even without a border.
3. **Pure helpers in `src/core/layout.ts`.** `edgeLabelBox(mid, textWidth)` returns `{x, y, w, h}` centred
   on `mid`; `edgeLabelSpace(textWidth)` returns the layout room (box width plus margin on each side). The
   view only measures text and calls them. Constants live next to the helpers.
4. **Hover colours the text.** With no border, the hover cue moves to `text { fill: var(--mm-select) }`; the
   hit stroke keeps its existing hover highlight.
5. **CSS checked by a test.** A unit test reads `styles.css` and asserts the label rect rule has
   `stroke: none` and the text uses `--text-normal`, like `source-policy.test.ts` reads sources.

## Risks / Trade-offs

- [Themes where the view background is not `--mm-bg`] → the mask colour comes from the same variable as
  the canvas background, so it matches in both light and dark.
- [Smaller padding makes the label a smaller double-click target] → the wide invisible hit stroke on the
  line already covers it.
