# markdown-tree Specification

## Purpose
Parse a note's Markdown (headings and list items) into the mindmap's node tree, keep unedited content
byte-for-byte when writing back, follow the note's existing style for new content, and read and write the
frontmatter list of nodes pinned to the left or right.

## Requirements

### Requirement: 標題與清單項目成為節點

系統 SHALL 把筆記中的 ATX 標題（`#`～`######`）與清單項目（`-`、`*`、`+`、數字加 `.` 或 `)`，含待辦框 `[ ]`／`[x]`）剖析為節點。樹根 SHALL 是代表該筆記的虛擬節點，以檔名（不含副檔名）為文字，且 MUST NOT 寫入檔案。

標題 SHALL 依層級成樹；跳級時（例如 H1 下直接出現 H3）SHALL 接在最近的較高層標題下。標題底下的清單項目 SHALL 是該標題的子節點；巢狀清單 SHALL 依縮排成樹。

圍欄程式碼區塊與 frontmatter 內的行 MUST NOT 被當成節點。

#### Scenario: 標題與清單混合

- **WHEN** 筆記內容為 `# A`、`- a1`、`  - a1x`、`## B`、`- b1`
- **THEN** 根之下有節點 A；A 的子節點依序為 a1 與 B；a1 的子節點為 a1x；B 的子節點為 b1

#### Scenario: 跳級標題

- **WHEN** 筆記內容為 `# A`、`### C`
- **THEN** C 是 A 的子節點

#### Scenario: 程式碼區塊不產生節點

- **WHEN** 筆記含程式碼區塊，區塊內有 `# include` 與 `- item`
- **THEN** 這兩行都不是節點

#### Scenario: 節點文字

- **WHEN** 清單項目為 `- [ ] 讀 [[RAG|檢索]] 筆記`
- **THEN** 節點文字為「讀 [[RAG|檢索]] 筆記」，並記錄該項目帶有未完成的待辦框

### Requirement: 非節點內容的歸屬

不是節點的內容（段落、程式碼區塊、表格、引用、空行）SHALL 歸屬於它之前最近的節點；frontmatter 與第一個節點之前的內容 SHALL 歸屬於根。每個節點 SHALL 記錄自己在原文中的行範圍：節點行、歸屬內容、以及整個子樹。

#### Scenario: 段落跟著節點

- **WHEN** 筆記為 `- a`、`  說明文字`、`- b`
- **THEN** 「說明文字」那一行屬於節點 a 的範圍，不屬於 b

#### Scenario: frontmatter 屬於根

- **WHEN** 筆記以 frontmatter 開頭
- **THEN** frontmatter 的行屬於根的範圍，不產生節點

### Requirement: 未編輯的內容逐字保留

對任一筆記，剖析後不做任何編輯再寫回，結果 MUST 與原文逐字相同（含換行字元、尾端空白、最後一行有無換行）。任何編輯操作後，受影響範圍以外的每一行 MUST 與原文相同。

#### Scenario: 空操作往返

- **WHEN** 對任一筆記套用空操作
- **THEN** 輸出與原文完全相同

#### Scenario: 編輯不波及其他行

- **WHEN** 修改某節點的文字
- **THEN** 新舊兩份文字只有該節點那一行不同

### Requirement: 新增內容沿用既有寫法

新增的清單項目 SHALL 沿用兄弟節點的清單符號、縮排單位與待辦框有無；沒有兄弟節點時 SHALL 參考父節點所在清單；都推不出時 SHALL 使用 `-` 與一個 tab 縮排。

#### Scenario: 沿用星號與兩格縮排

- **WHEN** 既有清單用 `*` 且子層縮排兩格，使用者在其中新增子節點
- **THEN** 新行以兩格縮排加 `* ` 開頭

#### Scenario: 待辦清單

- **WHEN** 兄弟節點都是 `- [ ]` 待辦項目，使用者新增兄弟節點
- **THEN** 新行為 `- [ ] ` 加上節點文字

### Requirement: 讀寫左右固定清單

系統 SHALL 能從筆記原文讀出 frontmatter 的 `mindmap-left`、`mindmap-right` 清單，並以最小改動寫回：只替換、新增或移除這兩個欄位所在的行，其餘行逐字不變。寫入的值 SHALL 為行內清單、每個元素以雙引號字串表示。

#### Scenario: 沒有 frontmatter

- **WHEN** 筆記沒有 frontmatter，要把 Video 固定在右側
- **THEN** 檔首新增 `---`、`mindmap-right: ["Video"]`、`---` 三行，其餘內容不變

#### Scenario: 特殊字元

- **WHEN** 節點文字含 `:` 或 `"`
- **THEN** 寫入的值仍是合法的 YAML，讀回時得到原本的文字

### Requirement: Hide comment
A heading or list line ending with the comment `%%mindmap: hide%%` SHALL produce a hidden node. The comment SHALL
NOT be part of the node's text, and it MAY come before or after an edge-label comment.

#### Scenario: Hidden heading
- **WHEN** the note has `# 進度 %%mindmap: hide%%`
- **THEN** the node's text is `進度` and it is hidden

#### Scenario: With an edge label
- **WHEN** a line is `- a %%edge: why%% %%mindmap: hide%%`
- **THEN** the node's text is `a`, its edge label is `why`, and it is hidden
