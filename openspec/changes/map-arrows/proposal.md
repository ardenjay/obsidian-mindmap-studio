## Why

The tree shows what belongs to what, but not that one thing causes, contradicts or leads to another in a different
branch. Canvas and draw.io have arrows for this. Today only the line between a parent and its child can carry
a label.

This is the second half of step 3 of 3. It works with nodes and images alone and does not need `web-on-map`.

## What Changes

- On a **map file**, an arrow can join any two things: nodes, the root, images, videos and web pages. Right-click one,
  choose **Draw arrow to…**, then click the other.
- An arrow can have a label, and a head at the end, at both ends or at neither.
- Arrows follow what they join. They do not change the layout.
- Deleting one end deletes its arrows in the same undo step.
- Lines between parents and children, and their labels, stay as they are.

## Capabilities

### New Capabilities
- `map-arrows`: storing, drawing, adding, editing and removing arrows between any two things on a map file.

### Modified Capabilities
<!-- none -->

## Impact

- New pure modules for arrow data and routes; `src/core/objects.ts` (the block also holds arrows);
  `src/view/MindmapView.ts`, `styles.css`; tests, e2e, README.
- Files stay readable in 0.8.0, which ignores the arrows and keeps their data.
