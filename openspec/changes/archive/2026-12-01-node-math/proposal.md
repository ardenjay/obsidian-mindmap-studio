## Why

Node text such as `座標為 ($U_{C1}$, $V_{C1}$)` shows the raw LaTeX on the map. Obsidian renders the same text as math in the note, so the map is harder to read than the note it draws.

## What Changes

- Inline math in node text (`$…$`, and `$$…$$` written inline) is drawn with Obsidian's MathJax, in line with the rest of the label.
- The node grows to fit the math; a tall formula makes the node taller.
- Math takes the node's text colour (tier, branch theme, done).
- Editing a node still shows the raw text.
- When MathJax is not loaded yet, or a formula fails to render, the raw `$…$` text is shown, then replaced once MathJax is ready.

## Capabilities

### New Capabilities

### Modified Capabilities
- `mindmap-view`: node labels draw inline math.

## Impact

- New pure module `src/core/math.ts`: finding math spans and scaling a measured formula.
- `src/core/links.ts`: `labelSegments` also yields math segments.
- `src/view/MindmapView.ts`: measuring and drawing labels with math, loading MathJax.
- `styles.css`: math colour per tier.
- Not covered: math in edge labels and callouts.
