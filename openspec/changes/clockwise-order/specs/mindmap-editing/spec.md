## ADDED Requirements

### Requirement: Up and down follow the map on the left
On a first-level node on the left, where the note's order goes upwards, ↑ SHALL select the next sibling and ↓ the previous
one, and Alt+↑ and Alt+↓ SHALL swap the node with them. ↓ on the last node on the right SHALL select the first one on the
left, and ↓ there SHALL go back. Alt+→ SHALL still use the sibling before it in the note.

#### Scenario: Selecting on the left
- **WHEN** C is at the bottom left with D above it, and the user selects C and presses ↑
- **THEN** D is selected

#### Scenario: Moving on the left
- **WHEN** the user selects C in the same map and presses Alt+↑
- **THEN** C is after D in the note and above it on the map

#### Scenario: From the right side to the left
- **WHEN** B is at the bottom right and C at the bottom left, and the user selects B and presses ↓
- **THEN** C is selected

## MODIFIED Requirements

### Requirement: 移動、升級與降級
Alt+↑ and Alt+↓ SHALL swap a node, with its subtree and content, with the previous or next sibling; on the left of the
first level, see *Up and down follow the map on the left*. Alt+→ SHALL indent and Alt+← outdent it: a list item becomes
the previous sibling's last child or its parent's next sibling, a heading changes one level within H1–H6. A node dropped
on another SHALL become its last child. What is not possible SHALL change nothing.

#### Scenario: 交換兄弟

- **WHEN** `- b`, whose previous sibling is `- a`, is selected on the right or below the first level, and the user presses Alt+↑
- **THEN** the whole block of b moves before a in the note

#### Scenario: 降級清單項目

- **WHEN** `- b`, whose previous sibling is `- a`, is selected and the user presses Alt+→
- **THEN** b and its subtree are indented one level and become a's last child

#### Scenario: 不允許把標題拖進清單

- **WHEN** the user drags a heading node onto a list node
- **THEN** it is shown as not allowed, and releasing leaves the note unchanged

### Requirement: 左半邊的拖放
Drops SHALL work on both sides. In empty space the parent SHALL be the nearest node towards the root, and beside the root
only the first-level nodes on that side SHALL decide the place. Among first-level nodes on the left, whose order in the
note goes upwards, dropping above a node SHALL put it after that node in the note and dropping below SHALL put it before.
The preview SHALL show the node where it will be.

#### Scenario: 左側空白處插入

- **WHEN** the user drags a node into the empty space left of a node on the left side, higher than its first child
- **THEN** the preview shows it as the first child of that node

#### Scenario: 拖到另一側

- **WHEN** the user drags a first-level node from the right between two first-level nodes on the left
- **THEN** it is between those two in the note and on the map

#### Scenario: Above the top left node
- **WHEN** the user drops a first-level node beside the root, above the top node on the left
- **THEN** it is the last first-level node in the note and at the top left of the map

#### Scenario: Below the bottom left node
- **WHEN** the user drops a first-level node on the lower edge of the bottom node on the left
- **THEN** it is before that node in the note and below it on the map
