## Why

balanced-layout 以「筆記順序＋自動平衡」決定左右，不另存。使用者實際使用時發現：把左邊的 Video 拖到右邊，重新平衡後它又被分回左邊——「自動分，但使用者還是可以任意拖」需要記住手動指定的邊。使用者選擇記在筆記的 frontmatter。另外節點顯示了 `**粗體**` 的星號，需一併修正。

## What Changes

- **手動固定左右**：第一層節點被拖到某一側時，在 frontmatter 的 `mindmap-left`／`mindmap-right`（清單，元素為節點文字）記錄；被記錄的節點固定在該側，其餘節點仍自動平衡。
- 拖到另一側會把它從原側清單移到新側清單；在心智圖裡改第一層節點的文字會同步更新清單；刪除節點會移除對應項目。沒有 frontmatter 時自動建立。
- frontmatter 的其他欄位逐字保留；讀取同時支援 `[a, b]` 與 Obsidian 屬性面板寫出的區塊清單（`- a`）格式。
- 節點顯示文字去掉行內 Markdown 記號：`**粗**`、`__粗__`、`*斜*`、`_斜_`、`~~刪~~`、`==標==`、`` `碼` ``。

## Capabilities

### Modified Capabilities

- `mindmap-view`：「繪製心智圖」加上「frontmatter 指定的節點固定在該側」；顯示文字去掉行內記號。
- `mindmap-editing`：「左半邊的拖放」改為拖到某一側會記錄於 frontmatter。

## Impact

- 新增 `src/core/sides.ts`（frontmatter 讀寫 `mindmap-left`／`mindmap-right`）。
- `layout()` 接受「固定側」；平衡只分配未固定的節點。
- `applyEdit`：drop 帶 `side` 時更新清單；第一層改字、刪除同步清單。
- `displayText` 去除行內記號。view 讀取固定側、拖到根的某側時帶 `side`。
- 會在筆記開頭新增或修改 frontmatter（僅這兩個欄位），屬使用者同意的行為。
