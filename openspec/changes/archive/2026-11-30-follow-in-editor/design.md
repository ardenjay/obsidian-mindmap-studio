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
- A box in reading mode (no CodeMirror there; it only scrolls).

## Decisions

1. **Follow only user selections.** A new `followInEditors(n)` is called next to `select` in the click handler
   and the arrow-key branch of `run`, not inside `select`. Reloading on every keystroke in the note re-selects a
   node; moving the editor then would yank the cursor away while the user types. Ctrl/Cmd-click that opens a link
   does not follow, since it navigates away anyway.
2. **Line.** `sourceLine(node)` in `src/core/selection.ts`: the root gives 0, every other node its `line`. Pure,
   so it is unit-tested.
3. **Which editors.** `workspace.getLeavesOfType("markdown")` filtered by `leaf.getViewState().state.file`, which
   also names the file of a tab Obsidian has deferred (its `view` is not a `MarkdownView` until it loads). If none
   of them is shown (`containerEl.isShown()`), `await workspace.revealLeaf(first)` brings it to the front and loads
   it; then the map takes focus back (`setActiveLeaf(this.leaf, { focus: true })`, focus the view, retake the page
   selection). Found in manual testing: the note sat in a background tab behind another note, so following it
   showed nothing.
4. **How to move.** In `source` mode: `editor.setCursor({ line, ch: 0 })` then
   `editor.scrollIntoView({ from, to }, true)` to centre it. In `preview` mode: `previewMode.applyScroll(line)`.
   Neither call focuses the editor, so the mindmap keeps keyboard focus and its page selection (node-selection-text);
   CodeMirror only writes the DOM selection while it has focus.
5. **Line still valid.** The node comes from the map's last parse of the note; if the editor has unsaved text
   that is shorter, the line is clamped to `editor.lastLine()`.

6. **Section box.** `sectionRange(lines, node)` in `src/core/selection.ts` gives the first and last line of the
   node's section, dropping trailing blank lines (same rule as `subtreeMarkdown`). The box is a CodeMirror
   `StateField` of line decorations registered once with `registerEditorExtension`; the view dispatches a
   `flash` effect `{ id, from, to }` to the editor's `EditorView` (`editor.cm`), and a `clear` effect with the
   same id 2.6 s later. Clear only removes the box if no newer flash replaced it. Lines get
   `mindmap-studio-flash` plus `-first` / `-last`, drawn with inset box-shadows so several lines form one box;
   a CSS animation fades it out. Alternatives: a DOM overlay positioned over the editor (breaks on scroll and
   reflow); Obsidian's search highlight (not public API).

## Risks / Trade-offs

- [The map's text lags the editor by Obsidian's save delay] → the line can be off by the lines typed in the last
  moment; it is corrected on the next reload. Acceptable for navigation.
- [`editor.cm` is not in Obsidian's typed API] → it has been the CodeMirror 6 view since Obsidian 0.13 and many
  plugins use it; if it is missing, the editor still follows without a box.
- [Bringing a background tab forward replaces the note shown in that pane] → only when no tab of the note is
  shown; that is what "jump to the section" asks for.
