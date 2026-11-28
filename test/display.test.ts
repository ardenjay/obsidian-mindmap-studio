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
  it("其他文字原樣（含 #tag 與粗體記號）", () => {
    expect(displayText("**重點** #todo")).toBe("**重點** #todo");
  });
});
