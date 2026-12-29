# mindmap-view Specification

## Purpose
Open the current note as a mindmap view: the open command, drawing and visual style, pan, zoom and
fold, staying in sync with the note, left and right placement, and note links in nodes that can open
another mindmap.

## Requirements

### Requirement: 開啟心智圖

外掛 SHALL 提供指令「Open current note as mindmap」（指令 id 帶 `mindmap-studio` 前綴），依設定的開啟位置（右側分割、新分頁或取代目前分頁）開啟心智圖 view，顯示目前作用中的 Markdown 筆記；該筆記已有心智圖 view 時 SHALL 切換過去而不另開。目前沒有開啟 Markdown 筆記時，指令 MUST NOT 可用。

介面上的文字（指令、圖示提示、分頁標題、通知）SHALL 為英文。

外掛 SHALL 只在桌機版載入（`isDesktopOnly: true`）。外掛 id、view type 與指令 id MUST NOT 與 obsidian-enhancing-mindmap、obsidian-mindmap-nextgen 衝突。

#### Scenario: 從筆記開啟

- **WHEN** 使用者在一篇 Markdown 筆記上執行「Open current note as mindmap」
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

### Requirement: 繪製心智圖
The view SHALL draw nodes and lines as SVG with the root in the middle. First-level nodes SHALL be split in note order,
the first group right of the root and the rest left, where the heights of the two sides are closest. Subtrees SHALL grow
outwards, without overlaps, each centred on its parent, with the fold mark on the outer side. `[[target|alias]]` SHALL
show the alias, `[[target]]` the target, and tasks their state. The split MUST NOT be written to any file.

#### Scenario: 不重疊

- **WHEN** any tree has been laid out
- **THEN** no two node boxes overlap; children are right of their parent on the right side and left of it on the left side

#### Scenario: 左右平衡

- **WHEN** the root has four first-level nodes of equal height
- **THEN** the first two are on the right and the last two on the left

#### Scenario: 只有一個第一層節點

- **WHEN** the root has only one first-level node
- **THEN** it and all its descendants are on the right

#### Scenario: 連結文字

- **WHEN** a node's text contains `[[RAG 檢索增強|RAG]]`
- **THEN** the map shows "RAG"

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

### Requirement: 視覺樣式

心智圖 SHALL 依層級呈現商務風格：根節點為深藍底白字；第一層為淺灰藍圓角卡片、粗體；更深層為較淺的卡片、一般字重；節點卡片 MUST NOT 有框線。第一層連線 SHALL 為深藍、較粗，更深層連線 SHALL 為灰藍細線。深色主題 SHALL 使用對應的深色配色。選取、拖曳預覽與不可放置的標示 SHALL 以外框呈現，不改變卡片底色。節點文字量測所用的字級 SHALL 與實際顯示的字級一致。

#### Scenario: 層級樣式

- **WHEN** 開啟有多層節點的心智圖
- **THEN** 根節點為深藍底、第一層節點為粗體卡片、第一層連線比更深層的連線粗

#### Scenario: 深色主題

- **WHEN** Obsidian 使用深色主題
- **THEN** 卡片為深色底、文字為淺色

#### Scenario: 量測與顯示一致

- **WHEN** 心智圖排版完成
- **THEN** 每個節點的文字都在自己的卡片內，不超出、不重疊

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

### Requirement: 顯示文字去除行內記號

節點顯示文字 SHALL 去除 `**`、`__`、`*`、`_`（成對包住文字時）、`~~`、`==` 與行內程式碼的反引號；編輯時仍使用原文。

#### Scenario: 粗體

- **WHEN** 節點文字為 `**一手叉腰**，頭往另一邊倒`
- **THEN** 圖上顯示「一手叉腰，頭往另一邊倒」

### Requirement: Note links in nodes
A node whose text contains `[[Note]]`, `[[Note|alias]]` or `[[Note#Heading]]` SHALL draw the link part
in the theme's link colour and SHALL show a ↗ badge. A link whose target does not resolve to an
existing file SHALL be drawn in the unresolved-link style. The node's width SHALL include the badge.
The style SHALL stay current when the target is created, renamed or deleted elsewhere in the vault.

#### Scenario: Resolved link
- **WHEN** a node's text is `see [[Travel plan|plan]]` and `Travel plan.md` exists
- **THEN** the node shows "see plan" with "plan" in the link colour, and a ↗ badge

