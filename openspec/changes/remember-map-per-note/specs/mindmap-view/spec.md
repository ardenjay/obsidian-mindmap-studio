# Spec Delta

## ADDED Requirements

### Requirement: Links reopen a map as it was left
Following a link from a map to a note whose map was shown earlier in the same Obsidian session SHALL open that map with the zoom, position and folds it last had. When the link names a heading, the heading SHALL still be revealed. Renaming the note SHALL keep this. The open command SHALL NOT use it.

#### Scenario: Following the same link again
- **WHEN** the user follows a link from the map of `A.md` to `B.md`, zooms and folds the map of `B.md`, goes Back to `A.md`, and follows the link again
- **THEN** the map of `B.md` shows the same zoom, position and folds as when the user left it

#### Scenario: Link to a heading
- **WHEN** the map of `B.md` was zoomed earlier and the user follows a link to `B#Design`
- **THEN** the map of `B.md` keeps that zoom and folds, and the `Design` node is revealed
