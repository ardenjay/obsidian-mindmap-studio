/**
 * 3.15 性質測試：隨機筆記 × 隨機操作，檢查「沒被操作影響的行不變」這條不變式。
 * 用固定種子的亂數，失敗時印出種子與筆記，可以重現。
 */
import { describe, expect, it } from "vitest";
import { applyEdit, nodeAt, type EditOp, type Path } from "../src/core/edit";
import { content, parse, type MindNode } from "../src/core/parse";

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomNote(r: () => number): string {
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]!;
  const eol = r() < 0.2 ? "\r\n" : "\n";
  const rows: string[] = [];
  let depth = 0, n = 0;
  const count = 3 + Math.floor(r() * 14);
  for (let i = 0; i < count; i++) {
    const k = r();
    const word = `w${n++}`;
    if (k < 0.2) { rows.push(`${"#".repeat(1 + Math.floor(r() * 3))} ${word}`); depth = 0; }
    else if (k < 0.7) {
      depth = Math.max(0, Math.min(depth + pick([-1, 0, 0, 1]), 3));
      rows.push(`${"  ".repeat(depth)}${pick(["-", "-", "*", "1."])} ${pick(["", "[ ] ", "[x] "])}${word}`);
    }
    else if (k < 0.8) rows.push(`${"  ".repeat(depth)}段落 ${word}`);
    else if (k < 0.9) rows.push("", ...(r() < 0.3 ? [""] : []));   // 空行，有時連兩行
    else rows.push("```", `- 程式碼 ${word}`, "```");
  }
  const text = rows.join(eol);
  return r() < 0.2 ? text : text + eol;
}

function allPaths(root: MindNode): Path[] {
  const out: Path[] = [];
  const walk = (n: MindNode, p: Path) => { out.push(p); n.children.forEach((c, i) => walk(c, [...p, i])); };
  walk(root, []);
  return out;
}

const stripped = (text: string) => parse(text, "").lines.map(l => content(l));
const isSubsequence = (small: string[], big: string[]) => {
  let j = 0;
  for (const x of big) if (j < small.length && x === small[j]) j++;
  return j === small.length;
};

describe("3.15 性質測試：操作範圍外的行不變", () => {
  const TYPES = ["rename", "addChild", "addSibling", "delete", "moveUp", "moveDown", "indent", "outdent", "drop"] as const;

  // 平常 400 組；要多跑可設 PROPERTY_SEEDS=3000
  const SEEDS = Number(process.env.PROPERTY_SEEDS ?? 400);
  for (let seed = 1; seed <= SEEDS; seed++) {
    it(`seed ${seed}`, () => {
      const r = rng(seed);
      const text = randomNote(r);
      const note = parse(text, "");
      expect(applyEdit(text, { type: "noop" })).toEqual({ ok: true, text, focus: null });

      const paths = allPaths(note.root);
      const path = paths[Math.floor(r() * paths.length)]!;
      const n = nodeAt(note.root, path)!;
      const type = TYPES[Math.floor(r() * TYPES.length)]!;
      // 三分之一的機率拿自己的祖先當目標：「拖到自己父節點之前／之後」最容易出錯
      const target = r() < 0.33 && path.length > 1 ? path.slice(0, 1 + Math.floor(r() * (path.length - 1))) : paths[Math.floor(r() * paths.length)]!;
      const op: EditOp =
        type === "rename" || type === "addChild" || type === "addSibling" ? { type, path, expect: n.text, text: "新的" }
        : type === "drop" ? { type, path, expect: n.text, target, targetExpect: nodeAt(note.root, target)!.text,
                              position: (["inside", "before", "after"] as const)[Math.floor(r() * 3)] }
        : { type, path, expect: n.text };

      const res = applyEdit(text, op);
      const ctx = `seed=${seed} op=${JSON.stringify(op)}\n${JSON.stringify(text)}`;
      if (!res.ok) { expect(res.reason, ctx).toBe("invalid"); return; }

      const before = stripped(text), after = stripped(res.text);
      // 範圍外的行：以內容比較（搬移可能替原本的最後一行補上換行字元）
      const outside = [...before.slice(0, n.bodyStart), ...before.slice(n.end)];

      switch (type) {
        case "rename":
          expect(after.length, ctx).toBe(before.length);
          expect(after.filter((l, i) => l !== before[i]).length, ctx).toBeLessThanOrEqual(1);
          break;
        case "addChild": case "addSibling":
          expect(after.length, ctx).toBe(before.length + 1);
          expect(isSubsequence(before, after), ctx).toBe(true);
          break;
        case "delete":
          expect(after, ctx).toEqual(outside);
          break;
        default: {
          // 搬移與升降級：行數不變、每一行去掉縮排與井號後的內容不變、範圍外的行保持原順序
          const norm = (l: string) => l.replace(/^[ \t]*/, "").replace(/^#{1,6}(?=\s|$)/, "#");
          expect(after.length, ctx).toBe(before.length);
          expect([...after].map(norm).sort(), ctx).toEqual([...before].map(norm).sort());
          if (type !== "drop" || n.kind !== "heading") expect(isSubsequence(outside, after), ctx).toBe(true);
        }
      }
      // 拖放：重新剖析後，被拖的節點真的在該在的位置（只檢查範圍外的行抓不到「放錯地方」）
      if (type === "drop" && op.type === "drop" && res.focus && res.text !== text) {
        const newRoot = parse(res.text, "").root;
        const moved = nodeAt(newRoot, res.focus)!;
        const idx = res.focus[res.focus.length - 1]!;
        const parent = nodeAt(newRoot, res.focus.slice(0, -1))!;
        const targetText = op.targetExpect;
        expect(moved.text, ctx).toBe(n.text);
        if (op.position === "before") expect(parent.children[idx + 1]?.text, ctx).toBe(targetText);
        else if (op.position === "after") expect(parent.children[idx - 1]?.text, ctx).toBe(targetText);
        else {
          if (op.target.length) expect(parent.text, ctx).toBe(targetText);
          expect(idx, ctx).toBe(parent.children.filter(c => c.kind === moved.kind).length - 1 + parent.children.findIndex(c => c.kind === moved.kind));
        }
      }
      // 結果仍然剖析得出，且 focus 指向存在的節點
      if (res.focus) expect(nodeAt(parse(res.text, "").root, res.focus), ctx).not.toBeNull();
      // 原文結尾有沒有換行，編輯後保持一致
      // （例外：新的最後一行是空行——沒有換行的空行等於不存在，只能保留換行）
      const lastBlank = content(parse(res.text, "").lines.at(-1) ?? "x") === "";
      if (!lastBlank && res.text !== "") expect(/\n$/.test(res.text), ctx).toBe(/\n$/.test(text) || text === "");
    });
  }
});
