## ADDED Requirements

### Requirement: 拖到某一側會固定在該側

把節點拖到根的某一側成為第一層節點、或拖到某個第一層節點的前／後時，系統 SHALL 在同一次寫入中把該節點文字加入該側的 frontmatter 清單（並自另一側清單移除），並把其餘第一層節點目前所在的一側一併寫入，使它們不因重新平衡而換邊；frontmatter 不存在時 SHALL 建立。frontmatter 的其他內容 MUST 逐字保留。在心智圖中修改第一層節點文字時 SHALL 同步更新清單中的文字；刪除第一層節點時 SHALL 移除其清單項目；清單變空時 SHALL 移除該欄位。

#### Scenario: Video 拖到右邊後留在右邊

- **WHEN** 左側的 Video 被拖到右側第一層節點之間
- **THEN** frontmatter 出現 `mindmap-right: ["Video"]`，重新平衡後 Video 仍在右側

#### Scenario: 其他節點不跟著換邊

- **WHEN** 右側有 動作、作用，左側有 Video，使用者把 Video 拖到右側
- **THEN** 三者都在右側；frontmatter 為 `mindmap-right: ["動作", "Video", "作用"]`（依筆記順序）

#### Scenario: 保留其他欄位

- **WHEN** 筆記原本 frontmatter 有 `tags: [a]`
- **THEN** 固定後 `tags: [a]` 那一行不變
