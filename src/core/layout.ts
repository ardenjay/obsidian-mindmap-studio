/**
 * 版面配置：根在左、子節點向右展開；兄弟由上到下不重疊；父節點垂直置中於首尾子節點之間。
 *
 * 純函式：寬高由呼叫端量好傳進來（view 用 canvas 量字寬），這裡只算座標，所以能用固定寬高測。
 */
import type { MindNode } from "./parse";

export interface Box { x: number; y: number; w: number; h: number }
export interface LayoutOptions { hGap: number; vGap: number }

export function layout(
  root: MindNode,
  sizeOf: (n: MindNode) => { w: number; h: number },
  { hGap, vGap }: LayoutOptions,
  isCollapsed: (n: MindNode) => boolean = () => false,
): Map<MindNode, Box> {
  const pos = new Map<MindNode, Box>();
  const sizes = new Map<MindNode, { w: number; h: number }>();
  const heights = new Map<MindNode, number>();
  const visibleChildren = (n: MindNode) => (isCollapsed(n) ? [] : n.children);

  // 子樹高度：節點本身與子節點區塊取大者
  const measure = (n: MindNode): number => {
    const s = sizeOf(n);
    sizes.set(n, s);
    const kids = visibleChildren(n);
    const block = kids.reduce((sum, c) => sum + measure(c), 0) + vGap * Math.max(kids.length - 1, 0);
    const h = Math.max(s.h, block);
    heights.set(n, h);
    return h;
  };

  const place = (n: MindNode, x: number, top: number): void => {
    const s = sizes.get(n)!;
    const sh = heights.get(n)!;
    const kids = visibleChildren(n);
    if (!kids.length) {
      pos.set(n, { x, y: top + (sh - s.h) / 2, ...s });
      return;
    }
    const block = kids.reduce((sum, c) => sum + heights.get(c)!, 0) + vGap * (kids.length - 1);
    let cursor = top + (sh - block) / 2;
    const cx = x + s.w + hGap;
    for (const c of kids) {
      place(c, cx, cursor);
      cursor += heights.get(c)! + vGap;
    }
    const first = pos.get(kids[0]!)!, last = pos.get(kids[kids.length - 1]!)!;
    const center = (first.y + first.h / 2 + last.y + last.h / 2) / 2;
    pos.set(n, { x, y: center - s.h / 2, ...s });
  };

  measure(root);
  place(root, 0, 0);

  // 平移，讓根落在原點
  const r = pos.get(root)!;
  const dy = r.y;
  for (const b of pos.values()) b.y -= dy;
  return pos;
}
