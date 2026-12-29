import { describe, expect, it } from "vitest";
import { addTag, cleanTag, findTags, removeTag, tagColour, TAG_PALETTE } from "../src/core/tags";
import { normalizeSettings } from "../src/core/appearance";
import { applyEdit } from "../src/core/edit";

const tags = (t: string) => findTags(t).map(x => x.tag);

describe("tag-colours 1.1 findTags", () => {
  it("tags as Obsidian reads them, in order", () => {
    expect(tags("#idea and #topic/sub-1, then #a_b")).toEqual(["idea", "topic/sub-1", "a_b"]);
    expect(tags("中文 #想法 #日本語")).toEqual(["想法", "日本語"]);
    expect(findTags("x #idea")[0]).toEqual({ tag: "idea", index: 2, raw: "#idea" });
  });
  it("not after a letter, not only digits, not a heading mark", () => {
    expect(tags("issue #12 a#b C# #1984 #")).toEqual([]);
    expect(tags("#2024年")).toEqual(["2024年"]);
  });
  it("not in code, formulas, links or comments", () => {
    expect(tags("`#x` $#y$ [[N#h]] [a](N.md#z) [[A|#b]] %%#c%% #ok")).toEqual(["ok"]);
  });
  it("punctuation ends a tag", () => {
    expect(tags("#idea, #two. (#three)")).toEqual(["idea", "two"]);
  });
});

