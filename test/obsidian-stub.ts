/**
 * Minimal stand-in for the `obsidian` module so view classes can be constructed under vitest (node).
 * Only what MindmapView touches when it is constructed and its file changes; real behaviour is covered
 * by the e2e run. FileView mimics Obsidian's contract: setState resolves `state.file` and swaps files
 * through onUnloadFile / onLoadFile.
 */
type Cb = (...a: unknown[]) => unknown;
const el = () => ({ focus() {}, addClass() {}, removeClass() {}, toggleClass() {}, setCssProps() {}, empty() {}, addEventListener() {} });

export class TFile { path = ""; basename = ""; extension = "md"; }
export const makeFile = (path: string): TFile =>
  Object.assign(new TFile(), { path, basename: path.replace(/^.*\//, "").replace(/\.md$/, ""), extension: "md" });

export class Scope { constructor(_parent?: unknown) {} register() {} }
export class Menu {}
export class Notice { constructor(_m?: string) {} }
export class AbstractInputSuggest { constructor(_app: unknown, _el: unknown) {} }
export class Modal { constructor(_app: unknown) {} }
export class FuzzySuggestModal { constructor(_app: unknown) {} setPlaceholder() {} }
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
  actions: string[] = [];
  addAction(_icon: string, title: string, _cb: Cb) { this.actions.push(title); return el(); }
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

type Pos = { line: number; ch: number };

/** An open note: records where the map moved its cursor or scroll */
export class MarkdownView {
  file: TFile | null = null;
  mode: "source" | "preview" = "source";
  shown = true;
  containerEl = { isShown: () => this.shown };
  editor = {
    cursor: null as Pos | null,
    scrolled: null as unknown[] | null,
    focused: false,
    last: 0,
    setCursor(pos: Pos) { this.cursor = pos; },
    scrollIntoView(range: unknown, center?: boolean) { this.scrolled = [range, center]; },
    lastLine() { return this.last; },
    focus() { this.focused = true; },
  };
  previewMode = { scroll: null as number | null, applyScroll(line: number) { this.scroll = line; } };
  getMode() { return this.mode; }
}
export const makeMarkdownView = (file: TFile, mode: "source" | "preview", lastLine: number, shown = true): MarkdownView => {
  const v = new MarkdownView();
  v.file = file; v.mode = mode; v.editor.last = lastLine; v.shown = shown;
  return v;
};

/** A background tab Obsidian has not loaded yet: its view becomes `loaded` once revealed */
export interface Deferred { deferred: true; file: string; loaded: MarkdownView }
export const makeDeferred = (loaded: MarkdownView): Deferred => ({ deferred: true, file: loaded.file!.path, loaded });

interface EditorLeaf { view: unknown; parent: unknown; getViewState(): { type: string; state: { file?: string } }; loaded?: MarkdownView }

/**
 * A leaf whose vault holds the given files; `editors` are the open Markdown tabs. The workspace records the
 * leaves it revealed and made active, so tests can check that the map takes focus back. Editors listed in
 * `inMapPane` are tabs of the map's own tab group (`parent`); the others are in another pane.
 */
export function makeLeaf(files: TFile[], editors: (MarkdownView | Deferred)[] = [], inMapPane: (MarkdownView | Deferred)[] = []) {
  const byPath = new Map(files.map(f => [f.path, f]));
  const mapPane = { pane: "map" }, otherPane = { pane: "other" };
  const parentOf = (e: MarkdownView | Deferred) => (inMapPane.includes(e) ? mapPane : otherPane);
  const leaves: EditorLeaf[] = editors.map(e => "deferred" in e
    ? { view: {}, parent: parentOf(e), loaded: e.loaded, getViewState: () => ({ type: "markdown", state: { file: e.file } }) }
    : { view: e, parent: parentOf(e), getViewState: () => ({ type: "markdown", state: { file: e.file?.path } }) });
  const workspace = {
    revealed: [] as unknown[],
    activated: [] as unknown[],
    getLeavesOfType: (t: string) => (t === "markdown" ? leaves : []),
    async revealLeaf(leaf: EditorLeaf) {
      workspace.revealed.push(leaf);
      if (leaf.loaded) leaf.view = leaf.loaded;
      if (leaf.view instanceof MarkdownView) leaf.view.shown = true;
    },
    setActiveLeaf(leaf: unknown) { workspace.activated.push(leaf); },
    /** A new pane beside `from`; opening a file in it loads a Markdown view, as Obsidian does */
    splits: [] as EditorLeaf[],
    createLeafBySplit(_from: unknown, _dir?: string) {
      const leaf: EditorLeaf & { openFile(f: TFile): Promise<void> } = {
        view: {}, parent: { pane: "split" },
        getViewState: () => ({ type: "markdown", state: { file: (leaf.view as MarkdownView).file?.path } }),
        async openFile(f: TFile) { leaf.view = makeMarkdownView(f, "source", 100); if (!leaves.includes(leaf)) leaves.push(leaf); },
      };
      workspace.splits.push(leaf);
      return leaf;
    },
  };
  return {
    parent: mapPane,
    app: {
      scope: {},
      vault: { getAbstractFileByPath: (p: string) => byPath.get(p) ?? null, read: async () => "" },
      workspace,
    },
  };
}

/** Obsidian's MathJax (CHTML): renderMath gives an element; tests set what it measures, in em */
export const mathStub = {
  size: { w: 2, h: 1 } as { w: number; h: number } | null,
  loads: 0,
  load: Promise.resolve(),
  finished: 0,
};
export function loadMathJax(): Promise<void> { mathStub.loads++; return mathStub.load; }
export function finishRenderMath(): Promise<void> { mathStub.finished++; return Promise.resolve(); }
export function renderMath(source: string, _display: boolean): unknown {
  if (source === "bad!") throw new Error("bad TeX");
  return { source, cloneNode: () => ({ source }) };
}
