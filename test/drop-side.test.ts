import { describe, expect, it } from "vitest";
import { dropSide, findSlot, slotKey } from "../src/core/dropzone";
import { applyEdit } from "../src/core/edit";
import { readSides } from "../src/core/sides";
import { layout, type Box } from "../src/core/layout";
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

  it("before or after a first-level node on the pointer's half: that node's side", () => {
    expect(dropSide(root, boxes, { node: progress, position: "after" }, { x: 320, y: 0 }, "balanced")).toBe("right");
    expect(dropSide(root, boxes, { node: overview, position: "before" }, { x: -120, y: 0 }, "balanced")).toBe("left");
  });

  it("fix-drop-past-right-end 1.1: before a node on the other half, the pointer's half", () => {
    // Past the last right node the slot is "before the first left node", while the pointer is on the right
    expect(dropSide(root, boxes, { node: overview, position: "before" }, { x: 320, y: 60 }, "balanced")).toBe("right");
    expect(dropSide(root, boxes, { node: progress, position: "after" }, { x: -120, y: 60 }, "balanced")).toBe("left");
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

describe("fix-drop-past-right-end: the drop on RAG Overview, end to end", () => {
  const text = [
    "---", "mindmap-left:", "  - Index Phase", "  - Query Phase", "  - 評估", "mindmap-right:", "  - Introduction", "---",
    "# Introduction", "- a", "# Index Phase", "- b", "# Query Phase", "- c", "# 評估", "- d", "",
  ].join("\n");
  const { root } = parse(text, "RAG Overview");
  const [intro, index, query, evalN] = root.children as [MindNode, MindNode, MindNode, MindNode];
  // As drawn, all folded: Introduction on the right, the other three on the left
  const boxes = new Map<MindNode, Box>([
    [root, { x: 0, y: 0, w: 200, h: 50 }],
    [intro, { x: 250, y: 5, w: 140, h: 40, side: "right" }],
    [index, { x: -330, y: -60, w: 300, h: 40, side: "left" }],
    [query, { x: -330, y: 5, w: 300, h: 40, side: "left" }],
    [evalN, { x: -100, y: 70, w: 70, h: 40, side: "left" }],
  ]);

  it("Index Phase released below Introduction on the right stays on the right", () => {
    const p = { x: 300, y: 110 };
    const slot = findSlot(root, boxes, p, {
      excluded: n => n === index, isCollapsed: () => false, dragKind: "heading", maxReach: 150,
    });
    expect(slot).toEqual({ node: query, position: "before" });           // in the note: between the two groups
    const side = dropSide(root, boxes, slot, p, "balanced");
    expect(side).toBe("right");
    const r = applyEdit(text, {
      type: "drop", path: [1], expect: "Index Phase", target: [2], targetExpect: "Query Phase", position: "before", side,
      freeze: { "Introduction": "right", "Query Phase": "left", "評估": "left" },
    });
    expect(r.ok && readSides(r.text)).toEqual({ left: ["Query Phase", "評估"], right: ["Introduction", "Index Phase"] });

    // Folding or unfolding afterwards changes heights, but pinned nodes are not rebalanced
    const after = r.ok ? r.text : "";
    const sides = readSides(after);
    const pr = parse(after, "RAG Overview").root;
    const pinned = (n: MindNode) => sides.left.includes(n.text) ? "left" as const : sides.right.includes(n.text) ? "right" as const : undefined;
    const sideOfIndex = (folded: boolean) => {
      const b = layout(pr, () => ({ w: 100, h: 40 }), { hGap: 40, vGap: 10 }, n => folded && n !== pr, pinned);
      return b.get(pr.children.find(c => c.text === "Index Phase")!)!.side;
    };
    expect([sideOfIndex(true), sideOfIndex(false)]).toEqual(["right", "right"]);
  });
});
