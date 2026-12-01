# Spec Delta

## ADDED Requirements

### Requirement: Footnote references in node labels
Node labels SHALL draw a footnote reference `[^label]` as a small superscript label. Hovering it SHALL show the text of the matching `[^label]: …` definition in the same note. A reference without a definition SHALL be drawn faded. Editing a node SHALL still show its raw text.

#### Scenario: Reference with a definition
- **WHEN** a node's text is `得到無因次[^1]的殘差 r` and the note has the line `[^1]: 無因次代表沒有單位，純數字`
- **THEN** the node shows `得到無因次¹的殘差 r` with a small superscript 1, and hovering the 1 shows `無因次代表沒有單位，純數字`

#### Scenario: Reference without a definition
- **WHEN** a node's text has `[^x]` and the note has no `[^x]:` line
- **THEN** the node shows a faded superscript x
