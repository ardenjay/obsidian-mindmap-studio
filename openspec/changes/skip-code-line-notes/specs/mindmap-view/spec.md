# Spec Delta

## ADDED Requirements

### Requirement: Code-line notes are left out of the map
A list item whose text starts with `Line`, a space, a number and `:` or `：` (such as `Line 4：焦距 500 像素`) SHALL be left out of the map with its subtree, the same way as a hidden node: not drawn, laid out, counted on fold dots, or reached with the arrow keys, and shown faded while *Show hidden nodes* is on. The note SHALL NOT be changed, and the right-click menu SHALL NOT offer *Hide from mindmap* or *Show in mindmap* for such an item.

#### Scenario: Line notes under a node
- **WHEN** a node has the children `設定：相機橫移 0.1 m`, `Line 4：焦距 500 像素` and `Line 5：量到的視差是 2`
- **THEN** the map shows only `設定：相機橫移 0.1 m` under that node

#### Scenario: Not at the start
- **WHEN** a list item reads `See Line 4: below`
- **THEN** it is drawn as usual
