## ADDED Requirements

### Requirement: 讀寫左右固定清單

系統 SHALL 能從筆記原文讀出 frontmatter 的 `mindmap-left`、`mindmap-right` 清單，並以最小改動寫回：只替換、新增或移除這兩個欄位所在的行，其餘行逐字不變。寫入的值 SHALL 為行內清單、每個元素以雙引號字串表示。

#### Scenario: 沒有 frontmatter

- **WHEN** 筆記沒有 frontmatter，要把 Video 固定在右側
- **THEN** 檔首新增 `---`、`mindmap-right: ["Video"]`、`---` 三行，其餘內容不變

#### Scenario: 特殊字元

- **WHEN** 節點文字含 `:` 或 `"`
- **THEN** 寫入的值仍是合法的 YAML，讀回時得到原本的文字
