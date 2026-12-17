import { describe, expect, it, vi } from "vitest";

// Stub obsidian: Plugin records its commands; the workspace is set per test
vi.mock("obsidian", () => {
  class TFile { path = ""; extension = "md"; }
  class MarkdownView { constructor(public file: TFile, public leaf: unknown) {} }
  class Plugin {
    commands: { id: string; checkCallback?: (checking: boolean) => boolean | void }[] = [];
    constructor(public app: unknown) {}
    addCommand(c: Plugin["commands"][number]) { this.commands.push(c); }
    register() {} registerView() {} registerEvent() {} addSettingTab() {} registerEditorExtension() {}
    registerHoverLinkSource() {} addRibbonIcon() {}
    async loadData() { return null; }
  }
  return { Plugin, TFile, MarkdownView, Notice: class {}, WorkspaceLeaf: class { async setViewState() {} }, PluginSettingTab: class {}, Setting: class {} };
});
vi.mock("../src/view/MindmapView", () => ({ VIEW_TYPE: "mindmap-studio-view", HOVER_SOURCE: "mindmap-studio", MindmapView: class {} }));
vi.mock("../src/view/flash", () => ({ flashField: [] }));
vi.mock("../src/settings", () => ({ MindmapSettingTab: class {} }));

type Leaf = { view?: unknown; viewState?: unknown; setViewState: (s: unknown) => Promise<void> };
const leaf = (): Leaf => {
  const l: Leaf = { setViewState: async s => { l.viewState = s; } };
  return l;
};

// main: what the most recent tab of the main area shows; focus: whether that tab or a sidebar view has focus
async function setup(main: "note" | "map", openIn = "split", focus: "main" | "sidebar" = "main") {
  const { MarkdownView, TFile } = await import("obsidian");
  const file = Object.assign(new TFile(), { path: "Plan.md" });
  const noteLeaf = leaf(), other = leaf();
  noteLeaf.view = main === "note" ? new (MarkdownView as never as new (f: unknown, l: unknown) => unknown)(file, noteLeaf) : { getViewType: () => "mindmap-studio-view", file };
  const mapElsewhere = { getViewState: () => ({ state: { file: "Plan.md" } }) };
  const opened: string[] = [];
  const app = {
    vault: { on: () => ({}), getAbstractFileByPath: () => null },
    workspace: {
      getActiveFile: () => file,
      getActiveViewOfType: (t: unknown) => focus === "main" && t === MarkdownView && main === "note" ? noteLeaf.view : null,
      getMostRecentLeaf: () => noteLeaf,
      getLeavesOfType: () => [mapElsewhere],
      getLeaf: (w: unknown) => { opened.push(String(w)); return other; },
      revealLeaf: async () => { opened.push("reveal"); },
    },
  };
  const { default: Plugin } = await import("../src/main");
  const p = new (Plugin as never as new (a: unknown) => { onload(): Promise<void>; prefs: { openIn: string }; commands: { id: string; checkCallback?: (c: boolean) => boolean | void }[] })(app);
  await p.onload();
  p.prefs.openIn = openIn;
  const cmd = p.commands.find(c => c.id === "open-current-note-here");
  return { cmd, noteLeaf, other, opened };
}

describe("open-in-current-tab", () => {
  it("1.1/1.2 turns the active note tab into its map, ignoring the setting and a map elsewhere", async () => {
    const { cmd, noteLeaf, other, opened } = await setup("note", "tab");
    expect(cmd).toBeDefined();
    expect(cmd!.checkCallback!(true)).toBe(true);
    cmd!.checkCallback!(false);
    await Promise.resolve();
    expect(noteLeaf.viewState).toEqual({ type: "mindmap-studio-view", active: true, state: { file: "Plan.md" } });
    expect(other.viewState).toBeUndefined();
    expect(opened).toEqual([]);
  });

  it("1.4 still offered when a sidebar view has focus and the last main tab is the note", async () => {
    const { cmd, noteLeaf } = await setup("note", "split", "sidebar");
    expect(cmd!.checkCallback!(true)).toBe(true);
    cmd!.checkCallback!(false);
    await Promise.resolve();
    expect(noteLeaf.viewState).toEqual({ type: "mindmap-studio-view", active: true, state: { file: "Plan.md" } });
  });

  it("1.3 is not offered when the active view is not a Markdown note", async () => {
    const { cmd, noteLeaf } = await setup("map");
    expect(cmd!.checkCallback!(true)).toBe(false);
    cmd!.checkCallback!(false);
    await Promise.resolve();
    expect(noteLeaf.viewState).toBeUndefined();
  });
});
