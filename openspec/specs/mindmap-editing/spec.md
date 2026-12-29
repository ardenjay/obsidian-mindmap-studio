# mindmap-editing Specification

## Purpose
Edit nodes directly on the map: select, rename, add, delete, move, promote and demote, drag to reorder
or pin a side, undo and redo, and link autocomplete in the node editor; every edit is written back to the
note safely.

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
Alt+↑ and Alt+↓ SHALL swap a node, with its subtree and content, with the previous or next sibling; on the left of the
first level, see *Up and down follow the map on the left*. Alt+→ SHALL indent and Alt+← outdent it: a list item becomes
the previous sibling's last child or its parent's next sibling, a heading changes one level within H1–H6. A node dropped
on another SHALL become its last child. What is not possible SHALL change nothing.

#### Scenario: 交換兄弟

- **WHEN** `- b`, whose previous sibling is `- a`, is selected on the right or below the first level, and the user presses Alt+↑
- **THEN** the whole block of b moves before a in the note

#### Scenario: 降級清單項目

- **WHEN** `- b`, whose previous sibling is `- a`, is selected and the user presses Alt+→
- **THEN** b and its subtree are indented one level and become a's last child

#### Scenario: 不允許把標題拖進清單

- **WHEN** the user drags a heading node onto a list node
- **THEN** it is shown as not allowed, and releasing leaves the note unchanged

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

### Requirement: 拖放到兩個節點之間排序

拖曳節點時，系統 SHALL 依游標在目標節點外框中的垂直位置決定放置方式：上緣區段插在目標之前、下緣區段插在目標之後、中間區段成為目標的最後一個子節點。根節點 SHALL 只接受成為子節點。

插在目標之前或之後時，被拖的節點（連同子樹與歸屬內容）SHALL 成為目標的兄弟：清單項目 SHALL 改用目標的縮排，標題 SHALL 改用目標的層級且子標題同步調整。只允許清單對清單、標題對標題；目標是自己或自己的子孫、種類不同、或標題層級會超出 H1–H6 時 SHALL 顯示不可放置，放開後筆記不變。

游標不在任何節點上時，系統 SHALL 以游標左側最近的節點作為父節點、以游標高度決定插入該父節點的哪兩個子節點之間（超過最後一個子節點則成為最後一個子節點）；左側一定距離內沒有節點時視為沒有落點。

拖曳中、尚未放開時，系統 SHALL 以預覽方式畫出放下後的結果：被拖的節點本身（不含子節點）以淡色、橙色框出現在將放置的位置，原本的位置 SHALL 顯示橙色小標記，其他節點同步讓出位置；此時 MUST NOT 寫入筆記。落點不可放置時 SHALL 不顯示預覽並將目標標示為不可放置。拖到空白處或取消拖曳時 SHALL 回到原本的畫面。落點判定 SHALL 以拖曳開始時的版面為準，不因預覽造成的位移而改變。

寫回 SHALL 只搬動被拖的那段並調整其縮排或標題層級，其餘行不變。

#### Scenario: 插到前一個兄弟之前

- **WHEN** 清單為 `- a`、`- b`、`- c`，使用者把 c 拖到 a 的上緣
- **THEN** 筆記變為 `- c`、`- a`、`- b`

#### Scenario: 插到別的分支中間

- **WHEN** 筆記為 `- a`、`  - a1`、`  - a2`、`- b`，使用者把 b 拖到 a1 的下緣
- **THEN** 筆記變為 `- a`、`  - a1`、`  - b`、`  - a2`

#### Scenario: 標題插到另一個標題之後並改層級

- **WHEN** 筆記為 `# A`、`## A1`、`# B`、`### B1`，使用者把 A1 拖到 B 的下緣
- **THEN** A1 成為與 B 同層的 `# A1`，放在 B 的整個章節之後

#### Scenario: 清單不能插到標題旁邊

- **WHEN** 使用者把清單項目拖到某個標題的上緣
- **THEN** 顯示不可放置，放開後筆記不變

#### Scenario: 放開前先預覽

