/**
 * `[[` autocomplete for the node editor (note-links 4): suggests vault files for the link the
 * caret is in and replaces it with `[[linktext]]`.
 */
import { AbstractInputSuggest, type App, type TFile } from "obsidian";
import { openLinkQuery } from "../core/links";

export class LinkSuggest extends AbstractInputSuggest<TFile> {
  /** Whether the list is showing. Obsidian keeps its own flag, but it is not public API */
  shown = false;

  constructor(app: App, private readonly input: HTMLInputElement, private readonly sourcePath: () => string) {
    super(app, input);
    this.limit = 20;
  }

  open(): void { super.open(); this.shown = true; }
  close(): void { super.close(); this.shown = false; }

  protected getSuggestions(): TFile[] {
    const q = openLinkQuery(this.input.value, this.input.selectionStart ?? this.input.value.length);
    if (!q) return [];
    const needle = q.query.trim().toLowerCase();
    const files = this.app.vault.getFiles().filter(f => !needle || f.path.toLowerCase().includes(needle));
    const rank = (f: TFile) => (f.basename.toLowerCase().startsWith(needle) ? 0 : 1) + (f.extension === "md" ? 0 : 2);
    return files.sort((a, b) => rank(a) - rank(b) || a.basename.localeCompare(b.basename)).slice(0, this.limit);
  }

  renderSuggestion(file: TFile, el: HTMLElement): void {
    el.createDiv({ text: file.extension === "md" ? file.basename : file.name });
    if (file.parent && !file.parent.isRoot()) el.createDiv({ cls: "mindmap-studio-suggest-path", text: file.parent.path });
  }

  selectSuggestion(file: TFile): void {
    const value = this.input.value, caret = this.input.selectionStart ?? value.length;
    const q = openLinkQuery(value, caret);
    if (!q) { this.close(); return; }
    const link = `[[${this.app.metadataCache.fileToLinktext(file, this.sourcePath(), true)}]]`;
    const after = value.slice(caret).replace(/^\]\]/, "");
    this.input.value = value.slice(0, q.start) + link + after;
    const pos = q.start + link.length;
    this.input.setSelectionRange(pos, pos);
    this.input.focus();
    this.close();
  }
}
