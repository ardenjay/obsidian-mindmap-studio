import { describe, expect, it } from "vitest";
import { applyEdit, type EditOp } from "../src/core/edit";
import { parse, type MindNode } from "../src/core/parse";
import { previewDrop } from "../src/core/preview";

const md = (...lines: string[]) => lines.join("\n") + "\n";
const shape = (n: MindNode): unknown => (n.children.length ? [n.text, ...n.children.map(shape)] : n.text);

describe("drag-reorder 3.1 預覽放下後的結果", () => {
  const t = md("- a", "- b", "- c");
  const op: Extract<EditOp, { type: "drop" }> = { type: "drop", path: [2], expect: "c", target: [0], targetExpect: "a", position: "before" };

  it("回傳放下後的樹，與實際寫回後重新剖析的樹相同", () => {
    const p = previewDrop(t, "筆記", op)!;
    const applied = applyEdit(t, op);
    expect(applied.ok).toBe(true);
    expect(shape(p.root)).toEqual(shape(parse(applied.ok ? applied.text : "", "筆記").root));
    expect(shape(p.root)).toEqual(["筆記", "c", "a", "b"]);
  });

  it("指出被拖的節點在新樹裡是哪一個（畫預覽色用）", () => {
    const p = previewDrop(t, "筆記", op)!;
    expect(p.moved.text).toBe("c");
    expect(p.root.children[0]).toBe(p.moved);
  });

  it("不可放置或節點對不上時回 null", () => {
    expect(previewDrop(md("# A", "- a"), "n", { type: "drop", path: [0, 0], expect: "a", target: [0], targetExpect: "A", position: "before" })).toBeNull();
    expect(previewDrop(t, "n", { ...op, expect: "不是c" })).toBeNull();
  });
});

import { withPlaceholder } from "../src/core/preview";

describe("drag-reorder 5.3 原位置的佔位節點", () => {
  it("在原父節點、原索引插入佔位節點", () => {
    const t = md("- Hardware", "  - SW", "- FW", "  - Flash", "- Camera");
    const old = parse(t, "Parts").root;
    const op: Extract<EditOp, { type: "drop" }> = { type: "drop", path: [1], expect: "FW", target: [0, 0], targetExpect: "SW", position: "before" };
    const pv = previewDrop(t, "Parts", op)!;
    const r = withPlaceholder(pv.root, old, [1], pv.moved);
    expect(r).not.toBeNull();
    expect(pv.root.children.map(c => (c === r ? "▮" : c.text))).toEqual(["Hardware", "▮", "Camera"]);
    expect(pv.root.children[0]!.children.map(c => c.text)).toEqual(["FW", "SW"]);
  });

  it("搬到同一個父節點的更前面時，佔位節點排在它後面的原位置", () => {
    const t = md("- a", "- b", "- c");
    const old = parse(t, "n").root;
    const op: Extract<EditOp, { type: "drop" }> = { type: "drop", path: [2], expect: "c", target: [0], targetExpect: "a", position: "before" };
    const pv = previewDrop(t, "n", op)!;
    const r = withPlaceholder(pv.root, old, [2], pv.moved);
    expect(pv.root.children.map(c => (c === r ? "▮" : c.text))).toEqual(["c", "a", "b", "▮"]);
  });

  it("找不回原父節點時不插、回 null", () => {
    const old = parse(md("- a", "  - x"), "n").root;
    const unrelated = parse(md("- 別的"), "n").root;
    expect(withPlaceholder(unrelated, old, [0, 0], unrelated.children[0]!)).toBeNull();
  });
});
