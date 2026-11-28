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
