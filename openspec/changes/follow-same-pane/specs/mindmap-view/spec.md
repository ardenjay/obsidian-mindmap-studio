# Spec Delta

## MODIFIED Requirements

### Requirement: Selecting a node shows it in the note's editor
When the user selects a node by clicking it or with the arrow keys, every editor that has the map's note open
SHALL scroll to the line the node starts on. In editing mode the cursor SHALL move to the start of that line; in
reading mode the view SHALL scroll to it. The root SHALL stand for the first line of the note. Focus SHALL stay
on the mindmap, and no editor SHALL be opened when none shows the note. When no tab of the note is shown, the first
one in another pane SHALL be brought to the front (loaded if deferred); one in the map's pane SHALL NOT. Selections
the map makes by itself (after edits, undo, redo, note changes, heading reveals) SHALL NOT move any editor.

#### Scenario: Clicking a node scrolls the open note
- **WHEN** the note is open in an editor beside the map and the user clicks the node for `- 設計` on line 12
- **THEN** that editor's cursor is at the start of line 12, the line is scrolled into view, and the mindmap keeps focus

#### Scenario: Arrow keys follow too
- **WHEN** the note is open beside the map and the user presses ArrowDown to select the next node
- **THEN** the editor moves to that node's line

#### Scenario: Selecting the root goes to the top
- **WHEN** the user clicks the root node
- **THEN** the editor moves to the first line of the note

#### Scenario: A note in a background tab is brought to the front
- **WHEN** the note is open only in a background tab of another pane, behind another note, possibly not loaded yet since Obsidian started, and the user clicks a node
- **THEN** that tab becomes the shown tab of its pane, its editor moves to the node's line, and the mindmap keeps focus

#### Scenario: A note in the map's own pane stays behind
- **WHEN** the note is open only as another tab in the same pane as the map, and the user clicks a node
- **THEN** the map stays the shown tab, and the note's editor, if loaded, moves to the node's line
