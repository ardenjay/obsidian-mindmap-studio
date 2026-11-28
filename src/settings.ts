/**
 * 設定頁（Obsidian 設定 → 社群外掛 → Mindmap Studio）。值與預設在 core/appearance。
 */
import { App, PluginSettingTab, Setting } from "obsidian";
import type { Settings } from "./core/appearance";

export interface SettingsHost {
  prefs: Settings;
  updateSettings(patch: Partial<Settings>): Promise<void>;
}

export class MindmapSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly host: SettingsHost & import("obsidian").Plugin) {
    super(app, host);
  }

  display(): void {
    const { containerEl } = this;
    const s = this.host.prefs;
    const set = (patch: Partial<Settings>) => void this.host.updateSettings(patch);
    containerEl.empty();

    new Setting(containerEl).setName("版面與開啟方式").setHeading();
    new Setting(containerEl).setName("展開方向")
      .setDesc("左右平衡：第一層節點自動分到兩邊，拖曳可指定左右（記在筆記 frontmatter）。只往右：全部往右展開，拖曳不記左右。")
      .addDropdown(d => d.addOptions({ balanced: "左右平衡", right: "只往右" }).setValue(s.direction)
        .onChange(v => set({ direction: v as Settings["direction"] })));
    new Setting(containerEl).setName("開啟位置")
      .setDesc("執行「以心智圖開啟目前筆記」時，心智圖開在哪裡。")
      .addDropdown(d => d.addOptions({ split: "右側分割", tab: "新分頁", current: "取代目前分頁" }).setValue(s.openIn)
        .onChange(v => set({ openIn: v as Settings["openIn"] })));
    new Setting(containerEl).setName("開啟時自動縮放")
      .setDesc("開啟時縮放到整張圖都看得到（只縮小、不放大）。")
      .addToggle(t => t.setValue(s.fitOnOpen).onChange(v => set({ fitOnOpen: v })));

    new Setting(containerEl).setName("樣式").setHeading();
    new Setting(containerEl).setName("主題")
      .addDropdown(d => d.addOptions({ business: "商務深藍", accent: "跟隨 Obsidian 強調色", colorful: "彩色分支" }).setValue(s.theme)
        .onChange(v => set({ theme: v as Settings["theme"] })));
    new Setting(containerEl).setName("字級")
      .addDropdown(d => d.addOptions({ small: "小", medium: "中", large: "大" }).setValue(s.fontSize)
        .onChange(v => set({ fontSize: v as Settings["fontSize"] })));
    new Setting(containerEl).setName("節點間距")
      .addDropdown(d => d.addOptions({ compact: "緊湊", normal: "標準", loose: "寬鬆" }).setValue(s.spacing)
        .onChange(v => set({ spacing: v as Settings["spacing"] })));
  }
}
