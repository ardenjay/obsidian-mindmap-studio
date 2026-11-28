# mindmap-view Specification

## Purpose
TBD - created by archiving change add-mindmap-view. Update Purpose after archive.
## Requirements
### Requirement: 開啟心智圖

外掛 SHALL 提供指令「以心智圖開啟目前筆記」（指令 id 帶 `mindmap-lab` 前綴），在分割窗格開啟心智圖 view，顯示目前作用中的 Markdown 筆記；該筆記已有心智圖 view 時 SHALL 切換過去而不另開。目前沒有開啟 Markdown 筆記時，指令 MUST NOT 可用。

外掛 SHALL 只在桌機版載入（`isDesktopOnly: true`）。外掛 id、view type 與指令 id MUST NOT 與 obsidian-enhancing-mindmap、obsidian-mindmap-nextgen 衝突。

#### Scenario: 從筆記開啟

- **WHEN** 使用者在一篇 Markdown 筆記上執行「以心智圖開啟目前筆記」
- **THEN** 開啟一個心智圖 view，以該筆記的節點樹繪圖，根節點顯示筆記檔名

#### Scenario: 同一篇已經開著心智圖

- **WHEN** 使用者對一篇已經開著心智圖的筆記再次執行指令
- **THEN** 切換到既有的心智圖 view，不另外開新的

#### Scenario: 沒有開啟筆記

- **WHEN** 目前作用中的不是 Markdown 筆記
- **THEN** 指令面板不列出該指令（或執行時不做任何事）

### Requirement: 繪製心智圖

view SHALL 以 SVG 繪製節點與連線：根在左，子節點向右展開；兄弟節點垂直排列且互不重疊；每個子樹相對其父節點垂直置中。節點顯示純文字；`[[目標|別名]]` SHALL 顯示別名，`[[目標]]` 顯示目標。待辦節點 SHALL 顯示其完成狀態。

#### Scenario: 不重疊

- **WHEN** 任一棵樹完成版面配置
- **THEN** 任兩個節點的外框不相交，且每個子節點都在父節點右側

#### Scenario: 連結文字

- **WHEN** 節點文字含 `[[RAG 檢索增強|RAG]]`
- **THEN** 圖上顯示「RAG」

### Requirement: 平移、縮放與收合

使用者 SHALL 能以拖曳背景平移、以滾輪縮放（以游標位置為中心）。有子節點的節點 SHALL 能收合與展開；收合時隱藏其整個子樹並顯示收合標記。收合狀態只存在於 view 中，MUST NOT 寫入筆記。

#### Scenario: 收合子樹

- **WHEN** 使用者收合有子節點的節點
- **THEN** 其子孫節點不再顯示，該節點顯示收合標記
- **AND** 筆記內容不變

### Requirement: 與筆記內容同步

view 顯示的筆記被修改（無論來自編輯器、外部同步或本外掛的寫入）時，view SHALL 重新剖析並重繪。收合狀態與選取 SHALL 盡量保留：以節點路徑與文字對應到新樹中的節點，對不到的捨棄。筆記被刪除或改名時，view SHALL 關閉或跟著改名。

#### Scenario: 在編輯器新增一行

- **WHEN** 心智圖開著，使用者在編輯器中於某清單加入新項目
- **THEN** 心智圖出現對應的新節點，原本的收合狀態保留

