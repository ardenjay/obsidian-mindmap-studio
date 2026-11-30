# Proposal

## Why

The mindmap usually sits beside its note in a split. When a node is selected there is no way to see where it
is in the note: the user has to scroll the editor by hand to find the heading or list item. Clicking a node
should bring its section into view in the note, the way the outline pane does.

## What Changes

- Selecting a node in the mindmap by clicking it or with the arrow keys scrolls every open editor of the same
  note to the node's line. In editing mode the cursor moves to the start of that line; in reading mode the
  view scrolls to it. Selecting the root scrolls to the top of the note.
- In editing mode the node's section (its line and subtree) is outlined with a box for about two seconds, then
  fades out, so the eye finds where the editor landed.
- Focus stays on the mindmap, so keyboard navigation, the node's text selection for Claudian and editing in the
  map keep working.
- If the note is open only in a background tab (for example behind another note in the same pane, or not loaded
  yet because Obsidian defers background tabs after a restart), that tab is brought to the front first.
- Nothing opens: if the note is not open in any editor, selecting a node does what it does today.
- Selections the map makes on its own (after an edit, undo, reloading when the note changes, revealing a
  heading from a link) do not move the editor, so typing in the note is never interrupted.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: add a requirement that selecting a node shows its line in the note's open editors.

## Impact

- `src/core/selection.ts`: a pure helper for the note line a node starts on.
- `src/view/flash.ts` and `src/main.ts`: a CodeMirror editor extension that draws the temporary box.
- `styles.css`: the box and its fade.
- `src/view/MindmapView.ts`: follow the open editors when the user selects a node by mouse or arrow key.
- `test/obsidian-stub.ts`: a `MarkdownView` stand-in and markdown leaves for the view tests.
- `e2e/run.mjs`: a check with the note open beside the map.
