import { beforeAll, describe, expect, it, vi } from "vitest";
import { readObjects } from "../src/core/objects";
import * as stub from "./obsidian-stub";

const notices: string[] = [];
vi.mock("obsidian", async () => ({ ...await import("./obsidian-stub"), Notice: class { constructor(m: string) { notices.push(m); } } }));

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

const MAP = "---\nmindmap-studio: map\n---\n- a\n- b\n";
const ARROW = MAP.replace("- a", "- a %%mindmap: id=n1%%").replace("- b", "- b %%mindmap: id=n2%%")
  + '\n%%mindmap-objects\n```json\n{\n"a1": { "from": "n1", "to": "n2" }\n}\n```\n%%\n';

async function open(text: string) {
  const { MindmapView } = await import("../src/view/MindmapView");
  const note = stub.makeFile("Plan.md");
  const leaf = stub.makeLeaf([note]);
  const file = { text };
  Object.assign(leaf.app.vault, { read: async () => file.text, process: async (_f: unknown, fn: (t: string) => string) => { file.text = fn(file.text); } });
  const v = new MindmapView(leaf as never) as never as Record<string, unknown> & {
    setState(s: unknown, r: unknown): Promise<void>; onKey(e: unknown): void; onPaste(e: unknown): void; arrowTo(to: unknown): Promise<void>; select(n: unknown): void;
    root: { children: unknown[] }; arrows: unknown[]; arrowFrom: unknown; selectedArrow: string | null; selectedObject: string | null;
  };
  v.stage = { empty() {}, querySelectorAll: () => [] };
  v.render = () => {};
  v.mapPoint = () => ({ x: 500, y: 300 });
  (v.contentEl as Record<string, unknown>).getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
  notices.length = 0;
  await v.setState({ file: "Plan.md" }, {});
  v.boxes = new Map([[v.root, { x: 0, y: 0, w: 100, h: 40 }]]);
  const event = () => ({ target: null, stopped: false, preventDefault() {}, stopPropagation() { this.stopped = true; } });
  const key = (k: string) => { const e = { ...event(), key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false }; v.onKey(e); return e; };
  const paste = (t: string) => { const e = { ...event(), clipboardData: { items: [], getData: () => t } }; v.onPaste(e); return e; };
  return { v, file, key, paste };
}
const settle = () => new Promise(r => setTimeout(r, 10));

describe("web-on-map 3.1 pasting an address", () => {
  it("with nothing selected it becomes a page where the pointer is", async () => {
    const { file, paste } = await open(MAP);
    expect(paste("https://example.com/a").stopped).toBe(true);
    await settle();
    expect(readObjects(file.text).objects).toEqual([{ id: "m1", link: "https://example.com/a", x: 450, y: 280, w: 480, h: 360, node: null }]);
  });

  it("other text, and an address while a node is selected, are left alone", async () => {
    const { v, file, paste } = await open(MAP);
    expect(paste("see https://example.com/a").stopped).toBe(false);
    v.select(v.root.children[0]);
    expect(paste("https://example.com/a").stopped).toBe(false);
    await settle();
    expect(file.text).toBe(MAP);
  });

  it("an ordinary note is not changed and the user is told why", async () => {
    const { file, paste } = await open("- a\n");
    paste("https://example.com/a");
    await settle();
    expect(file.text).toBe("- a\n");
    expect(notices.at(-1)).toContain("map file");
  });
});

describe("map-arrows 3.2 drawing and keys", () => {
  it("the click after the menu item makes the arrow and selects it", async () => {
    const { v, file } = await open(MAP);
    v.arrowFrom = { path: [0], expect: "a" };
    await v.arrowTo({ path: [1], expect: "b" });
    expect(file.text).toBe(ARROW);
    expect([v.arrowFrom, v.selectedArrow]).toEqual([null, "a1"]);
    v.arrowFrom = { path: [0], expect: "a" };
    await v.arrowTo({ path: [1], expect: "b" });
    expect(file.text).toBe(ARROW);
    expect(notices.at(-1)).toContain("already an arrow");
  });

  it("empty space or Esc cancels", async () => {
    const { v, file, key } = await open(MAP);
    v.arrowFrom = { path: [0], expect: "a" };
    await v.arrowTo(null);
    expect(v.arrowFrom).toBeNull();
    v.arrowFrom = { path: [0], expect: "a" };
    key("Escape");
    expect([v.arrowFrom, file.text]).toEqual([null, MAP]);
  });

  it("Delete removes the selected arrow, no node; other node keys do nothing", async () => {
    const { v, file, key } = await open(ARROW);
    v.selectedArrow = "a1";
    expect(["Tab", "Enter", "ArrowUp"].map(k => key(k).stopped)).toEqual([true, true, true]);
    await settle();
    expect(file.text).toBe(ARROW);
    key("Delete");
    await settle();
    expect([file.text, v.selectedArrow]).toEqual([MAP, null]);
  });

  it("an ordinary note draws no arrows", async () => {
    const { v } = await open(ARROW.replace("mindmap-studio: map", "tags: x"));
    expect(v.arrows).toEqual([]);
  });
});
