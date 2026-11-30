import { describe, expect, it } from "vitest";
import { applyEdit, type EditResult } from "../src/core/edit";
import { keyToAction } from "../src/core/keymap";
import { edgeLabelBox, edgeLabelHoles, edgeLabelSpace, edgeMaskRegion, layout } from "../src/core/layout";
import { readFileSync } from "node:fs";
import { parse, type MindNode } from "../src/core/parse";

const md = (...lines: string[]) => lines.join("\n") + "\n";
function ok(r: EditResult): string {
  if (!r.ok) throw new Error(`expected success, got ${r.reason}`);
  return r.text;
}

describe("edge-labels 1.1 parse peels the trailing edge comment", () => {
  it("list item: text and edge are split, line is preserved", () => {
    const t = md("- a", "  - 視覺 %%edge: 用來辨識%%  ");
    const { root, lines } = parse(t, "n");
    const n = root.children[0]!.children[0]!;
    expect(n.text).toBe("視覺");
    expect(n.edge).toBe("用來辨識");
    expect(n.prefix + n.text + n.suffix).toBe("  - 視覺 %%edge: 用來辨識%%  ");
    expect(lines.join("")).toBe(t);
  });

  it("heading", () => {
    const n = parse(md("## 應用 %%edge:例如%%"), "n").root.children[0]!;
    expect(n.text).toBe("應用");
    expect(n.edge).toBe("例如");
  });

  it("no comment → null; unrelated comment stays in text", () => {
    const { root } = parse(md("- a", "- b %%note%%"), "n");
    expect(root.children[0]!.edge).toBeNull();
    expect(root.children[1]!.text).toBe("b %%note%%");
    expect(root.children[1]!.edge).toBeNull();
  });

  it("node with only a label has empty text", () => {
    const n = parse(md("- %%edge: x%%"), "n").root.children[0]!;
    expect(n.text).toBe("");
    expect(n.edge).toBe("x");
  });

  it("root has no edge", () => {
    expect(parse(md("- a"), "n").root.edge).toBeNull();
  });
});

describe("edge-labels 2.1 setEdge", () => {
  const t = md("- a", "  - 視覺", "- c");

  it("adds a label to the child line only", () => {
    expect(ok(applyEdit(t, { type: "setEdge", path: [0, 0], expect: "視覺", label: "用來辨識" })))
      .toBe(md("- a", "  - 視覺 %%edge: 用來辨識%%", "- c"));
  });

  it("replaces an existing label, keeping trailing whitespace and CRLF", () => {
    const s = "- a %%edge: old%%  \r\n- b\r\n";
    expect(ok(applyEdit(s, { type: "setEdge", path: [0], expect: "a", label: " new " })))
      .toBe("- a %%edge: new%%  \r\n- b\r\n");
  });

  it("empty label removes the comment", () => {
    const s = md("- a %%edge: old%%", "- b");
    expect(ok(applyEdit(s, { type: "setEdge", path: [0], expect: "a", label: "  " }))).toBe(md("- a", "- b"));
  });

  it("%% and newlines are sanitized", () => {
    expect(ok(applyEdit(md("- a"), { type: "setEdge", path: [0], expect: "a", label: "x %% y\nz" })))
      .toBe(md("- a %%edge: x % y z%%"));
  });

  it("works on headings", () => {
    expect(ok(applyEdit(md("# H", "- a"), { type: "setEdge", path: [0], expect: "H", label: "e.g." })))
      .toBe(md("# H %%edge: e.g.%%", "- a"));
  });

  it("root is invalid", () => {
    expect(applyEdit(t, { type: "setEdge", path: [], expect: "", label: "x" })).toEqual({ ok: false, reason: "invalid" });
  });

  it("stale expect is rejected", () => {
    expect(applyEdit(t, { type: "setEdge", path: [0, 0], expect: "other", label: "x" })).toEqual({ ok: false, reason: "stale" });
  });

  it("rename keeps the label", () => {
    const s = md("- 視覺 %%edge: 用來辨識%%");
    expect(ok(applyEdit(s, { type: "rename", path: [0], expect: "視覺", text: "影像" })))
      .toBe(md("- 影像 %%edge: 用來辨識%%"));
  });

  it("indent moves the label with the node", () => {
    const s = md("- a", "- b %%edge: x%%");
    expect(ok(applyEdit(s, { type: "indent", path: [1], expect: "b" }))).toBe(md("- a", "\t- b %%edge: x%%"));
  });
});

