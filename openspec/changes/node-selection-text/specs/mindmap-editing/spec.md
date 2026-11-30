## ADDED Requirements

### Requirement: Selecting a node selects its Markdown

When a node is selected on the map, the page's text selection SHALL contain that node's Markdown
exactly as written in the note: its own line and every line of its subtree. Selecting the root SHALL
select the whole note. The text selection SHALL stay inside the mindmap tab, SHALL NOT be visible on
the map, and SHALL be cleared when no node is selected. While the node editor or label editor is open,
its own input selection SHALL take precedence.

#### Scenario: Select a list item with children

- **WHEN** the note has `- 應用\n  - 光流\n- 視覺\n` and the user clicks `應用`
- **THEN** the page's text selection is `- 應用\n  - 光流`

#### Scenario: Clear the selection

- **WHEN** a node is selected and the user clicks empty space on the map
- **THEN** the page has no text selection
