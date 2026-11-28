import { describe, expect, it } from "vitest";
import { applyEdit, canDrop, type EditResult } from "../src/core/edit";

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

  it("根的子節點：頂層標題層級不一時用最高層，才不會被收進最後一個標題底下（性質測試 seed 295）", () => {
    expect(ok(applyEdit(md("### A", "# B"), { type: "addChild", path: [], expect: "", text: "新" })))
      .toBe(md("### A", "# B", "# 新"));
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

describe("3.9 移動、升級、降級", () => {
  it("Alt+↑：與前一個兄弟交換，子樹與段落一起走", () => {
    const t = md("- a", "  - a1", "- b", "  說明", "- c");
    expect(ok(applyEdit(t, { type: "moveUp", path: [1], expect: "b" })))
      .toBe(md("- b", "  說明", "- a", "  - a1", "- c"));
  });

  it("Alt+↓：與後一個兄弟交換；最後一行沒換行也不會黏在一起", () => {
    expect(ok(applyEdit("- a\n- b", { type: "moveDown", path: [0], expect: "a" }))).toBe("- b\n- a");
  });

  it("標題與同層標題交換", () => {
    const t = md("# A", "a 內文", "# B", "b 內文");
    expect(ok(applyEdit(t, { type: "moveUp", path: [1], expect: "B" }))).toBe(md("# B", "b 內文", "# A", "a 內文"));
  });

  it("沒有對應兄弟、或兄弟種類不同（標題 vs 清單）時不動", () => {
    expect(applyEdit(md("- a", "- b"), { type: "moveUp", path: [0], expect: "a" }).ok).toBe(false);
    expect(applyEdit(md("- a", "- b"), { type: "moveDown", path: [1], expect: "b" }).ok).toBe(false);
    expect(applyEdit(md("# A", "- a", "## B"), { type: "moveUp", path: [0, 1], expect: "B" }).ok).toBe(false);
  });

  it("Alt+→ 清單降級：成為前一個兄弟的最後一個子節點，子樹跟著縮排", () => {
    const t = md("- a", "  - a1", "- b", "  - b1", "- c");
    const r = applyEdit(t, { type: "indent", path: [1], expect: "b" });
    expect(ok(r)).toBe(md("- a", "  - a1", "  - b", "    - b1", "- c"));
    expect(r.ok && r.focus).toEqual([0, 1]);
  });

  it("Alt+→ 沒有前一個兄弟時不動", () => {
    expect(applyEdit(md("- a"), { type: "indent", path: [0], expect: "a" }).ok).toBe(false);
  });

  it("Alt+← 清單升級：移到父節點子樹之後，成為父節點的下一個兄弟", () => {
    const t = md("- a", "  - a1", "    - a1x", "  - a2", "- b");
    const r = applyEdit(t, { type: "outdent", path: [0, 0], expect: "a1" });
    expect(ok(r)).toBe(md("- a", "  - a2", "- a1", "  - a1x", "- b"));
    expect(r.ok && r.focus).toEqual([1]);
  });

  it("Alt+← 父節點不是清單時不動", () => {
    expect(applyEdit(md("# A", "- a"), { type: "outdent", path: [0, 0], expect: "a" }).ok).toBe(false);
  });

  it("標題降級／升級：連同子標題一起調整層級", () => {
    const t = md("# A", "## B", "### C", "- x");
    expect(ok(applyEdit(t, { type: "indent", path: [0, 0], expect: "B" }))).toBe(md("# A", "### B", "#### C", "- x"));
    expect(ok(applyEdit(t, { type: "outdent", path: [0, 0], expect: "B" }))).toBe(md("# A", "# B", "## C", "- x"));
  });

  it("標題升降級碰到 H1／H6 邊界時不動", () => {
    expect(applyEdit(md("# A"), { type: "outdent", path: [0], expect: "A" }).ok).toBe(false);
    expect(applyEdit(md("##### A", "###### B"), { type: "indent", path: [0], expect: "A" }).ok).toBe(false);
  });
});

describe("3.11 拖放：成為目標的最後一個子節點", () => {
  const drop = (t: string, path: number[], expectText: string, target: number[], targetText: string) =>
    applyEdit(t, { type: "drop", path, expect: expectText, target, targetExpect: targetText });

  it("清單 → 清單：調整縮排，接在目標子樹最後", () => {
    const t = md("- a", "  - a1", "- b", "  - b1");
    const r = drop(t, [1], "b", [0], "a");
    expect(ok(r)).toBe(md("- a", "  - a1", "  - b", "    - b1"));
    expect(r.ok && r.focus).toEqual([0, 1]);
  });

  it("清單往前拖（目標在後面）也對", () => {
    const t = md("- a", "  - a1", "- b");
    expect(ok(drop(t, [0, 0], "a1", [1], "b"))).toBe(md("- a", "- b", "  - a1"));
  });

  it("清單 → 標題：成為該標題下的頂格清單項目", () => {
    const t = md("# A", "- a1", "  - x", "# B", "- b1");
    expect(ok(drop(t, [0, 0, 0], "x", [1], "B"))).toBe(md("# A", "- a1", "# B", "- b1", "- x"));
  });

  it("標題 → 標題：層級變成目標＋1，子標題跟著調整", () => {
    const t = md("# A", "# B", "## B1");
    expect(ok(drop(t, [1], "B", [0], "A"))).toBe(md("# A", "## B", "### B1"));
  });

  it("不允許：拖到自己或自己的子孫、標題拖進清單", () => {
    const t = md("# A", "- a", "  - b");
    expect(canDrop(t, [0, 0], [0, 0])).toBe(false);
    expect(canDrop(t, [0, 0], [0, 0, 0])).toBe(false);
    expect(canDrop(t, [0], [0, 0])).toBe(false);
    expect(canDrop(t, [0, 0, 0], [0])).toBe(true);
    expect(drop(t, [0], "A", [0, 0], "a").ok).toBe(false);
  });

  it("標題拖成子標題會超過 H6 時不允許", () => {
    const t = md("###### A", "##### B");
    expect(drop(t, [1], "B", [0], "A").ok).toBe(false);
  });

  it("目標文字對不上時回報 stale", () => {
    const r = drop(md("- a", "- b"), [1], "b", [0], "不是a");
    expect(!r.ok && r.reason).toBe("stale");
  });
});

describe("3.13 以節點路徑＋文字找回節點", () => {
  it("節點在這之間被刪掉 → stale，不寫", () => {
    const r = applyEdit(md("- a"), { type: "rename", path: [1], expect: "b", text: "x" });
    expect(!r.ok && r.reason).toBe("stale");
  });

  it("同一個位置的文字已經不同 → stale，不改到別的節點", () => {
    const r = applyEdit(md("- 別人改過", "- b"), { type: "delete", path: [0], expect: "a" });
    expect(!r.ok && r.reason).toBe("stale");
  });

  it("前面插入了節點，路徑錯位 → stale", () => {
    const r = applyEdit(md("- 新插入", "- a"), { type: "rename", path: [0], expect: "a", text: "x" });
    expect(!r.ok && r.reason).toBe("stale");
  });

  it("根的文字（檔名）不參與比對", () => {
    expect(applyEdit(md("- a"), { type: "addChild", path: [], expect: "任何", text: "x" }).ok).toBe(true);
  });
});

describe("drag-reorder 1.1 插在目標之前／之後", () => {
  const dropAt = (t: string, path: number[], e: string, target: number[], te: string, position: "before" | "after") =>
    applyEdit(t, { type: "drop", path, expect: e, target, targetExpect: te, position });

  it("清單：插到前一個兄弟之前", () => {
    expect(ok(dropAt(md("- a", "- b", "- c"), [2], "c", [0], "a", "before"))).toBe(md("- c", "- a", "- b"));
  });

  it("清單：跨分支插到某節點之後，改用目標的縮排，子樹跟著", () => {
    const t = md("- a", "  - a1", "  - a2", "- b", "  - b1");
    const r = dropAt(t, [1], "b", [0, 0], "a1", "after");
    expect(ok(r)).toBe(md("- a", "  - a1", "  - b", "    - b1", "  - a2"));
    expect(r.ok && r.focus).toEqual([0, 1]);
  });

  it("清單：往後搬（目標在被拖節點之後）也對", () => {
    expect(ok(dropAt(md("- a", "- b", "- c"), [0], "a", [2], "c", "after"))).toBe(md("- b", "- c", "- a"));
  });

  it("清單：插在目標之後時，目標的子樹與段落都在新節點之前", () => {
    const t = md("- a", "  - a1", "  說明", "- b");
    expect(ok(dropAt(t, [1], "b", [0], "a", "before"))).toBe(md("- b", "- a", "  - a1", "  說明"));
  });

  it("標題：插到另一個標題之後並改成同層，子標題跟著位移", () => {
    const t = md("# A", "## A1", "### A1x", "# B", "### B1");
    expect(ok(dropAt(t, [0, 0], "A1", [1], "B", "after"))).toBe(md("# A", "# B", "### B1", "# A1", "## A1x"));
  });

  it("標題：插到另一個標題之前", () => {
    const t = md("# A", "# B", "## B1");
    expect(ok(dropAt(t, [1, 0], "B1", [0], "A", "before"))).toBe(md("# B1", "# A", "# B"));
  });

  it("位置不變時文字不變（仍算成功，不寫入由呼叫端判斷）", () => {
    const t = md("- a", "- b");
    expect(ok(dropAt(t, [1], "b", [0], "a", "after"))).toBe(t);
  });

  it("沒給 position 等於 inside（既有行為）", () => {
    const t = md("- a", "- b");
    expect(ok(applyEdit(t, { type: "drop", path: [1], expect: "b", target: [0], targetExpect: "a" }))).toBe(md("- a", "\t- b"));
  });
});

describe("drag-reorder 1.3 依位置判斷能不能放", () => {
  const t = md("# A", "- a", "  - a1", "- b", "# B");

  it("清單對清單、標題對標題可以", () => {
    expect(canDrop(t, [0, 1], [0, 0], "before")).toBe(true);
    expect(canDrop(t, [1], [0], "after")).toBe(true);
  });

  it("種類不同不行：清單插到標題旁、標題插到清單旁", () => {
    expect(canDrop(t, [0, 0], [1], "before")).toBe(false);
    expect(canDrop(t, [1], [0, 0], "after")).toBe(false);
  });

  it("自己、自己的子孫不行；根沒有前後", () => {
    expect(canDrop(t, [0, 0], [0, 0], "before")).toBe(false);
    expect(canDrop(t, [0, 0], [0, 0, 0], "after")).toBe(false);
    expect(canDrop(t, [0], [], "before")).toBe(false);
  });

  it("標題層級會超出 H1–H6 不行", () => {
    const deep = md("###### A", "# B", "## B1", "###### B1x");
    expect(canDrop(deep, [1, 0], [0], "after")).toBe(false);
  });
});

describe("drag-reorder 邊界：插入點落在被拖的那段之內", () => {
  it("把最後一個子節點拖到父節點之後（子節點那段結尾有空行）", () => {
    const t = md("- a", "  - b", "", "- c");
    expect(ok(applyEdit(t, { type: "drop", path: [0, 0], expect: "b", target: [0], targetExpect: "a", position: "after" })))
      .toBe(md("- a", "- b", "", "- c"));
  });
});

describe("drag-reorder 邊界：拖進後面接著頂格內容的清單項目（性質測試 seed 1649／2138／3930）", () => {
  it("成為子節點時插在頂格段落之前，才不會脫離清單", () => {
    const t = md("- a", "段落", "- b");
    expect(ok(applyEdit(t, { type: "drop", path: [1], expect: "b", target: [0], targetExpect: "a" })))
      .toBe(md("- a", "\t- b", "段落"));
  });
});

describe("pinned-sides 2.3 編輯時同步 frontmatter 的左右清單", () => {
  it("drop 帶 side 且落在第一層：記錄到該側", () => {
    const r = applyEdit(md("- a", "- b"), { type: "drop", path: [1], expect: "b", target: [0], targetExpect: "a", position: "before", side: "right" });
    expect(ok(r)).toBe('---\nmindmap-right: ["b"]\n---\n' + md("- b", "- a"));
    expect(r.ok && r.focus).toEqual([0]);
  });

  it("換邊：從原側移除", () => {
    const t = '---\nmindmap-left: ["b"]\n---\n' + md("- a", "- b");
    expect(ok(applyEdit(t, { type: "drop", path: [1], expect: "b", target: [0], targetExpect: "a", position: "after", side: "right" })))
      .toBe('---\nmindmap-right: ["b"]\n---\n' + md("- a", "- b"));
  });

  it("固定過的第一層節點被拖進別的節點底下：移除記錄", () => {
    const t = '---\nmindmap-left: ["b"]\n---\n' + md("- a", "- b");
    expect(ok(applyEdit(t, { type: "drop", path: [1], expect: "b", target: [0], targetExpect: "a" }))).toBe(md("- a", "\t- b"));
  });

  it("第一層改字：清單跟著改；非第一層改字不動清單", () => {
    const t = '---\nmindmap-left: ["a"]\n---\n' + md("- a", "  - x");
    expect(ok(applyEdit(t, { type: "rename", path: [0], expect: "a", text: "A" }))).toBe('---\nmindmap-left: ["A"]\n---\n' + md("- A", "  - x"));
    expect(ok(applyEdit(t, { type: "rename", path: [0, 0], expect: "x", text: "a" }))).toBe('---\nmindmap-left: ["a"]\n---\n' + md("- a", "  - a"));
  });

  it("刪除第一層節點：移除記錄", () => {
    const t = '---\nmindmap-right: ["a"]\n---\n' + md("- a", "- b");
    expect(ok(applyEdit(t, { type: "delete", path: [0], expect: "a" }))).toBe(md("- b"));
  });
});

describe("pinned-sides 5.1 拖放時凍結其他第一層節點", () => {
  it("Video 拖到右側：其他節點目前的左右一併寫入（依筆記順序）", () => {
    const t = md("# 動作", "# 作用", "# Video");
    const r = applyEdit(t, { type: "drop", path: [2], expect: "Video", target: [1], targetExpect: "作用", position: "after",
      side: "right", freeze: { 動作: "right", 作用: "right" } });
    expect(ok(r)).toBe('---\nmindmap-right: ["動作", "作用", "Video"]\n---\n' + t);
  });

  it("凍結時，被拖的節點用新的一側（覆蓋它原本的記錄）", () => {
    const t = md("- a", "- b");
    const r = applyEdit(t, { type: "drop", path: [1], expect: "b", target: [0], targetExpect: "a", position: "before",
      side: "left", freeze: { a: "right", b: "right" } });
    expect(ok(r)).toBe('---\nmindmap-left: ["b"]\nmindmap-right: ["a"]\n---\n' + md("- b", "- a"));
  });
});

import { applyEditCore, sidesAfterEdit } from "../src/core/edit";

describe("publish-prep 1.3 sidesAfterEdit：算出編輯後的左右清單（不改 frontmatter 文字）", () => {
  const run = (t: string, op: Parameters<typeof applyEditCore>[1]) => {
    const r = applyEditCore(t, op);
    if (!r.ok) throw new Error("預期成功");
    return { core: r, sides: sidesAfterEdit(t, op, r) };
  };

  it("drop 帶 side＋freeze：整組清單；內容本身不含 frontmatter 變動", () => {
    const t = md("# 動作", "# 作用", "# Video");
    const { core, sides } = run(t, { type: "drop", path: [2], expect: "Video", target: [1], targetExpect: "作用", position: "after",
      side: "right", freeze: { 動作: "right", 作用: "right" } });
    expect(sides).toEqual({ left: [], right: ["動作", "作用", "Video"] });
    expect(core.text).toBe(t);
  });

  it("第一層改名、刪除：清單跟著改；非第一層、沒固定過：null（不需寫 frontmatter）", () => {
    const t = '---\nmindmap-left: ["a"]\n---\n' + md("- a", "  - x", "- b");
    expect(run(t, { type: "rename", path: [0], expect: "a", text: "A" }).sides).toEqual({ left: ["A"], right: [] });
    expect(run(t, { type: "delete", path: [0], expect: "a" }).sides).toEqual({ left: [], right: [] });
    expect(run(t, { type: "rename", path: [0, 0], expect: "x", text: "y" }).sides).toBeNull();
    expect(run(t, { type: "rename", path: [1], expect: "b", text: "c" }).sides).toBeNull();
  });

  it("applyEdit 的結果不變（＝核心結果再寫入清單）", () => {
    const t = md("- a", "- b");
    const op: Parameters<typeof applyEdit>[1] = { type: "drop", path: [1], expect: "b", target: [0], targetExpect: "a", position: "before", side: "right" };
    expect(ok(applyEdit(t, op))).toBe('---\nmindmap-right: ["b"]\n---\n' + md("- b", "- a"));
  });
});
