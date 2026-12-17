/** Pick an image or video of the vault to place on a map (free-media) */
import { FuzzySuggestModal, type App, type TFile } from "obsidian";
import { mediaKind } from "../core/media";

export class MediaModal extends FuzzySuggestModal<TFile> {
  constructor(app: App, private readonly choose: (file: TFile) => void) {
    super(app);
    this.setPlaceholder("Image or video to place on the map");
  }
  getItems(): TFile[] {
    return this.app.vault.getFiles().filter(f => mediaKind(f.path)).sort((a, b) => b.stat.mtime - a.stat.mtime);
  }
  getItemText(f: TFile): string { return f.path; }
  onChooseItem(f: TFile): void { this.choose(f); }
}
