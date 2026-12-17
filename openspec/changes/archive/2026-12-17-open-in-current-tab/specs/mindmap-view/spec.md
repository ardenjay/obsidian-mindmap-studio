## ADDED Requirements

### Requirement: Show the note as a mindmap in its own tab
The plugin SHALL provide the command *Show current note as mindmap in this tab* (id prefixed with
`mindmap-studio`). It SHALL replace the most recently used tab of the main area, when it shows a Markdown
note, with the mindmap view of that note, in the same tab, whatever the *Open in* setting is, even when
a map of the note is open elsewhere and even when a sidebar view has focus. The command MUST NOT be
offered when that tab is not a Markdown note.

#### Scenario: From a note
- **WHEN** `Plan.md` is the active tab and the user runs the command
- **THEN** that tab shows the mindmap of `Plan.md`, and no other tab or split opens

#### Scenario: A map of the note is already open
- **WHEN** a map of `Plan.md` is open in another pane and the user runs the command on the `Plan.md` tab
- **THEN** the `Plan.md` tab still turns into its map

#### Scenario: Focus in a sidebar
- **WHEN** `Plan.md` is the last tab used in the main area and a sidebar view has focus
- **THEN** the command is offered and turns the `Plan.md` tab into its map

#### Scenario: Not on a note
- **WHEN** the last tab used in the main area is a mindmap or another non-Markdown view
- **THEN** the command is not offered
