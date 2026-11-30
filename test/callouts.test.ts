import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tiersFor } from "../src/core/appearance";
import { CALLOUT_FONT, CALLOUT_GAP, CALLOUT_H, calloutShape, calloutSize, defaultCalloutOffset } from "../src/core/callout";
import { applyEdit } from "../src/core/edit";
import { parse } from "../src/core/parse";

const md = (...lines: string[]) => lines.join("\n") + "\n";
const first = (text: string) => parse(text, "N").root.children[0]!;

describe("callouts 1.1 the callout comment", () => {
  it("a callout without offset", () => {
    const n = first(md("## 視覺量測怎麼變成殘差 %%callout: 殘差 = 預測位置 − 實際位置%%"));
    expect(n.text).toBe("視覺量測怎麼變成殘差");
    expect(n.callout).toEqual({ text: "殘差 = 預測位置 − 實際位置" });
  });

  it("a callout with offset, negative and decimal", () => {
    expect(first(md("- a %%callout dx=40 dy=-60: note%%")).callout).toEqual({ text: "note", dx: 40, dy: -60 });
    expect(first(md("- a %%callout dx=-1.5 dy=2.25: note%%")).callout).toEqual({ text: "note", dx: -1.5, dy: 2.25 });
  });

  it("the text may contain a colon", () => {
    expect(first(md("- a %%callout: x: y%%")).callout).toEqual({ text: "x: y" });
  });

  it("together with edge and hide comments in any order", () => {
    for (const line of [
      "- a %%edge: why%% %%callout dx=40 dy=-60: note%% %%mindmap: hide%%",
      "- a %%callout dx=40 dy=-60: note%% %%mindmap: hide%% %%edge: why%%",
      "- a %%mindmap: hide%% %%edge: why%% %%callout dx=40 dy=-60: note%%",
    ]) {
      const n = first(md(line));
      expect([n.text, n.edge, n.hidden, n.callout]).toEqual(["a", "why", true, { text: "note", dx: 40, dy: -60 }]);
    }
  });

  it("a line without it has no callout", () => {
    expect(first(md("- a %%edge: x%%")).callout).toBeNull();
    expect(parse(md("- a"), "N").root.callout).toBeNull();
  });
});

describe("callouts 2.1 setCallout", () => {
  const set = (text: string, path: number[], expect: string, callout: { text: string; dx?: number; dy?: number } | null) =>
    applyEdit(text, { type: "setCallout", path, expect, callout } as never);
  const textOf = (r: ReturnType<typeof applyEdit>) => (r.ok ? r.text : r.reason);

  it("adds the comment at the end of the line, before trailing spaces", () => {
    expect(textOf(set(md("## 視覺  "), [0], "視覺", { text: "殘差" }))).toBe(md("## 視覺 %%callout: 殘差%%  "));
  });

  it("goes after an edge comment and before a hide comment", () => {
    expect(textOf(set(md("- a %%mindmap: hide%% %%edge: why%%"), [0], "a", { text: "n" })))
      .toBe(md("- a %%edge: why%% %%callout: n%% %%mindmap: hide%%"));
  });

  it("writes the offset rounded to whole units", () => {
    expect(textOf(set(md("- a %%callout: n%%"), [0], "a", { text: "n", dx: 40.4, dy: -59.6 })))
      .toBe(md("- a %%callout dx=40 dy=-60: n%%"));
  });

  it("blank text or null removes it", () => {
    expect(textOf(set(md("- a %%callout dx=1 dy=2: n%%"), [0], "a", { text: "  " }))).toBe(md("- a"));
    expect(textOf(set(md("- a %%edge: e%% %%callout: n%%"), [0], "a", null))).toBe(md("- a %%edge: e%%"));
  });

  it("focuses the node", () => {
    const r = set(md("- a", "  - b"), [0, 0], "b", { text: "n" });
    expect(r.ok && r.focus).toEqual([0, 0]);
  });

  it("the root and stale nodes are refused", () => {
    expect(textOf(set(md("- a"), [], "N", { text: "n" }))).toBe("invalid");
    expect(textOf(set(md("- a"), [0], "x", { text: "n" }))).toBe("stale");
  });

  it("setEdge, setHidden and rename keep it", () => {
    const src = md("- a %%callout dx=4 dy=5: n%%");
    expect(textOf(applyEdit(src, { type: "setEdge", path: [0], expect: "a", label: "why" })))
      .toBe(md("- a %%edge: why%% %%callout dx=4 dy=5: n%%"));
    expect(textOf(applyEdit(src, { type: "setHidden", path: [0], expect: "a", hidden: true })))
      .toBe(md("- a %%callout dx=4 dy=5: n%% %%mindmap: hide%%"));
    expect(textOf(applyEdit(src, { type: "rename", path: [0], expect: "a", text: "b" })))
      .toBe(md("- b %%callout dx=4 dy=5: n%%"));
  });
});

