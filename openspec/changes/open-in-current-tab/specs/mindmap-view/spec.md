## ADDED Requirements

### Requirement: Show the note as a mindmap in its own tab
The plugin SHALL provide the command *Show current note as mindmap in this tab* (id prefixed with
`mindmap-studio`). It SHALL replace the active Markdown tab with the mindmap view of that note, in the
same tab, whatever the *Open in* setting is and even when a map of the note is open elsewhere. The
command MUST NOT be offered when the active view is not a Markdown note.

#### Scenario: From a note
- **WHEN** `Plan.md` is the active tab and the user runs the command
- **THEN** that tab shows the mindmap of `Plan.md`, and no other tab or split opens

#### Scenario: A map of the note is already open
- **WHEN** a map of `Plan.md` is open in another pane and the user runs the command on the `Plan.md` tab
- **THEN** the `Plan.md` tab still turns into its map

#### Scenario: Not on a note
- **WHEN** the active view is a mindmap or another non-Markdown view
- **THEN** the command is not offered
