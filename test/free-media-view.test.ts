import { beforeAll, describe, expect, it, vi } from "vitest";
import { readObjects } from "../src/core/objects";
import * as stub from "./obsidian-stub";

const notices: string[] = [];
vi.mock("obsidian", async () => ({ ...await import("./obsidian-stub"), Notice: class { constructor(m: string) { notices.push(m); } } }));

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

const BLOCK = '\n%%mindmap-objects\nm1: [[a.png]]\n```json\n{\n"m1": { "x": 1, "y": 2, "w": 30, "h": 20 }\n}\n```\n%%\n';
const MAP = "---\nmindmap-studio: map\n---\n- a\n" + BLOCK;

async function open(text: string) {
  const { MindmapView } = await import("../src/view/MindmapView");
  const note = stub.makeFile("Plan.md"), pic = stub.makeFile("a.png");
  const leaf = stub.makeLeaf([note]);
  const file = { text, attachments: 0 };
  Object.assign(leaf.app.vault, {
    read: async () => file.text,
    process: async (_f: unknown, fn: (t: string) => string) => { file.text = fn(file.text); },
    createBinary: async () => { file.attachments++; return pic; },
  });
  const v = new MindmapView(leaf as never) as never as Record<string, unknown> & {
    setState(s: unknown, r: unknown): Promise<void>; onKey(e: unknown): void; addObjects(f: unknown[], at: unknown): Promise<void>;
    objects: unknown[]; isMap: boolean; selectedObject: string | null; attaching: string | null;
  };
  // No DOM here: the map is read and edited, not drawn
  v.stage = { empty() {}, querySelectorAll: () => [] };
  v.render = () => {};
  notices.length = 0;
  await v.setState({ file: "Plan.md" }, {});
  const key = (k: string, o = {}) => {
    const e = { key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, target: null, stopped: false,
      preventDefault() {}, stopPropagation() { this.stopped = true; }, ...o };
    v.onKey(e);
    return e;
  };
  return { v, file, key };
}

describe("free-media 4.3 keys with an object selected", () => {
  it("Delete removes the object, not a node; undo brings it back", async () => {
    const { v, file, key } = await open(MAP);
    v.selectedObject = "m1";
    key("Delete");
    await vi.waitFor(() => expect(readObjects(file.text).objects).toEqual([]));
    expect(file.text).toContain("- a\n");
    await vi.waitFor(() => expect(v.objects).toEqual([]));
    key("z", { ctrlKey: true });
    await vi.waitFor(() => expect(file.text).toBe(MAP));
  });

  it("node keys do nothing, and do not reach Obsidian", async () => {
    const { v, file, key } = await open(MAP);
    v.selectedObject = "m1";
    expect(["Tab", "Enter", "F2", " ", "ArrowUp"].map(k => key(k).stopped)).toEqual([true, true, true, true, true]);
    await new Promise(r => setTimeout(r, 10));
    expect(file.text).toBe(MAP);
  });

  it("Esc first cancels attaching, then the selection", async () => {
    const { v, key } = await open(MAP);
    v.selectedObject = "m1";
    v.attaching = "m1";
    key("Escape");
    expect([v.attaching, v.selectedObject]).toEqual([null, "m1"]);
    key("Escape");
    expect(v.selectedObject).toBeNull();
  });
});

describe("free-media 5.1 where objects can be added", () => {
  const blob = { blob: new Blob(["x"]), name: "a.png" };
  it("an ordinary note is not changed, and no file is saved", async () => {
    const { v, file } = await open("- a\n" + BLOCK);
    expect([v.isMap, v.objects]).toEqual([false, []]);
    await v.addObjects([blob], { x: 0, y: 0 });
    expect([file.text, file.attachments]).toEqual(["- a\n" + BLOCK, 0]);
    expect(notices.at(-1)).toContain("Turn current note into a map file");
    expect(notices.at(-1)).toContain("Create mindmap from current note");
  });

  it("unreadable data: told once on opening, and nothing is saved", async () => {
    const bad = MAP.replace('"w": 30', '"w": ');
    const { v, file } = await open(bad);
    expect(notices.filter(n => n.includes("cannot be read"))).toHaveLength(1);
    await v.addObjects([blob], { x: 0, y: 0 });
    expect([file.text, file.attachments]).toEqual([bad, 0]);
    expect(notices.filter(n => n.includes("cannot be read"))).toHaveLength(2);
  });
});
