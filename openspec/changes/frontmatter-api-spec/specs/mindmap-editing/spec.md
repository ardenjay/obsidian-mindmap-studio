## MODIFIED Requirements

### Requirement: 拖到某一側會固定在該側

把節點拖到根的某一側成為第一層節點、或拖到某個第一層節點的前／後時，系統 SHALL 把該節點文字加入該側的 frontmatter 清單（並自另一側清單移除），並把其餘第一層節點目前所在的一側一併寫入，使它們不因重新平衡而換邊；frontmatter 不存在時 SHALL 建立。寫入 SHALL 分兩步：先以 Obsidian 的 Vault API 寫入內容，再以 Obsidian 的 frontmatter API 設定或移除 `mindmap-left`／`mindmap-right`；兩步完成後才記入復原，復原 SHALL 一次還原內容與 frontmatter。frontmatter 其他欄位的值 MUST 不變（格式可能由 Obsidian 正規化）。在心智圖中修改第一層節點文字時 SHALL 同步更新清單中的文字；刪除第一層節點時 SHALL 移除其清單項目；清單變空時 SHALL 移除該欄位。

#### Scenario: Video 拖到右邊後留在右邊

- **WHEN** 左側的 Video 被拖到右側第一層節點之間
- **THEN** frontmatter 的 `mindmap-right` 包含 Video，重新平衡後 Video 仍在右側

#### Scenario: 其他節點不跟著換邊

- **WHEN** 右側有 動作、作用，左側有 Video，使用者把 Video 拖到右側
- **THEN** 三者都在右側；frontmatter 的 `mindmap-right` 依筆記順序為 動作、Video、作用

#### Scenario: 保留其他欄位的值

- **WHEN** 筆記原本 frontmatter 有 `tags: x`
- **THEN** 固定後 `tags` 的值仍為 x

#### Scenario: 一次復原

- **WHEN** 拖曳換邊後按 Ctrl+Z
- **THEN** 內容與 frontmatter 都回到拖曳前
