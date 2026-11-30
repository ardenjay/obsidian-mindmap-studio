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

1. **Cut the line with an SVG mask, paint nothing.** The lines group gets `mask="url(#…)"`: a mask with one
   large white rect (keep everything) and one black rect per label box (cut there), in user space so it
   follows pan and zoom. The label's own rect stays only as a transparent hit area for double-click
   (`fill: transparent`, `stroke: none`). Alternatives: a rect filled with `--mm-bg` — rejected after trying
   it, it shows as a visible patch wherever the real background differs from `--mm-bg`; a `paint-order:
   stroke` halo on the text — rejected, it is also a painted colour. The mask id is unique per view so two
   open maps do not share one. The `<mask>` element gets an explicit region (`x`, `y`, `width`, `height`)
   equal to the bounding box of all node boxes plus a margin: with `userSpaceOnUse` and no region, the
   default region is -10%..120% of the viewport measured from the stage origin, so after panning every
   line outside it vanished (found in manual testing).
2. **Tight padding.** Horizontal padding 3px, vertical 2px (height = font 12 + 4). draw.io's mask hugs the
   text; the old 6px/8px read as a box even without a border.
3. **Pure helpers in `src/core/layout.ts`.** `edgeLabelBox(mid, textWidth)` returns `{x, y, w, h}` centred
   on `mid`; `edgeLabelSpace(textWidth)` returns the layout room (box width plus margin on each side). The
   view only measures text and calls them. Constants live next to the helpers.
4. **Hover colours the text.** With no border, the hover cue moves to `text { fill: var(--mm-select) }`; the
   hit stroke keeps its existing hover highlight.
5. **Mask boxes and region from pure helpers.** `edgeMaskRegion(boxes)` returns the region covering
   every node box plus a margin. `edgeLabelHoles(mids)` (label midpoint + text width → `edgeLabelBox`
   list) keeps the view thin; the e2e run checks the mask exists and has one hole per label.
6. **CSS checked by a test.** A unit test reads `styles.css` and asserts the label rect rule has
   `stroke: none` and the text uses `--text-normal`, like `source-policy.test.ts` reads sources.

## Risks / Trade-offs

- [Masked hit stroke] → masks do not change SVG hit-testing, and the label's transparent rect covers the
  cut anyway, so double-clicking the label still opens the editor.
- [Smaller padding makes the label a smaller double-click target] → the wide invisible hit stroke on the
  line already covers it.
