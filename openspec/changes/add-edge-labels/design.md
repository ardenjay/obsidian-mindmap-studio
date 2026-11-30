## Context

Mindmap Studio's only data source is the note's Markdown; every map edit is written back as Markdown
(no side files). Nodes are headings and list items. Lines between nodes are implicit (parent → child)
and drawn as cubic curves in `MindmapView.draw`. The user wants draw.io-style text on those lines.

## Goals / Non-Goals

**Goals:**
- One optional text label per parent → child line, stored in the note, editable on the map.
- Labels survive renaming, moving, dragging, indenting and undo/redo without extra bookkeeping.

**Non-Goals:**
- Free connectors between arbitrary (non parent/child) nodes.
- Styling per label (color, arrows, line style), multi-line labels.
- Editing a label from Obsidian's own Markdown editor beyond writing the comment by hand.

## Decisions

### 1. Store the label as a trailing Obsidian comment on the child line

`- 視覺 %%edge: 用來辨識%%` / `## 應用 %%edge: e.g.%%`.

- The label belongs to the child (each child has exactly one incoming line), so it lives on the child's
  line and travels with it through every existing move/drag/indent operation for free.
- `%%…%%` is Obsidian's comment syntax: hidden in reading view and in other renderers' output, so the
  note still reads normally.
- The `edge:` keyword keeps unrelated trailing comments from being taken as labels.

Alternatives: a frontmatter map keyed by node text (like `mindmap-left`) — breaks on duplicate node
texts and needs rename bookkeeping, as pinned sides already do; a separate JSON file — violates the
"Markdown is the only data" rule.

### 2. Parse: peel the comment into `suffix`, expose it as `node.edge`

`parse` matches `\s*%%edge:\s*(.*?)\s*%%\s*$` at the end of the node text. The matched part moves from
`text` into `suffix` (so `prefix + text + suffix` is still the original line) and its trimmed content
becomes `edge` (`null` when absent). Consequences:
- Node rename (`prefix + newText + suffix`) keeps the label without any change to `rename`.
- The node box and the node editor never show the comment.

### 3. Edit: `setEdge` operation

`{ type: "setEdge", path, expect, label }` rewrites only the child's `suffix`: removes an existing edge
comment and, if `label` (trimmed) is non-empty, appends ` %%edge: <label>%%` before any trailing
whitespace. `%%` inside the label is replaced by `%` so the comment cannot be closed early; newlines are
collapsed to spaces. Goes through the existing `apply` path, so stale-check and undo/redo come free.
The root has no incoming line: `setEdge` on the root path fails as a no-op.

### 4. Layout: widen the column gap for labels

`layout` takes an optional `edgeWidth(n)` measuring a child's label; the horizontal gap between a parent
and its children becomes `hGap + max(edgeWidth(child))` over those children (0 when none have labels),
so labels never overlap node boxes. Maps without labels lay out exactly as today.

### 5. Draw and edit

- Label: SVG `text` at the curve midpoint (t = 0.5, which is `((x1+x2)/2, (y1+y2)/2)` for this
  symmetric curve), smaller and muted, with a background rect in the canvas color so the line does not
  cross the text.
- Hit area: an invisible wide stroke (≈10 px) on each line; double-click on it or on the label opens an
  input centered on the midpoint, reusing `startEdit`'s commit/cancel rules (Enter / blur saves, Esc
  cancels, no `[[` suggestions).
- Keyboard: Shift+F2 on a selected non-root node edits its incoming line.
- Collapsed subtrees draw no lines, hence no labels.

## Risks / Trade-offs

- [A user already ends a node with an unrelated `%%edge: …%%`] → that text becomes a label; unlikely
  given the keyword, and it is still preserved byte-for-byte.
- [Long labels push children far right] → accepted; the user controls label length. Not truncated in v1.
- [Other mindmap plugins show the raw comment in node text] → only affects those plugins' views; the
  note itself renders cleanly in Obsidian.
