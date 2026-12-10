import { MarkdownView, Plugin, TFile } from "obsidian";
import { normalizeSettings, type Settings } from "./core/appearance";
import { RecentMaps } from "./core/recent-maps";
import { MindmapSettingTab } from "./settings";
import { flashField } from "./view/flash";
import { HOVER_SOURCE, MindmapView, VIEW_TYPE } from "./view/MindmapView";

export default class MindmapStudioPlugin extends Plugin {
  prefs!: Settings;
  /** Last zoom, position and folds of each note's map this session (remember-map-per-note) */
  private recentMaps = new RecentMaps();

  async onload(): Promise<void> {
    this.prefs = normalizeSettings(await this.loadData());
    this.registerView(VIEW_TYPE, leaf => new MindmapView(leaf, () => this.prefs, this.recentMaps));
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => this.recentMaps.rename(oldPath, file.path)));
    this.registerEvent(this.app.vault.on("delete", file => this.recentMaps.forget(file.path)));
    this.addSettingTab(new MindmapSettingTab(this.app, this));
    // Box around the section an editor jumped to from the map (follow-in-editor)
    this.registerEditorExtension(flashField);
    // Page preview for links in nodes; like the editor, it needs Ctrl/Cmd by default
    this.registerHoverLinkSource(HOVER_SOURCE, { display: "Mindmap Studio", defaultMod: true });

    // 指令 id 由 Obsidian 自動加上外掛 id 前綴（mindmap-studio:open-current-note），不會跟其他心智圖外掛撞名
    this.addCommand({
      id: "open-current-note",
      name: "Open current note as mindmap",
      checkCallback: checking => {
        const file = this.app.workspace.getActiveFile();
        if (!(file instanceof TFile) || file.extension !== "md") return false;
        if (!checking) void this.open(file);
        return true;
      },
    });

    // 把目前這個筆記分頁直接換成心智圖，不看 openIn 設定（open-in-current-tab）。
    // 看主編輯區最近用過的分頁，不看焦點：焦點在側欄（例如 Agents 面板）時指令也要在。
    // 那個分頁已經是心智圖就不提供，不能把圖再換成圖
    this.addCommand({
      id: "open-current-note-here",
      name: "Show current note as mindmap in this tab",
      checkCallback: checking => {
        const leaf = this.app.workspace.getMostRecentLeaf();
        const view = leaf?.view;
        const file = view instanceof MarkdownView ? view.file : null;
        if (!leaf || !(file instanceof TFile) || file.extension !== "md") return false;
        if (!checking) void leaf.setViewState({ type: VIEW_TYPE, active: true, state: { file: file.path } });
        return true;
      },
    });

    this.addRibbonIcon("git-fork", "Open current note as mindmap", () => {
      const file = this.app.workspace.getActiveFile();
      if (file instanceof TFile && file.extension === "md") void this.open(file);
    });
  }

  /** 儲存設定並讓開著的心智圖立即重畫（settings 決策 5） */
  async updateSettings(patch: Partial<Settings>): Promise<void> {
    this.prefs = normalizeSettings({ ...this.prefs, ...patch });
    await this.saveData(this.prefs);
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      if (leaf.view instanceof MindmapView) leaf.view.applySettings();
    }
  }

  private async open(file: TFile): Promise<void> {
    // 這篇已經有心智圖開著：切過去就好，不要再開一個
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE)
      .find(l => (l.getViewState().state as { file?: string } | undefined)?.file === file.path);
    if (existing) { await this.app.workspace.revealLeaf(existing); return; }
    const where = this.prefs.openIn;
    const leaf = where === "tab" ? this.app.workspace.getLeaf("tab")
      : where === "current" ? this.app.workspace.getLeaf(false)
      : this.app.workspace.getLeaf("split", "vertical");
    await leaf.setViewState({ type: VIEW_TYPE, active: true, state: { file: file.path } });
  }
}
