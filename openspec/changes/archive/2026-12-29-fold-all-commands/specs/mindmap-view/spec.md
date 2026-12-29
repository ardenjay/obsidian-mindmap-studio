## ADDED Requirements

### Requirement: Expand and collapse everything
A mindmap tab's header SHALL have the buttons *Expand all* and *Collapse all*, also offered as commands while the tab
last used in the main area shows a mindmap. *Expand all* SHALL unfold every node. *Collapse all* SHALL fold every node
but the root that has a child the map shows. A selected node folded away SHALL pass the selection to its first-level
node. The folds SHALL be remembered like hand-made ones; the note SHALL NOT change.

#### Scenario: Collapse all
- **WHEN** a map has the first-level nodes A and B, each with children and grandchildren, and the user clicks *Collapse all* in the tab's header
- **THEN** only the root, A and B are shown, and A and B show they are folded

#### Scenario: Expand all
- **WHEN** the user then runs the command *Expand all*
- **THEN** every node is shown

#### Scenario: The selected node is folded away
- **WHEN** a grandchild of A is selected and the user runs *Collapse all*
- **THEN** A is selected

#### Scenario: Not a mindmap
- **WHEN** the tab last used in the main area shows a note as text
- **THEN** neither command is offered
