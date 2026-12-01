import { beforeAll, describe, expect, it, vi } from "vitest";
import { parse } from "../src/core/parse";
import { sourceLine } from "../src/core/selection";
import * as stub from "./obsidian-stub";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

// The view measures text with a canvas created at construction; node has no DOM
beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

const md = (...lines: string[]) => lines.join("\n") + "\n";

describe("follow-in-editor 1.1 sourceLine", () => {
  it("a list item and a heading give their own line", () => {
    const { root } = parse(md("# A", "- a1", "  - a2"), "n");
    expect(sourceLine(root.children[0]!)).toBe(0);
    expect(sourceLine(root.children[0]!.children[0]!.children[0]!)).toBe(2);
  });

  it("the root gives the first line", () => {
    const { root } = parse(md("- a", "- b"), "n");
    expect(sourceLine(root)).toBe(0);
  });

  it("front matter keeps the real line", () => {
    const { root } = parse(md("---", "tags: x", "---", "- a"), "n");
    expect(sourceLine(root.children[0]!)).toBe(3);
  });
});

describe("follow-in-editor 2.1 the open editors follow the selected node", () => {
  const plan = stub.makeFile("Plan.md");
  const other = stub.makeFile("Other.md");

  async function setup(editors: (stub.MarkdownView | stub.Deferred)[], inMapPane: (stub.MarkdownView | stub.Deferred)[] = []) {
    const { MindmapView } = await import("../src/view/MindmapView");
    const leaf = stub.makeLeaf([plan, other], editors, inMapPane);
    const v = new MindmapView(leaf as never);
    await v.setState({ file: "Plan.md" }, {} as never);
    const { root } = parse(md("- a", "- b", "  - c"), "Plan");
    const follow = (n: unknown) => (v as unknown as { followInEditors(n: unknown): Promise<void> }).followInEditors(n);
    return { root, follow, ws: leaf.app.workspace, leaf };
  }

  it("moves the cursor to the start of the node's line and centres it, without focusing", async () => {
    const ed = stub.makeMarkdownView(plan, "source", 10);
    const { root, follow } = await setup([ed]);
    await follow(root.children[1]!.children[0]!);
    expect(ed.editor.cursor).toEqual({ line: 2, ch: 0 });
    expect(ed.editor.scrolled).toEqual([{ from: { line: 2, ch: 0 }, to: { line: 2, ch: 0 } }, true]);
    expect(ed.editor.focused).toBe(false);
  });

  it("leaves editors of other notes alone", async () => {
    const ed = stub.makeMarkdownView(other, "source", 10);
    const { root, follow } = await setup([ed]);
    await follow(root.children[1]!);
    expect(ed.editor.cursor).toBeNull();
    expect(ed.editor.scrolled).toBeNull();
  });

  it("scrolls the reading view in reading mode", async () => {
    const ed = stub.makeMarkdownView(plan, "preview", 10);
    const { root, follow } = await setup([ed]);
    await follow(root.children[1]!);
    expect(ed.previewMode.scroll).toBe(1);
    expect(ed.editor.cursor).toBeNull();
  });

  it("clamps the line to the editor's last line", async () => {
    const ed = stub.makeMarkdownView(plan, "source", 1);
    const { root, follow } = await setup([ed]);
    await follow(root.children[1]!.children[0]!);
    expect(ed.editor.cursor).toEqual({ line: 1, ch: 0 });
  });

  it("follows every open editor of the note", async () => {
    const a = stub.makeMarkdownView(plan, "source", 10), b = stub.makeMarkdownView(plan, "source", 10);
    const { root, follow } = await setup([a, b]);
    await follow(root);
    expect(a.editor.cursor).toEqual({ line: 0, ch: 0 });
    expect(b.editor.cursor).toEqual({ line: 0, ch: 0 });
  });

  it("an editor that is shown is not revealed and the map is not re-activated", async () => {
    const ed = stub.makeMarkdownView(plan, "source", 10);
    const { root, follow, ws } = await setup([ed]);
    await follow(root.children[1]!);
    expect(ws.revealed).toEqual([]);
    expect(ws.activated).toEqual([]);
  });

  it("a background tab of the note is brought to the front, followed, and the map takes focus back", async () => {
    const shownOther = stub.makeMarkdownView(other, "source", 10);
    const hidden = stub.makeMarkdownView(plan, "source", 10, false);
    const { root, follow, ws, leaf } = await setup([shownOther, hidden]);
    await follow(root.children[1]!);
    expect(ws.revealed.length).toBe(1);
    expect(hidden.shown).toBe(true);
    expect(hidden.editor.cursor).toEqual({ line: 1, ch: 0 });
    expect(ws.activated).toEqual([leaf]);
  });

  it("a deferred tab of the note is loaded by revealing it, then followed", async () => {
    const loaded = stub.makeMarkdownView(plan, "source", 10, false);
    const { root, follow, ws } = await setup([stub.makeDeferred(loaded)]);
    await follow(root.children[1]!.children[0]!);
    expect(ws.revealed.length).toBe(1);
    expect(loaded.editor.cursor).toEqual({ line: 2, ch: 0 });
  });
});

describe("follow-same-pane 1.1 a tab in the map's own pane is not brought forward", () => {
  const plan = stub.makeFile("Plan.md");

  async function setup(editors: (stub.MarkdownView | stub.Deferred)[], inMapPane: (stub.MarkdownView | stub.Deferred)[]) {
    const { MindmapView } = await import("../src/view/MindmapView");
    const leaf = stub.makeLeaf([plan], editors, inMapPane);
    const v = new MindmapView(leaf as never);
    await v.setState({ file: "Plan.md" }, {} as never);
    const { root } = parse(md("- a", "- b"), "Plan");
    const follow = (n: unknown) => (v as unknown as { followInEditors(n: unknown): Promise<void> }).followInEditors(n);
    return { root, follow, ws: leaf.app.workspace };
  }

  it("the map stays shown, and a loaded editor there still follows", async () => {
    const hidden = stub.makeMarkdownView(plan, "source", 10, false);
    const { root, follow, ws } = await setup([hidden], [hidden]);
    await follow(root.children[1]!);
    expect(ws.revealed).toEqual([]);
    expect(ws.activated).toEqual([]);
    expect(hidden.shown).toBe(false);
    expect(hidden.editor.cursor).toEqual({ line: 1, ch: 0 });
  });

  it("a deferred tab there stays as it is", async () => {
    const loaded = stub.makeMarkdownView(plan, "source", 10, false);
    const deferred = stub.makeDeferred(loaded);
    const { root, follow, ws } = await setup([deferred], [deferred]);
    await follow(root.children[1]!);
    expect(ws.revealed).toEqual([]);
    expect(loaded.editor.cursor).toBeNull();
  });

  it("with tabs in both panes, the one in the other pane is brought forward", async () => {
    const same = stub.makeMarkdownView(plan, "source", 10, false);
    const away = stub.makeMarkdownView(plan, "source", 10, false);
    const { root, follow, ws } = await setup([same, away], [same]);
    await follow(root.children[1]!);
    expect(ws.revealed).toHaveLength(1);
    expect([same.shown, away.shown]).toEqual([false, true]);
  });
});
