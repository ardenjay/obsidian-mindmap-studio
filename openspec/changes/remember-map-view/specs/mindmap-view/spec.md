## ADDED Requirements

### Requirement: Remember zoom, position and folds

A mindmap tab SHALL keep its zoom, position and folded nodes in its view state. Returning to a map with
Back or Forward, or reopening Obsidian with the map's tab open, SHALL show the map with the zoom,
position and folds it had when the user left it. Folds whose node can no longer be found in the note
SHALL be dropped. Opening a note as a mindmap through the open command SHALL still start centred, or
fitted when "Fit on open" is on. The saved state MUST NOT be written to the note.

#### Scenario: Back restores the map

- **WHEN** the user zooms in on the map of `A.md`, folds a node, follows a link to the map of `B.md`, and presses Back
- **THEN** the map of `A.md` shows the same zoom, position and folded node as before

#### Scenario: Restart restores the map

- **WHEN** Obsidian is closed with a zoomed and partly folded map open, and reopened
- **THEN** that map opens with the same zoom, position and folds

#### Scenario: Fold no longer matches

- **WHEN** a folded node was deleted from the note before the user returns to the map
- **THEN** the map shows without that fold and without error