- **WHEN** 使用者把 c 拖到 a 的上緣但還沒放開
- **THEN** 畫面上 c 以預覽色出現在 a 的前面，a 與 b 往下讓出位置
- **AND** 筆記內容尚未改變

#### Scenario: 游標在空白處也能插入

- **WHEN** 使用者把節點拖到「Hardware」右側、其子節點 Sensors 左方的空白處，高度在 SW 之上
- **THEN** 預覽顯示該節點將成為「Hardware」的子節點、排在 SW 之前

#### Scenario: 預覽樣式

- **WHEN** 拖曳一個有子節點的節點到可放置處
- **THEN** 目標位置只顯示該節點本身（淡色、橙色框），原位置顯示橙色小標記

#### Scenario: 拖到不可放置處

- **WHEN** 使用者拖曳中經過不可放置的目標
- **THEN** 不顯示預覽，目標以紅色虛線標示

#### Scenario: 拖到中間仍是成為子節點

- **WHEN** 使用者把節點拖到目標的中間區段
- **THEN** 結果與既有行為相同：成為目標的最後一個子節點

### Requirement: 左半邊的拖放
Drops SHALL work on both sides. In empty space the parent SHALL be the nearest node towards the root, and beside the root
only the first-level nodes on that side SHALL decide the place. Among first-level nodes on the left, whose order in the
note goes upwards, dropping above a node SHALL put it after that node in the note and dropping below SHALL put it before.
The preview SHALL show the node where it will be.

#### Scenario: 左側空白處插入

- **WHEN** the user drags a node into the empty space left of a node on the left side, higher than its first child
- **THEN** the preview shows it as the first child of that node

#### Scenario: 拖到另一側

- **WHEN** the user drags a first-level node from the right between two first-level nodes on the left
- **THEN** it is between those two in the note and on the map

#### Scenario: Above the top left node
- **WHEN** the user drops a first-level node beside the root, above the top node on the left
- **THEN** it is the last first-level node in the note and at the top left of the map

#### Scenario: Below the bottom left node
- **WHEN** the user drops a first-level node on the lower edge of the bottom node on the left
- **THEN** it is before that node in the note and below it on the map

### Requirement: 拖到某一側會固定在該側

把節點拖到根的某一側成為第一層節點、或拖到某個第一層節點的前／後時，系統 SHALL 把該節點文字加入該側的 frontmatter 清單（並自另一側清單移除），並把其餘第一層節點目前所在的一側一併寫入，使它們不因重新平衡而換邊；frontmatter 不存在時 SHALL 建立。寫入 SHALL 分兩步：先以 Obsidian 的 Vault API 寫入內容，再以 Obsidian 的 frontmatter API 設定或移除 `mindmap-left`／`mindmap-right`；兩步完成後才記入復原，復原 SHALL 一次還原內容與 frontmatter。frontmatter 其他欄位的值 MUST 不變（格式可能由 Obsidian 正規化）。在心智圖中修改第一層節點文字時 SHALL 同步更新清單中的文字；刪除第一層節點時 SHALL 移除其清單項目；清單變空時 SHALL 移除該欄位。

#### Scenario: Video 拖到右邊後留在右邊

- **WHEN** 左側的 Video 被拖到右側第一層節點之間
- **THEN** frontmatter 的 `mindmap-right` 包含 Video，重新平衡後 Video 仍在右側

#### Scenario: 其他節點不跟著換邊

- **WHEN** 右側有 動作、作用，左側有 Video，使用者把 Video 拖到右側
- **THEN** 三者都在右側；frontmatter 的 `mindmap-right` 依筆記順序為 動作、Video、作用

#### Scenario: 保留其他欄位

- **WHEN** 筆記原本 frontmatter 有 `tags: x`
- **THEN** 固定後 `tags` 的值仍為 x

#### Scenario: 一次復原

- **WHEN** 拖曳換邊後按 Ctrl+Z
- **THEN** 內容與 frontmatter 都回到拖曳前

### Requirement: Link autocomplete in the node editor
While editing a node's text, typing `[[` SHALL show a list of vault notes filtered by what follows;
choosing one SHALL insert `[[Note]]` (with the link text Obsidian would generate) and keep editing.
Obsidian's file hotkeys MUST NOT act on the note while a node is being edited (F2 does nothing there).

