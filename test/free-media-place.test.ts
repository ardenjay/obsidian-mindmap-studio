import { describe, expect, it } from "vitest";
import type { Box } from "../src/core/layout";
import { joinLine, placeObjects, relativeTo, type MapObject } from "../src/core/objects";
import { mediaKind, mediaBox } from "../src/core/media";
import { parse } from "../src/core/parse";
import { handleAt, resizeBox, snapMove, snapResize } from "../src/core/snap";

const obj = (o: Partial<MapObject>): MapObject => ({ id: "m1", link: "a.png", x: 0, y: 0, w: 100, h: 50, node: null, ...o });

describe("free-media 2.1 places on the map", () => {
  const { root } = parse("- a %%mindmap: id=n1%%\n- b %%mindmap: id=n1%%\n  - c %%mindmap: id=n2%%\n", "r");
  const [a, b] = root.children as [typeof root, typeof root];
  const boxes = new Map([[root, { x: 0, y: 0, w: 80, h: 40 }], [a, { x: 200, y: 100, w: 60, h: 20 }], [b, { x: 200, y: 200, w: 60, h: 20 }]]);

  it("free objects from the root's centre, attached ones from their node's", () => {
    const p = placeObjects([obj({ x: 300, y: 10 }), obj({ id: "m2", node: "n1", x: 10, y: -50 })], root, boxes);
    expect(p.get("m1")).toEqual({ box: { x: 290, y: 5, w: 100, h: 50 }, node: null });
    expect(p.get("m2")).toEqual({ box: { x: 190, y: 35, w: 100, h: 50 }, node: a });   // two lines carry n1: the first has it
  });
  it("not drawn while its node is not; a lost node makes it free", () => {
    const p = placeObjects([obj({ node: "n2" }), obj({ id: "m2", node: "n9" })], root, boxes);
    expect(p.has("m1")).toBe(false);
    expect(p.get("m2")).toEqual({ box: { x: -10, y: -5, w: 100, h: 50 }, node: null });
  });
  it("relativeTo is the way back", () => {
    expect(relativeTo({ x: 290, y: 5, w: 100, h: 50 }, boxes.get(root)!)).toEqual({ x: 300, y: 10 });
  });
  it("the joining line runs between the two edges, and is left out when they overlap", () => {
    expect(joinLine({ x: 0, y: 0, w: 20, h: 20 }, { x: 100, y: 0, w: 20, h: 20 })).toEqual({ x1: 20, y1: 10, x2: 100, y2: 10 });
    expect(joinLine({ x: 0, y: 0, w: 20, h: 20 }, { x: 10, y: 5, w: 20, h: 20 })).toBeNull();
  });
});

describe("free-media kinds and first sizes", () => {
  it("by extension", () => {
    expect(["a.PNG", "b/c.webp", "v.mp4", "v.MKV", "n.md", "x.pdf", "s.mp3"].map(mediaKind)).toEqual(["image", "image", "video", "video", null, null, null]);
  });
  it("images at most 240 wide, videos 320", () => {
    expect(mediaBox("image", { w: 1200, h: 600 })).toEqual({ w: 240, h: 120 });
    expect(mediaBox("image", { w: 60, h: 30 })).toEqual({ w: 60, h: 30 });
    expect(mediaBox("video", { w: 1920, h: 1080 })).toEqual({ w: 320, h: 180 });
    expect(mediaBox("video", null)).toEqual({ w: 320, h: 180 });
    expect(mediaBox("image", null)).toEqual({ w: 160, h: 100 });
  });
});

describe("free-media 3.1 snapping", () => {
  const box: Box = { x: 103, y: 503, w: 100, h: 50 };
  const other: Box = { x: 100, y: 0, w: 40, h: 40 };
  it("to another box's edge, with a guide across both", () => {
    const r = snapMove(box, [other], 6);
    expect(r.box.x).toBe(100);
    expect(r.guides).toEqual([{ axis: "x", at: 100, from: 0, to: 550 }]);
  });
  it("centre to centre", () => {
    expect(snapMove({ x: 68, y: 503, w: 100, h: 50 }, [other], 6).box.x).toBe(70);
  });
  it("the nearest one wins", () => {
    expect(snapMove(box, [{ ...other, x: 98 }, { ...other, x: 102 }], 6).box.x).toBe(102);
  });
  it("otherwise to the 20-unit grid, without a guide", () => {
    const r = snapMove(box, [], 6);
    expect([r.box.x, r.box.y, r.guides.length]).toEqual([100, 500, 0]);
    expect(snapMove({ ...box, x: 112 }, [other], 6).box.x).toBe(120);
  });
  it("the tolerance is the caller's, so it can follow the zoom", () => {
    expect(snapMove({ ...box, x: 131 }, [{ ...other, x: 125 }], 3).box.x).toBe(140);
    expect(snapMove({ ...box, x: 131 }, [{ ...other, x: 125 }], 12).box.x).toBe(125);
  });
  it("tolerance 0 turns it off", () => {
    expect(snapMove(box, [other], 0)).toEqual({ box, guides: [] });
  });
});

describe("free-media 3.1 resizing", () => {
  const b: Box = { x: 10, y: 20, w: 300, h: 200 };
  it.each([
    ["e", 150, 0, { x: 10, y: 20, w: 450, h: 300 }],
    ["w", -150, 0, { x: -140, y: 20, w: 450, h: 300 }],
    ["s", 0, 100, { x: 10, y: 20, w: 450, h: 300 }],
    ["n", 0, -100, { x: 10, y: -80, w: 450, h: 300 }],
    ["se", 150, 0, { x: 10, y: 20, w: 450, h: 300 }],
    ["nw", 0, -100, { x: -140, y: -80, w: 450, h: 300 }],
  ] as const)("%s keeps the ratio and the opposite side", (h, dx, dy, want) => {
    expect(resizeBox(b, h, dx, dy)).toEqual(want);
  });
  it("not smaller than 24", () => {
    const r = resizeBox(b, "e", -1000, 0);
    expect(Math.min(r.w, r.h)).toBe(24);
    expect(r.w / r.h).toBeCloseTo(1.5);
  });
  it("snaps the dragged edge, keeping the ratio", () => {
    const r = snapResize(b, "e", 148, 0, [{ x: 460, y: 900, w: 50, h: 50 }], 6);
    expect(r.box).toEqual({ x: 10, y: 20, w: 450, h: 300 });
    expect(r.guides).toEqual([{ axis: "x", at: 460, from: 20, to: 950 }]);
    expect(snapResize(b, "e", 148, 0, [], 0).box.w).toBe(448);
    expect(snapResize(b, "e", 144, 0, [], 6).box.w).toBe(450);   // grid: right edge at 460
  });
  it("finds the edge or corner under the pointer", () => {
    const at = (x: number, y: number) => handleAt(b, { x, y }, 6);
    expect([at(10, 100), at(310, 218), at(100, 22), at(150, 100), at(12, 22)]).toEqual(["w", "se", "n", null, "nw"]);
  });
  it("a small box keeps room to be moved", () => {
    expect(handleAt({ x: 0, y: 0, w: 20, h: 20 }, { x: 10, y: 10 }, 12)).toBeNull();
  });
});
