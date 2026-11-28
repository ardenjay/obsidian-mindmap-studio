# mindmap-editing Specification

## Purpose
TBD - created by archiving change add-mindmap-view. Update Purpose after archive.
## Requirements
### Requirement: 選取與改字

使用者 SHALL 能點選節點選取，並以方向鍵在節點間移動選取。雙擊節點或按 F2 SHALL 進入改字；Enter 確認並寫回筆記，Esc 取消且不寫入。改字只替換該節點行中標記（標題井號、清單符號、待辦框）之後的文字。根節點 MUST NOT 可改字（它代表檔名）。

#### Scenario: 改清單項目的文字

- **WHEN** 使用者把 `  - [x] 舊文字` 這個節點改成「新文字」
- **THEN** 該行變為 `  - [x] 新文字`，其餘行不變

#### Scenario: 取消改字

- **WHEN** 使用者改字後按 Esc
- **THEN** 筆記內容不變

### Requirement: 新增與刪除節點

選取節點時，Tab SHALL 新增一個子節點、Enter SHALL 新增一個緊接在後的兄弟節點，新節點建立後直接進入改字；改字時取消且新節點文字為空，SHALL 移除該新節點。Delete SHALL 刪除選取的節點及其整個子樹與歸屬內容。根節點 MUST NOT 可刪除，也沒有兄弟節點可新增。

標題的子節點預設新增為該標題下的清單項目（放在其既有清單項目之後、子標題之前）；根的子節點在筆記已有頂層標題時新增為同層標題，否則新增為頂層清單項目。

#### Scenario: 新增子節點

- **WHEN** 選取清單節點 `- a` 後按 Tab 並輸入「b」
- **THEN** 筆記在 a 的子樹最後插入縮排一層的 `- b`

#### Scenario: 刪除子樹

- **WHEN** 選取有子節點與說明段落的節點後按 Delete
- **THEN** 該節點、其所有子孫與歸屬內容的行都被移除，其他行不變

### Requirement: 移動、升級與降級

Alt+↑／Alt+↓ SHALL 把節點（連同子樹與歸屬內容）與前一個／後一個兄弟交換位置。Alt+→ SHALL 降級：清單節點成為前一個兄弟的最後一個子節點，標題節點層級加一（至多 H6）；Alt+← SHALL 升級：清單節點成為父節點的下一個兄弟，標題節點層級減一（至少 H1）。子樹的縮排或標題層級 SHALL 隨之調整。無法執行的移動（沒有對應的兄弟、已到 H1／H6）SHALL 不做任何事。

使用者 SHALL 能把節點拖放到另一個節點上，使其成為目標的最後一個子節點；目標是自己或自己的子孫、或會把標題放進清單項目底下時，SHALL 顯示不可放置且不做任何事。

#### Scenario: 交換兄弟

- **WHEN** 選取 `- b`（前一個兄弟為 `- a`）後按 Alt+↑
- **THEN** 筆記中 b 的整個區塊移到 a 之前

#### Scenario: 降級清單項目

- **WHEN** 選取 `- b`（前一個兄弟為 `- a`）後按 Alt+→
- **THEN** b 與其子樹縮排加一層，成為 a 的最後一個子節點

#### Scenario: 不允許把標題拖進清單

- **WHEN** 使用者把標題節點拖到清單節點上
- **THEN** 顯示不可放置，放開後筆記不變

### Requirement: 寫回筆記的安全性

每次編輯 SHALL 透過 Obsidian 的檔案 API 原子性寫回，且 SHALL 以寫入當下的最新內容重新找到目標節點（以節點路徑與文字比對）；找不到或文字不符時 MUST NOT 寫入，並 SHALL 顯示通知說明筆記已被變更。

#### Scenario: 編輯期間筆記被改

- **WHEN** 使用者在圖上改字的同時，該節點已在編輯器被刪除
- **THEN** 不寫入，並顯示筆記已變更的通知

### Requirement: 復原與重做

Ctrl+Z SHALL 復原 view 中最近一次編輯、Ctrl+Shift+Z SHALL 重做。復原時若筆記目前內容與該次編輯後的內容不同，MUST NOT 寫入，並 SHALL 清空復原記錄、顯示通知。

#### Scenario: 復原改字

- **WHEN** 使用者改字後按 Ctrl+Z
- **THEN** 筆記回到改字前的內容

#### Scenario: 中間被外部修改

- **WHEN** 使用者改字後，又在編輯器修改了筆記，再回到心智圖按 Ctrl+Z
- **THEN** 不寫入，顯示無法復原的通知

