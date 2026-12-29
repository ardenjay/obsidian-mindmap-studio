/** Ask for a tag to add to the picked nodes, suggesting the vault's tags (tag-colours) */
import { AbstractInputSuggest, Modal, Setting, type App } from "obsidian";
import { cleanTag } from "../core/tags";

class TagSuggest extends AbstractInputSuggest<string> {
  constructor(app: App, private readonly input: HTMLInputElement, private readonly pick: (tag: string) => void) { super(app, input); this.limit = 20; }

  protected getSuggestions(query: string): string[] {
    const q = query.trim().replace(/^#+/, "").toLowerCase();
    const all = Object.keys((this.app.metadataCache as unknown as { getTags(): Record<string, number> }).getTags?.() ?? {}).map(t => t.slice(1));
    return all.filter(t => t.toLowerCase().includes(q)).sort((a, b) => Number(!a.toLowerCase().startsWith(q)) - Number(!b.toLowerCase().startsWith(q)) || a.localeCompare(b));
  }

  renderSuggestion(tag: string, el: HTMLElement): void { el.setText(`#${tag}`); }

  selectSuggestion(tag: string): void { this.input.value = tag; this.close(); this.pick(tag); }
}

export class TagModal extends Modal {
  constructor(app: App, private readonly count: number, private readonly choose: (tag: string) => void) { super(app); }

  onOpen(): void {
    this.setTitle(this.count > 1 ? `Add tag to ${this.count} nodes` : "Add tag");
    let value = "";
    const problem = createDiv({ cls: "mindmap-studio-modal-problem" });
    const add = (typed = value) => {
      const tag = cleanTag(typed);
      if (!tag) { problem.setText("A tag uses letters, numbers, -, _ and /, and not only numbers."); return; }
      this.close();
      this.choose(tag);
    };
    new Setting(this.contentEl).setName("Tag").setDesc("Written at the end of each node's line, such as #idea.")
      .addText(t => {
        t.setPlaceholder("#tag").onChange(v => { value = v; problem.setText(""); });
        new TagSuggest(this.app, t.inputEl, tag => add(tag));
        t.inputEl.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); add(); } });
        window.setTimeout(() => t.inputEl.focus());
      });
    this.contentEl.appendChild(problem);
    new Setting(this.contentEl).addButton(b => b.setButtonText("Add").setCta().onClick(() => add()));
  }
  onClose(): void { this.contentEl.empty(); }
}
