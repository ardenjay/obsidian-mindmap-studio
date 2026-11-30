## Why

Selecting text in a note adds it to Claudian's context ("1 line selected"), but selecting a node on the
map does not: the map only highlights the node, there is no text selection for Claudian (or anything
else that reads the page's selection) to pick up. The user has to double-click into the node editor to
get a selection.

## What Changes

- Selecting a node also puts the node's Markdown — its own line plus everything under it (its subtree)
  — into the page's text selection, inside the mindmap tab. Selecting the root selects the whole note.
- Clearing the node selection (clicking empty space) clears that text selection.
- The node editor and label editor keep their own input selection while open.
- Side effect: Ctrl/Cmd+C on a selected node copies its subtree as Markdown.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-editing`: adds a requirement that selecting a node selects its subtree's Markdown as text.

## Impact

- `src/core/`: a pure helper that returns the Markdown of a node's subtree from the parsed lines.
- `src/view/MindmapView.ts`: a visually hidden, selectable text element in the view; `select()` fills it
  and selects it.
- `styles.css`: the hidden element's style.
- Depends on `mindmap-file-view`: Claudian reads a page selection only inside a file view.
- Relies on how Claudian currently reads selections (a DOM selection inside the active file view); a
  Claudian update could change that.
