import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { labelSegments } from "../src/core/links";
import { findMath, mathSize } from "../src/core/math";
import { parse } from "../src/core/parse";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
  (globalThis as { getComputedStyle?: unknown }).getComputedStyle ??= () => ({ fontFamily: "sans" });
});

const srcs = (text: string) => findMath(text).map(m => m.src);

describe("node-math 1.1 findMath", () => {
  it("finds inline formulas with their raw text and position", () => {
    const text = "座標為 ($U_{C1}$, $V_{C1}$)";
    expect(findMath(text)).toEqual([
      { raw: "$U_{C1}$", index: 5, src: "U_{C1}" },
      { raw: "$V_{C1}$", index: 15, src: "V_{C1}" },
    ]);
  });

  it("$$…$$ written inline", () => {
    expect(srcs("a $$x^2$$ b")).toEqual(["x^2"]);
  });

  it("dollar amounts and spaced dollars stay text", () => {
    expect(srcs("costs $5 and $6")).toEqual([]);
    expect(srcs("$ x$ and $x $")).toEqual([]);
    expect(srcs("$a$1")).toEqual([]);
    expect(srcs("$$")).toEqual([]);
  });

  it("escaped dollars and code spans are not math", () => {
    expect(srcs("\\$5 is $x$")).toEqual(["x"]);
    expect(srcs("$a\\$b$")).toEqual(["a\\$b"]);
    expect(srcs("x")).toEqual([]);
    expect(srcs("`$x$` and $y$")).toEqual(["y"]);
  });
});

describe("node-math 1.2 mathSize", () => {
  it("a size in em becomes px at the node's font size", () => {
    expect(mathSize({ w: 2, h: 1 }, 20)).toEqual({ w: 40, h: 20 });
    expect(mathSize({ w: 2.5, h: 3 }, 10)).toEqual({ w: 25, h: 30 });
  });
});

describe("node-math 2.1 labelSegments with math", () => {
  it("math segments carry the source and keep the raw text", () => {
    expect(labelSegments("座標為 ($U_{C1}$, $V_{C1}$)")).toEqual([
      { text: "座標為 (" }, { text: "$U_{C1}$", math: "U_{C1}" },
      { text: ", " }, { text: "$V_{C1}$", math: "V_{C1}" }, { text: ")" },
    ]);
  });

  it("emphasis is stripped around math but not inside it", () => {
    expect(labelSegments("**bold** $*a*_b_$ *x*")).toEqual([
      { text: "bold " }, { text: "$*a*_b_$", math: "*a*_b_" }, { text: " x" },
    ]);
  });

  it("math inside a link stays link text", () => {
    expect(labelSegments("see [[N|$x$]] and $y$")).toEqual([
      { text: "see " }, { text: "$x$", link: 0 }, { text: " and " }, { text: "$y$", math: "y" },
    ]);
  });
});

describe("extract-math-renderer 1.1 MathRenderer", () => {
  async function setup() {
    const stub = await import("./obsidian-stub");
    const { MathRenderer } = await import("../src/view/MathRenderer");
    let changes = 0;
    const r = new MathRenderer(() => ({}) as never, () => { changes++; });
    (r as unknown as { measure(el: unknown): unknown }).measure = () => stub.mathStub.size;
    /** What a first draw and its follow-ups do: load, render, measure */
    const settle = async (src: string) => { r.get(src); await stub.mathStub.load; await Promise.resolve(); r.get(src); await r.flush(); };
    return { r, stub, changes: () => changes, settle };
  }

  it("is null until MathJax loads, loads once, and reports the load", async () => {
    const { r, stub, changes } = await setup();
    let done!: () => void;
    stub.mathStub.load = new Promise<void>(res => { done = res; });
    const loads = stub.mathStub.loads;
    expect(r.get("x")).toBeNull();
    r.get("y");
    expect(stub.mathStub.loads - loads).toBe(1);
    done();
    await stub.mathStub.load;
    await Promise.resolve();
    expect(changes()).toBe(1);
  });

  it("is null until flushed; a flush calls finishRenderMath once, measures in em and reports it", async () => {
    const { r, stub, changes } = await setup();
    r.get("x");
    await stub.mathStub.load; await Promise.resolve();
    stub.mathStub.size = { w: 2, h: 1 };
    expect(r.get("x")).toBeNull();
    const finished = stub.mathStub.finished, before = changes();
    await Promise.all([r.flush(), r.flush()]);
    expect(stub.mathStub.finished - finished).toBe(1);
    expect(changes() - before).toBe(1);
    expect(r.get("x")?.em).toEqual({ w: 2, h: 1 });
  });

  it("an empty queue flushes at once without redrawing", async () => {
    const { r, stub, changes } = await setup();
    const finished = stub.mathStub.finished, before = changes();
    await r.flush();
    expect([stub.mathStub.finished - finished, changes() - before]).toEqual([0, 0]);
  });

  it("a source that fails to render, or measures empty, stays null", async () => {
    const { r, stub, settle } = await setup();
    await settle("bad!");
    expect(r.get("bad!")).toBeNull();
    stub.mathStub.size = null;
    await settle("y");
    stub.mathStub.size = { w: 2, h: 1 };
    expect(r.get("y")).toBeNull();
  });
});

