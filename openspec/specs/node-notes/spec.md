# node-notes Specification

## Purpose

A separate note per node for longer writing: how it is linked from the node's line, the 📝 icon on the map, the
pane beside the map it opens in, and adding and deleting it from the map.

## Requirements

### Requirement: Note link
A heading or list line whose node text is followed by a link with the text `📝` (`[[target|📝]]` or
`[📝](target)`) SHALL give the node that link as its note. The link SHALL NOT be part of the node's text, and MAY
come before or after edge, callout and hide comments. Renaming the node and editing its other comments SHALL keep
the link as written. The root SHALL NOT have a note.

#### Scenario: Heading with a note
- **WHEN** the note has `## 視覺量測怎麼變成殘差 [[視覺量測怎麼變成殘差|📝]]`
- **THEN** the node's text is `視覺量測怎麼變成殘差` and its note is `[[視覺量測怎麼變成殘差|📝]]`

#### Scenario: Ordinary links stay in the text
- **WHEN** a line is `- see [[Other]]`
- **THEN** the node's text is `see [[Other]]` and it has no note

### Requirement: Note icon
A node with a note SHALL show a 📝 icon instead of the link. Clicking the icon SHALL open the note beside the map.
When the link does not resolve, the icon SHALL be drawn faded and clicking it SHALL create the note at the link's
path first.

#### Scenario: Opening from the icon
- **WHEN** the user clicks the 📝 on 視覺量測怎麼變成殘差
- **THEN** the note opens in a pane to the right of the map

### Requirement: Note pane
Notes SHALL open in an Obsidian pane split off to the right of the map, active and focused so the user can type at
once. While that pane is open, opening another node's note SHALL reuse it; after the user closes it, the next note
SHALL open a new one.

#### Scenario: Typing straight away
- **WHEN** the user clicks a 📝 icon and types
- **THEN** the text goes into the note, without pressing any edit button

#### Scenario: Switching notes
- **WHEN** the pane shows one node's note and the user clicks another node's 📝
- **THEN** the same pane shows the other note and no new pane is added

### Requirement: Add notes from the map
Right-clicking a node other than the root that has no note SHALL offer *Add note*: it SHALL create an empty note
named after the node in Obsidian's default folder for new notes (adding a number if the name is taken), append the
link to the node's line in one undoable edit, and open the note in the pane.

#### Scenario: Adding a note
- **WHEN** the user right-clicks 視覺量測怎麼變成殘差 and chooses *Add note*
- **THEN** `視覺量測怎麼變成殘差.md` is created, the line ends with a 📝 link to it, the node shows the icon, and the note opens beside the map ready to type

#### Scenario: Name taken
- **WHEN** a note with that name already exists in the folder
- **THEN** the new note is named `視覺量測怎麼變成殘差 1.md`

### Requirement: Delete notes from the map
A node with a note SHALL offer *Open note* and *Delete note*. Deleting SHALL remove the link from the line in one
undoable edit and move the note file to the trash according to Obsidian's "Deleted files" setting.

#### Scenario: Deleting a note
- **WHEN** the user right-clicks a node with a note and chooses *Delete note*
- **THEN** the 📝 link is removed from its line, the icon disappears, and the note file is in the trash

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
