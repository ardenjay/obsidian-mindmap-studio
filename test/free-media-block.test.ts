import { describe, expect, it } from "vitest";
import { applyEdit, type EditOp } from "../src/core/edit";
import { isMapText } from "../src/core/map-file";
import { applyObjectOp, readObjects, type ObjectOp } from "../src/core/objects";
import { parse, type MindNode } from "../src/core/parse";
import { sectionRange, subtreeMarkdown } from "../src/core/selection";

const TREE = "---\nmindmap-studio: map\n---\n- a\n- b\n  - c\n";
const BLOCK = [
  "%%mindmap-objects",
  "m1: [[corner.png]]",
  "m2: [[sub/demo.mp4|demo]]",
  "```json",
  "{",
  '"m1": { "x": 420, "y": -130, "w": 300, "h": 200 },',
  '"m2": { "node": "n1", "x": 160, "y": 40, "w": 320, "h": 180 }',
  "}",
  "```",
  "%%",
].join("\n") + "\n";
const MAP = TREE + "\n" + BLOCK;

const ok = (r: ReturnType<typeof applyObjectOp>) => { if (!r.ok) throw new Error(r.reason); return r.text; };
const edit = (text: string, op: EditOp) => { const r = applyEdit(text, op); if (!r.ok) throw new Error(r.reason); return r.text; };
const texts = (n: MindNode): unknown[] => n.children.map(c => c.children.length ? [c.text, texts(c)] : c.text);

