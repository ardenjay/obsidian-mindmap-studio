# callouts Specification

## Purpose

Speech-bubble notes on nodes: how they are stored in the node's Markdown line, drawn on the map with a tail to
the node, edited, and moved by dragging.

## Requirements

### Requirement: Callout storage
A heading or list line ending with the comment `%%callout: <text>%%` or `%%callout dx=<n> dy=<n>: <text>%%` SHALL
give the node a callout with that text and, when present, that offset. The comment SHALL NOT be part of the node's
text, and it MAY come before or after edge-label and hide comments. Renaming the node, editing its edge label and
hiding or showing it SHALL keep the callout. The root SHALL NOT have a callout.

#### Scenario: Callout on a heading
- **WHEN** the note has `## 視覺量測怎麼變成殘差 %%callout: 殘差 = 預測位置 − 實際位置%%`
- **THEN** the node's text is `視覺量測怎麼變成殘差` and its callout reads `殘差 = 預測位置 − 實際位置`, with no offset

#### Scenario: Moved callout with other comments
- **WHEN** a line is `- a %%edge: why%% %%callout dx=40 dy=-60: note%% %%mindmap: hide%%`
- **THEN** the node's text is `a`, its edge label is `why`, its callout reads `note` at offset 40, -60, and it is hidden

#### Scenario: Rename keeps the callout
- **WHEN** the user renames that node to `b`
- **THEN** the line keeps its edge, callout and hide comments

### Requirement: Draw callouts
The map SHALL draw each shown node's callout as a rounded box with its text and a tail pointing at the node. Without
an offset the box SHALL sit centred above the node; with one, the box centre SHALL be the node centre plus the
offset. Callouts SHALL NOT change the layout, and a callout SHALL NOT be drawn when its node is not drawn.

#### Scenario: New callout
- **WHEN** a node has a callout without an offset
- **THEN** the box is drawn above the node with a tail down to it

#### Scenario: Folded away
- **WHEN** the node's parent is collapsed
- **THEN** neither the node nor its callout is drawn

### Requirement: Edit callouts on the map
Right-clicking a node other than the root SHALL offer *Add callout* when it has none, otherwise *Edit callout* and
*Remove callout*. Adding or editing SHALL open an inline input; Enter or leaving the input SHALL write the comment in
one undoable edit, and Esc SHALL cancel. Double-clicking a callout SHALL edit it. An empty text SHALL remove the
comment.

#### Scenario: Adding a callout
- **WHEN** the user right-clicks 視覺量測怎麼變成殘差, chooses *Add callout*, types `殘差 = 預測位置 − 實際位置` and presses Enter
- **THEN** the line ends with `%%callout: 殘差 = 預測位置 − 實際位置%%` and the bubble is drawn above the node

#### Scenario: Removing a callout
- **WHEN** the user chooses *Remove callout*
- **THEN** the comment is removed from the line and the bubble disappears

### Requirement: Move callouts
Dragging a callout SHALL move it with the pointer, and releasing SHALL write the new offset, rounded to whole map
units, into its comment in one undoable edit. Pressing on a callout SHALL select its node and SHALL NOT start a node
drag.

#### Scenario: Dragging a callout
- **WHEN** the user drags the bubble 40 right and 60 up from its default spot and releases
- **THEN** the comment becomes `%%callout dx=<x> dy=<y>: …%%` with the new offset, and the bubble stays there after reloading

#### Scenario: Undo a move
- **WHEN** the user presses Ctrl+Z right after moving it
- **THEN** the comment and the bubble go back to where they were
