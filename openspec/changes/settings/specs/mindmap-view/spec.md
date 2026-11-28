## MODIFIED Requirements

### Requirement: 開啟心智圖

外掛 SHALL 提供指令「Open current note as mind map」（指令 id 帶 `mindmap-studio` 前綴），依設定的開啟位置（右側分割、新分頁或取代目前分頁）開啟心智圖 view，顯示目前作用中的 Markdown 筆記；該筆記已有心智圖 view 時 SHALL 切換過去而不另開。目前沒有開啟 Markdown 筆記時，指令 MUST NOT 可用。

介面上的文字（指令、圖示提示、分頁標題、通知）SHALL 為英文。

外掛 SHALL 只在桌機版載入（`isDesktopOnly: true`）。外掛 id、view type 與指令 id MUST NOT 與 obsidian-enhancing-mindmap、obsidian-mindmap-nextgen 衝突。

#### Scenario: 從筆記開啟

- **WHEN** 使用者在一篇 Markdown 筆記上執行「Open current note as mind map」
- **THEN** 開啟一個心智圖 view，以該筆記的節點樹繪圖，根節點顯示筆記檔名

#### Scenario: 同一篇已經開著心智圖

- **WHEN** 使用者對一篇已經開著心智圖的筆記再次執行指令
- **THEN** 切換到既有的心智圖 view，不另外開新的

#### Scenario: 沒有開啟筆記

- **WHEN** 目前作用中的不是 Markdown 筆記
- **THEN** 指令面板不列出該指令（或執行時不做任何事）

#### Scenario: 開在新分頁

- **WHEN** 開啟位置設為「新分頁」
- **THEN** 心智圖在新分頁開啟，而不是分割窗格