describe("free-media 1.1 reading and writing the block", () => {
  it("reads links, places and sizes", () => {
    expect(readObjects(MAP)).toEqual({ broken: false, arrows: [], objects: [
      { id: "m1", link: "corner.png", x: 420, y: -130, w: 300, h: 200, node: null },
      { id: "m2", link: "sub/demo.mp4", x: 160, y: 40, w: 320, h: 180, node: "n1" },
    ] });
    expect(readObjects(TREE)).toEqual({ broken: false, arrows: [], objects: [] });
  });

  it("reads Markdown links and embeds too, and CRLF files", () => {
    const t = MAP.replace("[[corner.png]]", "![x](my%20wall.png)").replace("[[sub/demo.mp4|demo]]", "![[demo.mp4]]").replace(/\n/g, "\r\n");
    expect(readObjects(t).objects.map(o => o.link)).toEqual(["my wall.png", "demo.mp4"]);
  });

  it("adds a first object after a blank line, and further ones into the same block", () => {
    const one = ok(applyObjectOp(TREE, { type: "addObjects", items: [{ link: "corner.png", x: 420, y: -130, w: 300, h: 200 }] }));
    expect(one).toBe(TREE + "\n%%mindmap-objects\nm1: [[corner.png]]\n```json\n{\n" +
      '"m1": { "x": 420, "y": -130, "w": 300, "h": 200 }\n}\n```\n%%\n');
    const two = ok(applyObjectOp(one, { type: "addObjects", items: [{ link: "a.mp4", x: 0, y: 1.26, w: 320, h: 180 }] }));
    expect(readObjects(two).objects.map(o => [o.id, o.link, o.y])).toEqual([["m1", "corner.png", -130], ["m2", "a.mp4", 1.26]]);
    expect(two.startsWith(TREE)).toBe(true);
  });

  it("CRLF: the block uses the file's line ends", () => {
    const t = ok(applyObjectOp(TREE.replace(/\n/g, "\r\n"), { type: "addObjects", items: [{ link: "a.png", x: 0, y: 0, w: 1, h: 1 }] }));
    expect(t.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("a file without a newline at its end, and an empty map", () => {
    const add: ObjectOp = { type: "addObjects", items: [{ link: "a.png", x: 0, y: 0, w: 1, h: 1 }] };
    expect(ok(applyObjectOp("- a", add)).startsWith("- a\n\n%%mindmap-objects\n")).toBe(true);
    expect(texts(parse(ok(applyObjectOp("---\nmindmap-studio: map\n---\n", add)), "").root)).toEqual([]);
  });

  it("changes one object and keeps every other line", () => {
    const t = ok(applyObjectOp(MAP, { type: "setObject", id: "m1", x: 10, y: 20, w: 150, h: 100 }));
    expect(t).toBe(MAP.replace('"x": 420, "y": -130, "w": 300, "h": 200', '"x": 10, "y": 20, "w": 150, "h": 100'));
  });

  it("keeps data it does not know", () => {
    const t = MAP.replace('"h": 200 }', '"h": 200, "color": "red" }').replace("\n}\n```", ',\n"l1": { "from": "m1", "to": "n1" }\n}\n```')
      .replace("%%mindmap-objects\n", "%%mindmap-objects\nz9 something newer\n");
    const r = ok(applyObjectOp(t, { type: "setObject", id: "m1", x: 1, y: 2, w: 3, h: 4 }));
    expect(r).toContain('"m1": { "x": 1, "y": 2, "w": 3, "h": 4, "color": "red" }');
    expect(r).toContain('"l1": { "from": "m1", "to": "n1" }');
    expect(r).toContain("z9 something newer\n");
    expect(readObjects(r).objects.map(o => o.id)).toEqual(["m1", "m2"]);
  });

  it("removes an object; the last one takes the block with it", () => {
    const one = ok(applyObjectOp(MAP, { type: "removeObject", id: "m1" }));
    expect(readObjects(one).objects.map(o => o.id)).toEqual(["m2"]);
    expect(one).not.toContain("corner.png");
    expect(ok(applyObjectOp(one, { type: "removeObject", id: "m2" }))).toBe(TREE);
  });

  it("an object that is gone is stale", () => {
    expect(applyObjectOp(MAP, { type: "removeObject", id: "m7" })).toEqual({ ok: false, reason: "stale" });
  });

  it("broken JSON or a cut-off block: nothing is read and edits are refused", () => {
    for (const bad of [MAP.replace('"w": 300,', '"w": '), MAP.slice(0, MAP.indexOf('"m2": {')), MAP.replace(/\{\n"m1"[\s\S]*\n\}\n/, "[]\n")]) {
      expect(readObjects(bad)).toEqual({ broken: true, arrows: [], objects: [] });
      expect(applyObjectOp(bad, { type: "addObjects", items: [{ link: "a.png", x: 0, y: 0, w: 1, h: 1 }] })).toEqual({ ok: false, reason: "unreadable" });
    }
  });

  it("an entry without a usable place, or without a link, is not drawn but is kept", () => {
    const t = MAP.replace('"x": 420', '"x": "left"').replace("m2: [[sub/demo.mp4|demo]]\n", "");
    expect(readObjects(t)).toEqual({ broken: false, arrows: [], objects: [] });
    expect(ok(applyObjectOp(t, { type: "addObjects", items: [{ link: "a.png", x: 0, y: 0, w: 1, h: 1 }] }))).toContain('"x": "left"');
  });

  it("a block shown as an example in a code fence is not a block", () => {
    expect(readObjects("- a\n\n````\n" + BLOCK + "````\n").objects).toEqual([]);
  });

  it("isMapText reads the marker from the text", () => {
    expect(isMapText(MAP)).toBe(true);
    expect(isMapText("---\nmindmap-studio: \"map\"\n---\n")).toBe(true);
    expect(isMapText("---\nmindmap-studio: other\n---\n- a\n")).toBe(false);
    expect(isMapText("- mindmap-studio: map\n")).toBe(false);
  });
});

describe("free-media 1.3 the block stays out of the tree", () => {
  it("is in no node's range", () => {
    const { root, lines } = parse(MAP, "m");
    expect(texts(root)).toEqual(["a", ["b", ["c"]]]);
    const c = root.children[1]!.children[0]!;
    expect(subtreeMarkdown(lines, c)).toBe("  - c");
    expect(sectionRange(lines, c)).toEqual({ from: 5, to: 5 });
    expect(subtreeMarkdown(lines, root)).toBe(TREE.trimEnd());
  });

  const cases: [string, EditOp, string][] = [
    ["delete the last node", { type: "delete", path: [1], expect: "b" }, "- a\n"],
    ["delete every node but one", { type: "delete", path: [0], expect: "a" }, "- b\n  - c\n"],
    ["add after the last node", { type: "addSibling", path: [1], expect: "b", text: "z" }, "- a\n- b\n  - c\n- z\n"],
    ["add a child to the last node", { type: "addChild", path: [1, 0], expect: "c", text: "z" }, "- a\n- b\n  - c\n    - z\n"],
    ["add a child to the root", { type: "addChild", path: [], expect: "", text: "z" }, "- a\n- b\n  - c\n- z\n"],
    ["move the last node up", { type: "moveUp", path: [1], expect: "b" }, "- b\n  - c\n- a\n"],
    ["drop onto the root", { type: "drop", path: [0], expect: "a", target: [], targetExpect: "" }, "- b\n  - c\n- a\n"],
    ["rename", { type: "rename", path: [1, 0], expect: "c", text: "cc" }, "- a\n- b\n  - cc\n"],
  ];
  it.each(cases)("%s leaves it last and unchanged", (_n, op, nodes) => {
    expect(edit(MAP, op)).toBe("---\nmindmap-studio: map\n---\n" + nodes + "\n" + BLOCK);
  });

  it("a heading added at the end goes before it", () => {
    const t = "# a\ntext\n\n" + BLOCK;
    expect(edit(t, { type: "addChild", path: [], expect: "", text: "z" })).toBe("# a\ntext\n# z\n\n" + BLOCK);
  });

  it("text added after the block is still read, and the block goes back to the end", () => {
    const t = MAP + "- late\n";
    const { root, lines } = parse(t, "");
    expect(texts(root)).toEqual(["a", ["b", ["c"]], "late"]);
    expect(lines[root.children[2]!.line]).toBe("- late\n");
    expect(edit(t, { type: "rename", path: [2], expect: "late", text: "x" })).toBe(TREE + "\n- x\n\n" + BLOCK);
  });
});

describe("free-media 2.1 attaching", () => {
  const ATT = MAP.replace("- b\n", "- b %%edge: why%% %%mindmap: id=n1%%\n");

  it("the id comment is peeled off among the other trailing comments", () => {
    for (const line of ["- b %%edge: why%% %%mindmap: id=n1%% %%callout: hm%%", "- b %%mindmap: hide%% %%mindmap:id=n1%%", "- b ![[p.png]] %%mindmap: id=n1%% [[N|📝]]"]) {
      const n = parse(line + "\n", "").root.children[0]!;
      expect([n.text, n.id]).toEqual(["b", "n1"]);
    }
    expect(parse("- b\n", "").root.children[0]!.id).toBeNull();
  });

  it("other edits of the line keep the id", () => {
    const r = edit(ATT, { type: "setEdge", path: [1], expect: "b", label: "new" });
    expect(r).toContain("- b %%edge: new%% %%mindmap: id=n1%%\n");
    expect(edit(ATT, { type: "rename", path: [1], expect: "b", text: "bb" })).toContain("- bb %%edge: why%% %%mindmap: id=n1%%\n");
  });

  it("attaching gives the node an id and the object the node", () => {
    const t = ok(applyObjectOp(MAP, { type: "attachObject", id: "m1", path: [0], expect: "a", x: 5, y: 6 }));
    // n1 is still named by m2, whose node is gone: not reused
    expect(t).toContain("- a %%mindmap: id=n2%%\n");
    expect(readObjects(t).objects[0]).toMatchObject({ id: "m1", node: "n2", x: 5, y: 6, w: 300, h: 200 });
    const again = ok(applyObjectOp(t, { type: "attachObject", id: "m2", path: [0], expect: "a", x: 1, y: 1 }));
    expect(again.match(/id=n/g)).toHaveLength(1);
    expect(readObjects(again).objects[1]!.node).toBe("n2");
  });

  it("not to the root, nor to a node that changed", () => {
    expect(applyObjectOp(MAP, { type: "attachObject", id: "m1", path: [], expect: "", x: 0, y: 0 })).toEqual({ ok: false, reason: "invalid" });
    expect(applyObjectOp(MAP, { type: "attachObject", id: "m1", path: [0], expect: "other", x: 0, y: 0 })).toEqual({ ok: false, reason: "stale" });
  });

  it("detaching frees the object and drops an id nothing uses", () => {
    const t = ok(applyObjectOp(ATT, { type: "detachObject", id: "m2", x: 7, y: 8 }));
    expect(t).toContain("- b %%edge: why%%\n");
    expect(readObjects(t).objects[1]).toMatchObject({ id: "m2", node: null, x: 7, y: 8 });
    const shared = ATT.replace('"x": 420', '"node": "n1", "x": 420');
    expect(ok(applyObjectOp(shared, { type: "detachObject", id: "m2", x: 7, y: 8 }))).toContain("%%mindmap: id=n1%%");
  });

  it("removing the only attached object drops the id too", () => {
    expect(ok(applyObjectOp(ATT, { type: "removeObject", id: "m2" }))).not.toContain("id=n1");
  });

  it("deleting a node removes the objects attached in its subtree, not the others", () => {
    const deep = MAP.replace("  - c\n", "  - c %%mindmap: id=n1%%\n");
    const r = edit(deep, { type: "delete", path: [1], expect: "b" });
    expect(readObjects(r).objects.map(o => o.id)).toEqual(["m1"]);
    expect(r).not.toContain("demo.mp4");
    const copy = deep.replace("- a\n", "- a %%mindmap: id=n1%%\n");
    expect(readObjects(edit(copy, { type: "delete", path: [1], expect: "b" })).objects).toHaveLength(2);
  });

  it("deleting a node whose object is the only one removes the block", () => {
    const only = ok(applyObjectOp(ATT, { type: "removeObject", id: "m1" }));
    expect(edit(only, { type: "delete", path: [1], expect: "b" })).toBe("---\nmindmap-studio: map\n---\n- a\n");
  });

  it("deleting a node leaves an unreadable block alone", () => {
    const bad = ATT.replace('"w": 300,', '"w": ');
    expect(edit(bad, { type: "delete", path: [1], expect: "b" })).toContain('"w": ');
  });
});
