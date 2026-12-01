## Context

Hidden nodes (`%%mindmap: hide%%`) stay in the parsed tree, so edits and line ranges keep working. The view leaves them and their subtrees out through `isHiddenNow`, fades them under *Show hidden nodes*, and `pastHidden` lets keyboard moves jump over them.

## Goals / Non-Goals

**Goals:** `Line N:` items and their children never take space on the map; editing around them still lands on the right lines.

**Non-Goals:** a setting for the pattern; headings; variants such as `Lines 3-5:` or `L4:`.

## Decisions

1. **Skipped, not removed.** `parse` sets `skipped` on a list item whose text matches `/^Line \d+\s*[:：]/`. Removing the items from the tree would make their lines part of the previous node's body, so moving that node would carry them along.
2. **One question: is it on the map?** `offMap(n) = n.hidden || n.skipped` replaces `n.hidden` wherever a node is left out: the view's `isHiddenNow`, the faded walk, and `pastHidden`. `hidden` keeps its meaning of "has the hide comment", so `setHidden` and the line's comments are unchanged.
3. **Menu.** A skipped node gets no *Hide from mindmap*/*Show in mindmap* item. Its text, not a comment, decides where it goes.
