/**
 * 新增清單項目時要用的寫法：從鄰居推，推不出來才用預設（design.md 決策 3）。
 */
import type { MindNode } from "./parse";

/** 文件裡「子清單比父清單多縮排的那段字串」；找不到就用 tab */
export function indentUnit(root: MindNode): string {
  let found: string | null = null;
  const walk = (n: MindNode): void => {
    if (found !== null) return;
    for (const c of n.children) {
      if (n.kind === "list" && c.kind === "list" && c.indent.startsWith(n.indent) && c.indent.length > n.indent.length) {
        found = c.indent.slice(n.indent.length);
        return;
      }
      walk(c);
    }
  };
  walk(root);
  return found ?? "\t";
}

/** 編號清單的下一個符號（1. → 2.、3) → 4)）；無序清單原樣 */
export function nextBullet(bullet: string): string {
  const m = /^(\d+)([.)])$/.exec(bullet);
  return m ? `${Number(m[1]) + 1}${m[2]}` : bullet;
}

/** 依範本節點產生新清單項目的前綴（縮排＋符號＋空白＋待辦框） */
export function listPrefix(indent: string, bullet: string, withTask: boolean): string {
  return `${indent}${bullet} ${withTask ? "[ ] " : ""}`;
}
