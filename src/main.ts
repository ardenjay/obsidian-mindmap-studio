import { MarkdownView, Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import { normalizeSettings, type Settings } from "./core/appearance";
import { EMPTY_MAP, isMapFrontmatter, mapFromNote, markAsMap } from "./core/map-file";
import { uniqueNotePath } from "./core/notes";
import { RecentMaps } from "./core/recent-maps";
import { MindmapSettingTab } from "./settings";
import { flashField } from "./view/flash";
import { HOVER_SOURCE, MindmapView, VIEW_TYPE } from "./view/MindmapView";
import { asMarkdown, openMapFilesAsMaps } from "./view/open-map-files";

export default class MindmapStudioPlugin extends Plugin {
  prefs!: Settings;
  /** Last zoom, position and folds of each note's map this session (remember-map-per-note) */
  private recentMaps = new RecentMaps();

  async onload(): Promise<void> {
    this.prefs = normalizeSettings(await this.loadData());
    this.registerView(VIEW_TYPE, leaf => new MindmapView(leaf, () => this.prefs, this.recentMaps, patch => this.updateSettings(patch)));
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => this.recentMaps.rename(oldPath, file.path)));
    this.registerEvent(this.app.vault.on("delete", file => this.recentMaps.forget(file.path)));
    // Files marked as maps open as maps (standalone-map-files)
    this.register(openMapFilesAsMaps(WorkspaceLeaf.prototype, path => this.isMapFile(path), VIEW_TYPE));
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

    this.addCommand({
      id: "create-map-from-note",
      name: "Create mindmap from current note",
      checkCallback: checking => {
        const leaf = this.app.workspace.getMostRecentLeaf();
        const file = this.noteIn(leaf);
        if (!leaf || !file || this.isMapFile(file.path)) return false;
        if (!checking) void this.createMapFrom(file, leaf);
        return true;
      },
    });

    this.addCommand({
      id: "turn-into-map",
      name: "Turn current note into a map file",
      checkCallback: checking => {
        const leaf = this.app.workspace.getMostRecentLeaf();
        const file = this.noteIn(leaf);
        if (!leaf || !file || this.isMapFile(file.path)) return false;
        if (!checking) void this.turnIntoMap(file, leaf);
        return true;
      },
    });

    this.addCommand({
      id: "create-map",
      name: "Create new mindmap",
      callback: () => {
        const folder = this.app.fileManager.getNewFileParent(this.app.workspace.getActiveFile()?.path ?? "").path;
        void this.createMap(folder, "Untitled mindmap", () => EMPTY_MAP, this.app.workspace.getMostRecentLeaf());
      },
    });

    this.addCommand({
      id: "open-map-as-markdown",
      name: "Open map file as Markdown",
      checkCallback: checking => {
        const leaf = this.app.workspace.getMostRecentLeaf();
        const file = leaf?.view instanceof MindmapView ? leaf.view.file : null;
        if (!leaf || !file || !this.isMapFile(file.path)) return false;
        if (!checking) void asMarkdown(leaf, () => leaf.setViewState({ type: "markdown", active: true, state: { file: file.path } }));
        return true;
      },
    });

    // Act on the map last used in the main area, also while a sidebar has focus (fold-all-commands decision 4)
    const onMap = (id: string, name: string, act: (v: MindmapView) => void) => this.addCommand({
      id, name,
      checkCallback: checking => {
        const view = this.app.workspace.getMostRecentLeaf()?.view;
        if (!(view instanceof MindmapView)) return false;
        if (!checking) act(view);
        return true;
      },
    });
    onMap("expand-all", "Expand all", v => v.expandAll());
    onMap("collapse-all", "Collapse all", v => v.collapseAll());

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

  private isMapFile(path: string): boolean {
    const file = this.app.vault.getAbstractFileByPath(path);
    return file instanceof TFile && isMapFrontmatter(this.app.metadataCache.getFileCache(file)?.frontmatter);
  }

  /** The note a tab shows, in the editor or as a mindmap */
  private noteIn(leaf: WorkspaceLeaf | null): TFile | null {
    const view = leaf?.view;
    const file = view instanceof MarkdownView || view instanceof MindmapView ? view.file : null;
    return file instanceof TFile && file.extension === "md" ? file : null;
  }

  /** Copy a note's nodes into a new map file beside it, shown in the same tab; the note is only read */
  private async createMapFrom(file: TFile, leaf: WorkspaceLeaf): Promise<void> {
    // The editor may hold text it has not saved yet
    const text = leaf.view instanceof MarkdownView ? leaf.view.getViewData() : await this.app.vault.read(file);
    await this.createMap(file.parent?.path ?? "/", `${file.basename} mindmap`,
      path => mapFromNote(text, this.app.metadataCache.fileToLinktext(file, path, true)), leaf);
  }

  /** Mark the note itself as a map file; nothing is copied */
  private async turnIntoMap(file: TFile, leaf: WorkspaceLeaf): Promise<void> {
    try {
      // The editor may hold text it has not saved yet
      if (leaf.view instanceof MarkdownView) await leaf.view.save();
      await this.app.vault.process(file, markAsMap);
    } catch (err) { new Notice(`Cannot change ${file.path}: ${(err as Error).message}`); return; }
    new Notice(`“${file.basename}” is now a map file.`);
    if (leaf.view instanceof MarkdownView) await leaf.setViewState({ type: VIEW_TYPE, active: true, state: { file: file.path } });
  }

  private async createMap(folder: string, name: string, text: (path: string) => string, leaf: WorkspaceLeaf | null): Promise<void> {
    const path = uniqueNotePath(folder, name, p => !!this.app.vault.getAbstractFileByPath(p));
    try { await this.app.vault.create(path, text(path)); }
    catch (err) { new Notice(`Cannot create ${path}: ${(err as Error).message}`); return; }
    await (leaf ?? this.app.workspace.getLeaf(false)).setViewState({ type: VIEW_TYPE, active: true, state: { file: path } });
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
