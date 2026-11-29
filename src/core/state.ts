/**
 * view 狀態（收合、選取）在重新剖析後的延續：用「節點路徑＋文字」當鑰匙，對不到就捨棄
 * （spec mindmap-view：與筆記內容同步）。
 */
import type { MindNode } from "./parse";

export function keyOf(path: number[], n: MindNode): string {
  return `${path.join(".")}\u0000${n.text}`;
}

/** 把舊的鑰匙對到新樹裡的節點 */
export function carryOver(keys: Set<string>, root: MindNode): Set<MindNode> {
  const out = new Set<MindNode>();
  const walk = (n: MindNode, path: number[]) => {
    if (keys.has(keyOf(path, n))) out.add(n);
    n.children.forEach((c, i) => walk(c, [...path, i]));
  };
  walk(root, []);
  return out;
}

/** 節點在樹中的路徑 */
export function pathOf(root: MindNode, target: MindNode): number[] | null {
  const walk = (n: MindNode, path: number[]): number[] | null => {
    if (n === target) return path;
    for (let i = 0; i < n.children.length; i++) {
      const r = walk(n.children[i]!, [...path, i]);
      if (r) return r;
    }
    return null;
  };
  return walk(root, []);
}
