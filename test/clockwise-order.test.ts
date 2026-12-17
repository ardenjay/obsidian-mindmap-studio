import { beforeAll, describe, expect, it, vi } from "vitest";
import { findSlot } from "../src/core/dropzone";
import { applyEdit } from "../src/core/edit";
import { onMap } from "../src/core/keymap";
import { layout } from "../src/core/layout";
import { parse, type MindNode } from "../src/core/parse";
import * as stub from "./obsidian-stub";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

// On the map: a over b on the right, e over d over c on the left
const TEXT = "- a\n- b\n- x\n- c\n- d\n- e\n";
const PINS: Record<string, "left" | "right"> = { a: "right", b: "right", x: "right", c: "left", d: "left", e: "left" };
const { root } = parse(TEXT, "Note");
const boxes = layout(root, () => ({ w: 60, h: 20 }), { hGap: 40, vGap: 10 }, () => false, n => PINS[n.text]);
const named = (t: string) => root.children.find(c => c.text === t)!;

describe("clockwise-order 2.1 dropping among the first-level nodes", () => {
  const dragged = named("x");
  const slot = (p: { x: number; y: number }) =>
    findSlot(root, boxes, p, { excluded: n => n === dragged, isCollapsed: () => false, dragKind: "list", maxReach: 120 });
  /** The order in the note after the drop */
  const order = (p: { x: number; y: number }) => {
    const s = slot(p)!;
    const target = s.node === root ? [] : [root.children.indexOf(s.node)];
    const r = applyEdit(TEXT, { type: "drop", path: [2], expect: "x", target, targetExpect: s.node.text, position: s.position });
    return r.ok ? parse(r.text, "").root.children.map(c => c.text).join("") : null;
  };
  const part = (t: string, y: number) => { const b = boxes.get(named(t))!; return { x: b.x + 10, y: b.y + y }; };

  it("over a node on the left: the upper part is after it in the note, the lower part before it", () => {
    expect(slot(part("d", 2))).toEqual({ node: named("d"), position: "after" });
    expect(slot(part("d", 10))).toEqual({ node: named("d"), position: "inside" });
    expect(slot(part("d", 18))).toEqual({ node: named("d"), position: "before" });
  });

  it("over a node on the right, or below the first level on the left: as before", () => {
    expect(slot(part("a", 2))).toEqual({ node: named("a"), position: "before" });
    const r2 = parse("- a\n- b\n  - b1\n  - b2\n", "n").root, b1 = r2.children[1]!.children[0]!;
    const bx = layout(r2, () => ({ w: 60, h: 20 }), { hGap: 40, vGap: 10 }), b = bx.get(b1)!;
    expect(b.side).toBe("left");
    expect(findSlot(r2, bx, { x: b.x + 5, y: b.y + 2 }, { excluded: () => false, isCollapsed: () => false, dragKind: "list", maxReach: 120 }))
      .toEqual({ node: b1, position: "before" });
  });

  it("beside the root on the left, it lands at the pointer's height", () => {
    const x = boxes.get(root)!.x - 15, y = (t: string) => boxes.get(named(t))!.y;
    expect(order({ x, y: y("c") + 25 })).toBe("abxcde");     // below the bottom one
    expect(order({ x, y: y("c") - 5 })).toBe("abcxde");
    expect(order({ x, y: y("d") - 5 })).toBe("abcdxe");
    expect(order({ x, y: y("e") - 5 })).toBe("abcdex");      // above the top one
  });

  it("a heading passes over list items to the next heading", () => {
    const r2 = parse("- l\n# A\n# B\n# C\n", "n").root, [l, , b, c] = r2.children as [MindNode, MindNode, MindNode, MindNode];
    const bx = layout(r2, () => ({ w: 60, h: 20 }), { hGap: 40, vGap: 10 }, () => false, n => (n === c ? "right" : "left"));
    expect(findSlot(r2, bx, { x: bx.get(r2)!.x - 15, y: bx.get(l)!.y + 25 }, { excluded: n => n === c, isCollapsed: () => false, dragKind: "heading", maxReach: 120 }))
      .toEqual({ node: r2.children[1], position: "before" });
    expect(b.text).toBe("B");
  });
});

describe("clockwise-order 2.1 up and down", () => {
  it("swap on a first-level node on the left, and only there", () => {
    expect((["selectUp", "selectDown", "moveUp", "moveDown"] as const).map(a => onMap(a, [3], "left"))).toEqual(["selectDown", "selectUp", "moveDown", "moveUp"]);
    expect(onMap("selectUp", [0], "right")).toBe("selectUp");
    expect(onMap("moveUp", [3, 0], "left")).toBe("moveUp");
    expect(onMap("selectUp", [], "right")).toBe("selectUp");
    expect((["indent", "outdent", "addSibling", "selectParent", "selectChild"] as const).map(a => onMap(a, [3], "left")))
      .toEqual(["indent", "outdent", "addSibling", "selectParent", "selectChild"]);
  });

  it("the map's keys go the way they point", async () => {
    const { MindmapView } = await import("../src/view/MindmapView");
    const leaf = stub.makeLeaf([stub.makeFile("Plan.md")]);
    const file = { text: TEXT.replace("- x\n", "") };
    Object.assign(leaf.app.vault, { read: async () => file.text, process: async (_f: unknown, fn: (t: string) => string) => { file.text = fn(file.text); } });
    const v = new MindmapView(leaf as never) as never as Record<string, unknown> & {
      setState(s: unknown, r: unknown): Promise<void>; run(a: string): Promise<void>; select(n: unknown): void; root: MindNode; selected: MindNode;
    };
    v.stage = { empty() {}, querySelectorAll: () => [] };
    v.render = () => { v.boxes = layout(v.root, () => ({ w: 60, h: 20 }), { hGap: 40, vGap: 10 }, () => false, n => PINS[n.text]); };
    await v.setState({ file: "Plan.md" }, {});
    (v.render as () => void)();
    const press = async (from: string, action: string) => { v.select(v.root.children.find(c => c.text === from)); await v.run(action); return v.selected.text; };
    expect([await press("c", "selectUp"), await press("d", "selectDown"), await press("e", "selectUp")]).toEqual(["d", "c", "e"]);
    expect([await press("b", "selectDown"), await press("c", "selectDown")]).toEqual(["c", "b"]);
    await press("c", "moveUp");
    expect(file.text).toBe("- a\n- b\n- d\n- c\n- e\n");
  });
});