#### Scenario: Insert a link
- **WHEN** the user types `[[pack` in the node editor and picks `Packing list`
- **THEN** the editor text contains `[[Packing list]]` and the caret is after it

#### Scenario: F2 while editing
- **WHEN** the node editor is open and the user presses F2
- **THEN** the node editor stays open and the note is not renamed

### Requirement: Selecting a node selects its Markdown

When a node is selected on the map, the page's text selection SHALL contain that node's Markdown
exactly as written in the note: its own line and every line of its subtree. Selecting the root SHALL
select the whole note. The text selection SHALL stay inside the mindmap tab, SHALL NOT be visible on
the map, and SHALL be cleared when no node is selected. While the node editor or label editor is open,
its own input selection SHALL take precedence.

#### Scenario: Select a list item with children

- **WHEN** the note has `- 應用\n  - 光流\n- 視覺\n` and the user clicks `應用`
- **THEN** the page's text selection is `- 應用\n  - 光流`

#### Scenario: Clear the selection

- **WHEN** a node is selected and the user clicks empty space on the map
- **THEN** the page has no text selection

### Requirement: The drop side follows the pointer across the root
While a node is dragged, the preview and the drop SHALL use the side of the root the pointer is on at the moment
of release, also when the target stays "inside the root" while the pointer moves from one half to the other,
and when the node is dropped below the last node on the right while other nodes are on the left.

#### Scenario: Dragging from the left to the right of the root
- **WHEN** the user drags the left first-level node 全貌 over the root and releases it below 進度 on the right
- **THEN** the preview shows 全貌 on the right, and after release 全貌 is on the right and listed in `mindmap-right`

#### Scenario: Back to the left
- **WHEN** the user drags a node to the root's right half and then back to its left half before releasing
- **THEN** the preview and the drop are on the left

#### Scenario: Past the last right node with others on the left
- **WHEN** Introduction is on the right, Index Phase, Query Phase and 評估 are pinned on the left, and the user releases Index Phase below Introduction on the right
- **THEN** the preview shows Index Phase on the right below Introduction, and after release `mindmap-right` lists Introduction and Index Phase

### Requirement: Up and down follow the map on the left
On a first-level node on the left, where the note's order goes upwards, ↑ SHALL select the next sibling and ↓ the previous
one, and Alt+↑ and Alt+↓ SHALL swap the node with them. ↓ on the last node on the right SHALL select the first one on the
left, and ↓ there SHALL go back. Alt+→ SHALL still use the sibling before it in the note.

#### Scenario: Selecting on the left
- **WHEN** C is at the bottom left with D above it, and the user selects C and presses ↑
- **THEN** D is selected

#### Scenario: Moving on the left
- **WHEN** the user selects C in the same map and presses Alt+↑
- **THEN** C is after D in the note and above it on the map

#### Scenario: From the right side to the left
- **WHEN** B is at the bottom right and C at the bottom left, and the user selects B and presses ↓
- **THEN** C is selected

### Requirement: Tag several nodes at once
Shift + click SHALL add a node to the picked set, or take it out, shown with a dashed outline; a plain click or `Esc`
SHALL empty it. Right-click on a picked node SHALL offer **Add tag…**, with the vault's tags suggested, writing the tag
at the end of each picked node's text before any mindmap comment, and **Remove tag** for each tag they hold. The root
SHALL not be picked. Each SHALL be one undo step. Other keys SHALL act on the selected node only.

#### Scenario: Add a tag to three nodes
- **WHEN** the user Shift + clicks three nodes in different branches, right-clicks one, chooses **Add tag…** and enters `idea`
- **THEN** each of the three lines ends with ` #idea`, they share one colour, and one undo removes all three tags

#### Scenario: Remove a tag
- **WHEN** two picked nodes hold `#idea` and the user chooses **Remove tag** → `#idea`
- **THEN** the tag and the space before it are gone from both lines

#### Scenario: Before a mindmap comment
- **WHEN** a picked node's line is `- Plan %%mindmap: side right%%` and `#idea` is added
- **THEN** the line becomes `- Plan #idea %%mindmap: side right%%`
