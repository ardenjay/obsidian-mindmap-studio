# Spec Delta

## ADDED Requirements

### Requirement: Note edits are all-or-nothing
When the map cannot write the link change to the mindmap note (for example the note changed in the meantime),
*Delete note* SHALL NOT trash the note file, and *Add note* SHALL remove the note file it just created and SHALL NOT
open it.

#### Scenario: Delete refused
- **WHEN** the node's text changed in the editor after the menu opened and the user chooses *Delete note*
- **THEN** the map reports that the edit was not saved, the 📝 link stays, and the note file is not trashed

#### Scenario: Add refused
- **WHEN** the node's text changed in the editor after the menu opened and the user chooses *Add note*
- **THEN** the map reports that the edit was not saved, no new note file remains, and no pane opens

### Requirement: The icon follows its note
The 📝 icon SHALL be redrawn when its note starts or stops resolving because of changes made elsewhere in the vault.

#### Scenario: Note deleted in the file explorer
- **WHEN** the user deletes a node's note from the file explorer while the map is open
- **THEN** the node's 📝 icon is drawn faded
