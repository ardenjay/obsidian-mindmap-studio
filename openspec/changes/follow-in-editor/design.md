# Design

## Context

`MindmapView.select(n)` is the single place that marks a node selected. It is called from user actions (mouse
click in `onMouseDown`'s `up` handler, the `select*` keyboard actions in `run`) and also from the map itself:
`reload` after the note changes, `apply` after an edit, undo/redo, and `reveal(subpath)`. Each node knows the
line it starts on (`MindNode.line`); the root has no line of its own.

## Goals / Non-Goals

**Goals:**
- Show the selected node's line in every open editor of the same note, without taking focus.
- Work in editing (source / live preview) and reading mode.

**Non-Goals:**
- Opening the note when it is not open (the user chose "follow open editor" only).
- The reverse direction (moving the cursor in the note selecting a node in the map).
- Highlighting the whole section in the editor.

## Decisions

1. **Follow only user selections.** A new `followInEditors(n)` is called next to `select` in the click handler
   and the arrow-key branch of `run`, not inside `select`. Reloading on every keystroke in the note re-selects a
   node; moving the editor then would yank the cursor away while the user types. Ctrl/Cmd-click that opens a link
   does not follow, since it navigates away anyway.
2. **Line.** `sourceLine(node)` in `src/core/selection.ts`: the root gives 0, every other node its `line`. Pure,
   so it is unit-tested.
3. **Which editors.** `workspace.getLeavesOfType("markdown")` filtered to `MarkdownView`s whose `file` is this
   map's file. All of them follow, including ones in background tabs (harmless, and they are right when shown).
4. **How to move.** In `source` mode: `editor.setCursor({ line, ch: 0 })` then
   `editor.scrollIntoView({ from, to }, true)` to centre it. In `preview` mode: `previewMode.applyScroll(line)`.
   Neither call focuses the editor, so the mindmap keeps keyboard focus and its page selection (node-selection-text);
   CodeMirror only writes the DOM selection while it has focus.
5. **Line still valid.** The node comes from the map's last parse of the note; if the editor has unsaved text
   that is shorter, the line is clamped to `editor.lastLine()`.

## Risks / Trade-offs

- [The map's text lags the editor by Obsidian's save delay] → the line can be off by the lines typed in the last
  moment; it is corrected on the next reload. Acceptable for navigation.
- [Background tabs scroll unseen] → harmless; they show the selected node when brought forward.
