import { describe, expect, it } from "vitest";
import { applyEdit } from "../src/core/edit";
import { applyObjectOp, readObjects, type ArrowEnd, type ObjectOp } from "../src/core/objects";
import { arrowRoute } from "../src/core/arrows";
import { parse } from "../src/core/parse";

const block = (head: string[], entries: string[]) =>
  ["", "%%mindmap-objects", ...head, "```json", "{", ...entries.map((e, i) => e + (i < entries.length - 1 ? "," : "")), "}", "```", "%%", ""].join("\n");
const TREE = "---\nmindmap-studio: map\n---\n- a\n  - a1\n- b\n- c\n";
const M1 = '"m1": { "x": 1, "y": 2, "w": 30, "h": 20 }';
const WITH_IMAGE = TREE + block(["m1: [[p.png]]"], [M1]);
const node = (path: number[], expect: string): ArrowEnd => ({ path, expect });
const run = (text: string, op: ObjectOp) => {
  const r = applyObjectOp(text, op);
  if (!r.ok) throw new Error(r.reason);
  return r.text;
};
const refused = (text: string, op: ObjectOp) => { const r = applyObjectOp(text, op); return r.ok ? "ok" : r.reason; };
const arrows = (t: string) => readObjects(t).arrows;

describe("map-arrows 1.1 arrows in the block", () => {
  const A = run(TREE, { type: "addArrow", from: node([0, 0], "a1"), to: node([1], "b") });

  it("node to node: both get an id, the arrow is one entry, the tree is unchanged", () => {
    expect(A).toBe("---\nmindmap-studio: map\n---\n- a\n  - a1 %%mindmap: id=n1%%\n- b %%mindmap: id=n2%%\n- c\n" + block([], ['"a1": { "from": "n1", "to": "n2" }']));
    expect(arrows(A)).toEqual([{ id: "a1", from: "n1", to: "n2", label: "", heads: "end" }]);
    expect(readObjects(A).objects).toEqual([]);
  });

  it("the root needs no id, an object is named by its own", () => {
    const t = run(WITH_IMAGE, { type: "addArrow", from: node([], "x"), to: { object: "m1" } });
    expect(t).toBe(TREE + block(["m1: [[p.png]]"], [M1, '"a1": { "from": "root", "to": "m1" }']));
  });

  it("not twice, not to itself, not to something that is gone; the other direction is another arrow", () => {
    expect(refused(A, { type: "addArrow", from: node([0, 0], "a1"), to: node([1], "b") })).toBe("invalid");
    expect(refused(A, { type: "addArrow", from: node([1], "b"), to: node([1], "b") })).toBe("invalid");
    expect(refused(A, { type: "addArrow", from: node([1], "old"), to: node([2], "c") })).toBe("stale");
    expect(refused(A, { type: "addArrow", from: { object: "m9" }, to: node([2], "c") })).toBe("stale");
    expect(arrows(run(A, { type: "addArrow", from: node([1], "b"), to: node([0, 0], "a1") }))).toHaveLength(2);
  });

  it("label, heads and direction; defaults are not written", () => {
    let t = run(A, { type: "setArrow", id: "a1", label: "  causes " });
    expect(t).toContain('"a1": { "from": "n1", "to": "n2", "label": "causes" }');
    t = run(t, { type: "setArrow", id: "a1", heads: "both" });
    t = run(t, { type: "setArrow", id: "a1", reverse: true });
    expect(arrows(t)).toEqual([{ id: "a1", from: "n2", to: "n1", label: "causes", heads: "both" }]);
    t = run(t, { type: "setArrow", id: "a1", reverse: true });
    expect(run(run(t, { type: "setArrow", id: "a1", heads: "end" }), { type: "setArrow", id: "a1", label: "" })).toBe(A);
    expect(refused(A, { type: "setArrow", id: "a7", label: "x" })).toBe("stale");
  });

  it("reversing onto an arrow that exists is refused", () => {
    const two = run(A, { type: "addArrow", from: node([1], "b"), to: node([0, 0], "a1") });
    expect(refused(two, { type: "setArrow", id: "a1", reverse: true })).toBe("invalid");
  });

  it("a label cannot end the comment, and reads back the same", () => {
    const t = run(A, { type: "setArrow", id: "a1", label: '100%% "sure"\\' });
    expect(t.split("%%mindmap-objects")[1]!.match(/%%/g)).toHaveLength(1);
    expect(arrows(t)[0]!.label).toBe('100%% "sure"\\');
  });

  it("removing the last arrow removes the ids and the block; an id still in use stays", () => {
    expect(run(A, { type: "removeArrow", id: "a1" })).toBe(TREE);
    const two = run(A, { type: "addArrow", from: node([1], "b"), to: node([2], "c") });
    const t = run(two, { type: "removeArrow", id: "a1" });
    expect(parse(t, "").root.children.map(n => n.id ?? null)).toEqual([null, "n2", "n3"]);
  });

  it("unknown keys stay, entries that make no sense are not drawn", () => {
    const t = TREE + block([], ['"a1": { "from": "root", "to": "m1", "color": "red" }', '"a2": { "from": 3, "to": "m1" }', '"z": 5']);
    expect(arrows(t)).toEqual([{ id: "a1", from: "root", to: "m1", label: "", heads: "end" }]);
    const u = run(t, { type: "setArrow", id: "a1", label: "x" });
    expect(u).toContain('"color": "red"');
    expect(u).toContain('"z": 5');
  });

  it("a new object does not take the id an arrow still names", () => {
    const t = TREE + block([], ['"a1": { "from": "root", "to": "m1" }']);
    expect(readObjects(run(t, { type: "addObjects", items: [{ link: "p.png", x: 0, y: 0, w: 9, h: 9 }] })).objects[0]!.id).toBe("m2");
  });
});

