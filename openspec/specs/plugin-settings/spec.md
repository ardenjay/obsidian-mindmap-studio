# plugin-settings Specification

## Purpose
Plugin-level settings and release info: name and description, the settings tab's options and defaults,
applying settings live, fit on open, files needed for release, and showing the running version.

## Requirements

### Requirement: 名稱與說明

外掛 SHALL 以「Mindmap Studio」為顯示名稱，說明 SHALL 為使用者選定的一句簡短英文（不超過 60 字元）：「Editable mindmaps from your notes' headings and lists.」外掛 id SHALL 為 `mindmap-studio`。

#### Scenario: 外掛清單

- **WHEN** 使用者在社群外掛清單看到本外掛
- **THEN** 名稱為 Mindmap Studio，說明為簡短英文

### Requirement: 設定項目與預設值

外掛 SHALL 提供設定頁，包含：展開方向（左右平衡／只往右，預設左右平衡）、開啟位置（右側分割／新分頁／取代目前分頁，預設右側分割）、開啟時自動縮放（預設開）、主題（商務深藍／跟隨 Obsidian 強調色／彩色分支，預設商務深藍）、字級（小／中／大，預設中）、節點間距（緊湊／標準／寬鬆，預設標準）。設定頁的文字 SHALL 為英文（Layout、Open in、Fit on open、Theme、Font size、Spacing）。設定 SHALL 儲存在外掛的資料檔，MUST NOT 寫入筆記。

#### Scenario: 預設值不改變外觀

- **WHEN** 外掛沒有任何已儲存的設定
- **THEN** 心智圖的版面、樣式與開啟位置與未提供設定前相同（另外開啟時自動縮放）

### Requirement: 設定即時套用

變更任一設定後，已開啟的心智圖 SHALL 立即依新設定重新排版與重畫。

#### Scenario: 改成只往右

- **WHEN** 使用者把展開方向改為「只往右」
- **THEN** 已開啟的心智圖所有第一層節點都移到右側，且之後的拖曳不會寫入 frontmatter 的左右固定

#### Scenario: 彩色分支

- **WHEN** 使用者把主題改為「彩色分支」
- **THEN** 每個第一層分支的卡片與連線使用不同顏色

### Requirement: 開啟時自動縮放

開啟時自動縮放為開時，心智圖開啟後 SHALL 縮放並置中，使整張圖都在視窗內；縮放 MUST NOT 大於 1 或小於 0.3。

#### Scenario: 圖比視窗大

- **WHEN** 整張圖的寬度大於視窗
- **THEN** 開啟後縮小到整張圖都看得到

### Requirement: 上架所需檔案

repo 根目錄 SHALL 有英文 README.md、MIT LICENSE（著作權人 Jay Tu）與 manifest.json；manifest SHALL 包含 author「Jay Tu」與 authorUrl。推送與 manifest 版本相同的 tag 時，釋出流程 SHALL 建置並建立 GitHub Release，附上 main.js、manifest.json 與 styles.css。外掛程式 MUST NOT 直接指定元素的 inline style，MUST NOT 使用 innerHTML。

#### Scenario: 釋出

- **WHEN** 推送 tag `0.2.0`
- **THEN** GitHub Release `0.2.0` 附有 main.js、manifest.json、styles.css

#### Scenario: 原始碼檢查

- **WHEN** 執行測試
- **THEN** `src/` 中沒有 `.style.` 指定與 innerHTML

### Requirement: Show the running version

The settings tab SHALL show, last, a `Version` line with the loaded plugin's manifest version and the
short git commit the bundle was built from, as `<version> (<commit>)`. A build from a working tree with
uncommitted changes SHALL append `-dirty` to the commit; a build without git SHALL show `unknown`.

#### Scenario: Release build

- **WHEN** the user opens the settings tab of a plugin installed from Release 0.3.0
- **THEN** the last line reads `Version` with `0.3.0 (<commit of tag 0.3.0>)`

#### Scenario: No git at build time

- **WHEN** the bundle was built where `git` is unavailable
- **THEN** the line reads `<version> (unknown)`
