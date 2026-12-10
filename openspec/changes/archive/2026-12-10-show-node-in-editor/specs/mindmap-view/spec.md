## ADDED Requirements

### Requirement: Show a node in the editor
The node menu SHALL offer *Show in editor* on every node. It SHALL show the map's note at that node's
line with the cursor there and the editor focused: in a tab of the note in another pane when there is
one, otherwise in the pane beside the map that node notes open in. The map SHALL stay visible.

#### Scenario: Note not open
- **WHEN** the map of `Plan.md` is open, `Plan.md` is not open in an editor, and the user chooses Show in editor on the node on line 3
- **THEN** `Plan.md` opens beside the map with the cursor on line 3 and the editor focused

#### Scenario: Note open in another pane
- **WHEN** `Plan.md` is open in another pane behind another tab
- **THEN** that tab comes forward with the cursor on the node's line, and no new pane opens

#### Scenario: Note open only in the map's own pane
- **WHEN** `Plan.md` is open only in a tab of the map's pane
- **THEN** the note opens beside the map, and the map stays shown