describe("edge-labels 3.1 layout leaves room for labels", () => {
  const OPTS = { hGap: 40, vGap: 10 };
  const size = (n: MindNode) => ({ w: n.text.length * 10 + 20, h: 24 });
  const edgeW = (n: MindNode) => (n.edge ? n.edge.length * 10 : 0);

  it("gap grows by the widest child label, per parent and per side", () => {
    const { root } = parse(md("- a", "  - x %%edge: long%%", "  - y %%edge: s%%", "- b", "  - z"), "n");
    const pos = layout(root, size, OPTS, () => false, () => undefined, edgeW);
    const [a, b] = root.children;
    const pa = pos.get(a!)!, px = pos.get(a!.children[0]!)!, py = pos.get(a!.children[1]!)!;
    expect(px.x).toBe(pa.x + pa.w + OPTS.hGap + 40);
    expect(py.x).toBe(px.x);
    const pb = pos.get(b!)!, pz = pos.get(b!.children[0]!)!;
    if (pz.side === "right") expect(pz.x).toBe(pb.x + pb.w + OPTS.hGap);
    else expect(pz.x + pz.w + OPTS.hGap).toBe(pb.x);
  });

  it("first-level labels widen the root gap on their side", () => {
    const { root } = parse(md("- a %%edge: abc%%", "- b"), "n");
    const pos = layout(root, size, OPTS, () => false, () => undefined, edgeW);
    const rb = pos.get(root)!, pa = pos.get(root.children[0]!)!, pb = pos.get(root.children[1]!)!;
    expect(pa.side).toBe("right");
    expect(pa.x).toBe(rb.x + rb.w + OPTS.hGap + 30);
    expect(pb.x + pb.w).toBe(rb.x - OPTS.hGap);
  });

  it("no labels → same boxes as without edgeWidth", () => {
    const { root } = parse(md("# A", "- a1", "  - x", "- a2", "# B", "- b1"), "n");
    const plain = layout(root, size, OPTS);
    const withW = layout(root, size, OPTS, () => false, () => undefined, edgeW);
    for (const [n, b] of plain) expect(withW.get(n)).toEqual(b);
  });
});

describe("edge-labels 4.1 keymap", () => {
  const k = (key: string, shiftKey = false) => ({ key, shiftKey, altKey: false, ctrlKey: false, metaKey: false });
  it("Shift+F2 edits the incoming line; F2 still renames", () => {
    expect(keyToAction(k("F2", true))).toBe("editEdge");
    expect(keyToAction(k("F2"))).toBe("rename");
  });
});

describe("edge-label-plain-style 1.1 label geometry hugs the text", () => {
  it("box is centred on the line midpoint with 3px side padding and 16px height", () => {
    expect(edgeLabelBox({ x: 100, y: 50 }, 40)).toEqual({ x: 77, y: 42, w: 46, h: 16 });
  });

  it("layout room is the box plus a 6px margin on each side", () => {
    expect(edgeLabelSpace(40)).toBe(58);
  });
});

describe("edge-label-plain-style 2.1 draw.io look in styles.css", () => {
  const css = readFileSync("styles.css", "utf8");
  const rule = (sel: string) => {
    const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return css.match(new RegExp(`(?:^|\\n)${esc}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
  };

  it("label background has no border", () => {
    expect(rule(".mindmap-studio-edge-label rect")).toMatch(/stroke:\s*none/);
  });

  it("label paints no background colour (3.1)", () => {
    expect(rule(".mindmap-studio-edge-label rect")).toMatch(/fill:\s*transparent/);
  });

  it("label text uses the normal text colour", () => {
    expect(rule(".mindmap-studio-edge-label text")).toMatch(/fill:\s*var\(--text-normal\)/);
  });

  it("hovering a label colours its text", () => {
    expect(rule(".mindmap-studio-edge-label:hover text")).toMatch(/fill:\s*var\(--mm-select\)/);
  });
});

describe("edge-label-plain-style 3.1 mask holes cut the line behind labels", () => {
  it("one hole per labelled line, none for unlabelled ones", () => {
    const holes = edgeLabelHoles([
      { mid: { x: 100, y: 50 }, textWidth: 40 },
      { mid: { x: 10, y: 10 }, textWidth: 0 },
      { mid: { x: 0, y: 0 }, textWidth: 20 },
    ]);
    expect(holes).toEqual([edgeLabelBox({ x: 100, y: 50 }, 40), edgeLabelBox({ x: 0, y: 0 }, 20)]);
  });
});

describe("edge-label-plain-style 3.3 mask region covers the whole map", () => {
  it("covers every node box, including negative coordinates, with a margin", () => {
    const boxes = [{ x: -650, y: -20, w: 80, h: 24 }, { x: 300, y: 400, w: 120, h: 30 }];
    const r = edgeMaskRegion(boxes);
    for (const b of boxes) {
      expect(r.x).toBeLessThan(b.x);
      expect(r.y).toBeLessThan(b.y);
      expect(r.x + r.w).toBeGreaterThan(b.x + b.w);
      expect(r.y + r.h).toBeGreaterThan(b.y + b.h);
    }
  });
});
