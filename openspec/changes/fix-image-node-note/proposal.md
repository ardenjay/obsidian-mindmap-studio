## Why

On a node that is only an image with a note, `- ![[視覺殘差.svg|502]] [[視覺殘差圖|📝]]`, the note link
is not read as the node's note. The leading image takes the space after it, and the note link is only
recognised after a space, so `[[視覺殘差圖|📝]]` stays as node text: the map shows a ↗ link badge
instead of the 📝 icon, and clicking it opens the note as a mindmap instead of as text beside the map.
Adding a note to an image-only node writes exactly this line, so every such note is affected.

## What Changes

- After a leading image, a note link right after it is the node's note (the node has no text).
- Typing text into such a node puts a space between the text and the note link, so it stays a note.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `node-images`: new requirement "Image-only nodes keep their note".

## Impact

- `src/core/parse.ts` (`split`), `src/core/edit.ts` (`rename`), tests.
