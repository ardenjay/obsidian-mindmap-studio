import { describe, expect, it, vi } from "vitest";
import { foldable } from "../src/core/state";
import { parse, type MindNode } from "../src/core/parse";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

const TEXT = "- a\n  - a1\n    - a11\n  - a2\n- b\n  - b1 %%mindmap: hide%%\n- c\n";
const texts = (ns: Iterable<MindNode>) => [...ns].map(n => n.text).sort();

describe("fold-all-commands 1.1 which nodes Collapse all folds", () => {
  it("every node but the root with a child the map shows", () => {
    const { root } = parse(TEXT, "Note");
    const hidden = (n: MindNode) => n.hidden;
    expect(texts(foldable(root, hidden))).toEqual(["a", "a1"]);
    expect(texts(foldable(root, () => false))).toEqual(["a", "a1", "b"]);
  });
});

describe("fold-all-commands 1.1 on the view", () => {
  async function open() {
    (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const leaf = stub.makeLeaf([stub.makeFile("Plan.md")]);
    const file = { text: TEXT };
    Object.assign(leaf.app.vault, { read: async () => file.text });
    const v = new MindmapView(leaf as never) as never as Record<string, unknown> & {
      setState(s: unknown, r: unknown): Promise<void>; select(n: unknown): void; expandAll(): void; collapseAll(): void;
      root: MindNode; selected: MindNode | null; collapsed: Set<MindNode>;
    };
    v.stage = { empty() {}, querySelectorAll: () => [] };
    let saved = 0;
    v.render = () => {};
    v.saveLayout = () => { saved++; };
    await v.setState({ file: "Plan.md" }, {});
    return { v, file, saves: () => saved };
  }

  it("Collapse all folds them and moves a folded-away selection to its first-level node", async () => {
    const { v, file, saves } = await open();
    const [a] = v.root.children as [MindNode];
    v.select(a.children[0]!.children[0]);
    v.collapseAll();
    expect([texts(v.collapsed), v.selected?.text, saves(), file.text]).toEqual([["a", "a1"], "a", 1, TEXT]);
  });

  it("Expand all unfolds everything and keeps the selection", async () => {
    const { v, saves } = await open();
    v.collapseAll();
    v.select(v.root.children[1]);
    v.expandAll();
    expect([v.collapsed.size, v.selected?.text, saves()]).toEqual([0, "b", 2]);
  });
});

describe("fold-all-commands 1.1 commands", () => {
  it("offered for the mindmap last used in the main area, and act on it", async () => {
    vi.resetModules();
    vi.doMock("../src/view/MindmapView", () => ({
      VIEW_TYPE: "mindmap-studio-view", HOVER_SOURCE: "mindmap-studio",
      MindmapView: class { calls: string[] = []; expandAll() { this.calls.push("expand"); } collapseAll() { this.calls.push("collapse"); } },
    }));
    vi.doMock("../src/view/flash", () => ({ flashField: [] }));
    vi.doMock("../src/settings", () => ({ MindmapSettingTab: class {} }));
    vi.doMock("obsidian", () => {
      class Plugin {
        commands: { id: string; name: string; checkCallback?: (checking: boolean) => boolean | void }[] = [];
        constructor(public app: unknown) {}
        addCommand(c: Plugin["commands"][number]) { this.commands.push(c); }
        register() {} registerView() {} registerEvent() {} addSettingTab() {} registerEditorExtension() {}
        registerHoverLinkSource() {} addRibbonIcon() {}
        async loadData() { return null; }
      }
      return { Plugin, TFile: class {}, MarkdownView: class {}, WorkspaceLeaf: class {}, Notice: class {}, PluginSettingTab: class {}, Setting: class {} };
    });
    const { MindmapView } = await import("../src/view/MindmapView");
    const map = new (MindmapView as never as new () => { calls: string[] })();
    let recent: unknown = { view: map };
    const app = { vault: { on: () => ({}) }, workspace: { getMostRecentLeaf: () => recent, on: () => ({}) } };
    const { default: P } = await import("../src/main");
    const p = new (P as never as new (a: unknown) => { onload(): Promise<void>; commands: { id: string; name: string; checkCallback?: (c: boolean) => boolean | void }[] })(app);
    await p.onload();
    const cmd = (id: string) => p.commands.find(c => c.id === id)!;
    expect([cmd("expand-all").name, cmd("collapse-all").name]).toEqual(["Expand all", "Collapse all"]);
    expect([cmd("expand-all").checkCallback!(true), cmd("collapse-all").checkCallback!(true)]).toEqual([true, true]);
    cmd("collapse-all").checkCallback!(false);
    cmd("expand-all").checkCallback!(false);
    expect(map.calls).toEqual(["collapse", "expand"]);
    recent = { view: {} };
    expect([cmd("expand-all").checkCallback!(true), cmd("collapse-all").checkCallback!(true)]).toEqual([false, false]);
  });
});
