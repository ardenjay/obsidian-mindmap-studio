# Spec Delta

## MODIFIED Requirements

### Requirement: Code-line notes are left out of the map
A list item whose text starts with a code-line reference and a colon SHALL be left out of the map with its subtree, the same way as a hidden node: not drawn, laid out, counted on fold dots, or reached with the arrow keys, and shown faded while *Show hidden nodes* is on. A code-line reference is `Line` or `Lines`, a space and a number, optionally followed by more numbers joined by `-`, `–`, `~`, `,`, `、`, `到` or `至`, and by one parenthetical; the colon is `:` or `：`. The note SHALL NOT be changed, and the right-click menu SHALL NOT offer *Hide from mindmap* or *Show in mindmap* for such an item.

#### Scenario: Line notes under a node
- **WHEN** a node has the children `設定：相機橫移 0.1 m`, `Line 4：焦距 500 像素` and `Line 5：量到的視差是 2`
- **THEN** the map shows only `設定：相機橫移 0.1 m` under that node

#### Scenario: Ranges and lists
- **WHEN** list items read `Line 5-8：…`, `Line 4、7：…`, `Lines 3, 9: …`, `Line 2 到 6：…` and `Line 3 (第一個 cell)：…`
- **THEN** none of them is drawn

#### Scenario: Not at the start
- **WHEN** a list item reads `See Line 4: below` or `Line 3 的 bias`
- **THEN** it is drawn as usual