describe("map-arrows 1.2 losing an end", () => {
  const ab = run(TREE, { type: "addArrow", from: node([0, 0], "a1"), to: node([1], "b") });

  it("deleting a branch removes the arrows of its nodes, and the id at the other end", () => {
    const r = applyEdit(ab, { type: "delete", path: [0], expect: "a" });
    expect(r.ok && r.text).toBe("---\nmindmap-studio: map\n---\n- b\n- c\n");
  });

  it("deleting a node with an attached image removes arrows to the image", () => {
    let t = run(WITH_IMAGE, { type: "attachObject", id: "m1", path: [0, 0], expect: "a1", x: 5, y: 5 });
    t = run(t, { type: "addArrow", from: node([2], "c"), to: { object: "m1" } });
    const r = applyEdit(t, { type: "delete", path: [0], expect: "a" });
    expect(r.ok && r.text).toBe("---\nmindmap-studio: map\n---\n- b\n- c\n");
  });

  it("removing an image removes its arrows", () => {
    const t = run(WITH_IMAGE, { type: "addArrow", from: node([2], "c"), to: { object: "m1" } });
    expect(run(t, { type: "removeObject", id: "m1" })).toBe(TREE);
  });

  it("an id lost in the editor keeps the data; deleting another node does not touch it", () => {
    const t = ab.replace(" %%mindmap: id=n1%%", "");
    const r = applyEdit(t, { type: "delete", path: [2], expect: "c" });
    expect(r.ok && arrows(r.text)).toHaveLength(1);
  });

  it("detaching keeps a node id an arrow uses", () => {
    let t = run(WITH_IMAGE, { type: "attachObject", id: "m1", path: [1], expect: "b", x: 5, y: 5 });
    t = run(t, { type: "addArrow", from: node([1], "b"), to: node([2], "c") });
    t = run(t, { type: "detachObject", id: "m1", x: 1, y: 2 });
    expect(parse(t, "").root.children.map(n => n.id ?? null)).toEqual([null, "n1", "n2"]);
  });
});

