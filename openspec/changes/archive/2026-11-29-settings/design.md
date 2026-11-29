## Context

字級、間距、配色目前寫死在 `TIERS`、`H_GAP`／`V_GAP` 與 CSS 變數；版面固定左右平衡；開啟固定在右側分割。

## Goals / Non-Goals

**Goals:** 名稱與說明反映現有功能；兩組設定；改了立即生效；預設值等於目前的行為（升級後外觀不變）。
**Non-Goals:** 顯示與收合、拖曳相關設定（使用者未選）；自訂任意顏色。

## Decisions

**1. 預設值＝現狀**：左右平衡、右側分割、自動縮放開、商務深藍、字級中、間距標準。唯一新行為「自動縮放」預設開：之前使用者反映過圖比視窗大時兩端被切掉。
**2. 數值計算放在純函式 `appearance.ts`**：`tiersFor(fontSize)` 依倍率（小 0.88／中 1／大 1.15）縮放字級、留白與高度；`gapsFor(spacing)`（緊湊 0.75／標準 1／寬鬆 1.35）；`fitTransform(bbox, viewSize)` 算出讓整張圖放進視窗的縮放（上限 1、下限 0.3）與平移。可單元測試；量字寬與 CSS 字級仍需一致，因此字級以 CSS 變數 `--mm-scale` 傳給樣式表。
**3. 主題以 class 切換**：`.mindmap-lab.mm-theme-business|accent|colorful`。彩色分支：view 為每個第一層分支標 `mm-branch-0…5`（依分支序號循環），CSS 依分支給卡片與連線顏色。
**4. 只往右**：版面不分左右（所有第一層在右）；不讀 frontmatter 固定、拖曳不帶 side／freeze，因此不會寫 frontmatter。
**5. 即時套用**：設定變更時儲存並呼叫所有開啟中的 `MindmapView.refreshSettings()`，重新排版重畫（並重新自動縮放）。
**7. id 改為 `mindmap-studio`**：manifest id、view type `mindmap-studio-view`、指令 `mindmap-studio:open-current-note`、CSS 前綴 `mindmap-studio`、部署到 `.obsidian/plugins/mindmap-studio/`。舊資料夾 `mindmap-lab` 不自動刪，待使用者在 Obsidian 啟用新版後再移除，避免兩者同時載入或中途沒有外掛可用。

**6. 開啟位置**：split → `getLeaf("split","vertical")`；tab → `getLeaf("tab")`；current → `getLeaf(false)`（取代目前分頁）。同一篇已有 view 時仍切過去（不變）。

## Risks / Trade-offs

- [自動縮放對很大的圖縮得太小] → 下限 0.3；之後可用滾輪放大。
- [彩色分支在深色主題] → 調色盤選中等亮度、白字，深淺主題都清楚。

## Migration Plan

無資料遷移；沒有 data.json 時用預設值。

## Open Questions

（無）
