import { beforeAll, describe, expect, it, vi } from "vitest";
import { applyEdit } from "../src/core/edit";
import { offMap, parse, type MindNode } from "../src/core/parse";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

const md = (...lines: string[]) => lines.join("\n") + "\n";
const kids = (text: string) => parse(text, "N").root.children;

describe("skip-code-line-notes 1.1 Line N: list items are skipped", () => {
  it("full-width or ASCII colon, with or without text after it", () => {
    const [a, b, c, d] = kids(md("- Line 4：焦距 500 像素", "- Line 12: prints d", "- Line 1:", "- Line 7 ：逆深度"));
    expect([a, b, c, d].map(n => n!.skipped)).toEqual([true, true, true, true]);
  });

  it("other text, headings and near misses are not", () => {
    const items = kids(md("- 設定：相機橫移 0.1 m", "- See Line 4: below", "- Line four: x", "- Line 3 的 bias：x", "- Line 4 `-e`：x"));
    expect(items.map(n => n.skipped)).toEqual([false, false, false, false, false]);
    expect(kids(md("# Line 4: heading"))[0]!.skipped).toBe(false);
  });

  it("skip-code-line-ranges 1.1: ranges, lists, Lines and a parenthetical", () => {
    const items = kids(md(
      "- Line 5-8：設定中斷", "- Line 5–8: x", "- Line 5~8：x", "- Line 2 到 6：x", "- Line 2 至 6：x",
      "- Line 4、7：x", "- Lines 3, 9: x", "- Line 1,2,3: x", "- Lines 3: x",
      "- Line 3 (第一個 cell)：匯入", "- Line 5–8（`x`、`y`）：x",
    ));
    expect(items.map(n => n.skipped)).toEqual(items.map(() => true));
  });

  it("the note link and comments are peeled first", () => {
    expect(kids(md("- Line 4: x %%edge: e%%"))[0]!.skipped).toBe(true);
  });

  it("offMap is hidden or skipped", () => {
    const [a, b, c] = kids(md("- a", "- b %%mindmap: hide%%", "- Line 2: c"));
    expect([a, b, c].map(n => offMap(n!))).toEqual([false, true, true]);
  });
});

describe("skip-code-line-notes 2.1 moves and the view treat them as off the map", () => {
  const names = (n: MindNode) => n.children.map(c => c.text);

  it("Alt+↓ moves a node past a skipped sibling", () => {
    const r = applyEdit(md("- a", "- Line 2: x", "- c"), { type: "moveDown", path: [0], expect: "a", skipHidden: true });
    expect(r.ok && names(parse(r.text, "N").root)).toEqual(["Line 2: x", "c", "a"]);
  });

  it("the view leaves skipped nodes out until Show hidden nodes is on", async () => {
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const v = new MindmapView(stub.makeLeaf([stub.makeFile("N.md")]) as never) as unknown as {
      isHiddenNow(n: MindNode): boolean; showHidden: boolean;
    };
    const [a, b] = kids(md("- a", "- Line 2: x"));
    expect([v.isHiddenNow(a!), v.isHiddenNow(b!)]).toEqual([false, true]);
    v.showHidden = true;
    expect(v.isHiddenNow(b!)).toBe(false);
  });
});
