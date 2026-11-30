# Spec Delta

## ADDED Requirements

### Requirement: Selecting a node shows it in the note's editor
When the user selects a node by clicking it or with the arrow keys, every editor that has the map's note open
SHALL scroll to the line the node starts on. In editing mode the cursor SHALL move to the start of that line; in
reading mode the view SHALL scroll to it. The root SHALL stand for the first line of the note. Focus SHALL stay
on the mindmap, and no editor SHALL be opened when none shows the note. When the note is open only in tabs that
are not shown, the first of them SHALL be brought to the front of its pane (loading it if Obsidian deferred it). Selections the map makes by itself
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

#### Scenario: A note in a background tab is brought to the front
- **WHEN** the note is open only in a background tab behind another note, possibly not loaded yet since Obsidian started, and the user clicks a node
- **THEN** that tab becomes the shown tab of its pane, its editor moves to the node's line, and the mindmap keeps focus

### Requirement: The followed section is briefly boxed
When an editor in editing mode follows a selected node, the node's section (its line and its whole subtree, without
the blank lines that only separate it from what follows) SHALL be outlined with a box for about two seconds, then
fade out and disappear. Selecting another node SHALL replace the box. The root and reading mode SHALL NOT get a box.

#### Scenario: Clicking a node boxes its section
- **WHEN** the note is open beside the map and the user clicks `- 需求`, which has the child `- 訪談`
- **THEN** the lines `- 需求` and `  - 訪談` are outlined in the editor, and about two seconds later the outline fades away

#### Scenario: A new selection moves the box
- **WHEN** the user clicks another node while a box is still shown
- **THEN** only the new node's section is boxed

#### Scenario: Reading mode scrolls
- **WHEN** the note is open in reading mode and the user clicks a node
- **THEN** the reading view scrolls to the node's line

#### Scenario: Other notes and closed notes are left alone
- **WHEN** only other notes are open, or the note is not open anywhere, and the user clicks a node
- **THEN** no editor moves and no editor is opened

#### Scenario: Typing in the note is not interrupted
- **WHEN** the user types in the note's editor and the map reloads and keeps a node selected
- **THEN** the editor's cursor stays where the user is typing
