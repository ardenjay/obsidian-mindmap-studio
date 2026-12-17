# map-files Specification

## Purpose

Maps kept in files of their own, apart from notes: how a map file is marked, how it opens, and the
commands that create one from a note or empty, or show its text.

## Requirements

### Requirement: Map file marker
A Markdown file whose frontmatter has `mindmap-studio: map` SHALL be a map file. Any other Markdown file
SHALL be treated as an ordinary note.

#### Scenario: Marked file
- **WHEN** a file's frontmatter has `mindmap-studio: map`
- **THEN** it is a map file

#### Scenario: Other value
- **WHEN** a file has no `mindmap-studio` key, or the key has another value
- **THEN** it is an ordinary note and opens as Markdown

### Requirement: Map files open as maps
Opening a map file SHALL show its map in the tab where the Markdown editor would have opened, without
adding an extra Back/Forward entry.

#### Scenario: Open from the file explorer
- **WHEN** the user clicks a map file in the file explorer
- **THEN** its map is shown in that tab

#### Scenario: Go back
- **WHEN** the user opens a map file from `A.md` in the same tab and goes Back once
- **THEN** `A.md` is shown

### Requirement: Open a map file as Markdown
The command *Open map file as Markdown* SHALL show the active map file in the Markdown editor in the same
tab. *Show in editor* on a map file SHALL also open the editor, not a second map.

#### Scenario: Switch to Markdown
- **WHEN** a map file's map is active and the user runs Open map file as Markdown
- **THEN** the tab shows the file in the Markdown editor

#### Scenario: Show in editor
- **WHEN** the user chooses Show in editor on a node of a map file
- **THEN** the file opens as Markdown beside the map with the cursor on that node's line

### Requirement: Create a map from a note
The command *Create mindmap from current note* SHALL create a map file in the note's folder holding the
note's headings and list items in the same tree with their trailing map data, the footnote definitions
they use and the pinned sides, without code-line notes, and SHALL open it in the current tab. It SHALL record the note as a link in
`mindmap-source`. Links to headings in the same note SHALL stay inside the copy; links to a block that is
not copied SHALL point to the source note. The source
note MUST NOT be changed, and an existing file MUST NOT be overwritten. The command SHALL be available
only for an ordinary note.

#### Scenario: Create from a note
- **WHEN** `VIO.md` has headings, lists and paragraphs and the user runs the command
- **THEN** `VIO mindmap.md` holds the headings and lists but not the paragraphs, its map is shown in the current tab, and `VIO.md` is byte-for-byte unchanged

#### Scenario: Independent afterwards
- **WHEN** the user adds an image to a node of `VIO mindmap.md`
- **THEN** `VIO.md` is unchanged

#### Scenario: Name taken
- **WHEN** `VIO mindmap.md` already exists
- **THEN** the new file is `VIO mindmap 1.md` and the existing file is unchanged

#### Scenario: Same-note links
- **WHEN** nodes in `VIO.md` hold `[[#Residual]]` and `[[#^para]]`, where `^para` marks a paragraph
- **THEN** the copy holds `[[#Residual]]` and `[[VIO#^para]]`

#### Scenario: Lists separated by a paragraph
- **WHEN** `- a`, a paragraph and an indented `  - b` follow each other, so both are first-level nodes
- **THEN** both are first-level nodes in the map file

#### Scenario: Note without headings or lists
- **WHEN** the note has only paragraphs
- **THEN** the map file has no nodes except its root, and nodes can be added to it

### Requirement: Create an empty map
The command *Create new mindmap* SHALL create an empty map file in Obsidian's default location for new
notes and open its map in the current tab.

#### Scenario: New map
- **WHEN** the user runs Create new mindmap
- **THEN** the current tab shows a map with only a root, and pressing Tab on the root adds a node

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