#### Scenario: Unresolved link
- **WHEN** a node's text is `[[Not written yet]]` and no such note exists
- **THEN** "Not written yet" is drawn in the unresolved-link style

#### Scenario: Target created elsewhere
- **WHEN** a map shows the unresolved link `[[Later]]` and `Later.md` is then created outside the map
- **THEN** the link is redrawn in the resolved link style without reopening the map

### Requirement: Follow a link in a node
Ctrl/Cmd+click on a linked node, or a click on its ↗ badge, SHALL open the link's target in the same tab, and
Obsidian's Back SHALL return to the previous mindmap. Ctrl/Cmd+Shift+click, or a middle-click on the badge,
SHALL open it in a new tab. A plain click SHALL still only select the node. A link to a heading in the note
already shown SHALL only select and centre that heading, keeping undo history and fold state.

#### Scenario: Open and go back
- **WHEN** `Packing list` is an ordinary note and the user Ctrl/Cmd+clicks a node `[[Packing list]]` in the mindmap of `Trip`
- **THEN** the same tab shows the text of `Packing list`, and Back shows the mindmap of `Trip` again

#### Scenario: Heading target
- **WHEN** the user follows `[[Trip#Day 2]]`
- **THEN** the editor shows `Trip` at `Day 2`, or if `Trip` is a map file, its mindmap opens with the `Day 2` node selected and centred, its ancestors expanded

#### Scenario: Heading in the same note
- **WHEN** the user has edited the map of `Trip`, folded a branch, and follows `[[#Day 2]]`
- **THEN** `Day 2` is selected and centred, the other folded branch stays folded, and Ctrl/Cmd+Z still undoes the edit

#### Scenario: Badge with Ctrl/Cmd
- **WHEN** the user Ctrl/Cmd+clicks the ↗ badge without Shift
- **THEN** the target opens in the same tab, as with a plain click on the badge

#### Scenario: Several links in one node
- **WHEN** a node contains two links and the user clicks its badge
- **THEN** a menu lists both targets and choosing one opens it

#### Scenario: Plain click does not navigate
- **WHEN** the user clicks a linked node without a modifier
- **THEN** the node is selected and the view stays on the same mindmap

#### Scenario: Hover preview
- **WHEN** the user hovers a linked node while holding Ctrl/Cmd
- **THEN** Obsidian's page preview of the target is shown (if the Page Preview core plugin is on)

### Requirement: The mindmap tab is a file view of its note

The mindmap view SHALL be a file view of the note it shows: while it is the active tab, Obsidian's
active file SHALL be that note, and the tab's "More options" menu SHALL offer Obsidian's file actions
for it. Renaming the note SHALL keep the map open and update its root text and tab title; renaming any other
file SHALL NOT change the map. Deleting the
note SHALL close the map. Opening another note from outside the map SHALL open it in Obsidian's
editor, not as a mindmap.

#### Scenario: Active file follows the map

- **WHEN** the user focuses the mindmap of `Plan.md`
- **THEN** Obsidian's active file is `Plan.md`, and the outline and backlinks panes show `Plan.md`

#### Scenario: Rename the note

- **WHEN** `Plan.md` is renamed to `Roadmap.md` while its mindmap is open
- **THEN** the map stays open, its root reads `Roadmap` and its tab reads `Mindmap: Roadmap`

#### Scenario: Delete the note

- **WHEN** `Plan.md` is deleted while its mindmap is open
- **THEN** the mindmap tab closes

#### Scenario: Open another note from the file explorer

- **WHEN** the mindmap tab is focused and the user clicks `Other.md` in the file explorer
- **THEN** `Other.md` opens in the Markdown editor, not as a mindmap

#### Scenario: Rename another note

- **WHEN** the mindmap of `Plan.md` is open and `Other.md` is renamed to `Else.md`
- **THEN** the map's root still reads `Plan` and nothing else in the map changes

### Requirement: Remember zoom, position and folds

A mindmap tab SHALL keep its zoom, position and folded nodes in its view state. Returning to a map with
Back or Forward, or reopening Obsidian with the map's tab open, SHALL show the map with the zoom,
position and folds it had when the user left it. Folds whose node can no longer be found in the note
SHALL be dropped. Opening a note as a mindmap through the open command SHALL still start centred, or
fitted when "Fit on open" is on. The saved state MUST NOT be written to the note.

