## ADDED Requirements

### Requirement: Edge label appearance

A label SHALL look like text on a draw.io connector: no border, no rounded box and no background colour.
The line SHALL be cut out only directly behind the text and continue on both sides, so whatever is behind
the map shows through around the letters. The text SHALL use the normal text colour.

#### Scenario: Label has no border

- **WHEN** a line carries the label `Solution`
- **THEN** the text is drawn on the line with no outline and no coloured patch around it, and the line is hidden only directly behind the text
