# Spec Delta

## ADDED Requirements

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
A node with a note SHALL show a 📝 icon instead of the link. Clicking the icon SHALL open the note in the drawer.
When the link does not resolve, the icon SHALL be drawn faded and clicking it SHALL create the note at the link's
path first.

#### Scenario: Opening from the icon
- **WHEN** the user clicks the 📝 on 視覺量測怎麼變成殘差
- **THEN** the drawer opens beside the map showing that note rendered

### Requirement: Note drawer
The drawer SHALL show the note's name, its rendered content, and buttons to edit, open the note in a tab, and
close. Edit mode SHALL show the note's Markdown in a text box and save it shortly after typing stops and when
leaving edit mode or closing. Keys typed in the drawer SHALL NOT act on the map, and Esc SHALL close it. A change to
the note from elsewhere SHALL update the rendered view.

#### Scenario: Writing in the drawer
- **WHEN** the user clicks Edit, types a paragraph and clicks Done
- **THEN** the note file contains the paragraph and the drawer shows it rendered

#### Scenario: Delete key in the drawer
- **WHEN** the user presses Delete or Tab while typing in the drawer
- **THEN** the text box handles the key and no node is deleted or added

### Requirement: Add and unlink notes from the map
Right-clicking a node other than the root SHALL offer *Add note* when it has no note: it SHALL create an empty note
named after the node in Obsidian's default folder for new notes (adding a number if the name is taken), append the
link to the node's line in one undoable edit, and open the drawer in edit mode. A node with a note SHALL offer *Open
note* and *Unlink note*; unlinking SHALL remove the link from the line and keep the file.

#### Scenario: Adding a note
- **WHEN** the user right-clicks 視覺量測怎麼變成殘差 and chooses *Add note*
- **THEN** `視覺量測怎麼變成殘差.md` is created, the line ends with a 📝 link to it, the node shows the icon, and the drawer opens ready to type

#### Scenario: Name taken
- **WHEN** a note with that name already exists in the folder
- **THEN** the new note is named `視覺量測怎麼變成殘差 1.md`
