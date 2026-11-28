import { describe, expect, it } from "vitest";
import { applyEdit, type EditResult } from "../src/core/edit";

const md = (...lines: string[]) => lines.join("\n") + "\n";

/** 斷言成功並回傳新文字 */
function ok(r: EditResult): string {
  if (!r.ok) throw new Error(`預期成功，實得 ${r.reason}`);
  return r.text;
}

describe("3.1 空操作往返", () => {
  const samples = [
    md("# A", "- a", "  - b"),
    "# A\r\n- a\r\n內文 \r\n",                 // CRLF、尾端空白
    "- 最後一行沒換行",
    "",
    "---\ntags: x\n---\n\n```\n- x\n```\n",
  ];
  for (const s of samples) {
    it(`逐字相同：${JSON.stringify(s).slice(0, 30)}`, () => {
      expect(ok(applyEdit(s, { type: "noop" }))).toBe(s);
    });
  }
});

describe("3.3 改字只改標記之後的文字", () => {
  it("清單項目", () => {
    const t = md("- a", "  - 舊文字", "- c");
    expect(ok(applyEdit(t, { type: "rename", path: [0, 0], expect: "舊文字", text: "新文字" })))
      .toBe(md("- a", "  - 新文字", "- c"));
  });

  it("待辦框與編號清單保留", () => {
    const t = md("1. [x] 舊", "2) 第二");
    expect(ok(applyEdit(t, { type: "rename", path: [0], expect: "舊", text: "新" }))).toBe(md("1. [x] 新", "2) 第二"));
    expect(ok(applyEdit(t, { type: "rename", path: [1], expect: "第二", text: "二" }))).toBe(md("1. [x] 舊", "2) 二"));
  });

  it("標題，保留 CRLF 與行尾空白", () => {
    const t = "## 舊標題  \r\n內文\r\n";
    expect(ok(applyEdit(t, { type: "rename", path: [0], expect: "舊標題", text: "新" }))).toBe("## 新  \r\n內文\r\n");
  });

  it("空的清單項目也能改", () => {
    expect(ok(applyEdit("-\n", { type: "rename", path: [0], expect: "", text: "x" }))).toBe("- x\n");
  });

  it("根不能改字", () => {
    expect(applyEdit(md("- a"), { type: "rename", path: [], expect: "", text: "x" }).ok).toBe(false);
  });

  it("新文字含換行時只取第一行", () => {
    expect(ok(applyEdit(md("- a"), { type: "rename", path: [0], expect: "a", text: "b\nc" }))).toBe(md("- b"));
  });
});

