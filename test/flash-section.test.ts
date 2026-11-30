import { readFileSync } from "node:fs";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { parse } from "../src/core/parse";
import { sectionRange } from "../src/core/selection";
import { clearFlash, flashEffect, flashField } from "../src/view/flash";

const md = (...lines: string[]) => lines.join("\n") + "\n";

describe("follow-in-editor 3.1 sectionRange", () => {
  it("a list item runs through its last child", () => {
    const { root, lines } = parse(md("- 需求", "  - 訪談", "- 設計"), "n");
    expect(sectionRange(lines, root.children[0]!)).toEqual({ from: 0, to: 1 });
    expect(sectionRange(lines, root.children[1]!)).toEqual({ from: 2, to: 2 });
  });

  it("a heading covers its whole section", () => {
    const { root, lines } = parse(md("# A", "intro", "- a1", "# B"), "n");
    expect(sectionRange(lines, root.children[0]!)).toEqual({ from: 0, to: 2 });
  });

  it("drops blank lines that only separate it from what follows", () => {
    const { root, lines } = parse(md("# A", "- a1", "", "", "# B"), "n");
    expect(sectionRange(lines, root.children[0]!)).toEqual({ from: 0, to: 1 });
  });
});

/** Boxed lines (0-based) with their classes */
function boxed(state: EditorState): { line: number; cls: string }[] {
  const out: { line: number; cls: string }[] = [];
  state.field(flashField).deco.between(0, state.doc.length, (from, _to, d) => {
    out.push({ line: state.doc.lineAt(from).number - 1, cls: String((d.spec as { class?: string }).class) });
  });
  return out;
}

describe("follow-in-editor 3.1 the flash field", () => {
  const start = () => EditorState.create({ doc: "a\nb\nc\nd\n", extensions: [flashField] });

  it("boxes the lines, marking the first and last", () => {
    const s = start().update({ effects: flashEffect.of({ id: 1, from: 1, to: 2 }) }).state;
    expect(boxed(s)).toEqual([
      { line: 1, cls: "mindmap-studio-flash mindmap-studio-flash-first" },
      { line: 2, cls: "mindmap-studio-flash mindmap-studio-flash-last" },
    ]);
  });

  it("a single line is both first and last", () => {
    const s = start().update({ effects: flashEffect.of({ id: 1, from: 3, to: 3 }) }).state;
    expect(boxed(s)).toEqual([{ line: 3, cls: "mindmap-studio-flash mindmap-studio-flash-first mindmap-studio-flash-last" }]);
  });

  it("clamps lines past the end of the document", () => {
    const s = start().update({ effects: flashEffect.of({ id: 1, from: 3, to: 99 }) }).state;
    expect(boxed(s).map(b => b.line)).toEqual([3, 4]);
  });

  it("a newer flash replaces the box, and a stale clear leaves it", () => {
    let s = start().update({ effects: flashEffect.of({ id: 1, from: 0, to: 0 }) }).state;
    s = s.update({ effects: flashEffect.of({ id: 2, from: 2, to: 2 }) }).state;
    s = s.update({ effects: clearFlash.of(1) }).state;
    expect(boxed(s).map(b => b.line)).toEqual([2]);
    s = s.update({ effects: clearFlash.of(2) }).state;
    expect(boxed(s)).toEqual([]);
  });

  it("the box follows edits above it", () => {
    let s = start().update({ effects: flashEffect.of({ id: 1, from: 2, to: 2 }) }).state;
    s = s.update({ changes: { from: 0, insert: "new\n" } }).state;
    expect(boxed(s).map(b => b.line)).toEqual([3]);
  });
});

describe("follow-in-editor 3.1 box styles", () => {
  const css = readFileSync("styles.css", "utf8");

  it("draws the box with inset shadows and fades it out", () => {
    expect(css).toMatch(/\.mindmap-studio-flash\s*\{[^}]*box-shadow[^}]*animation:\s*mindmap-studio-flash-fade/);
    expect(css).toMatch(/\.mindmap-studio-flash-first\b/);
    expect(css).toMatch(/\.mindmap-studio-flash-last\b/);
    expect(css).toMatch(/@keyframes mindmap-studio-flash-fade/);
  });

  it("the box and its tint are light yellow", () => {
    const rule = /\.mindmap-studio-flash\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toMatch(/--mm-flash:\s*rgba\(var\(--color-yellow-rgb\)/);
    expect(rule).toMatch(/background-color:\s*rgba\(var\(--color-yellow-rgb\)/);
    expect(css).toMatch(/0%, 70% \{ --mm-flash: rgba\(var\(--color-yellow-rgb\)/);
  });
});
