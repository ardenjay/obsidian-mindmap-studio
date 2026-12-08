## MODIFIED Requirements

### Requirement: The mindmap tab is a file view of its note

The mindmap view SHALL be a file view of the note it shows: while it is the active tab, Obsidian's
active file SHALL be that note, and the tab's "More options" menu SHALL offer Obsidian's file actions
for it. Renaming the note SHALL keep the map open and update its root text and tab title; renaming any other
file SHALL NOT change the map. Deleting the
note SHALL close the map. Opening another note from outside the map SHALL open it in Obsidian's
editor, not as a mindmap.

#### Scenario: Active file follows the map

- **WHEN** the user focuses the mindmap of `Plan.md`
- **THEN** Obsidian's active file is `Plan.md`, and the outline and backlinks panes show `Plan.md`

#### Scenario: Rename the note

- **WHEN** `Plan.md` is renamed to `Roadmap.md` while its mindmap is open
- **THEN** the map stays open, its root reads `Roadmap` and its tab reads `Mindmap: Roadmap`

#### Scenario: Delete the note

- **WHEN** `Plan.md` is deleted while its mindmap is open
- **THEN** the mindmap tab closes

#### Scenario: Open another note from the file explorer

- **WHEN** the mindmap tab is focused and the user clicks `Other.md` in the file explorer
- **THEN** `Other.md` opens in the Markdown editor, not as a mindmap

#### Scenario: Rename another note

- **WHEN** the mindmap of `Plan.md` is open and `Other.md` is renamed to `Else.md`
- **THEN** the map's root still reads `Plan` and nothing else in the map changes
