## Why

外掛目前叫「Mindmap (Lab)」，說明還停在第一版（只寫了「顯示成心智圖、圖上編輯」），沒有提到後來的左右平衡、拖曳排序與換邊；也沒有任何設定，版面、開啟位置、樣式都寫死。使用者要改名（選定 **Mindmap Studio**）、重寫說明，並提供「版面與開啟方式」與「樣式」兩組選項。

## What Changes

- 顯示名稱改為 **Mindmap Studio**、版本 0.2.0，說明依現有功能重寫。
- **外掛 id 改為 `mindmap-studio`**（使用者決定）：view type、指令 id、CSS class 前綴、部署資料夾一併改名。對 Obsidian 而言是新外掛：需在設定中重新啟用，舊的 `mindmap-lab` 資料夾於使用者啟用新版後移除。目前尚無設定、指令沒有自訂快捷鍵，改名成本最低。frontmatter 的 `mindmap-left`／`mindmap-right` 不受影響。
- 新增設定頁（Obsidian 設定 → 社群外掛 → Mindmap Studio）：
  - **版面與開啟方式**：展開方向（左右平衡／只往右）、開啟位置（右側分割／新分頁／取代目前分頁）、開啟時自動縮放到看得到整張圖（開關）。
  - **樣式**：主題（商務深藍／跟隨 Obsidian 強調色／彩色分支）、字級（小／中／大）、節點間距（緊湊／標準／寬鬆）。
- 設定存在外掛自己的 `data.json`；改設定後已開啟的心智圖立即重畫。
- 「只往右」時不讀也不寫 frontmatter 的左右固定（拖曳只調整順序）。

## Capabilities

### New Capabilities

- `plugin-settings`：設定項目、預設值、儲存與即時套用。

### Modified Capabilities

- `mindmap-view`：「開啟心智圖」的指令 id 前綴改為 `mindmap-studio`，開啟位置依設定。

## Impact

- `manifest.json`：name、version、description。
- 新增 `src/settings.ts`（設定型別、預設值、設定頁）與 `src/core/appearance.ts`（由設定算出字級、間距、縮放的純函式）。
- `src/main.ts`：載入／儲存設定、註冊設定頁、依「開啟位置」開 view。
- `src/view/MindmapView.ts`：依設定排版、加主題 class 與分支 class、開啟時自動縮放。
- `styles.css`：跟隨強調色與彩色分支兩組主題。
