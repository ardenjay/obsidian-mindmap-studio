## ADDED Requirements

### Requirement: 上架所需檔案

repo 根目錄 SHALL 有英文 README.md、MIT LICENSE（著作權人 Jay Tu）與 manifest.json；manifest SHALL 包含 author「Jay Tu」與 authorUrl。推送與 manifest 版本相同的 tag 時，釋出流程 SHALL 建置並建立 GitHub Release，附上 main.js、manifest.json 與 styles.css。外掛程式 MUST NOT 直接指定元素的 inline style，MUST NOT 使用 innerHTML。

#### Scenario: 釋出

- **WHEN** 推送 tag `0.2.0`
- **THEN** GitHub Release `0.2.0` 附有 main.js、manifest.json、styles.css

#### Scenario: 原始碼檢查

- **WHEN** 執行測試
- **THEN** `src/` 中沒有 `.style.` 指定與 innerHTML
