## Context

目前樣式是 Obsidian 預設灰框卡片＋細灰線，沒有層級感。使用者從兩份以真實版面函式排出的樣張中選了 B。

## Goals / Non-Goals

**Goals:** 依層級區分的商務風格；淺色、深色主題都好看；量字寬與 CSS 字級一致（版面不跑位）。
**Non-Goals:** 樣式切換、自訂顏色、彩色分支（A 案）。

## Decisions

**1. 樣式集中在 CSS 變數。** `.mindmap-lab` 定義 `--mm-root-bg`、`--mm-d1-bg`、`--mm-deep-bg`、`--mm-text`、`--mm-edge-d1`、`--mm-edge` 等；`.theme-dark .mindmap-lab` 覆寫成深色版本。改顏色只改一處。
**2. 層級由 view 在畫圖時計算（根＝0、第一層＝1、其餘＝深層），以 class 標在節點與連線上。** 不放進 core 的 `MindNode`，因為那是純畫面資訊。
**3. 字級常數在 TS 與 CSS 各寫一次，並以 e2e 檢查節點文字的實際字級與量測用的字級一致**，避免版面依錯誤寬度排出重疊或過大空隙。
**4. 狀態標示只動外框**：選取（主題強調色 2px）、預覽（橙色 2px）、不可放置（紅色虛線）；卡片底色不變，層級仍看得出來。

## Risks / Trade-offs

- [使用者主題的字型與量測字型不同] → 量測取 view 實際套用的 `font-family`（沿用現有做法）。
- [第三方主題覆寫 `.theme-dark` 規則] → 變數都掛在 `.mindmap-lab` 底下，衝突機會低。

## Migration Plan

純樣式，部署後重新啟用外掛即可。

## Open Questions

（無）
