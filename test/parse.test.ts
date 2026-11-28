import { describe, expect, it } from "vitest";
import { parse, type MindNode } from "../src/core/parse";

/** 把樹縮成 [文字, 子節點...] 的巢狀陣列，斷言比較好讀 */
function shape(n: MindNode): unknown {
  return n.children.length ? [n.text, ...n.children.map(shape)] : n.text;
}
const md = (...lines: string[]) => lines.join("\n") + "\n";

describe("2.1 標題與清單成樹", () => {
  it("根是檔名，不對應任何一行", () => {
    const { root } = parse(md("# A"), "我的筆記");
    expect(root.kind).toBe("root");
    expect(root.text).toBe("我的筆記");
    expect(root.line).toBe(-1);
  });

  it("標題依層級成樹", () => {
    const { root } = parse(md("# A", "## A1", "## A2", "# B"), "n");
    expect(shape(root)).toEqual(["n", ["A", "A1", "A2"], "B"]);
  });

  it("跳級標題接在最近的較高層標題下", () => {
    const { root } = parse(md("# A", "### C", "## B"), "n");
    expect(shape(root)).toEqual(["n", ["A", "C", "B"]]);
  });

  it("標題下的清單是子節點，巢狀清單依縮排成樹", () => {
    const { root } = parse(md("# A", "- a1", "  - a1x", "- a2", "## B", "- b1"), "n");
    expect(shape(root)).toEqual(["n", ["A", ["a1", "a1x"], "a2", ["B", "b1"]]]);
  });

  it("沒有標題的筆記，清單直接掛在根下", () => {
    const { root } = parse(md("- a", "\t- b", "- c"), "n");
    expect(shape(root)).toEqual(["n", ["a", "b"], "c"]);
  });

  it("節點記得自己的種類、層級與行號", () => {
    const { root } = parse(md("# A", "- a1"), "n");
    const a = root.children[0]!;
    expect([a.kind, a.level, a.line]).toEqual(["heading", 1, 0]);
    const a1 = a.children[0]!;
    expect([a1.kind, a1.line]).toEqual(["list", 1]);
  });
});

describe("2.3 不是節點的行、各種清單寫法、待辦框", () => {
  it("圍欄程式碼區塊裡的 # 與 - 不是節點（``` 與 ~~~，含縮排的區塊）", () => {
    const { root } = parse(md("# A", "```c", "# include", "- item", "```", "- real", "  ~~~", "  - no", "  ~~~"), "n");
    expect(shape(root)).toEqual(["n", ["A", "real"]]);
  });

  it("較長的圍欄要用一樣長以上的圍欄才收尾", () => {
    const { root } = parse(md("````", "```", "- no", "````", "- yes"), "n");
    expect(shape(root)).toEqual(["n", "yes"]);
  });

  it("frontmatter 不是節點", () => {
    const { root } = parse(md("---", "tags: [a]", "# no", "---", "# A"), "n");
    expect(shape(root)).toEqual(["n", "A"]);
  });

  it("只有第一行的 --- 才開啟 frontmatter；分隔線不是清單", () => {
    const { root } = parse(md("- a", "---", "- b", "* * *", "- c"), "n");
    expect(shape(root)).toEqual(["n", "a", "b", "c"]);
  });

  it("* + 與編號清單都是節點", () => {
    const { root } = parse(md("* a", "+ b", "1. c", "2) d"), "n");
    expect(shape(root)).toEqual(["n", "a", "b", "c", "d"]);
  });

  it("井號後面沒有空白的不是標題（#tag）", () => {
    const { root } = parse(md("#tag", "- a"), "n");
    expect(shape(root)).toEqual(["n", "a"]);
  });

  it("待辦框：文字不含框，記錄完成狀態", () => {
    const { root } = parse(md("- [ ] 讀 [[RAG|檢索]] 筆記", "- [x] 做完", "- [X] 也做完", "- 普通"), "n");
    expect(root.children.map(c => [c.text, c.task])).toEqual([
      ["讀 [[RAG|檢索]] 筆記", "todo"], ["做完", "done"], ["也做完", "done"], ["普通", null],
    ]);
  });

  it("空的清單項目也是節點，文字為空", () => {
    const { root } = parse(md("- a", "-", "- c"), "n");
    expect(root.children.map(c => c.text)).toEqual(["a", "", "c"]);
  });
});

describe("2.5 非節點內容的歸屬與行範圍", () => {
  /** 回傳節點的 [line, bodyEnd, end]：節點行、本身＋歸屬內容的結尾（不含）、子樹結尾（不含） */
  const span = (n: MindNode) => [n.line, n.bodyEnd, n.end];

  it("段落跟著它前面的節點", () => {
    const { root } = parse(md("- a", "  說明文字", "- b"), "n");
    expect(span(root.children[0]!)).toEqual([0, 2, 2]);
    expect(span(root.children[1]!)).toEqual([2, 3, 3]);
  });

  it("frontmatter 與第一個節點之前的內容屬於根", () => {
    const { root } = parse(md("---", "a: 1", "---", "前言", "# A"), "n");
    expect([root.bodyStart, root.bodyEnd, root.end]).toEqual([0, 4, 5]);
    expect(span(root.children[0]!)).toEqual([4, 5, 5]);
  });

  it("子樹範圍涵蓋所有子孫與它們的歸屬內容", () => {
    const { root } = parse(md("# A", "- a1", "  - a1x", "  段落", "", "# B", "內文"), "n");
    const [a, b] = root.children as [MindNode, MindNode];
    expect(span(a)).toEqual([0, 1, 5]);
    expect(span(a.children[0]!)).toEqual([1, 2, 5]);
    expect(span(a.children[0]!.children[0]!)).toEqual([2, 5, 5]);
    expect(span(b)).toEqual([5, 7, 7]);
  });

  it("程式碼區塊與表格歸屬於前面的節點", () => {
    const { root } = parse(md("- a", "```", "- x", "```", "| h |", "|---|", "- b"), "n");
    expect(span(root.children[0]!)).toEqual([0, 4 + 2, 6]);
  });

  it("頂格的段落中斷清單：之後縮排的項目不再是前一項的子節點", () => {
    const { root } = parse(md("- a", "", "段落", "  - y"), "n");
    expect(shape(root)).toEqual(["n", "a", "y"]);
  });

  it("沒有節點的筆記：整篇都屬於根", () => {
    const { root } = parse("只有段落\n", "n");
    expect([root.bodyStart, root.bodyEnd, root.end]).toEqual([0, 1, 1]);
  });

  it("lines 串回去等於原文（含 CRLF 與最後一行沒換行）", () => {
    const text = "# A\r\n- a\n- b";
    expect(parse(text, "n").lines.join("")).toBe(text);
  });
});