describe("tag-colours 1.1 tagColour", () => {
  it("the same tag has the same palette colour, case ignored", () => {
    const c = tagColour("idea", {});
    expect(TAG_PALETTE).toContain(c);
    expect(tagColour("Idea", {})).toBe(c);
  });
  it("tags spread over the palette", () => {
    const used = new Set(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"].map(t => tagColour(t, {})));
    expect(used.size).toBeGreaterThan(4);
  });
  it("a set colour wins; a nested tag takes its parent's set colour unless it has one", () => {
    const set = { topic: "#ff0000", "topic/own": "#00ff00" };
    expect([tagColour("topic", set), tagColour("Topic/sub/deep", set), tagColour("topic/own", set)]).toEqual(["#ff0000", "#ff0000", "#00ff00"]);
    expect(tagColour("other/sub", set)).toBe(tagColour("other/sub", {}));
  });
});

describe("tag-colours 1.1 adding and removing", () => {
  it("cleanTag accepts what a person types, or null", () => {
    expect([cleanTag(" #idea "), cleanTag("my idea"), cleanTag("a/b"), cleanTag("123"), cleanTag("#"), cleanTag("a,b")])
      .toEqual(["idea", "my-idea", "a/b", null, null, null]);
  });
  it("addTag appends once", () => {
    expect([addTag("Plan", "idea"), addTag("Plan #idea", "idea"), addTag("Plan #IDEA", "idea"), addTag("", "idea")])
      .toEqual(["Plan #idea", "Plan #idea", "Plan #IDEA", "#idea"]);
  });
  it("removeTag takes the tag and the space before it out, wherever it is", () => {
    expect([removeTag("Plan #idea", "idea"), removeTag("#idea Plan", "idea"), removeTag("a #Idea b #idea", "idea"), removeTag("a #idea/sub", "idea")])
      .toEqual(["Plan", "Plan", "a b", "a #idea/sub"]);
  });
});

describe("tag-colours 1.2 settings", () => {
  it("tag colours default on, and only valid colours are kept", () => {
    const s = normalizeSettings({ tagColours: false, tagColourMap: { idea: "#AA00ff", bad: "red", "": "#000000", "#x": "#111111" } });
    expect([normalizeSettings({}).tagColours, s.tagColours, s.tagColourMap]).toEqual([true, false, { idea: "#aa00ff", x: "#111111" }]);
    expect(normalizeSettings({ tagColourMap: "nope" }).tagColourMap).toEqual({});
  });
});

describe("tag-colours 2.1 setTag edit", () => {
  const NOTE = "---\nmindmap-right: [\"Plan\"]\n---\n- Plan %%mindmap: hide%%\n- Do\n  - [ ] task\n# Head\n";
  const op = (add: boolean, tag = "idea") => {
    const x = add ? "" : " #idea";
    return { type: "setTag" as const, path: [0], expect: "Plan" + x, tag, add,
      also: [{ path: [1, 0], expect: "task" + x }, { path: [2], expect: "Head" + x }] };
  };
  it("adds to every node, before a mindmap comment, and keeps the pinned side", () => {
    const r = applyEdit(NOTE, op(true));
    expect(r.ok && r.text).toBe("---\nmindmap-right: [\"Plan #idea\"]\n---\n- Plan #idea %%mindmap: hide%%\n- Do\n  - [ ] task #idea\n# Head #idea\n");
  });
  it("removes from every node", () => {
    const tagged = (applyEdit(NOTE, op(true)) as { text: string }).text;
    const r = applyEdit(tagged, op(false));
    expect(r.ok && r.text).toBe(NOTE);
  });
  it("refuses a stale target or the root", () => {
    expect(applyEdit(NOTE, { ...op(true), also: [{ path: [1], expect: "Gone" }] }).ok).toBe(false);
    expect(applyEdit(NOTE, { ...op(true), path: [], expect: "" }).ok).toBe(false);
  });
});

describe("tag-colours 2.1 on the view", () => {
  async function open(text: string) {
    const { vi } = await import("vitest");
    vi.doMock("obsidian", async () => await import("./obsidian-stub"));
    (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const leaf = stub.makeLeaf([stub.makeFile("Plan.md")]);
    const file = { text };
    Object.assign(leaf.app.vault, { read: async () => file.text, process: async (_f: unknown, fn: (t: string) => string) => { file.text = fn(file.text); } });
    type N = { text: string; children: N[] };
    const v = new MindmapView(leaf as never) as never as Record<string, unknown> & {
      setState(s: unknown, r: unknown): Promise<void>; onKey(e: unknown): void; setTag(ns: N[], tag: string, add: boolean): Promise<void>;
      root: N; picked: Set<N>; collapsed: Set<N>; run(a: string): Promise<void>;
    };
    v.stage = { empty() {}, querySelectorAll: () => [] };
    v.render = () => {};
    await v.setState({ file: "Plan.md" }, {});
    const key = (k: string, shiftKey = false) => { const e = { key: k, target: null, altKey: false, ctrlKey: false, metaKey: false, shiftKey, preventDefault() {}, stopPropagation() {} }; v.onKey(e); };
    return { v, file, key };
  }
  const TEXT = "- a\n  - a1\n- b\n  - b1\n";

  it("tags the nodes in one edit; folds and picks stay; one undo takes it back", async () => {
    const { v, file } = await open(TEXT);
    const [a, b] = v.root.children;
    v.picked = new Set([a!, b!.children[0]!]);
    v.collapsed = new Set([a!]);
    await v.setTag([...v.picked], "idea", true);
    expect(file.text).toBe("- a #idea\n  - a1\n- b\n  - b1 #idea\n");
    expect([[...v.picked].map(n => n.text).sort(), [...v.collapsed].map(n => n.text)]).toEqual([["a #idea", "b1 #idea"], ["a #idea"]]);
    await v.run("undo");
    expect(file.text).toBe(TEXT);
  });

  it("Esc drops the picks", async () => {
    const { v, key } = await open(TEXT);
    v.picked = new Set([v.root.children[0]!]);
    key("Escape");
    expect(v.picked.size).toBe(0);
  });
});

describe("tag-colours 3.1 colour from the map", () => {
  it("choosing a colour saves it for the tag, and Use its own colour takes it out", async () => {
    const { vi } = await import("vitest");
    vi.doMock("obsidian", async () => await import("./obsidian-stub"));
    (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const { DEFAULT_SETTINGS } = await import("../src/core/appearance");
    let prefs: typeof DEFAULT_SETTINGS = { ...DEFAULT_SETTINGS, tagColourMap: { other: "#000000" } };
    const saved: unknown[] = [];
    const save = async (patch: Partial<typeof prefs>) => { saved.push(patch); prefs = { ...prefs, ...patch }; };
    const v = new MindmapView(stub.makeLeaf([]) as never, () => prefs, undefined, save) as never as { setTagColour(tag: string, c: string | null): Promise<void> };
    await v.setTagColour("Idea", "#00AA00");
    await v.setTagColour("other", null);
    expect(saved).toEqual([{ tagColourMap: { other: "#000000", idea: "#00aa00" } }, { tagColourMap: { idea: "#00aa00" } }]);
  });
});
