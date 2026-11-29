import { describe, expect, it } from "vitest";
import { keyOf, carryOver } from "../src/core/state";
import { parse } from "../src/core/parse";

describe("6.8 重新剖析後保留收合與選取", () => {
  it("同一個位置、同樣文字的節點對得回來", () => {
    const before = parse("- a\n  - x\n- b\n", "n").root;
    const keys = new Set([keyOf([0], before.children[0]!)]);
    const after = parse("- a\n  - x\n  - 新的\n- b\n", "n").root;
    expect([...carryOver(keys, after)]).toEqual([after.children[0]]);
  });

  it("文字變了或位置變了就捨棄", () => {
    const before = parse("- a\n- b\n", "n").root;
    const keys = new Set([keyOf([1], before.children[1]!)]);
    expect(carryOver(keys, parse("- a\n- 改過\n", "n").root).size).toBe(0);
    expect(carryOver(keys, parse("- b\n", "n").root).size).toBe(0);
  });
});