describe("node-math 3.1 the view measures labels with math", () => {
  async function setup(text: string, formula: { w: number; h: number } | null) {
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const v = new MindmapView(stub.makeLeaf([stub.makeFile("Plan.md")]) as never) as unknown as {
      measureCtx: unknown; tiers: Record<string, { size: number; padX: number; h: number }>;
      measure(n: unknown): { w: number; h: number };
      math: { get(src: string): unknown; flush(): Promise<void> };
    };
    v.measureCtx = { font: "", measureText: (s: string) => ({ width: [...s].length * 10 }) };
    v.math = { get: () => (formula ? { el: {}, em: formula } : null), flush: async () => {} };
    return { v, n: parse(text + "\n", "Plan").root.children[0], t: v.tiers.deep! };
  }

  it("a measured formula counts its width in the node's font size", async () => {
    const { v, n, t } = await setup("- a $x$", { w: 2, h: 1 });
    expect(v.measure(n).w).toBe(Math.ceil(20 + 2 * t.size) + t.padX * 2);
  });

  it("a tall formula makes the node taller", async () => {
    const { v, n, t } = await setup("- $x^{2}$", { w: 1, h: 4 });
    expect(v.measure(n).h).toBe(Math.max(t.h, Math.ceil(4 * t.size) + 8));
  });

  it("without a measured formula the raw text is measured", async () => {
    const { v, n, t } = await setup("- a $x$", null);
    expect(v.measure(n)).toEqual({ w: 50 + t.padX * 2, h: t.h });
  });

  it("math takes the tier text colour", () => {
    const css = readFileSync("styles.css", "utf8");
    expect(css).toMatch(/\.mindmap-studio-node\.is-deep \.mindmap-studio-math\s*\{[^}]*color:\s*var\(--mm-deep-text\)/);
    expect(css).toMatch(/\.mindmap-studio-node\.is-root-tier \.mindmap-studio-math\s*\{[^}]*color:\s*var\(--mm-root-text\)/);
    expect(css).toMatch(/\.mindmap-studio-node\.is-d1 \.mindmap-studio-math\s*\{[^}]*color:\s*var\(--mm-d1-text\)/);
  });
});

describe("extract-math-renderer 2.1 text is measured in the font it is given", () => {
  it("textWidth uses its font, whatever was measured before", async () => {
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const v = new MindmapView(stub.makeLeaf([stub.makeFile("Plan.md")]) as never) as unknown as {
      measureCtx: { font: string }; textWidth(text: string, font: string): number; edgeTextWidth(label: string): number;
    };
    // Width = characters × the px size in the current font
    const ctx = { font: "", measureText: (s: string) => ({ width: [...s].length * parseFloat(/(\d+(?:\.\d+)?)px/.exec(ctx.font)![1]!) }) };
    v.measureCtx = ctx;
    v.edgeTextWidth("label");
    expect(v.textWidth("ab", "600 20px sans")).toBe(40);
    expect(v.textWidth("ab", "400 10px sans")).toBe(20);
  });
});
