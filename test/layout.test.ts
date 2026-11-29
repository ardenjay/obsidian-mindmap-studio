import { describe, expect, it } from "vitest";
import { layout, type Box } from "../src/core/layout";
import { parse, type MindNode } from "../src/core/parse";

const md = (...lines: string[]) => lines.join("\n") + "\n";
const OPTS = { hGap: 40, vGap: 10 };
/** 固定寬高：寬度 = 文字長度 × 10 + 20，高 24 */
const size = (n: MindNode) => ({ w: n.text.length * 10 + 20, h: 24 });

function all(root: MindNode): MindNode[] {
  const out: MindNode[] = [];
  const walk = (n: MindNode) => { out.push(n); n.children.forEach(walk); };
  walk(root);
  return out;
}
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const cy = (b: Box) => b.y + b.h / 2;

describe("4.1 版面配置", () => {
  const { root } = parse(md("# A", "- a1", "  - x", "  - y", "  - z", "- a2", "# B", "- b1", "- b2"), "筆記");

  it("右側的子節點在父節點右側、左側的在左側，間距固定", () => {
    const pos = layout(root, size, OPTS);
    for (const n of all(root)) for (const c of n.children) {
      const pc = pos.get(c)!, pn = pos.get(n)!;
      if (pc.side === "right") expect(pc.x).toBe(pn.x + pn.w + OPTS.hGap);
      else expect(pc.x + pc.w + OPTS.hGap).toBe(pn.x);
    }
  });

  it("任兩個節點都不重疊", () => {
    const pos = layout(root, size, OPTS);
    const boxes = [...pos.values()];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      expect(overlap(boxes[i]!, boxes[j]!)).toBe(false);
    }
  });

  it("（根以外的）父節點垂直置中於第一個與最後一個子節點之間", () => {
    const pos = layout(root, size, OPTS);
    for (const n of all(root)) if (n.children.length && n !== root) {
      const first = pos.get(n.children[0]!)!, last = pos.get(n.children[n.children.length - 1]!)!;
      expect(cy(pos.get(n)!)).toBeCloseTo((cy(first) + cy(last)) / 2);
    }
  });

  it("同一側的兄弟依文件順序由上到下", () => {
    const pos = layout(root, size, OPTS);
    for (const n of all(root)) for (let i = 1; i < n.children.length; i++) {
      const a = pos.get(n.children[i - 1]!)!, b = pos.get(n.children[i]!)!;
      if (a.side === b.side) expect(b.y).toBeGreaterThan(a.y);
    }
  });

  it("收合的節點：子孫不出現在版面中，也不佔空間", () => {
    const a1 = root.children[0]!.children[0]!;
    const open = layout(root, size, OPTS);
    const folded = layout(root, size, OPTS, n => n === a1);
    expect(folded.has(a1)).toBe(true);
    expect(a1.children.some(c => folded.has(c))).toBe(false);
    const height = (p: Map<MindNode, Box>) => Math.max(...[...p.values()].map(b => b.y + b.h)) - Math.min(...[...p.values()].map(b => b.y));
    expect(height(folded)).toBeLessThan(height(open));
  });

  it("根在原點", () => {
    const pos = layout(root, size, OPTS);
    expect([pos.get(root)!.x, pos.get(root)!.y]).toEqual([0, 0]);
  });
});