describe("map-arrows 2.1 routes", () => {
  const box = (x: number, y: number, w = 100, h = 40) => ({ x, y, w, h });
  const ends = (r: ReturnType<typeof arrowRoute>) => [r.from, r.to];

  it("side by side: from the facing sides", () => {
    const r = arrowRoute(box(0, 0), box(300, 0), null);
    expect(ends(r)).toEqual([{ x: 100, y: 20 }, { x: 300, y: 20 }]);
    expect(r.mid).toEqual({ x: 200, y: 20 });
    expect(ends(arrowRoute(box(300, 0), box(0, 0), null))).toEqual([{ x: 300, y: 20 }, { x: 100, y: 20 }]);
  });

  it("the head points into the target", () => {
    const [tip, p, q] = arrowRoute(box(0, 0), box(300, 0), null).head;
    expect(tip).toEqual({ x: 300, y: 20 });
    expect(p!.x).toBeLessThan(300);
    expect([p!.x, (p!.y + q!.y) / 2]).toEqual([q!.x, 20]);
    const [back] = arrowRoute(box(0, 0), box(300, 0), null).tail;
    expect(back).toEqual({ x: 100, y: 20 });
  });

  it("one above the other: from bottom to top when there is nothing to go round", () => {
    expect(ends(arrowRoute(box(0, 0), box(10, 300), null))).toEqual([{ x: 50, y: 40 }, { x: 60, y: 300 }]);
    expect(ends(arrowRoute(box(10, 300), box(0, 0), null))).toEqual([{ x: 60, y: 300 }, { x: 50, y: 40 }]);
  });

  it("stacked nodes: bows out on the given side, clear of a node between them", () => {
    const r = arrowRoute(box(0, 0), box(0, 120), "right");
    expect([r.from.x, r.to.x]).toEqual([100, 100]);
    expect(r.mid.x).toBeGreaterThan(115);
    const l = arrowRoute(box(0, 0), box(0, 120), "left");
    expect([l.from.x, l.to.x]).toEqual([0, 0]);
    expect(l.mid.x).toBeLessThan(-15);
  });

  it("overlapping boxes still get an arrow", () => {
    const r = arrowRoute(box(0, 0), box(50, 10), null);
    expect(Object.values(r.mid).every(Number.isFinite)).toBe(true);
    expect(r.mid.x).toBeGreaterThan(150);
  });

  // Points of the curve, read back from its path
  const points = (r: ReturnType<typeof arrowRoute>) => {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = r.path("none").match(/-?[\d.]+/g)!.map(Number) as [number, number, number, number, number, number, number, number];
    return Array.from({ length: 101 }, (_, i) => {
      const t = i / 100, u = 1 - t, f = (p0: number, p1: number, p2: number, p3: number) => u ** 3 * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t ** 3 * p3;
      return { x: f(x0, x1, x2, x3), y: f(y0, y1, y2, y3) };
    });
  };
  const crosses = (r: ReturnType<typeof arrowRoute>, b: ReturnType<typeof box>) => points(r).some(p => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h);

  it("goes round what is between the two ends, such as the root between its two sides", () => {
    const root = box(200, -10, 100, 60), child = box(120, 0, 50, 40), far = box(330, 0, 50, 40);
    const r = arrowRoute(box(0, 0, 80, 40), box(420, 0, 80, 40), null, [root, child, far]);
    for (const b of [root, child, far]) expect(crosses(r, b)).toBe(false);
    expect(crosses(arrowRoute(box(0, 0, 80, 40), box(420, 0, 80, 40), null), root)).toBe(true);
  });

  it("does not run behind a sibling, which would look like its start", () => {
    // The map 甲 乙 | root | 丙 丁, with the arrow 乙 → 丙
    const root = box(932, 518, 72, 42), jia = box(1043, 502, 40, 32), ding = box(853, 544, 39, 32);
    const r = arrowRoute(box(1043, 544, 40, 32), box(853, 502, 39, 32), null, [root, jia, ding]);
    for (const b of [root, jia, ding]) expect(crosses(r, b)).toBe(false);
  });

  it("gives up early on costly curves, so a large map stays quick", () => {
    // Counted, not timed: how fast the machine is must not decide. Each check of a point against a box reads its x.
    let reads = 0;
    const others = Array.from({ length: 300 }, (_, i) => {
      const b = box((i % 12) * 160, Math.floor(i / 12) * 50);
      return { ...b, get x() { reads++; return b.x; } };
    });
    for (let i = 0; i < 5; i++) arrowRoute(others[i]!, others[299 - i]!, null, others.filter((_, k) => k !== i && k !== 299 - i));
    // 20 million now; 32 million when every curve is checked to its end
    expect(reads).toBeLessThan(26e6);
  });

  it("stays as short as it can: nothing in the way changes nothing", () => {
    const a = box(0, 0), b = box(300, 0);
    expect(arrowRoute(a, b, null, [box(150, 100)]).path("end")).toBe(arrowRoute(a, b, null).path("end"));
  });

  it("stacked nodes with their children in the way bow out on the other side", () => {
    const r = arrowRoute(box(0, 0), box(0, 120), "right", [box(0, 60), box(120, 0), box(120, 60), box(120, 120)]);
    expect(r.mid.x).toBeLessThan(0);
  });

  it("a head shortens the line, so its end does not show beside the tip", () => {
    const r = arrowRoute(box(0, 0), box(300, 0), null);
    expect(r.path("none")).toMatch(/300,20$/);
    expect(r.path("end")).not.toMatch(/300,20$/);
    expect(r.path("both")).not.toMatch(/^M100,20/);
  });
});
