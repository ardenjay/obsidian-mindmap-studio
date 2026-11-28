import { Plugin, TFile } from "obsidian";
import { MindmapView, VIEW_TYPE } from "./view/MindmapView";

export default class MindmapLabPlugin extends Plugin {
  async onload(): Promise<void> {
    this.registerView(VIEW_TYPE, leaf => new MindmapView(leaf));

    // 指令 id 由 Obsidian 自動加上外掛 id 前綴（mindmap-studio:open-current-note），不會跟其他心智圖外掛撞名
    this.addCommand({
      id: "open-current-note",
      name: "以心智圖開啟目前筆記",
      checkCallback: checking => {
        const file = this.app.workspace.getActiveFile();
        if (!(file instanceof TFile) || file.extension !== "md") return false;
        if (!checking) void this.open(file);
        return true;
      },
    });

    this.addRibbonIcon("git-fork", "以心智圖開啟目前筆記", () => {
      const file = this.app.workspace.getActiveFile();
      if (file instanceof TFile && file.extension === "md") void this.open(file);
    });
  }

  private async open(file: TFile): Promise<void> {
    // 這篇已經有心智圖開著：切過去就好，不要再開一個
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE)
      .find(l => (l.getViewState().state as { file?: string } | undefined)?.file === file.path);
    if (existing) { await this.app.workspace.revealLeaf(existing); return; }
    const leaf = this.app.workspace.getLeaf("split", "vertical");
    await leaf.setViewState({ type: VIEW_TYPE, active: true, state: { file: file.path } });
  }
}