#### Scenario: Back restores the map

- **WHEN** the user zooms in on the map of `A.md`, folds a node, follows a link to the map of `B.md`, and presses Back
- **THEN** the map of `A.md` shows the same zoom, position and folded node as before

#### Scenario: Restart restores the map

- **WHEN** Obsidian is closed with a zoomed and partly folded map open, and reopened
- **THEN** that map opens with the same zoom, position and folds

#### Scenario: Fold no longer matches

- **WHEN** a folded node was deleted from the note before the user returns to the map
- **THEN** the map shows without that fold and without error

### Requirement: Selecting a node shows it in the note's editor
When the user selects a node by clicking it or with the arrow keys, every editor that has the map's note open
SHALL scroll to the line the node starts on. In editing mode the cursor SHALL move to the start of that line; in
reading mode the view SHALL scroll to it. The root SHALL stand for the first line of the note. Focus SHALL stay
on the mindmap, and no editor SHALL be opened when none shows the note. When no tab of the note is shown, the first
one in another pane SHALL be brought to the front (loaded if deferred); one in the map's pane SHALL NOT. Selections
the map makes by itself (after edits, undo, redo, note changes, heading reveals) SHALL NOT move any editor.

#### Scenario: Clicking a node scrolls the open note
- **WHEN** the note is open in an editor beside the map and the user clicks the node for `- 設計` on line 12
- **THEN** that editor's cursor is at the start of line 12, the line is scrolled into view, and the mindmap keeps focus

#### Scenario: Arrow keys follow too
- **WHEN** the note is open beside the map and the user presses ArrowDown to select the next node
- **THEN** the editor moves to that node's line

#### Scenario: Selecting the root goes to the top
- **WHEN** the user clicks the root node
- **THEN** the editor moves to the first line of the note

#### Scenario: A note in a background tab is brought to the front
- **WHEN** the note is open only in a background tab of another pane, behind another note, possibly not loaded yet since Obsidian started, and the user clicks a node
- **THEN** that tab becomes the shown tab of its pane, its editor moves to the node's line, and the mindmap keeps focus

#### Scenario: A note in the map's own pane stays behind
- **WHEN** the note is open only as another tab in the same pane as the map, and the user clicks a node
- **THEN** the map stays the shown tab, and the note's editor, if loaded, moves to the node's line

### Requirement: The followed section is briefly boxed
When an editor in editing mode follows a selected node, the node's section (its line and its whole subtree, without
the blank lines that only separate it from what follows) SHALL be outlined with a box for about two seconds, then
fade out and disappear. Selecting another node SHALL replace the box. The root and reading mode SHALL NOT get a box.

#### Scenario: Clicking a node boxes its section
- **WHEN** the note is open beside the map and the user clicks `- 需求`, which has the child `- 訪談`
- **THEN** the lines `- 需求` and `  - 訪談` are outlined in the editor, and about two seconds later the outline fades away

#### Scenario: A new selection moves the box
- **WHEN** the user clicks another node while a box is still shown
- **THEN** only the new node's section is boxed

#### Scenario: Reading mode scrolls
- **WHEN** the note is open in reading mode and the user clicks a node
- **THEN** the reading view scrolls to the node's line

#### Scenario: Other notes and closed notes are left alone
- **WHEN** only other notes are open, or the note is not open anywhere, and the user clicks a node
- **THEN** no editor moves and no editor is opened

#### Scenario: Typing in the note is not interrupted
- **WHEN** the user types in the note's editor and the map reloads and keeps a node selected
- **THEN** the editor's cursor stays where the user is typing

### Requirement: Hide nodes from the map
Hidden nodes and their subtrees SHALL NOT be drawn, laid out, counted on fold dots, or reached with the arrow keys.
Right-clicking a node other than the root SHALL offer *Hide from mindmap*, which adds `%%mindmap: hide%%` to the end
of the node's line in one undoable edit and selects its parent.

#### Scenario: Hiding a section
- **WHEN** the user right-clicks 進度 and chooses *Hide from mindmap*
- **THEN** the line becomes `# 進度 %%mindmap: hide%%`, 進度 and its items disappear from the map, and the other first-level nodes rebalance

#### Scenario: Undo
- **WHEN** the user presses Ctrl+Z right after hiding
- **THEN** the comment is removed and the node is back

