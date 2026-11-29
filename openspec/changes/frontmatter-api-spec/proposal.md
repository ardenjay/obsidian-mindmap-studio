## Why

publish-prep 已把左右固定清單改用 Obsidian 的 `processFrontMatter` 寫入（外掛準則），提案也列了要修改 `mindmap-editing`，但漏寫 spec delta：主規格仍寫「同一次寫入」「其他內容逐字保留」，與實作不符。

## What Changes

- 修正「拖到某一側會固定在該側」：內容與 frontmatter 分兩步寫入（Vault.process → processFrontMatter），復原在兩步後記錄、一次還原；frontmatter 其他欄位的值不變，但格式可能被 Obsidian 正規化。

## Capabilities

### Modified Capabilities

- `mindmap-editing`：「拖到某一側會固定在該側」。

## Impact

只改規格，程式與測試已在 publish-prep 完成（e2e 已驗證兩步寫入後 Ctrl+Z 一次還原）。
