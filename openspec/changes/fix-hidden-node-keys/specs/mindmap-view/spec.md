# Spec Delta

## ADDED Requirements

### Requirement: Keyboard moves skip hidden nodes
While hidden nodes are not shown, Alt+↑ and Alt+↓ SHALL move the selected node past adjacent hidden siblings to the
other side of the nearest shown sibling, and Alt+→ SHALL make it the last child of the nearest shown sibling above
it. With no shown sibling in that direction the key SHALL do nothing. With *Show hidden nodes* on, hidden siblings
count like any other.

#### Scenario: Indent past a hidden sibling
- **WHEN** the list is `- a`, `- b %%mindmap: hide%%`, `- c` and the user selects `c` and presses Alt+→
- **THEN** `c` becomes the last child of `a` and stays visible; `b` is unchanged

#### Scenario: Move up past a hidden sibling
- **WHEN** the user selects `c` in the same list and presses Alt+↑
- **THEN** the order becomes `c`, `a`, `b`

### Requirement: The selection stays on shown nodes
When the map reloads and the selected node is now hidden, or under a hidden node, and hidden nodes are not shown,
the selection SHALL move to its nearest shown ancestor.

#### Scenario: Hidden from the editor
- **WHEN** 進度 is selected and the user adds `%%mindmap: hide%%` to its line in the editor
- **THEN** after the map reloads the root is selected, and Delete does not remove 進度