### Requirement: Show hidden nodes
Right-clicking a node or empty space SHALL offer *Show hidden nodes*, a toggle for that tab. While it is on, hidden
nodes SHALL be drawn faded with their subtrees, and right-clicking one SHALL offer *Show in mindmap*, which removes
the comment.

#### Scenario: Bringing a node back
- **WHEN** the user turns on *Show hidden nodes*, right-clicks the faded 進度 and chooses *Show in mindmap*
- **THEN** the comment is removed from its line and 進度 is drawn normally

### Requirement: Keyboard moves skip hidden nodes
While hidden nodes are not shown, Alt+↑ and Alt+↓ SHALL move the selected node past adjacent hidden siblings to the
other side of the nearest shown sibling, and Alt+→ SHALL make it the last child of the nearest shown sibling above
it. With no shown sibling in that direction the key SHALL do nothing. With *Show hidden nodes* on, hidden siblings
count like any other.

#### Scenario: Indent past a hidden sibling
- **WHEN** the list is `- a`, `- b %%mindmap: hide%%`, `- c` and the user selects `c` and presses Alt+→
- **THEN** `c` becomes the last child of `a` and stays visible; `b` is unchanged

#### Scenario: Move up past a hidden sibling
- **WHEN** the user selects `c` in the same list and presses Alt+↑
- **THEN** the order becomes `c`, `a`, `b`

### Requirement: The selection stays on shown nodes
When the map reloads and the selected node is now hidden, or under a hidden node, and hidden nodes are not shown,
the selection SHALL move to its nearest shown ancestor.

#### Scenario: Hidden from the editor
- **WHEN** 進度 is selected and the user adds `%%mindmap: hide%%` to its line in the editor
- **THEN** after the map reloads the root is selected, and Delete does not remove 進度

### Requirement: Inline math in node labels
Node labels SHALL draw inline math written as `$…$` (or `$$…$$` inline) with Obsidian's math renderer, in line with the surrounding text, in the node's text colour. The node SHALL be sized to fit the rendered math. Editing a node SHALL still show its raw text. When math cannot be rendered, the raw text SHALL be shown.

#### Scenario: Formula in a node
- **WHEN** a node's text is `座標為 ($U_{C1}$, $V_{C1}$)`
- **THEN** the node shows the text with `U_{C1}` and `V_{C1}` rendered as math, and the node is wide enough to hold them

#### Scenario: Dollar amounts stay text
- **WHEN** a node's text is `costs $5 and $6`
- **THEN** the node shows the text as written

#### Scenario: Math renderer not ready
- **WHEN** the map opens before Obsidian's math renderer has loaded
- **THEN** the node first shows the raw `$…$` text, and the map redraws with rendered math once the renderer has loaded

### Requirement: Footnote references in node labels
Node labels SHALL draw a footnote reference `[^label]` as a small superscript label. Hovering it SHALL show the text of the matching `[^label]: …` definition in the same note. A reference without a definition SHALL be drawn faded. Editing a node SHALL still show its raw text.

#### Scenario: Reference with a definition
- **WHEN** a node's text is `得到無因次[^1]的殘差 r` and the note has the line `[^1]: 無因次代表沒有單位，純數字`
- **THEN** the node shows `得到無因次¹的殘差 r` with a small superscript 1, and hovering the 1 shows `無因次代表沒有單位，純數字`

#### Scenario: Reference without a definition
- **WHEN** a node's text has `[^x]` and the note has no `[^x]:` line
- **THEN** the node shows a faded superscript x

### Requirement: Text is measured in its own font
Every width the map measures (node labels and their runs, edge labels, callouts) SHALL be measured in the font that text is drawn in, whatever was measured before it.

#### Scenario: A label after an edge label
- **WHEN** the map measures an edge label and then lays out the runs of a node label that has math or footnotes
- **THEN** the node's runs are measured in the node's font, and the text sits where it is drawn

### Requirement: Links reopen a map as it was left
Following a link from a map to a map file whose map was shown earlier in the same Obsidian session SHALL open that map with the zoom, position and folds it last had. When the link names a heading, the heading SHALL still be revealed. Renaming the note SHALL keep this. The open command SHALL NOT use it.

#### Scenario: Following the same link again
- **WHEN** `B.md` is a map file and the user follows a link from the map of `A.md` to it, zooms and folds the map of `B.md`, goes Back to `A.md`, and follows the link again
- **THEN** the map of `B.md` shows the same zoom, position and folds as when the user left it

