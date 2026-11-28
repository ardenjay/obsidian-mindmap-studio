## 1. 核心：前／後放置（src/core/edit.ts）

- [x] 1.1 先寫失敗測試：清單插在目標前／後（同層、跨分支、改縮排）、標題插在前／後（改層級、子標題位移、H1–H6 邊界）
- [x] 1.2 實作 `drop` 的 `position`（預設 inside）與插入點計算
- [x] 1.3 先寫失敗測試：`canDrop`／`dropCheck` 依位置判斷（自己與子孫、種類不同、根沒有前後、層級超出）
- [x] 1.4 實作位置相關的可放置判斷
- [x] 1.5 性質測試加入 before／after 放置，確認範圍外的行不變

## 2. 落點判定（src/core/dropzone.ts）

- [x] 2.1 先寫失敗測試：游標在外框上 30%／中 40%／下 30% 對應 before／inside／after；根節點只有 inside
- [x] 2.2 實作 `dropZone`

- [x] 2.3 先寫失敗測試：`hitTest(外框, 游標)` 以原版面判定目標與區段，游標不在任何節點上回 null
- [x] 2.4 實作 `hitTest`

## 3. 預覽（src/core/preview.ts）

- [x] 3.1 先寫失敗測試：`previewDrop(原文, 操作)` 回傳放下後的樹與被拖節點在新樹中的位置；不可放置回 null；預覽的樹與實際寫回後重新剖析的樹相同
- [x] 3.2 實作 `previewDrop`

## 4. 畫面（src/view/MindmapView.ts、styles.css）

- [x] 4.1 先在 e2e 加失敗情境：拖到兄弟上緣時放開前出現預覽節點且位置在目標之前、筆記未變；放開後結果與預覽一致；拖到別分支下緣；清單拖到標題上緣顯示不可放置且無預覽；拖回空白處取消
- [x] 4.2 拖曳中以 hitTest 判定落點，落點改變時以 previewDrop 重畫（預覽色虛線框）；不可放置畫回原圖並標紅色虛線；放開時帶 position 送出；Esc 取消
- [x] 4.3 e2e 全過（連跑多次確認穩定）、單元測試與 build 通過

## 5. 上線

- [ ] 5.1 部署到 vault，請使用者在 Obsidian 確認
