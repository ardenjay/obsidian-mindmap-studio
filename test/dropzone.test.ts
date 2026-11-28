import { describe, expect, it } from "vitest";
import { dropZone, hitTest } from "../src/core/dropzone";
import type { Box } from "../src/core/layout";

const box: Box = { x: 100, y: 100, w: 80, h: 40 };

describe("drag-reorder 2.1 游標在外框中的位置 → 落點", () => {
  it("上 30% before、中間 inside、下 30% after", () => {
    expect(dropZone(box, 100, false)).toBe("before");
    expect(dropZone(box, 111, false)).toBe("before");
    expect(dropZone(box, 120, false)).toBe("inside");
    expect(dropZone(box, 129, false)).toBe("after");
    expect(dropZone(box, 140, false)).toBe("after");
  });

  it("根節點只有 inside", () => {
    expect(dropZone(box, 100, true)).toBe("inside");
    expect(dropZone(box, 140, true)).toBe("inside");
  });
});

describe("drag-reorder 2.3 以原版面判定目標", () => {
  const a = { id: "a" }, b = { id: "b" };
  const boxes = new Map<object, Box>([[a, { x: 0, y: 0, w: 50, h: 20 }], [b, { x: 0, y: 30, w: 50, h: 20 }]]);

  it("游標落在哪個外框就是哪個節點，連同區段", () => {
    expect(hitTest(boxes, { x: 10, y: 2 }, () => false)).toEqual({ node: a, position: "before" });
    expect(hitTest(boxes, { x: 10, y: 48 }, () => false)).toEqual({ node: b, position: "after" });
  });

  it("不在任何節點上回 null", () => {
    expect(hitTest(boxes, { x: 10, y: 25 }, () => false)).toBeNull();
    expect(hitTest(boxes, { x: 60, y: 5 }, () => false)).toBeNull();
  });

  it("可以排除節點（被拖的節點本身）", () => {
    expect(hitTest(boxes, { x: 10, y: 5 }, () => false, n => n === a)).toBeNull();
  });
});

import { findSlot } from "../src/core/dropzone";
import { layout as lay } from "../src/core/layout";
import { parse as P, type MindNode } from "../src/core/parse";

describe("drag-reorder 5.1 findSlot：空白處也能判定落點", () => {
  // 根 → TSMC（子：SW、HW）、Camera、FW（被拖的）
  const { root } = P("- TSMC\n  - SW\n  - HW\n- Camera\n- FW\n  - Flash\n", "Parts");
  const boxes = lay(root, n => ({ w: 60, h: 20 }), { hGap: 40, vGap: 10 });
  const [tsmc, camera, fw] = root.children as [MindNode, MindNode, MindNode];
  const [sw, hw] = tsmc.children as [MindNode, MindNode];
  const excluded = new Set<MindNode>([fw, fw.children[0]!]);
  const opts = { excluded: (n: MindNode) => excluded.has(n), isCollapsed: () => false, dragKind: "list" as const, maxReach: 120 };
  const b = (n: MindNode) => boxes.get(n)!;

  it("游標在節點上：照上／中／下區段", () => {
    expect(findSlot(root, boxes, { x: b(camera).x + 5, y: b(camera).y + 1 }, opts)).toEqual({ node: camera, position: "before" });
    expect(findSlot(root, boxes, { x: b(camera).x + 5, y: b(camera).y + 10 }, opts)).toEqual({ node: camera, position: "inside" });
  });

  it("空白處：左側最近的節點當父節點，依高度插在子節點之間（影片的情境）", () => {
    // 在 TSMC 右側、SW 左方的空白，高度在 SW 之上 → 插在 SW 之前
    const p = { x: b(sw).x - 10, y: b(sw).y - 4 };
    expect(findSlot(root, boxes, p, opts)).toEqual({ node: sw, position: "before" });
    // 高度在 SW 與 HW 之間 → 插在 HW 之前
    expect(findSlot(root, boxes, { x: b(sw).x - 10, y: (b(sw).y + b(sw).h + b(hw).y) / 2 + 3 }, opts)).toEqual({ node: hw, position: "before" });
    // 高度在最後一個子節點之下 → 成為 TSMC 的最後一個子節點
    expect(findSlot(root, boxes, { x: b(sw).x - 10, y: b(hw).y + b(hw).h + 2 }, opts)).toEqual({ node: tsmc, position: "inside" });
  });

  it("沒有子節點的節點右側空白 → 成為它的子節點", () => {
    expect(findSlot(root, boxes, { x: b(camera).x + b(camera).w + 15, y: b(camera).y + 10 }, opts)).toEqual({ node: camera, position: "inside" });
  });

  it("左側太遠沒有節點 → null", () => {
    expect(findSlot(root, boxes, { x: b(sw).x + b(sw).w + 500, y: b(sw).y }, opts)).toBeNull();
    expect(findSlot(root, boxes, { x: b(root).x - 30, y: b(root).y }, opts)).toBeNull();
  });

  it("被拖的子樹不當目標、也不當父節點", () => {
    const p = { x: b(fw).x + b(fw).w + 10, y: b(fw).y + 10 };
    const r = findSlot(root, boxes, p, opts);
    expect(r?.node === fw || r?.node === fw.children[0]).toBe(false);
  });

  it("拖標題時跳過清單子節點；父節點是清單時不能放", () => {
    const { root: r2 } = P("# A\n- a1\n## B\n", "n");
    const bx = lay(r2, () => ({ w: 60, h: 20 }), { hGap: 40, vGap: 10 });
    const a = r2.children[0]!, a1 = a.children[0]!, bb = a.children[1]!;
    const o = { excluded: () => false, isCollapsed: () => false, dragKind: "heading" as const, maxReach: 120 };
    // 高度在 a1 之上（清單）→ 改插在第一個標題子節點 B 之前
    expect(findSlot(r2, bx, { x: bx.get(a1)!.x - 10, y: bx.get(a1)!.y - 3 }, o)).toEqual({ node: bb, position: "before" });
    // a1 右側空白：父節點是清單 → 標題不能放
    expect(findSlot(r2, bx, { x: bx.get(a1)!.x + 75, y: bx.get(a1)!.y + 10 }, o)).toBeNull();
  });
});
