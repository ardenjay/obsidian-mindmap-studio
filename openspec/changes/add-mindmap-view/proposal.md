## Why

在 Obsidian 裡想用心智圖看一篇筆記的結構，並且直接在圖上整理（改字、加節點、搬移），但希望筆記本身仍然是一般 Markdown——這樣 obsidian-web、全文／語意搜尋、其他外掛都照樣讀得到。現有的兩個外掛各缺一半：mindmap-nextgen 只能看不能改；enhancing-mindmap 能改，但只認得自己的寫法（frontmatter `mindmap-plugin`），而且會改寫筆記格式。這次做一個自己的外掛：任何一篇用標題與清單寫的筆記都能開成心智圖，圖上的編輯以「最小改動」寫回原文。

## What Changes

- 新的 Obsidian 外掛（桌機版），id `mindmap-lab`，指令與 view 名稱不與已安裝的兩個心智圖外掛衝突。
- **Markdown ⇄ 樹**：把筆記的 `#` 標題與巢狀清單轉成節點樹；其餘內容（段落、程式碼、表格、frontmatter）原樣保留、跟著所屬節點走，不顯示成節點。沒改動時寫回的文字與原文逐字相同。
- **心智圖 view**：指令「以心智圖開啟目前筆記」在側邊開一個 view，以 SVG 畫出由左向右展開的樹；可平移、縮放、收合／展開節點。筆記在編輯器裡被改動時，圖跟著更新。
- **圖上編輯**：選取節點後可改字、新增子節點、新增兄弟節點、刪除（連同子樹）、上下移動、升級／降級，以及拖放搬移；每次編輯都寫回筆記，支援復原／重做。
- 開發流程：TypeScript + esbuild、vitest 做 TDD；核心邏輯寫成不依賴 obsidian 的純函式。

## Capabilities

### New Capabilities

- `markdown-tree`：Markdown 與節點樹之間的轉換規則——哪些行是節點、非節點內容如何保留、序列化如何做到「沒改的地方不變」。
- `mindmap-view`：在 Obsidian 裡開啟、繪製、平移縮放、收合，以及與筆記內容同步。
- `mindmap-editing`：圖上的編輯操作、快速鍵、寫回筆記、復原／重做。

### Modified Capabilities

（無，新專案）

## Impact

- 新 repo `/data/work/obsidian-mindmap`：`src/`（純函式核心 + obsidian 外殼）、`test/`、`manifest.json`、`styles.css`、esbuild 與 vitest 設定、部署腳本。
- 開發依賴：`obsidian`（型別）、`typescript`、`esbuild`、`vitest`；執行期不加第三方套件（自己畫 SVG）。
- 部署到 vault 的 `.obsidian/plugins/mindmap-lab/`；只在使用者明確操作時寫入筆記，寫入走 Obsidian 的檔案 API。
- 不支援手機版（`isDesktopOnly: true`），觸控操作留待之後的 change。
