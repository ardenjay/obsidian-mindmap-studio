## Why

準備上架 Obsidian 社群外掛目錄（community.obsidian.md）。對照官方準則，現況缺 README、LICENSE、公開 repo 與 Release，且有兩處不符建議：程式直接寫 inline style；frontmatter 以文字方式改寫（準則建議 `processFrontMatter`）。使用者要求全部修掉，授權 MIT、作者 Jay Tu、GitHub 帳號 ardenjay。

## What Changes

- 移除 inline style：改字輸入框的位置與大小改用 CSS 變數（`setCssProps`），拖曳中的節點改用 class；加原始碼檢查測試守住。
- frontmatter 的左右固定改用 Obsidian 的 `fileManager.processFrontMatter` 寫入（與內容修改分兩步；復原記錄在兩步都完成後才記）。Obsidian 會以自己的格式重寫 frontmatter（例如清單改成區塊格式），值不變。
- manifest：`author: Jay Tu`、`authorUrl: https://github.com/ardenjay`；新增 `versions.json`。
- 新增英文 `README.md`、`LICENSE`（MIT）、GitHub Actions 釋出流程（推 tag → build → 建立 Release 並附上 main.js、manifest.json、styles.css）。

## Capabilities

### Modified Capabilities

- `plugin-settings`：新增「上架所需檔案」需求。
- `mindmap-editing`：「拖到某一側會固定在該側」改為透過 Obsidian 的 frontmatter API 寫入（格式可能被正規化）。

## Impact

`src/view/MindmapView.ts`、`src/core/edit.ts`（拆出計算新固定清單的函式）、`styles.css`、`manifest.json`、新檔 `README.md`、`LICENSE`、`versions.json`、`.github/workflows/release.yml`、測試與 e2e。建立公開 repo 與推送需使用者另行確認。
