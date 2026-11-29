import { describe, expect, it } from "vitest";
import { displayText } from "../src/core/display";

describe("4.3 節點顯示文字", () => {
  it("[[目標|別名]] 顯示別名", () => {
    expect(displayText("讀 [[RAG 檢索增強|RAG]] 筆記")).toBe("讀 RAG 筆記");
  });
  it("[[目標]] 顯示目標", () => {
    expect(displayText("見 [[SMCU]]")).toBe("見 SMCU");
  });
  it("[[筆記#標題]] 顯示成「筆記 > 標題」，跟 Obsidian 一樣", () => {
    expect(displayText("[[IGX#Safety]]")).toBe("IGX > Safety");
  });
  it("嵌入 ![[圖.png]] 顯示檔名", () => {
    expect(displayText("![[圖.png]]")).toBe("圖.png");
  });
  it("Markdown 連結 [文字](網址) 顯示文字", () => {
    expect(displayText("看 [官網](https://x.y)")).toBe("看 官網");
  });
  it("其他文字原樣（含 #tag）；粗體記號依 pinned-sides 規格去除", () => {
    expect(displayText("**重點** #todo")).toBe("重點 #todo");
  });
});

describe("pinned-sides 3.1 去除行內記號", () => {
  it.each([
    ["**一手叉腰**，頭往另一邊倒", "一手叉腰，頭往另一邊倒"],
    ["__粗__ 與 *斜* 與 _斜_", "粗 與 斜 與 斜"],
    ["~~刪掉~~ ==標記== `code`", "刪掉 標記 code"],
    ["**[[連結|別名]]**", "別名"],
  ])("%s → %s", (input, out) => {
    expect(displayText(input)).toBe(out);
  });

  it("不誤刪單獨的 * 或 _", () => {
    expect(displayText("a_b_c 與 3 * 4")).toBe("a_b_c 與 3 * 4");
    expect(displayText("file_name.md")).toBe("file_name.md");
  });
});

describe("fix-note-links-review 4.3 taskPrefix", () => {
  it("is the checkbox shown before a task node's text", async () => {
    const { taskPrefix } = await import("../src/core/display");
    expect(taskPrefix("todo")).toBe("☐ ");
    expect(taskPrefix("done")).toBe("☑ ");
    expect(taskPrefix(null)).toBe("");
  });
});
