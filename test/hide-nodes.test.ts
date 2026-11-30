import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyEdit } from "../src/core/edit";
import { navigate } from "../src/core/keymap";
import { layout } from "../src/core/layout";
import { parse } from "../src/core/parse";

const md = (...lines: string[]) => lines.join("\n") + "\n";

describe("hide-nodes 1.1 the hide comment", () => {
  it("a hidden heading keeps its text without the comment", () => {
    const n = parse(md("# 進度 %%mindmap: hide%%", "- a"), "N").root.children[0]!;
    expect(n.text).toBe("進度");
    expect(n.hidden).toBe(true);
    expect(n.children[0]!.hidden).toBe(false);
  });

  it("edge and hide comments in either order", () => {
    for (const line of ["- a %%edge: why%% %%mindmap: hide%%", "- a %%mindmap: hide%% %%edge: why%%"]) {
      const n = parse(md(line), "N").root.children[0]!;
      expect([n.text, n.edge, n.hidden]).toEqual(["a", "why", true]);
    }
  });

  it("spaces inside the comment are optional", () => {
    expect(parse(md("- a %%mindmap:hide%%"), "N").root.children[0]!.hidden).toBe(true);
    expect(parse(md("- a %% mindmap: hide %%"), "N").root.children[0]!.hidden).toBe(true);
  });

  it("a line without it is not hidden", () => {
    const n = parse(md("- a %%edge: x%%"), "N").root.children[0]!;
    expect([n.text, n.hidden]).toEqual(["a", false]);
  });
});

describe("hide-nodes 2.1 setHidden", () => {
  const hide = (text: string, path: number[], expect: string, hidden = true) =>
    applyEdit(text, { type: "setHidden", path, expect, hidden } as never);

  it("adds the comment at the end of the line, before trailing spaces", () => {
    const r = hide(md("# 進度  ", "- a"), [0], "進度");
    expect(r.ok && r.text).toBe(md("# 進度 %%mindmap: hide%%  ", "- a"));
  });

  it("goes after an edge comment", () => {
    const r = hide(md("- a", "  - b %%edge: why%%"), [0, 0], "b");
    expect(r.ok && r.text).toBe(md("- a", "  - b %%edge: why%% %%mindmap: hide%%"));
  });

  it("removing it restores the line", () => {
    const r = hide(md("- a %%edge: why%% %%mindmap: hide%%"), [0], "a", false);
    expect(r.ok && r.text).toBe(md("- a %%edge: why%%"));
  });

  it("hiding focuses the parent, showing focuses the node", () => {
    const h = hide(md("- a", "  - b"), [0, 0], "b");
    expect(h.ok && h.focus).toEqual([0]);
    const s = hide(md("- a", "  - b %%mindmap: hide%%"), [0, 0], "b", false);
    expect(s.ok && s.focus).toEqual([0, 0]);
  });

  it("the root cannot be hidden", () => {
    expect(hide(md("- a"), [], "").ok).toBe(false);
  });

  it("setEdge and rename keep the comment", () => {
    const e = applyEdit(md("- a %%mindmap: hide%%"), { type: "setEdge", path: [0], expect: "a", label: "why" });
    expect(e.ok && e.text).toBe(md("- a %%edge: why%% %%mindmap: hide%%"));
    const r = applyEdit(md("- a %%mindmap: hide%%"), { type: "rename", path: [0], expect: "a", text: "b" });
    expect(r.ok && r.text).toBe(md("- b %%mindmap: hide%%"));
  });
});

describe("hide-nodes 3.1 layout and navigation skip hidden nodes", () => {
  const size = () => ({ w: 40, h: 20 });
  const opts = { hGap: 10, vGap: 10 };
  const isHidden = (n: { hidden: boolean }) => n.hidden;

  it("a hidden node and its subtree get no box", () => {
    const { root } = parse(md("# 進度 %%mindmap: hide%%", "- a", "# 全貌", "- b"), "N");
    const pos = layout(root, size, opts, () => false, () => undefined, () => 0, isHidden);
    const [progress, overview] = root.children;
    expect(pos.has(progress!)).toBe(false);
    expect(pos.has(progress!.children[0]!)).toBe(false);
    expect(pos.has(overview!)).toBe(true);
    // Balanced on what is shown: the one shown first-level node goes right
    expect(pos.get(overview!)!.side).toBe("right");
  });

  it("arrow keys skip hidden siblings and children", () => {
    const { root } = parse(md("- a", "- b %%mindmap: hide%%", "- c", "  - c1 %%mindmap: hide%%", "  - c2"), "N");
    expect(navigate(root, [0], "selectDown", () => false, isHidden)).toEqual([2]);
    expect(navigate(root, [2], "selectUp", () => false, isHidden)).toEqual([0]);
    expect(navigate(root, [2], "selectChild", () => false, isHidden)).toEqual([2, 1]);
    expect(navigate(root, [2, 1], "selectUp", () => false, isHidden)).toEqual([2, 1]);
  });
});

describe("hide-nodes 4.1 faded style", () => {
  it("hidden nodes shown on request are faded", () => {
    const css = readFileSync("styles.css", "utf8");
    expect(css).toMatch(/\.mindmap-studio-node\.is-hidden\s*\{[^}]*opacity:\s*0?\.\d+/);
  });
});
