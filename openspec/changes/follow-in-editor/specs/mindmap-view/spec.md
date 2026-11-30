# Spec Delta

## ADDED Requirements

### Requirement: Selecting a node shows it in the note's editor
When the user selects a node by clicking it or with the arrow keys, every editor that has the map's note open
SHALL scroll to the line the node starts on. In editing mode the cursor SHALL move to the start of that line; in
reading mode the view SHALL scroll to it. The root SHALL stand for the first line of the note. Focus SHALL stay
on the mindmap, and no editor SHALL be opened when none shows the note. Selections the map makes by itself
(after an edit, undo or redo, when the note changes, or when revealing a heading) SHALL NOT move any editor.

#### Scenario: Clicking a node scrolls the open note
- **WHEN** the note is open in an editor beside the map and the user clicks the node for `- 設計` on line 12
- **THEN** that editor's cursor is at the start of line 12, the line is scrolled into view, and the mindmap keeps focus

#### Scenario: Arrow keys follow too
- **WHEN** the note is open beside the map and the user presses ArrowDown to select the next node
- **THEN** the editor moves to that node's line

#### Scenario: Selecting the root goes to the top
- **WHEN** the user clicks the root node
- **THEN** the editor moves to the first line of the note

#### Scenario: Reading mode scrolls
- **WHEN** the note is open in reading mode and the user clicks a node
- **THEN** the reading view scrolls to the node's line

#### Scenario: Other notes and closed notes are left alone
- **WHEN** only other notes are open, or the note is not open anywhere, and the user clicks a node
- **THEN** no editor moves and no editor is opened

#### Scenario: Typing in the note is not interrupted
- **WHEN** the user types in the note's editor and the map reloads and keeps a node selected
- **THEN** the editor's cursor stays where the user is typing
