## ADDED Requirements

### Requirement: Turn a note into a map file
The command *Turn current note into a map file* SHALL mark the active note as a map file by setting
`mindmap-studio: map` in its frontmatter, and SHALL show its map in the same tab. Every other line of the note
SHALL stay byte-for-byte the same, including text typed in the editor and not saved yet. It SHALL be offered
only for an ordinary note, in the editor or on its map.

#### Scenario: Note without properties
- **WHEN** `Plan.md` has no frontmatter and the user runs the command
- **THEN** the file starts with a frontmatter block holding only `mindmap-studio: map`, the rest is unchanged, and its map is shown

#### Scenario: Note with properties
- **WHEN** the note already has frontmatter
- **THEN** one line is added to it and the other properties keep their order and formatting

#### Scenario: Already a map file
- **WHEN** the active file is a map file
- **THEN** the command is not offered
