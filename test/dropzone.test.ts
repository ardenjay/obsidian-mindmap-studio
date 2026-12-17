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

describe("drag-reorder 5.1 ＋ balanced-layout 2.1 findSlot", () => {
  // 第一層：Hardware（高 50）在右；Camera（高 50）、FW（被拖的）在左
  const { root } = P("- Hardware\n  - SW\n  - HW\n- Camera\n  - C1\n  - C2\n- FW\n  - Flash\n", "Parts");
  const boxes = lay(root, () => ({ w: 60, h: 20 }), { hGap: 40, vGap: 10 });
  const [hardware, camera, fw] = root.children as [MindNode, MindNode, MindNode];
  const [sw, hw] = hardware.children as [MindNode, MindNode];
  const [c1, c2] = camera.children as [MindNode, MindNode];
  const excluded = new Set<MindNode>([fw, fw.children[0]!]);
  const opts = { excluded: (n: MindNode) => excluded.has(n), isCollapsed: () => false, dragKind: "list" as const, maxReach: 120 };
  const b = (n: MindNode) => boxes.get(n)!;

  it("版面前提：Hardware 在右，Camera 與 FW 在左", () => {
    expect([b(hardware).side, b(camera).side, b(fw).side]).toEqual(["right", "left", "left"]);
  });

  it("游標在節點上：照上／中／下區段；左側第一層的順序往上，所以上緣是 after（clockwise-order）", () => {
    expect(findSlot(root, boxes, { x: b(camera).x + 5, y: b(camera).y + 1 }, opts)).toEqual({ node: camera, position: "after" });
    expect(findSlot(root, boxes, { x: b(camera).x + 5, y: b(camera).y + 10 }, opts)).toEqual({ node: camera, position: "inside" });
  });

  it("右側空白處：左側最近的節點當父節點，依高度插在子節點之間（影片的情境）", () => {
    expect(findSlot(root, boxes, { x: b(sw).x - 10, y: b(sw).y - 4 }, opts)).toEqual({ node: sw, position: "before" });
    expect(findSlot(root, boxes, { x: b(sw).x - 10, y: (b(sw).y + b(sw).h + b(hw).y) / 2 + 3 }, opts)).toEqual({ node: hw, position: "before" });
    expect(findSlot(root, boxes, { x: b(sw).x - 10, y: b(hw).y + b(hw).h + 2 }, opts)).toEqual({ node: hardware, position: "inside" });
  });

  it("左側空白處：右側最近的節點當父節點", () => {
    const gapX = (b(c1).x + b(c1).w + b(camera).x) / 2;
    expect(findSlot(root, boxes, { x: gapX, y: b(c1).y - 4 }, opts)).toEqual({ node: c1, position: "before" });
    expect(findSlot(root, boxes, { x: gapX, y: b(c2).y + b(c2).h + 2 }, opts)).toEqual({ node: camera, position: "inside" });
  });

  it("葉節點朝外一側的空白 → 成為它的子節點（右側往右、左側往左）", () => {
    expect(findSlot(root, boxes, { x: b(sw).x + b(sw).w + 15, y: b(sw).y + 10 }, opts)).toEqual({ node: sw, position: "inside" });
    expect(findSlot(root, boxes, { x: b(c1).x - 15, y: b(c1).y + 10 }, opts)).toEqual({ node: c1, position: "inside" });
  });

  it("根的右側：超過右側最後一個 → 插在左側第一個之前（分界處）", () => {
    const p = { x: b(root).x + b(root).w + 15, y: b(hardware).y + b(hardware).h + 30 };
    expect(findSlot(root, boxes, p, opts)).toEqual({ node: camera, position: "before" });
  });

  it("根的左側：只看左側的第一層；在最上面之上 → 成為根的最後一個子節點；在最下面之下 → 插在左側第一個之前（clockwise-order）", () => {
    expect(findSlot(root, boxes, { x: b(root).x - 15, y: b(camera).y - 5 }, opts)?.node).toBe(root);
    expect(findSlot(root, boxes, { x: b(root).x - 15, y: b(camera).y + 40 }, opts)).toEqual({ node: camera, position: "before" });
  });

  it("兩側太遠都沒有節點 → null", () => {
    expect(findSlot(root, boxes, { x: b(sw).x + b(sw).w + 500, y: b(sw).y }, opts)).toBeNull();
    expect(findSlot(root, boxes, { x: b(c1).x - 500, y: b(c1).y }, opts)).toBeNull();
  });

  it("被拖的子樹不當目標、也不當父節點", () => {
    const p = { x: b(fw).x - 10, y: b(fw).y + 10 };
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
