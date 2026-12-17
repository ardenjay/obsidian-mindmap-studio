/** Ask for the address of a web page to place on a map (web-on-map) */
import { Modal, Setting, type App } from "obsidian";
import { typedAddress } from "../core/web";

export class WebModal extends Modal {
  constructor(app: App, private readonly choose: (address: string) => void) { super(app); }

  onOpen(): void {
    this.setTitle("Add web page");
    let value = "";
    const problem = createDiv({ cls: "mindmap-studio-modal-problem" });
    const add = () => {
      const address = typedAddress(value);
      if (!address) { problem.setText("Enter one web address, such as https://example.com/page."); return; }
      this.close();
      this.choose(address);
    };
    new Setting(this.contentEl).setName("Address").setDesc("A web page or a YouTube video. It is loaded from the internet when it is in view.")
      .addText(t => {
        t.setPlaceholder("https://").onChange(v => { value = v; problem.setText(""); });
        t.inputEl.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); add(); } });
        window.setTimeout(() => t.inputEl.focus());
      });
    this.contentEl.appendChild(problem);
    new Setting(this.contentEl).addButton(b => b.setButtonText("Add").setCta().onClick(add));
  }
  onClose(): void { this.contentEl.empty(); }
}
