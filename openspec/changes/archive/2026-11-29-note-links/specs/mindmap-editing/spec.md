## ADDED Requirements

### Requirement: Link autocomplete in the node editor
While editing a node's text, typing `[[` SHALL show a list of vault notes filtered by what follows;
choosing one SHALL insert `[[Note]]` (with the link text Obsidian would generate) and keep editing.

#### Scenario: Insert a link
- **WHEN** the user types `[[pack` in the node editor and picks `Packing list`
- **THEN** the editor text contains `[[Packing list]]` and the caret is after it
