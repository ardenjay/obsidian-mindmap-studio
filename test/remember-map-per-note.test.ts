import { beforeAll, describe, expect, it, vi } from "vitest";
import { RecentMaps } from "../src/core/recent-maps";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

// The view measures text with a canvas created at construction; node has no DOM
beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

const state = (zoom: number) => ({ zoom, pan: { x: zoom, y: -zoom }, folds: [`k${zoom}`] });

describe("remember-map-per-note 1.1 RecentMaps", () => {
  it("recalls what was remembered for a path, as a copy", () => {
    const m = new RecentMaps();
    const s = state(2);
    m.remember("B.md", s);
    s.pan.x = 99; s.folds.push("later");
    const got = m.recall("B.md")!;
    expect(got).toEqual(state(2));
    got.folds.push("mine");
    expect(m.recall("B.md")).toEqual(state(2));
    expect(m.recall("A.md")).toBeNull();
  });

  it("rename moves the entry; forget drops it", () => {
    const m = new RecentMaps();
    m.remember("B.md", state(2));
    m.rename("B.md", "Notes/B2.md");
    expect([m.recall("B.md"), m.recall("Notes/B2.md")]).toEqual([null, state(2)]);
    m.forget("Notes/B2.md");
    expect(m.recall("Notes/B2.md")).toBeNull();
  });

  it("past the limit the note remembered longest ago goes first", () => {
    const m = new RecentMaps(2);
    m.remember("a", state(1));
    m.remember("b", state(2));
    m.remember("a", state(3));                         // a is now the most recent
    m.remember("c", state(4));
    expect([m.recall("a"), m.recall("b"), m.recall("c")]).toEqual([state(3), null, state(4)]);
  });
});

describe("remember-map-per-note 2.1 views record and links recall", () => {
  async function setup(marked = true) {
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const a = stub.makeFile("A.md"), b = stub.makeFile("B.md");
    const leaf = stub.makeLeaf([a, b]);
    const app = leaf.app as unknown as Record<string, unknown>;
    app.metadataCache = {
      getFirstLinkpathDest: (p: string) => (p === "B" ? b : p === "A" ? a : null),
      getFileCache: (f: unknown) => ({ frontmatter: marked && f === b ? { "mindmap-studio": "map" } : undefined }),
    };
    const memory = new RecentMaps();
    const v = new MindmapView(leaf as never, undefined, memory) as unknown as {
      zoom: number; pan: { x: number; y: number }; leaf: { setViewState?: unknown; openFile?: unknown };
      setState(s: unknown, r: unknown): Promise<void>;
      follow(l: unknown, newTab: boolean): Promise<void>;
    };
    const opened: unknown[] = [];
    v.leaf.setViewState = async (vs: unknown) => { opened.push(vs); };
    const asText: unknown[] = [], tabs: unknown[] = [];
    v.leaf.openFile = async (f: { path: string }, s?: { eState?: unknown }) => { asText.push([f.path, s?.eState]); };
    Object.assign(app.workspace as object, { getLeaf: (where: unknown) => { tabs.push(where); return v.leaf; } });
    const link = (subpath = "", linkpath = "B") => ({ linkpath, subpath, alias: null, display: "B", embed: false });
    return { v, app, memory, opened, asText, tabs, link };
  }

  it("leaving a note records its zoom, position and folds", async () => {
    const { v, memory } = await setup();
    await v.setState({ file: "B.md" }, {});
    v.zoom = 2; v.pan = { x: 5, y: 6 };
    await v.setState({ file: "A.md" }, {});
    expect(memory.recall("B.md")).toEqual({ zoom: 2, pan: { x: 5, y: 6 }, folds: [] });
  });

  it("following a link opens the target with its remembered state and the heading", async () => {
    const { v, memory, opened, link } = await setup();
    await v.setState({ file: "A.md" }, {});
    memory.remember("B.md", state(2));
    await v.follow(link("#Design"), false);
    expect((opened[0] as { state: unknown }).state).toEqual({ file: "B.md", subpath: "#Design", ...state(2) });
  });

  it("a target with nothing remembered opens as before", async () => {
    const { v, opened, link } = await setup();
    await v.setState({ file: "A.md" }, {});
    await v.follow(link(), false);
    expect((opened[0] as { state: unknown }).state).toEqual({ file: "B.md", subpath: undefined });
  });

  it("an ordinary note opens as text at the heading, also when its map was shown before", async () => {
    const { v, memory, opened, asText, tabs, link } = await setup(false);
    await v.setState({ file: "A.md" }, {});
    memory.remember("B.md", state(2));
    await v.follow(link("#Design"), false);
    await v.follow(link(), true);
    expect([opened, asText, tabs]).toEqual([[], [["B.md", { subpath: "#Design" }], ["B.md", undefined]], ["tab"]]);
  });

  it("a note created from an unresolved link opens as text", async () => {
    const { v, app, opened, asText, link } = await setup();
    const stub = await import("./obsidian-stub");
    Object.assign(app, { fileManager: { getNewFileParent: () => ({ path: "/", isRoot: () => true }) } });
    Object.assign(app.vault as object, { create: async (path: string) => stub.makeFile(path) });
    await v.setState({ file: "A.md" }, {});
    await v.follow(link("", "New"), false);
    expect([opened, asText]).toEqual([[], [["New.md", undefined]]]);
  });

  it("a heading of the note already shown is only revealed, whatever kind of note it is", async () => {
    const { v, opened, asText, link } = await setup(false);
    await v.setState({ file: "A.md" }, {});
    const revealed: string[] = [];
    (v as unknown as { reveal(s: string): void }).reveal = s => { revealed.push(s); };
    await v.follow(link("#Day 2", "A"), false);
    expect([opened, asText, revealed]).toEqual([[], [], ["#Day 2"]]);
  });
});
