## Why

Edge labels are drawn inside a rounded box with a grey border, which reads as an extra node rather than
text on the line. The user wants them to look like draw.io connector labels: plain text sitting on the
line, with the line simply interrupted behind it.

## What Changes

- Drop the label's border and rounded corners.
- Paint no background behind the text: the line is cut out (masked) only where the text sits, so the
  canvas shows through and the label never looks like a coloured patch.
- Draw label text in the normal text colour instead of the muted colour.
- Hovering a label highlights the text (there is no border left to highlight).
- Label box geometry and the horizontal room a label needs move into pure functions so they can be
  unit-tested.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `edge-labels`: adds a requirement for how a label looks (no border, no background, line cut out
  behind the text).

## Impact

- `src/core/layout.ts`: new pure helpers for the label box and the space a label needs.
- `src/view/MindmapView.ts`: `drawEdgeLabel` and `edgeWidth` use the helpers; the lines group gets an SVG
  mask with a hole per label; the label rect becomes a transparent hit area.
- `styles.css`: label rect is transparent with no stroke; text uses the normal text colour; hover colours the text.
- No change to how labels are stored, parsed or edited.
