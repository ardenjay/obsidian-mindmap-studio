## 1. 名稱與說明

- [ ] 1.1 先寫失敗測試：manifest 名稱為 Mindmap Studio、id 仍為 mindmap-lab、說明提到左右平衡與拖曳
- [ ] 1.2 更新 manifest（name、version 0.2.0、description）

## 2. 設定的純函式（src/core/appearance.ts）

- [ ] 2.1 先寫失敗測試：預設設定、tiersFor（中＝現值、大小依倍率）、gapsFor、fitTransform（圖小不放大、圖大縮到放得下、下限 0.3、置中）
- [ ] 2.2 實作

## 3. 設定頁與套用

- [ ] 3.1 先在 e2e 加失敗情境：設定頁有六個選項；只往右 → 全部在右且拖曳不寫 frontmatter；彩色分支 → 第一層分支不同色；字級大 → 文字仍在卡片內；新分頁開啟；大圖開啟時自動縮小
- [ ] 3.2 實作 settings.ts（型別、預設、設定頁）、main.ts（載入儲存、開啟位置、通知 view）、view（依設定排版、主題與分支 class、自動縮放）、styles.css（三種主題、--mm-scale）
- [ ] 3.3 e2e 連跑確認穩定、單元測試與 build 通過

## 4. 上線

- [ ] 4.1 部署到 vault，請使用者確認