describe("callouts 3.1 calloutShape", () => {
  const node = { x: 100, y: 100, w: 80, h: 30 }; // centre 140, 115
  const size = { w: 60, h: CALLOUT_H };

  it("the default spot is centred above the node", () => {
    const off = defaultCalloutOffset(node, size);
    expect(off).toEqual({ dx: 0, dy: -(node.h / 2 + CALLOUT_GAP + size.h / 2) });
    const s = calloutShape(node, size, off);
    expect(s.box.x + s.box.w / 2).toBe(140);
    expect(s.box.y + s.box.h).toBe(node.y - CALLOUT_GAP);
  });

  it("the offset moves the box centre", () => {
    const s = calloutShape(node, size, { dx: 150, dy: -10 });
    expect(s.box).toEqual({ x: 140 + 150 - 30, y: 115 - 10 - size.h / 2, w: 60, h: size.h });
  });

  it("the tail tip lies on the node border towards the box", () => {
    const above = calloutShape(node, size, { dx: 0, dy: -80 });
    expect(above.tail![1]).toEqual({ x: 140, y: 100 });
    const right = calloutShape(node, size, { dx: 200, dy: 0 });
    expect(right.tail![1]).toEqual({ x: 180, y: 115 });
    // The base is centred on the callout centre, across the line between the centres
    const [a, , b] = above.tail!;
    expect((a!.x + b!.x) / 2).toBeCloseTo(140);
    expect((a!.y + b!.y) / 2).toBeCloseTo(115 - 80);
    expect(Math.abs(a!.x - b!.x)).toBeGreaterThan(0);
  });

  it("no tail when the boxes overlap", () => {
    expect(calloutShape(node, size, { dx: 10, dy: 5 }).tail).toBeNull();
  });
});

describe("callouts 4.4 the callout reads as secondary to the nodes", () => {
  const css = readFileSync("styles.css", "utf8");
  const rule = /\.mindmap-studio-callout text\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("its text is smaller than the deepest node text and follows the font size setting", () => {
    expect(CALLOUT_FONT).toBeLessThan(tiersFor("medium").deep.size - 1);
    expect(rule).toContain(`calc(${CALLOUT_FONT}px * var(--mm-scale, 1))`);
  });

  it("the box scales with the font size setting", () => {
    expect(calloutSize(50, 1.5).h).toBe(Math.round(CALLOUT_H * 1.5));
    expect(calloutSize(50, 1.5).w).toBeGreaterThan(calloutSize(50, 1).w);
  });

  it("its text is lighter than the node text", () => {
    expect(rule).toMatch(/fill:\s*var\(--mm-callout-text\)/);
    expect(rule).toMatch(/font-weight:\s*400/);
  });
});

describe("callouts 4.1 style", () => {
  it("callouts have a bubble style", () => {
    const css = readFileSync("styles.css", "utf8");
    expect(css).toMatch(/\.mindmap-studio-callout\b/);
    expect(css).toMatch(/\.mindmap-studio-callout\.is-hidden\s*\{[^}]*opacity:\s*0?\.\d+/);
  });
});
