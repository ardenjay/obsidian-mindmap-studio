## MODIFIED Requirements

### Requirement: Link autocomplete in the node editor
While editing a node's text, typing `[[` SHALL show a list of vault notes filtered by what follows;
choosing one SHALL insert `[[Note]]` (with the link text Obsidian would generate) and keep editing.
Obsidian's file hotkeys MUST NOT act on the note while a node is being edited (F2 does nothing there).

#### Scenario: Insert a link
- **WHEN** the user types `[[pack` in the node editor and picks `Packing list`
- **THEN** the editor text contains `[[Packing list]]` and the caret is after it

#### Scenario: F2 while editing
- **WHEN** the node editor is open and the user presses F2
- **THEN** the node editor stays open and the note is not renamed
