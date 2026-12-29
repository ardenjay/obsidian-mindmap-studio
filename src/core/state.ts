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

/** The nodes Collapse all folds: every node but the root with a child the map shows (fold-all-commands decision 2) */
export function foldable(root: MindNode, isHidden: (x: MindNode) => boolean): Set<MindNode> {
  const out = new Set<MindNode>();
  const walk = (n: MindNode) => {
    const shown = n.children.filter(c => !isHidden(c));
    if (n !== root && shown.length) out.add(n);
    shown.forEach(walk);
  };
  walk(root);
  return out;
}

/** 節點在樹中的路徑 */
/**
 * The node the map can show in place of `n`: `n` itself, or the last node on its path from the root before the
 * first hidden one (fix-hidden-node-keys decision 3).
 */
export function shownAncestor(root: MindNode, n: MindNode, isHidden: (x: MindNode) => boolean): MindNode {
  const path = pathOf(root, n);
  if (!path) return n;
  let cur = root;
  for (const i of path) {
    const c = cur.children[i]!;
    if (isHidden(c)) return cur;
    cur = c;
  }
  return cur;
}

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
