## MODIFIED Requirements

### Requirement: 手動固定左右

First-level nodes listed in the note's frontmatter `mindmap-left` / `mindmap-right` (matched by node text) SHALL stay on that side. While at least one first-level node is pinned, the map SHALL NOT balance by height: an unpinned first-level node SHALL go on the side of the nearest first-level node before it in the note, or, when there is none, of the first pinned node after it. When neither field exists, the layout SHALL be the same as unpinned. Both inline and block lists SHALL be read; entries that match no node SHALL be ignored.

#### Scenario: 固定在右側

- **WHEN** the frontmatter has `mindmap-right: ["Video"]`, and automatic balancing would put Video on the left
- **THEN** Video is shown on the right

#### Scenario: 區塊清單寫法

- **WHEN** the frontmatter records `mindmap-left:` with the next line `  - 動作` as a block list
- **THEN** 動作 is pinned on the left

#### Scenario: A node added after pinning
- **WHEN** Introduction is pinned right, Query Phase and 評估 are pinned left, and the user adds 部署 after 評估
- **THEN** 部署 is on the left, and folding or unfolding any node does not move it

#### Scenario: A node renamed in the editor
- **WHEN** a pinned left node is renamed in the editor so that the frontmatter no longer names it, and the node before it is on the right
- **THEN** it is shown on the right, and folding or unfolding does not move it
