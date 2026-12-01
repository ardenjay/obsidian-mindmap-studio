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

describe("node-math 3.1 the view measures and draws math", () => {
  async function setup(text: string) {
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const leaf = stub.makeLeaf([stub.makeFile("Plan.md")]);
    const v = new MindmapView(leaf as never) as unknown as {
      measureCtx: unknown; tiers: Record<string, { size: number; padX: number; h: number }>;
      measure(n: unknown): { w: number; h: number }; render(): void;
      measureFormula(el: unknown): { w: number; h: number } | null; flushMath(): Promise<void>;
    };
    v.measureCtx = { font: "", measureText: (s: string) => ({ width: [...s].length * 10 }) };
    v.measureFormula = () => stub.mathStub.size;
    let renders = 0;
    v.render = () => { renders++; };
    const n = parse(text + "\n", "Plan").root.children[0];
    /** MathJax loads, the formula renders, then gets measured: what a first draw and its follow-ups do */
    const settle = async () => { v.measure(n); await stub.mathStub.load; await Promise.resolve(); v.measure(n); await v.flushMath(); };
    return { v, n, stub, t: v.tiers.deep!, renders: () => renders, settle };
  }

  it("shows raw text until MathJax loads and the formula is measured, then redraws", async () => {
    const { v, n, stub, t, renders } = await setup("- a $x$");
    let done!: () => void;
    stub.mathStub.load = new Promise<void>(r => { done = r; });
    const loads = stub.mathStub.loads, finished = stub.mathStub.finished;
    stub.mathStub.size = { w: 2, h: 1 };
    expect(v.measure(n).w).toBe(50 + t.padX * 2);       // "a $x$" as text
    v.measure(n);
    expect(stub.mathStub.loads - loads).toBe(1);
    done();
    await stub.mathStub.load;
    await Promise.resolve();
    expect(renders()).toBe(1);
    expect(v.measure(n).w).toBe(50 + t.padX * 2);       // rendered, not measured yet
    await v.flushMath();
    expect(stub.mathStub.finished - finished).toBe(1);
    expect(renders()).toBe(2);
    expect(v.measure(n).w).toBe(Math.ceil(20 + 2 * t.size) + t.padX * 2);   // "a " + 2em of math
  });

  it("a tall formula makes the node taller", async () => {
    const { v, n, stub, t, settle } = await setup("- $x^{2}$");
    stub.mathStub.size = { w: 1, h: 4 };
    await settle();
    expect(v.measure(n).h).toBe(Math.max(t.h, Math.ceil(4 * t.size) + 8));
  });

  it("a formula that fails to render or measures empty is shown as its raw text", async () => {
    const bad = await setup("- a $bad!$");
    await bad.settle();
    expect(bad.v.measure(bad.n).w).toBe(80 + bad.t.padX * 2);
    const empty = await setup("- a $y$");
    empty.stub.mathStub.size = null;
    await empty.settle();
    expect(empty.v.measure(empty.n).w).toBe(50 + empty.t.padX * 2);
  });

  it("math takes the tier text colour", () => {
    const css = readFileSync("styles.css", "utf8");
    expect(css).toMatch(/\.mindmap-studio-node\.is-deep \.mindmap-studio-math\s*\{[^}]*color:\s*var\(--mm-deep-text\)/);
    expect(css).toMatch(/\.mindmap-studio-node\.is-root-tier \.mindmap-studio-math\s*\{[^}]*color:\s*var\(--mm-root-text\)/);
    expect(css).toMatch(/\.mindmap-studio-node\.is-d1 \.mindmap-studio-math\s*\{[^}]*color:\s*var\(--mm-d1-text\)/);
  });
});
