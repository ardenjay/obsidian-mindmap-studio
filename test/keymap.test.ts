import { describe, expect, it } from "vitest";
import { keyToAction, navigate } from "../src/core/keymap";
import { parse } from "../src/core/parse";

const k = (key: string, mods: Partial<{ altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }> = {}) =>
  ({ key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...mods });

describe("6.1 鍵盤 → 操作", () => {
  it.each([
    [k("Tab"), "addChild"], [k("Enter"), "addSibling"], [k("Delete"), "delete"], [k("F2"), "rename"],
    [k("ArrowUp", { altKey: true }), "moveUp"], [k("ArrowDown", { altKey: true }), "moveDown"],
    [k("ArrowRight", { altKey: true }), "indent"], [k("ArrowLeft", { altKey: true }), "outdent"],
    [k(" "), "toggleFold"],
    [k("z", { ctrlKey: true }), "undo"], [k("z", { ctrlKey: true, shiftKey: true }), "redo"],
    [k("Z", { ctrlKey: true, shiftKey: true }), "redo"], [k("z", { metaKey: true }), "undo"],
    [k("ArrowUp"), "selectUp"], [k("ArrowDown"), "selectDown"], [k("ArrowLeft"), "selectParent"], [k("ArrowRight"), "selectChild"],
  ] as const)("%o → %s", (evt, action) => {
    expect(keyToAction(evt)).toBe(action);
  });

  it("其他鍵不處理（交還給 Obsidian）", () => {
    expect(keyToAction(k("a"))).toBeNull();
    expect(keyToAction(k("p", { ctrlKey: true }))).toBeNull();
  });
});

describe("6.1 方向鍵移動選取", () => {
  const { root } = parse("# A\n- a1\n  - x\n- a2\n# B\n", "n");

  it("↑／↓ 在兄弟之間移動，到頭就停", () => {
    expect(navigate(root, [0, 0], "selectDown")).toEqual([0, 1]);
    expect(navigate(root, [0, 1], "selectDown")).toEqual([0, 1]);
    expect(navigate(root, [1], "selectUp")).toEqual([0]);
  });

  it("← 到父節點，→ 到第一個子節點；收合的節點不往下走", () => {
    expect(navigate(root, [0, 0, 0], "selectParent")).toEqual([0, 0]);
    expect(navigate(root, [], "selectParent")).toEqual([]);
    expect(navigate(root, [0], "selectChild")).toEqual([0, 0]);
    expect(navigate(root, [0, 1], "selectChild")).toEqual([0, 1]);
    expect(navigate(root, [0, 0], "selectChild", () => true)).toEqual([0, 0]);
  });
});
