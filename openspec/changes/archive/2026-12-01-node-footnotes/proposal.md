## Why

A node such as `得到無因次[^1]的殘差 r` shows the raw `[^1]`. In the note, Obsidian draws it as a small superscript number that leads to the footnote, so the map is noisier than the note.

## What Changes

- Footnote references `[^label]` in node text are drawn as a small superscript label.
- Hovering the superscript shows the footnote's text, read from the `[^label]: …` definition in the same note.
- A reference without a definition is drawn faded.
- Editing a node still shows the raw text.

## Capabilities

### New Capabilities

### Modified Capabilities
- `mindmap-view`: node labels draw footnote references.

## Impact

- New pure module `src/core/footnotes.ts`: finding references and reading definitions.
- `src/core/links.ts`: `labelSegments` also yields footnote segments.
- `src/view/MindmapView.ts`: measuring and drawing footnote references, with their tooltip.
- `styles.css`: the superscript style.
- Not covered: inline footnotes `^[…]`; jumping to the definition; footnotes in edge labels and callouts.
