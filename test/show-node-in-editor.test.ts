import { beforeAll, describe, expect, it, vi } from "vitest";
import { parse, type MindNode } from "../src/core/parse";
import * as stub from "./obsidian-stub";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

const md = (...lines: string[]) => lines.join("\n") + "\n";

describe("show-node-in-editor 1 Show in editor", () => {
  const plan = stub.makeFile("Plan.md");
  const other = stub.makeFile("Other.md");

  async function setup(editors: stub.MarkdownView[] = [], inMapPane: stub.MarkdownView[] = []) {
    const { MindmapView } = await import("../src/view/MindmapView");
    const leaf = stub.makeLeaf([plan, other], editors, inMapPane);
    const v = new MindmapView(leaf as never);
    await v.setState({ file: "Plan.md" }, {} as never);
    const { root } = parse(md("- a", "- b", "  - c", "- d"), "Plan");
    const show = (n: MindNode) => (v as unknown as { showInEditor(n: MindNode): Promise<void> }).showInEditor(n);
    return { root, show, ws: leaf.app.workspace };
  }

  it("note not open: opens it beside the map at the node's line, focused", async () => {
    const { root, show, ws } = await setup();
    await show(root.children[1]!.children[0]!);
    expect(ws.splits.length).toBe(1);
    const v = ws.splits[0]!.view as stub.MarkdownView;
    expect(v.file).toBe(plan);
    expect(v.editor.cursor).toEqual({ line: 2, ch: 0 });
    expect(v.editor.focused).toBe(true);
    expect(ws.activated.at(-1)).toBe(ws.splits[0]);
  });

  it("note open in another pane behind a tab: brings it forward, no new pane", async () => {
    const ed = stub.makeMarkdownView(plan, "source", 10, false);
    const { root, show, ws } = await setup([ed]);
    await show(root.children[2]!);
    expect(ws.splits.length).toBe(0);
    expect(ed.shown).toBe(true);
    expect(ed.editor.cursor).toEqual({ line: 3, ch: 0 });
    expect(ed.editor.focused).toBe(true);
    expect((ws.activated.at(-1) as { view: unknown }).view).toBe(ed);
  });

  it("note open only in the map's own pane: opens beside the map instead; the root goes to line 0", async () => {
    const ed = stub.makeMarkdownView(plan, "source", 10, false);
    const { root, show, ws } = await setup([ed], [ed]);
    await show(root);
    expect(ws.splits.length).toBe(1);
    expect(ed.shown).toBe(false);
    expect((ws.splits[0]!.view as stub.MarkdownView).editor.cursor).toEqual({ line: 0, ch: 0 });
  });

  it("an editor of another note does not count", async () => {
    const ed = stub.makeMarkdownView(other, "source", 10);
    const { root, show, ws } = await setup([ed]);
    await show(root.children[0]!);
    expect(ws.splits.length).toBe(1);
    expect(ed.editor.cursor).toBeNull();
  });
});