describe("3.5 新增節點：沿用寫法與插入位置", () => {
  it("清單的子節點：沒有子節點時縮排一個單位（文件用兩格）", () => {
    const t = md("- a", "  - a1", "- b");
    expect(ok(applyEdit(t, { type: "addChild", path: [1], expect: "b", text: "新" })))
      .toBe(md("- a", "  - a1", "- b", "  - 新"));
  });

  it("清單的子節點：插在既有子節點（含其子樹與段落）之後，沿用子節點的符號", () => {
    const t = md("- a", "  * a1", "    * a1x", "    說明", "- b");
    expect(ok(applyEdit(t, { type: "addChild", path: [0], expect: "a", text: "新" })))
      .toBe(md("- a", "  * a1", "    * a1x", "    說明", "  * 新", "- b"));
  });

  it("文件沒有縮排可參考時用 tab", () => {
    expect(ok(applyEdit(md("- a"), { type: "addChild", path: [0], expect: "a", text: "新" })))
      .toBe(md("- a", "\t- 新"));
  });

  it("兄弟節點：緊接在該節點子樹之後，沿用符號與待辦框", () => {
    const t = md("- [ ] a", "  - a1", "- [x] b");
    expect(ok(applyEdit(t, { type: "addSibling", path: [0], expect: "a", text: "新" })))
      .toBe(md("- [ ] a", "  - a1", "- [ ] 新", "- [x] b"));
  });

  it("編號清單的兄弟節點接續編號", () => {
    expect(ok(applyEdit(md("1. a", "2. b"), { type: "addSibling", path: [0], expect: "a", text: "新" })))
      .toBe(md("1. a", "2. 新", "2. b"));
  });

  it("標題的子節點：放在標題下既有清單之後、子標題之前", () => {
    const t = md("# A", "- a1", "", "## B");
    expect(ok(applyEdit(t, { type: "addChild", path: [0], expect: "A", text: "新" })))
      .toBe(md("# A", "- a1", "- 新", "", "## B"));
  });

  it("標題沒有清單時，子節點接在標題的內文之後", () => {
    const t = md("# A", "內文", "", "# B");
    expect(ok(applyEdit(t, { type: "addChild", path: [0], expect: "A", text: "新" })))
      .toBe(md("# A", "內文", "- 新", "", "# B"));
  });

  it("標題的兄弟節點：同層標題，放在該標題整個子樹之後", () => {
    const t = md("## A", "- a1", "## B");
    expect(ok(applyEdit(t, { type: "addSibling", path: [0], expect: "A", text: "新" })))
      .toBe(md("## A", "- a1", "## 新", "## B"));
  });

  it("根的子節點：筆記已有頂層標題 → 新增同層標題在最後", () => {
    expect(ok(applyEdit(md("# A", "- a"), { type: "addChild", path: [], expect: "", text: "新" })))
      .toBe(md("# A", "- a", "# 新"));
  });

  it("根的子節點：沒有標題 → 頂層清單項目", () => {
    expect(ok(applyEdit(md("- a", "  - b"), { type: "addChild", path: [], expect: "", text: "新" })))
      .toBe(md("- a", "  - b", "- 新"));
  });

  it("最後一行沒有換行時，先補上換行再接新行", () => {
    expect(ok(applyEdit("- a", { type: "addSibling", path: [0], expect: "a", text: "新" }))).toBe("- a\n- 新");
  });

  it("沿用 CRLF", () => {
    expect(ok(applyEdit("- a\r\n", { type: "addSibling", path: [0], expect: "a", text: "新" }))).toBe("- a\r\n- 新\r\n");
  });

  it("回傳新節點的路徑，供畫面選取並進入改字", () => {
    const r = applyEdit(md("- a", "- b"), { type: "addChild", path: [0], expect: "a", text: "" });
    expect(r.ok && r.focus).toEqual([0, 0]);
  });

  it("根沒有兄弟節點", () => {
    expect(applyEdit(md("- a"), { type: "addSibling", path: [], expect: "", text: "x" }).ok).toBe(false);
  });
});

describe("3.7 刪除節點連同子樹與歸屬內容", () => {
  it("清單節點：子孫與說明段落一起刪，其他行不變", () => {
    const t = md("- a", "  - a1", "  說明", "- b");
    expect(ok(applyEdit(t, { type: "delete", path: [0], expect: "a" }))).toBe(md("- b"));
  });

  it("標題節點：整個章節（含子標題）一起刪", () => {
    const t = md("# A", "內文", "## A1", "- x", "# B");
    expect(ok(applyEdit(t, { type: "delete", path: [0], expect: "A" }))).toBe(md("# B"));
  });

  it("刪掉最後一個節點後選取前一個兄弟；沒有兄弟就選父節點", () => {
    const r1 = applyEdit(md("- a", "- b"), { type: "delete", path: [1], expect: "b" });
    expect(r1.ok && r1.focus).toEqual([0]);
    const r2 = applyEdit(md("- a", "  - b"), { type: "delete", path: [0, 0], expect: "b" });
    expect(r2.ok && r2.focus).toEqual([0]);
  });

  it("根不能刪", () => {
    expect(applyEdit(md("- a"), { type: "delete", path: [], expect: "" }).ok).toBe(false);
  });
});
