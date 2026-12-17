## ADDED Requirements

### Requirement: Open in the current tab
The command *Open current note as mindmap in this tab* SHALL replace the active note's tab with its
mindmap, whatever the "Open in" setting is, even when the same map is already open in another tab. Going
Back SHALL return to the note.

#### Scenario: Setting says split
- **WHEN** "Open in" is split and the user runs the command on `Plan.md`
- **THEN** the same tab shows the map of `Plan.md` and no new pane or tab opens

#### Scenario: Back to the note
- **WHEN** the user then goes Back
- **THEN** the tab shows `Plan.md` in the editor
