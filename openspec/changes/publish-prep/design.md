## Context

準則（docs.obsidian.md/Plugins/Releasing/Plugin+guidelines）：避免寫死的 inline style、改用 CSS class 與變數；frontmatter 優先用 `processFrontMatter`；背景編輯用 `Vault.process`。上架流程：公開 repo 根目錄有 README、LICENSE、manifest.json；Release 的 tag 等於 manifest 版本並附上檔案；到 community.obsidian.md 送審。

## Decisions

**1. inline style → CSS 變數與 class。** 輸入框位置用 `setCssProps({"--mm-input-x": …})`，CSS 以 `left: var(--mm-input-x)` 定位；拖曳中的節點加 `is-dragging`，CSS 設 `pointer-events: none`；字級倍率仍是 CSS 變數（以 `setCssProps` 設定）。加一條原始碼測試：`src/` 不得出現 `.style.` 指定與 `innerHTML`。
**2. frontmatter 改用 `processFrontMatter`。** core 拆出 `sidesAfterEdit(原文, 操作, 結果)`：算出編輯後兩側清單應有的值（或「不變」）。view：先 `vault.process` 寫內容（不含 frontmatter 變動），再視需要 `processFrontMatter` 設定或刪除 `mindmap-left`／`mindmap-right`；兩步都完成後讀檔，以（編輯前全文, 兩步後全文）記入復原。預覽仍用含 frontmatter 的 `applyEdit` 結果排版（只影響畫面）。
代價：Obsidian 會正規化 frontmatter 格式；原本「其他欄位逐字不變」的保證放寬為「其他欄位的值不變」。
**3. 釋出流程**：`.github/workflows/release.yml` 在推 `x.y.z` tag 時 `npm ci` → `npm test` → `npm run build` → 以 GitHub CLI 建立 Release 並附上三個檔案。版本號同時寫在 manifest、package.json、versions.json。
**4. README 以英文撰寫**（目錄頁會摘錄）：功能、用法、快捷鍵、設定、frontmatter 欄位說明（`mindmap-left`／`mindmap-right`）、隱私（不連網）、授權。

## Risks / Trade-offs

- [processFrontMatter 改寫格式] → 只在使用者拖曳換邊、改名或刪除第一層節點時發生；值不變。
- [兩步寫入之間檔案被改] → 第二步失敗時不影響第一步的內容；復原以實際檔案內容比對，不會誤覆蓋。
