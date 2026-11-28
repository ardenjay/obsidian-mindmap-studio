## ADDED Requirements

### Requirement: 手動固定左右

筆記 frontmatter 的 `mindmap-left`／`mindmap-right` 清單所列的第一層節點（以節點文字對應）SHALL 固定在對應側；其餘第一層節點 SHALL 依筆記順序自動平衡，平衡時計入固定節點的高度。兩個欄位都不存在時，版面 SHALL 與未固定時相同。讀取 SHALL 支援行內清單與區塊清單兩種寫法；對不到節點的項目 SHALL 忽略。

#### Scenario: 固定在右側

- **WHEN** frontmatter 有 `mindmap-right: ["Video"]`，而自動平衡原本會把 Video 放在左側
- **THEN** Video 顯示在右側，其餘節點自動平衡

#### Scenario: 區塊清單寫法

- **WHEN** frontmatter 以 `mindmap-left:` 加下一行 `  - 動作` 的區塊格式記錄
- **THEN** 動作固定在左側

### Requirement: 顯示文字去除行內記號

節點顯示文字 SHALL 去除 `**`、`__`、`*`、`_`（成對包住文字時）、`~~`、`==` 與行內程式碼的反引號；編輯時仍使用原文。

#### Scenario: 粗體

- **WHEN** 節點文字為 `**一手叉腰**，頭往另一邊倒`
- **THEN** 圖上顯示「一手叉腰，頭往另一邊倒」
