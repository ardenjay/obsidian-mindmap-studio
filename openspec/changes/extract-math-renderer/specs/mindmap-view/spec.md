# Spec Delta

## ADDED Requirements

### Requirement: Text is measured in its own font
Every width the map measures (node labels and their runs, edge labels, callouts) SHALL be measured in the font that text is drawn in, whatever was measured before it.

#### Scenario: A label after an edge label
- **WHEN** the map measures an edge label and then lays out the runs of a node label that has math or footnotes
- **THEN** the node's runs are measured in the node's font, and the text sits where it is drawn
