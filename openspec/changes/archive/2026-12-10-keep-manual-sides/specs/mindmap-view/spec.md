## MODIFIED Requirements

### Requirement: 手動固定左右

First-level nodes listed in the frontmatter `mindmap-left` / `mindmap-right` (by node text, inline or block list; unmatched entries ignored) SHALL stay on that side. While any first-level node is pinned, the map SHALL NOT balance by height: an unpinned first-level node SHALL take the side of the nearest first-level node before it, or, with none before it, of the first pinned node after it. With neither field, the layout SHALL be the same as unpinned.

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
