/**
 * Minimal stand-in for the `obsidian` module so view classes can be constructed under vitest (node).
 * Only what MindmapView touches when it is constructed and its file changes; real behaviour is covered
 * by the e2e run. FileView mimics Obsidian's contract: setState resolves `state.file` and swaps files
 * through onUnloadFile / onLoadFile.
 */
type Cb = (...a: unknown[]) => unknown;
const el = () => ({ addClass() {}, removeClass() {}, setCssProps() {}, empty() {}, addEventListener() {} });

export class TFile { path = ""; basename = ""; extension = "md"; }
export const makeFile = (path: string): TFile =>
  Object.assign(new TFile(), { path, basename: path.replace(/^.*\//, "").replace(/\.md$/, ""), extension: "md" });

export class Scope { constructor(_parent?: unknown) {} register() {} }
export class Menu {}
export class Notice { constructor(_m?: string) {} }
export class AbstractInputSuggest { constructor(_app: unknown, _el: unknown) {} }
export const normalizePath = (p: string) => p;

export class ItemView {
  app: { scope: unknown; vault: { getAbstractFileByPath(p: string): unknown; read(f: unknown): Promise<string> }; workspace: Record<string, Cb> };
  contentEl = el();
  containerEl = el();
  navigation = false;
  scope: unknown = null;
  constructor(public leaf: { app: ItemView["app"] }) { this.app = leaf.app; }
  register() {}
  registerEvent() {}
  registerDomEvent() {}
  async setState(_state: unknown, _result: unknown): Promise<void> {}
  getState(): Record<string, unknown> { return {}; }
}

export class FileView extends ItemView {
  allowNoFile = false;
  file: TFile | null = null;
  async setState(state: { file?: string }, result: unknown): Promise<void> {
    const f = state.file ? this.app.vault.getAbstractFileByPath(state.file) : null;
    if (f instanceof TFile && f !== this.file) {
      if (this.file) await this.onUnloadFile(this.file);
      this.file = f;
      await this.onLoadFile(f);
    }
    await super.setState(state, result);
  }
  getState(): Record<string, unknown> { return { file: this.file?.path }; }
  getDisplayText(): string { return this.file?.basename ?? ""; }
  async onLoadFile(_file: TFile): Promise<void> {}
  async onUnloadFile(_file: TFile): Promise<void> {}
  async onRename(_file: TFile): Promise<void> {}
  canAcceptExtension(_ext: string): boolean { return false; }
}

/** A leaf whose vault holds the given files */
export function makeLeaf(files: TFile[]) {
  const byPath = new Map(files.map(f => [f.path, f]));
  return {
    app: {
      scope: {},
      vault: { getAbstractFileByPath: (p: string) => byPath.get(p) ?? null, read: async () => "" },
      workspace: {},
    },
  };
}
