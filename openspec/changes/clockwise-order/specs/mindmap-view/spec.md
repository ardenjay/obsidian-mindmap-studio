## ADDED Requirements

### Requirement: First-level nodes go clockwise
First-level nodes SHALL follow their order in the note clockwise round the root, starting at the top right: those on
the right from top to bottom, then those on the left from bottom to top. This SHALL also hold when sides are pinned.
Nodes below the first level SHALL go from top to bottom on both sides.

#### Scenario: Four branches
- **WHEN** the note has the first-level nodes A, B, C and D of equal height
- **THEN** A is at the top right, B at the bottom right, C at the bottom left and D at the top left

#### Scenario: Children on the left
- **WHEN** C is on the left and has the children c1 and c2
- **THEN** c1 is above c2

#### Scenario: Pinned sides
- **WHEN** A and C are pinned left and B right
- **THEN** C is above A on the left

## MODIFIED Requirements

### Requirement: 繪製心智圖
The view SHALL draw nodes and lines as SVG with the root in the middle. First-level nodes SHALL be split in note order,
the first group right of the root and the rest left, where the heights of the two sides are closest. Subtrees SHALL grow
outwards, without overlaps, each centred on its parent, with the fold mark on the outer side. `[[target|alias]]` SHALL
show the alias, `[[target]]` the target, and tasks their state. The split MUST NOT be written to any file.

#### Scenario: 不重疊

- **WHEN** any tree has been laid out
- **THEN** no two node boxes overlap; children are right of their parent on the right side and left of it on the left side

#### Scenario: 左右平衡

- **WHEN** the root has four first-level nodes of equal height
- **THEN** the first two are on the right and the last two on the left

#### Scenario: 只有一個第一層節點

- **WHEN** the root has only one first-level node
- **THEN** it and all its descendants are on the right

#### Scenario: 連結文字

- **WHEN** a node's text contains `[[RAG 檢索增強|RAG]]`
- **THEN** the map shows "RAG"
