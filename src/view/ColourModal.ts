/** Pick the colour of a tag from the map (tag-colours decision 6) */
import { Modal, Setting, type App } from "obsidian";

export class ColourModal extends Modal {
  constructor(app: App, private readonly tag: string, private readonly current: string, private readonly own: boolean,
              private readonly choose: (colour: string | null) => void) { super(app); }

  onOpen(): void {
    this.setTitle(`Colour of #${this.tag}`);
    let value = this.current;
    new Setting(this.contentEl).setName("Colour").setDesc("Used for this tag in every map.")
      .addColorPicker(c => c.setValue(this.current).onChange(v => { value = v; }));
    const row = new Setting(this.contentEl);
    if (!this.own) row.addButton(b => b.setButtonText("Use its own colour").onClick(() => { this.close(); this.choose(null); }));
    row.addButton(b => b.setButtonText("Save").setCta().onClick(() => { this.close(); this.choose(value); }));
  }
  onClose(): void { this.contentEl.empty(); }
}
