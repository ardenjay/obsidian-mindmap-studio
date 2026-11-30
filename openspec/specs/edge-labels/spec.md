# edge-labels Specification

## Purpose
Short text labels on the lines between a parent node and its children: how they are stored in the
child's Markdown line, drawn on the map, edited, and how they look.

## Requirements

### Requirement: Edge label storage

A node's incoming line label SHALL be read from a trailing Obsidian comment `%%edge: <label>%%` at the
end of the node's line (list item or heading). The comment SHALL NOT be part of the node's text: it is
not drawn in the node box, not shown in the node editor, and renaming the node SHALL keep it. A line
whose trailing comment does not start with `edge:` SHALL be treated as plain node text, as before.

#### Scenario: List item with a label

- **WHEN** the note contains `- 視覺 %%edge: 用來辨識%%`
- **THEN** the node text is `視覺` and the line from its parent carries the label `用來辨識`

#### Scenario: Rename keeps the label

- **WHEN** the user renames that node to `影像`
- **THEN** the line becomes `- 影像 %%edge: 用來辨識%%`

#### Scenario: Moving keeps the label

- **WHEN** the user drags that node under another parent
- **THEN** the label moves with it and is drawn on the line from the new parent

### Requirement: Draw edge labels

Each label SHALL be drawn on the middle of the line from parent to child, on a background that keeps
the line from crossing the text. The horizontal gap between a parent and its children SHALL grow to fit
the widest label among those children; maps without labels SHALL lay out as before.

#### Scenario: Label does not overlap nodes

- **WHEN** a child has a long label
- **THEN** the label sits between the parent and child boxes without overlapping either

#### Scenario: No labels, no layout change

- **WHEN** no node in the note has a label
- **THEN** node positions are the same as without this feature

### Requirement: Edit edge labels on the map

Double-clicking a line or its label SHALL open a text input on the line, filled with the current label.
Shift+F2 SHALL do the same for the line into the selected node. Enter or leaving the input SHALL write
the label back; Esc SHALL cancel without writing; saving an empty value SHALL remove the comment. Only
the child's line SHALL change, and the edit SHALL be undoable like any other map edit. The root has no
incoming line and SHALL NOT be editable this way.

#### Scenario: Add a label

- **WHEN** the user double-clicks the line into `- 應用` and types `例如` then Enter
- **THEN** the line becomes `- 應用 %%edge: 例如%%` and every other line is unchanged

#### Scenario: Remove a label

- **WHEN** the user clears the input of a labelled line and presses Enter
- **THEN** the `%%edge: …%%` comment is removed from the child's line

#### Scenario: Cancel

- **WHEN** the user presses Esc in the label input
- **THEN** the note is unchanged

#### Scenario: Undo

- **WHEN** the user adds a label and then presses Ctrl/Cmd+Z
- **THEN** the note returns to its previous content

#### Scenario: Label cannot break the comment

- **WHEN** the user types a label containing `%%`
- **THEN** it is written with `%` instead, so the comment still closes at the end of the line

### Requirement: Edge label appearance

A label SHALL look like text on a draw.io connector: no border, no rounded box and no background colour.
The line SHALL be cut out only directly behind the text and continue on both sides, so whatever is behind
the map shows through around the letters. The text SHALL use the normal text colour.

#### Scenario: Label has no border

- **WHEN** a line carries the label `Solution`
- **THEN** the text is drawn on the line with no outline and no coloured patch around it, and the line is hidden only directly behind the text
