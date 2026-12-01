import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { FOOTNOTE_SCALE, findFootnotes, footnoteDefs } from "../src/core/footnotes";
import { labelSegments } from "../src/core/links";
import { parse } from "../src/core/parse";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
  (globalThis as { getComputedStyle?: unknown }).getComputedStyle ??= () => ({ fontFamily: "sans" });
});

const md = (...lines: string[]) => lines.join("\n") + "\n";

describe("node-footnotes 1.1 findFootnotes", () => {
  it("finds references with their label and position", () => {
    expect(findFootnotes("得到無因次[^1]的殘差 r")).toEqual([{ raw: "[^1]", index: 5, label: "1" }]);
    expect(findFootnotes("a[^note-a] b[^2]").map(f => f.label)).toEqual(["note-a", "2"]);
  });

  it("a definition, an empty or spaced label is not a reference", () => {
    expect(findFootnotes("[^1]: text")).toEqual([]);
    expect(findFootnotes("[^] and [^a b]")).toEqual([]);
  });
});

describe("node-footnotes 1.2 footnoteDefs", () => {
  it("reads definitions, with indented continuation lines", () => {
    const defs = footnoteDefs(md("- a[^1]", "", "[^1]: 無因次代表沒有單位，純數字", "[^long]: first", "    second", "\tthird", "not part"));
    expect([...defs]).toEqual([["1", "無因次代表沒有單位，純數字"], ["long", "first second third"]]);
  });

  it("the first definition wins; fenced code is skipped", () => {
    const defs = footnoteDefs(md("```", "[^1]: in code", "```", "[^1]: real", "[^1]: again"));
    expect(defs.get("1")).toBe("real");
  });
});

describe("node-footnotes 2.1 labelSegments with footnotes", () => {
  it("a reference becomes a footnote segment showing its label", () => {
    expect(labelSegments("得到無因次[^1]的殘差 r")).toEqual([
      { text: "得到無因次" }, { text: "1", footnote: "1" }, { text: "的殘差 r" },
    ]);
  });

  it("next to markup, links and math", () => {
    expect(labelSegments("**粗**[^a] [[N]] $x$[^b]")).toEqual([
      { text: "粗" }, { text: "a", footnote: "a" }, { text: " " }, { text: "N", link: 0 },
      { text: " " }, { text: "$x$", math: "x" }, { text: "b", footnote: "b" },
    ]);
  });

  it("inside a formula it stays TeX", () => {
    expect(labelSegments("$a[^1]$")).toEqual([{ text: "$a[^1]$", math: "a[^1]" }]);
  });
});

describe("node-footnotes 3.1 measuring and style", () => {
  it("a reference is measured at FOOTNOTE_SCALE of the text size", async () => {
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const v = new MindmapView(stub.makeLeaf([stub.makeFile("Plan.md")]) as never) as unknown as {
      measureCtx: unknown; tiers: Record<string, { padX: number }>; measure(n: unknown): { w: number };
    };
    v.measureCtx = { font: "", measureText: (s: string) => ({ width: [...s].length * 10 }) };
    const n = parse(md("- ab[^12]"), "Plan").root.children[0];
    expect(v.measure(n).w).toBe(Math.ceil(20 + 20 * FOOTNOTE_SCALE) + v.tiers.deep!.padX * 2);
  });

  it("the CSS draws it as a superscript at the same scale, faded when unresolved", () => {
    const css = readFileSync("styles.css", "utf8");
    const rule = /tspan\.mindmap-studio-footnote\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toMatch(/baseline-shift:\s*super/);
    expect(Number(/font-size:\s*([\d.]+)em/.exec(rule)?.[1])).toBe(FOOTNOTE_SCALE);
    expect(css).toMatch(/tspan\.mindmap-studio-footnote\.is-unresolved\s*\{[^}]*opacity/);
  });
});
