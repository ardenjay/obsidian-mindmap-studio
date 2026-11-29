## 1. 準則修正

- [x] 1.1 先寫失敗測試：src 不得有 `.style.` 指定與 innerHTML
- [x] 1.2 改用 CSS 變數與 class，測試通過
- [x] 1.3 先寫失敗測試：`sidesAfterEdit` 對 drop（含 freeze）、第一層改名、刪除、非第一層操作的結果；`applyEdit` 結果不變
- [x] 1.4 實作；view 改為 vault.process ＋ processFrontMatter，復原在兩步後記錄；e2e 改以值比對 frontmatter

## 2. 上架檔案

- [x] 2.1 manifest（author、authorUrl）、versions.json、package.json 版本
- [x] 2.2 README.md（英文）、LICENSE（MIT, Jay Tu）
- [x] 2.3 .github/workflows/release.yml

## 3. 發佈（需使用者確認）

- [x] 3.1 建立公開 repo ardenjay/obsidian-mindmap-studio、推送 main 與 tag 0.2.0
- [x] 3.2 確認 Release 附件，交由使用者到 community.obsidian.md 送審
