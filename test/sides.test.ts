import { describe, expect, it } from "vitest";
import { readSides, setSide, renameInSides, removeFromSides } from "../src/core/sides";

describe("pinned-sides 1.1 frontmatter 的左右固定清單", () => {
  it("沒有 frontmatter：讀到空清單；固定時在檔首建立", () => {
    expect(readSides("- a\n")).toEqual({ left: [], right: [] });
    expect(setSide("- Video\n", "Video", "right")).toBe('---\nmindmap-right: ["Video"]\n---\n- Video\n');
  });

  it("讀 flow 清單（含單、雙引號與不加引號）", () => {
    const t = "---\nmindmap-left: [\"a\", 'b c', d]\nmindmap-right: []\n---\n";
    expect(readSides(t)).toEqual({ left: ["a", "b c", "d"], right: [] });
  });

  it("讀 Obsidian 屬性面板寫出的區塊清單", () => {
    const t = "---\ntags: x\nmindmap-left:\n  - 動作\n  - \"作用\"\nother: 1\n---\n";
    expect(readSides(t)).toEqual({ left: ["動作", "作用"], right: [] });
  });

  it("寫入只動該欄位，其他欄位逐字不變", () => {
    const t = "---\ntags: [a]\ntitle: 測試 # 註解\n---\n- Video\n";
    expect(setSide(t, "Video", "right")).toBe('---\ntags: [a]\ntitle: 測試 # 註解\nmindmap-right: ["Video"]\n---\n- Video\n');
  });

  it("換到另一側：從原側移除；原側清單空了就拿掉該欄位", () => {
    const t = '---\nmindmap-left: ["Video"]\n---\n';
    expect(setSide(t, "Video", "right")).toBe('---\nmindmap-right: ["Video"]\n---\n');
  });

  it("替換區塊清單時，連同續行一起換成 flow 清單", () => {
    const t = "---\nmindmap-right:\n  - a\ntags: x\n---\n";
    expect(setSide(t, "b", "right")).toBe('---\nmindmap-right: ["a", "b"]\ntags: x\n---\n');
  });

  it("已經在該側：不重複加入，文字不變", () => {
    const t = '---\nmindmap-right: ["Video"]\n---\n';
    expect(setSide(t, "Video", "right")).toBe(t);
  });

  it("特殊字元往返（冒號、引號、井號）", () => {
    const name = 'Jay: "Check" #1';
    const t = setSide("- x\n", name, "left");
    expect(readSides(t).left).toEqual([name]);
  });

  it("改名與移除；兩個清單都空且 frontmatter 只剩它們時，整個 frontmatter 拿掉", () => {
    const t = '---\nmindmap-left: ["a"]\n---\n- a\n';
    expect(renameInSides(t, "a", "b")).toBe('---\nmindmap-left: ["b"]\n---\n- a\n');
    expect(removeFromSides(t, "a")).toBe("- a\n");
    expect(removeFromSides("---\ntags: x\nmindmap-left: [\"a\"]\n---\n", "a")).toBe("---\ntags: x\n---\n");
  });

  it("沒有對應項目時改名／移除不改文字；沿用 CRLF", () => {
    const t = "---\r\ntags: x\r\n---\r\n";
    expect(removeFromSides(t, "zz")).toBe(t);
    expect(setSide(t, "a", "left")).toBe('---\r\ntags: x\r\nmindmap-left: ["a"]\r\n---\r\n');
  });
});

import { setSides } from "../src/core/sides";

describe("pinned-sides 5.1 整組寫入", () => {
  it("依給定的清單整組寫入，保留其他欄位", () => {
    const t = "---\ntags: x\n---\n# 動作\n# 作用\n# Video\n";
    expect(setSides(t, { left: [], right: ["動作", "作用", "Video"] }))
      .toBe('---\ntags: x\nmindmap-right: ["動作", "作用", "Video"]\n---\n# 動作\n# 作用\n# Video\n');
  });
});