describe("balanced-layout 1.1 左右自動平衡", () => {
  const leaf = { w: 60, h: 20 };
  const sides = (text: string) => {
    const { root } = parse(text, "n");
    const pos = layout(root, () => leaf, { hGap: 40, vGap: 10 });
    return { root, pos, side: (n: MindNode) => pos.get(n)!.side };
  };

  it("四個等高的第一層節點：前兩個右、後兩個左", () => {
    const { root, side } = sides("- a\n- b\n- c\n- d\n");
    expect(root.children.map(side)).toEqual(["right", "right", "left", "left"]);
  });

  it("只有一個第一層節點：全部在右側", () => {
    const { root, pos } = sides("- a\n  - x\n  - y\n");
    for (const b of pos.values()) expect(b.side).toBe("right");
    expect(root.children.length).toBe(1);
  });

  it("高低不一：選總高度最接近的分界", () => {
    // a 有三個子節點（高 80），b c d 各 20：右 a（80）對左 b+c+d（80）
    const { root, side } = sides("- a\n  - x\n  - y\n  - z\n- b\n- c\n- d\n");
    expect(root.children.map(side)).toEqual(["right", "left", "left", "left"]);
  });

  it("平手時右邊多一點", () => {
    const { root, side } = sides("- a\n- b\n- c\n");
    expect(root.children.map(side)).toEqual(["right", "right", "left"]);
  });

  it("左側子樹往左展開：孫節點在子節點左邊，子節點的子孫都標成 left", () => {
    const { root, pos } = sides("- a\n- b\n  - b1\n  - b2\n");
    const b = root.children[1]!;
    expect(pos.get(b)!.side).toBe("left");
    for (const c of b.children) {
      expect(pos.get(c)!.side).toBe("left");
      expect(pos.get(c)!.x + pos.get(c)!.w + 40).toBe(pos.get(b)!.x);
    }
    expect(pos.get(b)!.x + pos.get(b)!.w + 40).toBe(pos.get(root)!.x);
  });

  it("兩側都對根垂直置中、全圖不重疊", () => {
    const { root, pos } = sides("- a\n  - a1\n  - a2\n- b\n- c\n  - c1\n- d\n");
    const boxes = [...pos.values()];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      expect(overlap(boxes[i]!, boxes[j]!)).toBe(false);
    }
    const rootCy = cy(pos.get(root)!);
    for (const side of ["left", "right"] as const) {
      const firsts = root.children.filter(c => pos.get(c)!.side === side).map(c => pos.get(c)!);
      const top = Math.min(...firsts.map(b => b.y)), bottom = Math.max(...firsts.map(b => b.y + b.h));
      expect(Math.abs((top + bottom) / 2 - rootCy)).toBeLessThanOrEqual(25);
    }
  });

  it("根在原點、標成 right", () => {
    const { root, pos } = sides("- a\n- b\n");
    expect([pos.get(root)!.x, pos.get(root)!.y, pos.get(root)!.side]).toEqual([0, 0, "right"]);
  });
});

describe("pinned-sides 2.1 固定側", () => {
  const leaf = { w: 60, h: 20 };
  const run = (text: string, pins: Record<string, "left" | "right">) => {
    const { root } = parse(text, "n");
    const pos = layout(root, () => leaf, { hGap: 40, vGap: 10 }, () => false, n => pins[n.text]);
    return root.children.map(c => `${c.text}:${pos.get(c)!.side}`);
  };

  it("沒有固定時結果與原本相同", () => {
    expect(run("- a\n- b\n- c\n- d\n", {})).toEqual(["a:right", "b:right", "c:left", "d:left"]);
  });

  it("固定在右的節點留在右；其餘計入它的高度後平衡", () => {
    expect(run("- a\n- b\n- c\n- d\n", { d: "right" })).toEqual(["a:right", "b:left", "c:left", "d:right"]);
  });

  it("固定在左的節點留在左", () => {
    expect(run("- a\n- b\n", { a: "left" })).toEqual(["a:left", "b:right"]);
  });

  it("同一側內仍依筆記順序由上到下", () => {
    const { root } = parse("- a\n- b\n- c\n- d\n", "n");
    const pos = layout(root, () => leaf, { hGap: 40, vGap: 10 }, () => false, n => (n.text === "d" ? "right" : undefined));
    const [a, , , d] = root.children;
    expect(pos.get(a!)!.y).toBeLessThan(pos.get(d!)!.y);
  });
});
