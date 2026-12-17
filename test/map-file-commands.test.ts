import { describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ notices: [] as string[] }));
vi.mock("obsidian", () => {
  class TFile { path = ""; basename = ""; extension = "md"; parent = { path: "VIO" }; }
  class MarkdownView { constructor(public file: TFile, private data: string) {} getViewData() { return this.data; } getViewType() { return "markdown"; }
    async save() { (this.file as unknown as { saved: string }).saved = this.data; } }
  class WorkspaceLeaf { async setViewState() {} }
  class Plugin {
    commands: unknown[] = [];
    constructor(public app: unknown) {}
    addCommand(c: unknown) { this.commands.push(c); }
    register() {} registerView() {} registerEvent() {} addSettingTab() {} registerEditorExtension() {}
    registerHoverLinkSource() {} addRibbonIcon() {}
    async loadData() { return null; }
  }
  class Notice { constructor(m: string) { h.notices.push(m); } }
  return { Plugin, TFile, MarkdownView, WorkspaceLeaf, Notice, PluginSettingTab: class {}, Setting: class {} };
});
vi.mock("../src/view/MindmapView", () => ({ VIEW_TYPE: "mindmap-studio-view", HOVER_SOURCE: "mindmap-studio",
  MindmapView: class { constructor(public file: unknown) {} } }));
vi.mock("../src/view/flash", () => ({ flashField: [] }));
vi.mock("../src/settings", () => ({ MindmapSettingTab: class {} }));

type Cmd = { id: string; name: string; callback?: () => void; checkCallback?: (c: boolean) => boolean | void };

async function setup(opts: { view?: "note" | "map"; marked?: boolean; taken?: string[]; text?: string; fail?: boolean } = {}) {
  h.notices.length = 0;
  const { MarkdownView, TFile } = await import("obsidian");
  const { MindmapView } = await import("../src/view/MindmapView");
  const file = Object.assign(new TFile(), { path: "VIO/VIO.md", basename: "VIO" });
  const text = opts.text ?? "# A\npara\n- b\n";
  const states: unknown[] = [], written: string[] = [];
  const leaf = {
    view: opts.view === "map" ? new (MindmapView as never as new (f: unknown) => unknown)(file)
      : new (MarkdownView as never as new (f: unknown, d: string) => unknown)(file, text),
    setViewState: async (s: unknown) => { states.push(s); },
  };
  const files = new Map<string, string>((opts.taken ?? []).map(p => [p, "old"]));
  const app = {
    vault: {
      on: () => ({}),
      read: async () => text,
      // What the editor saved; on the map, what is in the file
      process: async (f: { saved?: string }, fn: (t: string) => string) => {
        if (opts.fail) throw new Error("disk full");
        written.push(fn(f.saved ?? (opts.view === "map" ? text : "stale")));
      },
      getAbstractFileByPath: (p: string) => p === file.path ? file : files.has(p) ? {} : null,
      create: async (p: string, d: string) => {
        if (opts.fail) throw new Error("disk full");
        files.set(p, d); return Object.assign(new TFile(), { path: p });
      },
    },
    metadataCache: {
      getFileCache: () => ({ frontmatter: opts.marked ? { "mindmap-studio": "map" } : {} }),
      fileToLinktext: () => "VIO",
    },
    fileManager: { getNewFileParent: () => ({ path: "Inbox" }) },
    workspace: { getActiveFile: () => file, getMostRecentLeaf: () => leaf, getLeavesOfType: () => [], getLeaf: () => leaf },
  };
  const { default: P } = await import("../src/main");
  const p = new (P as never as new (a: unknown) => { onload(): Promise<void>; commands: Cmd[] })(app);
  await p.onload();
  const run = async (id: string) => {
    const c = p.commands.find(x => x.id === id)!;
    if (c.callback) c.callback(); else c.checkCallback!(false);
    await new Promise(r => setTimeout(r, 0));
  };
  return { files, states, written, run, offered: (id: string) => p.commands.find(x => x.id === id)!.checkCallback!(true) };
}
const shown = (file: string) => ({ type: "mindmap-studio-view", active: true, state: { file } });

describe("standalone-map-files 3 commands", () => {
  it.each(["note", "map"] as const)("creates a map beside the note and shows it in the same tab (from the %s)", async view => {
    const { files, states, run } = await setup({ view });
    await run("create-map-from-note");
    expect([...files]).toEqual([["VIO/VIO mindmap.md", '---\nmindmap-studio: map\nmindmap-source: "[[VIO]]"\n---\n# A\n- b\n']]);
    expect(states).toEqual([shown("VIO/VIO mindmap.md")]);
  });
  it("never overwrites", async () => {
    const { files, states, run } = await setup({ taken: ["VIO/VIO mindmap.md"] });
    await run("create-map-from-note");
    expect(files.get("VIO/VIO mindmap.md")).toBe("old");
    expect(states).toEqual([shown("VIO/VIO mindmap 1.md")]);
  });
  it("create from note is not offered on a map file; open as Markdown only on a map file's map", async () => {
    const note = await setup(), asMap = await setup({ view: "map" });
    expect(note.offered("create-map-from-note")).toBe(true);
    expect(note.offered("open-map-as-markdown")).toBe(false);
    expect(asMap.offered("open-map-as-markdown")).toBe(false);
    const map = await setup({ view: "map", marked: true });
    expect(map.offered("create-map-from-note")).toBe(false);
    expect(map.offered("open-map-as-markdown")).toBe(true);
    await map.run("open-map-as-markdown");
    expect(map.states).toEqual([{ type: "markdown", active: true, state: { file: "VIO/VIO.md" } }]);
  });
  it("creates an empty map in the folder for new notes", async () => {
    const { files, states, run } = await setup();
    await run("create-map");
    expect([...files]).toEqual([["Inbox/Untitled mindmap.md", "---\nmindmap-studio: map\n---\n"]]);
    expect(states).toEqual([shown("Inbox/Untitled mindmap.md")]);
  });
  it("turns a note into a map file in place, with what is still unsaved in the editor, and shows the map", async () => {
    const { files, states, written, run } = await setup();
    await run("turn-into-map");
    expect(written).toEqual(["---\nmindmap-studio: map\n---\n# A\npara\n- b\n"]);
    expect([files.size, states]).toEqual([0, [shown("VIO/VIO.md")]]);
  });
  it("from the note's map, the tab stays as it is", async () => {
    const { states, written, run } = await setup({ view: "map" });
    await run("turn-into-map");
    expect([written.length, states]).toEqual([1, []]);
    expect(h.notices[0]).toContain("VIO");
  });
  it("is not offered on a map file, and a failed write shows a notice and leaves the tab", async () => {
    expect((await setup({ view: "map", marked: true })).offered("turn-into-map")).toBe(false);
    const { states, run } = await setup({ fail: true });
    await run("turn-into-map");
    expect(states).toEqual([]);
    expect(h.notices[0]).toContain("disk full");
  });
  it("a failed create shows a notice and leaves the tab", async () => {
    const { states, run } = await setup({ fail: true });
    await run("create-map-from-note");
    expect(states).toEqual([]);
    expect(h.notices[0]).toContain("disk full");
  });
});
