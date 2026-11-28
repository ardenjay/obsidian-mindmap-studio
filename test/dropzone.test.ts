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
