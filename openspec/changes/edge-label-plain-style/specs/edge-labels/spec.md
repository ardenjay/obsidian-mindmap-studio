## ADDED Requirements

### Requirement: Edge label appearance

A label SHALL look like text on a draw.io connector: no border and no rounded box, only a background in
the canvas colour just large enough to clear the text, so the line is hidden directly behind the text and
continues on both sides. The text SHALL use the normal text colour.

#### Scenario: Label has no border

- **WHEN** a line carries the label `Solution`
- **THEN** the text is drawn on the line with no outline around it, and the line is hidden only directly behind the text
