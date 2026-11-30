import { describe, expect, it } from "vitest";
import { dropSide, slotKey } from "../src/core/dropzone";
import type { Box } from "../src/core/layout";
import { parse, type MindNode } from "../src/core/parse";

const { root } = parse("# 進度\n- a\n# 全貌\n- b\n", "Note");
const [progress, overview] = root.children as [MindNode, MindNode];
const boxes = new Map<MindNode, Box>([
  [root, { x: 0, y: 0, w: 200, h: 40 }],
  [progress, { x: 300, y: 0, w: 60, h: 30, side: "right" }],
  [overview, { x: -160, y: 0, w: 60, h: 30, side: "left" }],
]);

describe("fix-drop-side-across-root 1.1 dropSide", () => {
  it("inside the root: the half of the root the pointer is on", () => {
    expect(dropSide(root, boxes, { node: root, position: "inside" }, { x: 40, y: 0 }, "balanced")).toBe("left");
    expect(dropSide(root, boxes, { node: root, position: "inside" }, { x: 160, y: 0 }, "balanced")).toBe("right");
  });

  it("before or after a first-level node: that node's side", () => {
    expect(dropSide(root, boxes, { node: progress, position: "after" }, { x: -500, y: 0 }, "balanced")).toBe("right");
    expect(dropSide(root, boxes, { node: overview, position: "before" }, { x: 500, y: 0 }, "balanced")).toBe("left");
  });

  it("a deeper target, or inside a first-level node: no side", () => {
    expect(dropSide(root, boxes, { node: progress, position: "inside" }, { x: 320, y: 0 }, "balanced")).toBeUndefined();
    expect(dropSide(root, boxes, { node: progress.children[0]!, position: "after" }, { x: 320, y: 0 }, "balanced")).toBeUndefined();
    expect(dropSide(root, boxes, null, { x: 320, y: 0 }, "balanced")).toBeUndefined();
  });

  it("a map that only grows to the right records no side", () => {
    expect(dropSide(root, boxes, { node: root, position: "inside" }, { x: 160, y: 0 }, "right")).toBeUndefined();
  });
});

describe("fix-drop-side-across-root 1.1 slotKey", () => {
  it("the same target on the other half of the root is a different slot", () => {
    expect(slotKey([], "inside", "left")).not.toBe(slotKey([], "inside", "right"));
    expect(slotKey([0], "after", undefined)).toBe(slotKey([0], "after", undefined));
    expect(slotKey(null, "inside", undefined)).toBe("");
  });
});
