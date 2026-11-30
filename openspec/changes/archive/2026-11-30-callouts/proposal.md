# Proposal

## Why

A node's text should stay short, but some ideas need a note beside them, for example the formula
`殘差 = 預測位置 − 實際位置` next to the node 視覺量測怎麼變成殘差. Putting it in a child node makes it look like
a sub-idea. The user wants a speech-bubble box (a callout) that points at a node, placed where they like.

## What Changes

- A heading or list line may end with the comment `%%callout: <text>%%`, or `%%callout dx=<n> dy=<n>: <text>%%`
  once the box has been moved. The comment is not part of the node text, and it may sit with edge and hide comments
  in any order.
- The map draws each callout as a rounded box with a tail pointing at its node. Without `dx`/`dy` it sits above the
  node; otherwise `dx`/`dy` is the offset of the box centre from the node centre.
- Right-clicking a node offers **Add callout** (or **Edit callout** and **Remove callout**). Double-clicking a
  callout edits its text; an empty text removes it.
- Dragging a callout moves it; on release the new offset is written to the comment as one undoable edit.
- Callouts do not take layout space; they follow their node when it moves, folds away or is hidden.

## Capabilities

### New Capabilities
- `callouts`: storing, drawing, editing and moving callouts on nodes.

### Modified Capabilities
<!-- none -->

## Impact

- `src/core/parse.ts`: `callout` on `MindNode`; peel the callout comment with the edge and hide comments.
- `src/core/edit.ts`: `setCallout` edit; `setEdge` and `setHidden` keep the callout.
- `src/core/callout.ts` (new): callout box and tail geometry.
- `src/view/MindmapView.ts`: draw callouts, context-menu items, inline editor, dragging.
- `styles.css`: callout look.
- `README.md`: the new feature and comment.