#### Scenario: Link to a heading
- **WHEN** the map of the map file `B.md` was zoomed earlier and the user follows a link to `B#Design`
- **THEN** the map of `B.md` keeps that zoom and folds, and the `Design` node is revealed

### Requirement: Code-line notes are left out of the map
A list item whose text starts with a code-line reference and a colon SHALL be left out of the map with its subtree like a hidden node, and shown faded while *Show hidden nodes* is on. A code-line reference is `Line` or `Lines`, a space and a number, optionally followed by more numbers joined by `-`, `–`, `~`, `,`, `、`, `到` or `至`, and by one parenthetical; the colon is `:` or `：`. The note SHALL NOT change, and its menu SHALL NOT offer *Hide*/*Show in mindmap*.

#### Scenario: Line notes under a node
- **WHEN** a node has the children `設定：相機橫移 0.1 m`, `Line 4：焦距 500 像素` and `Line 5：量到的視差是 2`
- **THEN** the map shows only `設定：相機橫移 0.1 m` under that node

#### Scenario: Ranges and lists
- **WHEN** list items read `Line 5-8：…`, `Line 4、7：…`, `Lines 3, 9: …`, `Line 2 到 6：…` and `Line 3 (第一個 cell)：…`
- **THEN** none of them is drawn

#### Scenario: Not at the start
- **WHEN** a list item reads `See Line 4: below` or `Line 3 的 bias`
- **THEN** it is drawn as usual

### Requirement: Show a node in the editor
The node menu SHALL offer *Show in editor* on every node. It SHALL show the map's note at that node's
line with the cursor there and the editor focused: in a tab of the note in another pane when there is
one, otherwise in the pane beside the map that node notes open in. The map SHALL stay visible.

#### Scenario: Note not open
- **WHEN** the map of `Plan.md` is open, `Plan.md` is not open in an editor, and the user chooses Show in editor on the node on line 3
- **THEN** `Plan.md` opens beside the map with the cursor on line 3 and the editor focused

#### Scenario: Note open in another pane
- **WHEN** `Plan.md` is open in another pane behind another tab
- **THEN** that tab comes forward with the cursor on the node's line, and no new pane opens

#### Scenario: Note open only in the map's own pane
- **WHEN** `Plan.md` is open only in a tab of the map's pane
- **THEN** the note opens beside the map, and the map stays shown

### Requirement: Show the note as a mindmap in its own tab
The plugin SHALL provide the command *Show current note as mindmap in this tab* (id prefixed with
`mindmap-studio`). It SHALL replace the most recently used tab of the main area, when it shows a Markdown
note, with the mindmap view of that note, in the same tab, whatever the *Open in* setting is, even when
a map of the note is open elsewhere and even when a sidebar view has focus. The command MUST NOT be
offered when that tab is not a Markdown note.

#### Scenario: From a note
- **WHEN** `Plan.md` is the active tab and the user runs the command
- **THEN** that tab shows the mindmap of `Plan.md`, and no other tab or split opens

#### Scenario: A map of the note is already open
- **WHEN** a map of `Plan.md` is open in another pane and the user runs the command on the `Plan.md` tab
- **THEN** the `Plan.md` tab still turns into its map

#### Scenario: Focus in a sidebar
- **WHEN** `Plan.md` is the last tab used in the main area and a sidebar view has focus
- **THEN** the command is offered and turns the `Plan.md` tab into its map

#### Scenario: Not on a note
- **WHEN** the last tab used in the main area is a mindmap or another non-Markdown view
- **THEN** the command is not offered

### Requirement: What a followed link opens
A followed link whose target is a map file SHALL open its mindmap. Any other Markdown note SHALL open in
Obsidian's Markdown editor, whatever kind of map the link is on. A target that does not exist SHALL be created
the way Obsidian creates notes from unresolved links, then opened in the editor. Any other file SHALL open in
Obsidian's normal viewer.

#### Scenario: Ordinary note
- **WHEN** `B.md` is not a map file and the user follows `[[B]]` on a map
- **THEN** the text of `B.md` is shown, also if its mindmap was shown earlier

#### Scenario: Map file
- **WHEN** `B.md` is a map file and the user follows `[[B]]` on a map
- **THEN** the mindmap of `B.md` is shown

#### Scenario: Unresolved link
- **WHEN** no `New.md` exists and the user follows `[[New]]`
- **THEN** `New.md` is created and shown in the editor

### Requirement: First-level nodes go clockwise
First-level nodes SHALL follow their order in the note clockwise round the root, starting at the top right: those on
the right from top to bottom, then those on the left from bottom to top. This SHALL also hold when sides are pinned.
Nodes below the first level SHALL go from top to bottom on both sides.

#### Scenario: Four branches
- **WHEN** the note has the first-level nodes A, B, C and D of equal height
- **THEN** A is at the top right, B at the bottom right, C at the bottom left and D at the top left

#### Scenario: Children on the left
- **WHEN** C is on the left and has the children c1 and c2
- **THEN** c1 is above c2

#### Scenario: Pinned sides
- **WHEN** A and C are pinned left and B right
- **THEN** C is above A on the left

### Requirement: Web addresses in nodes
A web address in a node's text SHALL be drawn and followed like a note link: underlined, with the ↗ badge, opened in
the browser by the badge or Ctrl/Cmd + click, and listed in the menu of a node with several links. It SHALL be found as
`[label](https://…)`, shown as its label, and as `<https://…>` or a bare address, shown as the address. Only `http` and
`https` SHALL count, and not inside code, formulas or wikilinks. A bare address SHALL not end in `.,;:!?` or an
unmatched `)`.

#### Scenario: Markdown link
- **WHEN** a node's text is `Docs: [guide](https://example.com/guide)`
- **THEN** the node shows "Docs: guide" with "guide" underlined and the ↗ badge, and clicking the badge opens `https://example.com/guide` in the browser

#### Scenario: Bare address in a sentence
- **WHEN** a node's text is `See https://example.com/a_b_c.`
- **THEN** the node shows the address with its underscores, without the full stop, as a link

#### Scenario: A note link and a web address
- **WHEN** a node holds `[[Plan]]` and `https://example.com`
- **THEN** clicking ↗ shows a menu with both

#### Scenario: Not a web link
- **WHEN** a node's text is `` `curl https://example.com` `` or `[x](Note.md)`
- **THEN** it has no badge and nothing is underlined

### Requirement: Expand and collapse everything
A mindmap tab's header SHALL have the buttons *Expand all* and *Collapse all*, also offered as commands while the tab
last used in the main area shows a mindmap. *Expand all* SHALL unfold every node. *Collapse all* SHALL fold every node
but the root that has a child the map shows. A selected node folded away SHALL pass the selection to its first-level
node. The folds SHALL be remembered like hand-made ones; the note SHALL NOT change.

#### Scenario: Collapse all
- **WHEN** a map has the first-level nodes A and B, each with children and grandchildren, and the user clicks *Collapse all* in the tab's header
- **THEN** only the root, A and B are shown, and A and B show they are folded

#### Scenario: Expand all
- **WHEN** the user then runs the command *Expand all*
- **THEN** every node is shown

#### Scenario: The selected node is folded away
- **WHEN** a grandchild of A is selected and the user runs *Collapse all*
- **THEN** A is selected

#### Scenario: Not a mindmap
- **WHEN** the tab last used in the main area shows a note as text
- **THEN** neither command is offered

### Requirement: Tag colours
A node whose text holds an Obsidian tag SHALL be drawn with a border, a light fill and the tag text in that tag's
colour; the first coloured tag counts. Each tag SHALL have a colour without setup, the same in every map. A colour set
in the settings SHALL win, and a nested tag SHALL take its parent's set colour unless it has one. The settings SHALL
be able to switch tag colours off. Tags in code, formulas, links and comments SHALL not count.

#### Scenario: Same tag, same colour
- **WHEN** two nodes in different branches hold `#idea`
- **THEN** both have the same border and fill colour, and nodes without tags keep the theme's look

#### Scenario: Colour from the settings
- **WHEN** the settings give `#topic` red and a node holds `#topic/sub`
- **THEN** the node is red

#### Scenario: Choose a colour on the map
- **WHEN** the user right-clicks a node holding `#idea`, chooses **Colour of #idea…** and picks green
- **THEN** every `#idea` node in every open map turns green, and **Use its own colour** brings the first colour back

#### Scenario: Not a tag
- **WHEN** a node's text is `issue #12` or `` `#x` ``
- **THEN** it is not coloured
