/**
 * 設定頁（Obsidian 設定 → 社群外掛 → Mindmap Studio）。值與預設在 core/appearance。
 */
import { App, PluginSettingTab, Setting } from "obsidian";
import type { Settings } from "./core/appearance";
import { cleanTag, tagColour } from "./core/tags";
import { versionText } from "./core/version";

/** Short git commit the bundle was built from; injected by esbuild.config.mjs */
declare const __BUILD_COMMIT__: string | undefined;
const BUILD_COMMIT = typeof __BUILD_COMMIT__ === "string" ? __BUILD_COMMIT__ : undefined;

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

    new Setting(containerEl).setName("Layout & opening").setHeading();
    new Setting(containerEl).setName("Layout")
      .setDesc("Balanced splits top-level nodes across both sides; drag a node to pin its side (saved in frontmatter). Right only expands everything to the right.")
      .addDropdown(d => d.addOptions({ balanced: "Balanced (both sides)", right: "Right only" }).setValue(s.direction)
        .onChange(v => set({ direction: v as Settings["direction"] })));
    new Setting(containerEl).setName("Open in")
      .setDesc("Where the mindmap opens.")
      .addDropdown(d => d.addOptions({ split: "Split pane", tab: "New tab", current: "Current tab" }).setValue(s.openIn)
        .onChange(v => set({ openIn: v as Settings["openIn"] })));
    new Setting(containerEl).setName("Fit on open")
      .setDesc("Zoom out to show the whole map when it opens (never zooms in).")
      .addToggle(t => t.setValue(s.fitOnOpen).onChange(v => set({ fitOnOpen: v })));

    new Setting(containerEl).setName("Style").setHeading();
    new Setting(containerEl).setName("Theme")
      .addDropdown(d => d.addOptions({ business: "Business navy", accent: "Obsidian accent", colorful: "Colorful branches" }).setValue(s.theme)
        .onChange(v => set({ theme: v as Settings["theme"] })));
    new Setting(containerEl).setName("Font size")
      .addDropdown(d => d.addOptions({ small: "Small", medium: "Medium", large: "Large" }).setValue(s.fontSize)
        .onChange(v => set({ fontSize: v as Settings["fontSize"] })));
    new Setting(containerEl).setName("Spacing")
      .addDropdown(d => d.addOptions({ compact: "Compact", normal: "Normal", loose: "Loose" }).setValue(s.spacing)
        .onChange(v => set({ spacing: v as Settings["spacing"] })));

    // Tag colours (tag-colours decision 2): every tag has one; these override it
    new Setting(containerEl).setName("Tags").setHeading();
    new Setting(containerEl).setName("Colour nodes by tag")
      .setDesc("A node with a #tag gets that tag's colour. Each tag has its own colour; set one below to choose it. A nested tag such as #topic/sub uses the colour set for #topic.")
      .addToggle(t => t.setValue(s.tagColours).onChange(v => set({ tagColours: v })));
    const setMap = async (map: Record<string, string>) => { await this.host.updateSettings({ tagColourMap: map }); this.display(); };
    for (const [tag, colour] of Object.entries(s.tagColourMap).sort(([a], [b]) => a.localeCompare(b))) {
      new Setting(containerEl).setName(`#${tag}`)
        .addColorPicker(c => c.setValue(colour).onChange(v => set({ tagColourMap: { ...this.host.prefs.tagColourMap, [tag]: v } })))
        .addExtraButton(b => b.setIcon("x").setTooltip("Use its own colour again").onClick(() => {
          const { [tag]: _gone, ...rest } = this.host.prefs.tagColourMap;
          void setMap(rest);
        }));
    }
    let typed = "";
    new Setting(containerEl).setName("Set a tag's colour")
      .addText(t => t.setPlaceholder("#tag").onChange(v => { typed = v; }))
      .addButton(b => b.setButtonText("Add").onClick(() => {
        const tag = typeof typed === "string" ? cleanTag(typed)?.toLowerCase() : undefined;
        if (tag) void setMap({ ...this.host.prefs.tagColourMap, [tag]: tagColour(tag, this.host.prefs.tagColourMap) });
      }));

    // Reference info goes last (settings-version-last)
    new Setting(containerEl).setName("Version").setDesc(versionText(this.host.manifest.version, BUILD_COMMIT));
  }
}
