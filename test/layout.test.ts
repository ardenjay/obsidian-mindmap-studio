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

  it("每個子節點都在父節點右側，間距固定", () => {
    const pos = layout(root, size, OPTS);
    for (const n of all(root)) for (const c of n.children) {
      expect(pos.get(c)!.x).toBe(pos.get(n)!.x + pos.get(n)!.w + OPTS.hGap);
    }
  });

  it("任兩個節點都不重疊", () => {
    const pos = layout(root, size, OPTS);
    const boxes = [...pos.values()];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      expect(overlap(boxes[i]!, boxes[j]!)).toBe(false);
    }
  });

  it("父節點垂直置中於第一個與最後一個子節點之間", () => {
    const pos = layout(root, size, OPTS);
    for (const n of all(root)) if (n.children.length) {
      const first = pos.get(n.children[0]!)!, last = pos.get(n.children[n.children.length - 1]!)!;
      expect(cy(pos.get(n)!)).toBeCloseTo((cy(first) + cy(last)) / 2);
    }
  });

  it("兄弟依文件順序由上到下", () => {
    const pos = layout(root, size, OPTS);
    for (const n of all(root)) for (let i = 1; i < n.children.length; i++) {
      expect(pos.get(n.children[i]!)!.y).toBeGreaterThan(pos.get(n.children[i - 1]!)!.y);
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
