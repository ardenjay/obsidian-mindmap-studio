# Spec Delta

## ADDED Requirements

### Requirement: Hide nodes from the map
Hidden nodes and their subtrees SHALL NOT be drawn, laid out, counted on fold dots, or reached with the arrow keys.
Right-clicking a node other than the root SHALL offer *Hide from mindmap*, which adds `%%mindmap: hide%%` to the end
of the node's line in one undoable edit and selects its parent.

#### Scenario: Hiding a section
- **WHEN** the user right-clicks 進度 and chooses *Hide from mindmap*
- **THEN** the line becomes `# 進度 %%mindmap: hide%%`, 進度 and its items disappear from the map, and the other first-level nodes rebalance

#### Scenario: Undo
- **WHEN** the user presses Ctrl+Z right after hiding
- **THEN** the comment is removed and the node is back

### Requirement: Show hidden nodes
Right-clicking a node or empty space SHALL offer *Show hidden nodes*, a toggle for that tab. While it is on, hidden
nodes SHALL be drawn faded with their subtrees, and right-clicking one SHALL offer *Show in mindmap*, which removes
the comment.

#### Scenario: Bringing a node back
- **WHEN** the user turns on *Show hidden nodes*, right-clicks the faded 進度 and chooses *Show in mindmap*
- **THEN** the comment is removed from its line and 進度 is drawn normally
