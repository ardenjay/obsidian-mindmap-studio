/**
 * 版面配置：根在中間；第一層節點依筆記順序分兩組，前一組在右、後一組在左，
 * 分界選在兩側總高度最接近處（balanced-layout design 決策 1–3）。右側往右展開、左側往左鏡像展開；
 * 兄弟由上到下不重疊；子樹相對父節點垂直置中。
 *
 * 純函式：寬高由呼叫端量好傳進來（view 用 canvas 量字寬），這裡只算座標，所以能用固定寬高測。
 */
import type { MindNode } from "./parse";

export type Side = "left" | "right";
export interface Box { x: number; y: number; w: number; h: number; side?: Side }
export interface LayoutOptions { hGap: number; vGap: number }

/** Edge labels (edge-label-plain-style): font size, padding of the canvas-coloured mask, margin to the node boxes */
export const EDGE_FONT = 12;
const EDGE_PAD_X = 3, EDGE_PAD_Y = 2, EDGE_MARGIN = 6;

/** draw.io-style label mask: centred on the line midpoint, just large enough to clear the text */
export function edgeLabelBox(mid: { x: number; y: number }, textWidth: number): Box {
  const w = textWidth + EDGE_PAD_X * 2, h = EDGE_FONT + EDGE_PAD_Y * 2;
  return { x: mid.x - w / 2, y: mid.y - h / 2, w, h };
}

/** Holes for the mask that cuts the lines behind labels: one label box per labelled line (width 0 = no label) */
export function edgeLabelHoles(labels: { mid: { x: number; y: number }; textWidth: number }[]): Box[] {
  return labels.filter(l => l.textWidth > 0).map(l => edgeLabelBox(l.mid, l.textWidth));
}

/**
 * Region of the edge mask: every node box plus a margin. The mask needs an explicit region — with
 * userSpaceOnUse and none, the default is -10%..120% of the viewport from the stage origin, which hid
 * every line once the map was panned (edge-label-plain-style decision 1).
 */
export function edgeMaskRegion(boxes: Box[], margin = 100): Box {
  const minX = Math.min(...boxes.map(b => b.x)), minY = Math.min(...boxes.map(b => b.y));
  const maxX = Math.max(...boxes.map(b => b.x + b.w)), maxY = Math.max(...boxes.map(b => b.y + b.h));
  return { x: minX - margin, y: minY - margin, w: maxX - minX + margin * 2, h: maxY - minY + margin * 2 };
}

/** Horizontal room a label needs between parent and child: the mask plus a margin on each side */
export function edgeLabelSpace(textWidth: number): number {
  return textWidth + EDGE_PAD_X * 2 + EDGE_MARGIN * 2;
}

/** 讓兩側總高度最接近的分界 k（前 k 個在右）；平手取較大的 k，k 至少為 1 */
export function balanceSplit(heights: number[], vGap: number): number {
  const n = heights.length;
  if (n <= 1) return n;
  const block = (from: number, to: number) =>
    to <= from ? 0 : heights.slice(from, to).reduce((a, b) => a + b, 0) + vGap * (to - from - 1);
  let best = 1, bestDiff = Infinity;
  for (let k = 1; k <= n; k++) {
    const diff = Math.abs(block(0, k) - block(k, n));
    if (diff <= bestDiff) { best = k; bestDiff = diff; }       // <=：平手取較大的 k（右邊多一點）
  }
  return best;
}

export function layout(
  root: MindNode,
  sizeOf: (n: MindNode) => { w: number; h: number },
  { hGap, vGap }: LayoutOptions,
  isCollapsed: (n: MindNode) => boolean = () => false,
  /** 第一層節點的手動固定側（pinned-sides）；undefined＝自動 */
  pinned: (n: MindNode) => Side | undefined = () => undefined,
  /** Width of the label on the line into a node (edge-labels); the parent→children gap grows by the widest */
  edgeWidth: (n: MindNode) => number = () => 0,
  /** Left out with its subtree, like a collapsed node's children (hide-nodes) */
  isHidden: (n: MindNode) => boolean = () => false,
): Map<MindNode, Box> {
  const pos = new Map<MindNode, Box>();
  const sizes = new Map<MindNode, { w: number; h: number }>();
  const heights = new Map<MindNode, number>();
  const visibleChildren = (n: MindNode) => (isCollapsed(n) ? [] : n.children.filter(c => !isHidden(c)));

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
  const gapFor = (kids: MindNode[]) => hGap + Math.max(0, ...kids.map(edgeWidth));
  const blockOf = (kids: MindNode[]) =>
    kids.reduce((sum, c) => sum + heights.get(c)!, 0) + vGap * Math.max(kids.length - 1, 0);

  /** 依序疊放一組兄弟；anchor 是右側的左緣或左側的右緣 */
  const stack = (kids: MindNode[], anchor: number, top: number, side: Side) => {
    let cursor = top;
    for (const c of kids) {
      place(c, anchor, cursor, side);
      cursor += heights.get(c)! + vGap;
    }
  };

  const place = (n: MindNode, anchor: number, top: number, side: Side): void => {
    const s = sizes.get(n)!;
    const sh = heights.get(n)!;
    const x = side === "right" ? anchor : anchor - s.w;
    const kids = visibleChildren(n);
    if (!kids.length) {
      pos.set(n, { x, y: top + (sh - s.h) / 2, ...s, side });
      return;
    }
    const gap = gapFor(kids);
    const childAnchor = side === "right" ? x + s.w + gap : x - gap;
    stack(kids, childAnchor, top + (sh - blockOf(kids)) / 2, side);
    const first = pos.get(kids[0]!)!, last = pos.get(kids[kids.length - 1]!)!;
    const center = (first.y + first.h / 2 + last.y + last.h / 2) / 2;
    pos.set(n, { x, y: center - s.h / 2, ...s, side });
  };

  measure(root);
  const rs = sizes.get(root)!;
  pos.set(root, { x: 0, y: 0, ...rs, side: "right" });

  // 第一層分兩側，各自以根的中線垂直置中
  const kids = visibleChildren(root);
  const sideOf = new Map<MindNode, Side>();
  const free = kids.filter(c => !pinned(c));
  if (free.length === kids.length) {
    const k = balanceSplit(kids.map(c => heights.get(c)!), vGap);
    kids.forEach((c, i) => sideOf.set(c, i < k ? "right" : "left"));
  } else {
    // 有固定的：固定者先放好，未固定者取「前 k 個在右」，k 讓兩側總高度（含固定者）最接近；平手偏右
    for (const c of kids) { const p = pinned(c); if (p) sideOf.set(c, p); }
    const total = (cs: MindNode[]) => cs.reduce((a, c) => a + heights.get(c)!, 0) + vGap * Math.max(cs.length - 1, 0);
    let bestK = 0, bestDiff = Infinity;
    for (let k = 0; k <= free.length; k++) {
      const r = kids.filter(c => sideOf.get(c) === "right" || free.indexOf(c) > -1 && free.indexOf(c) < k);
      const l = kids.filter(c => !r.includes(c));
      const diff = Math.abs(total(r) - total(l));
      if (diff <= bestDiff) { bestK = k; bestDiff = diff; }
    }
    free.forEach((c, i) => sideOf.set(c, i < bestK ? "right" : "left"));
  }
  const right = kids.filter(c => sideOf.get(c) === "right"), left = kids.filter(c => sideOf.get(c) === "left");
  const cy = rs.h / 2;
  stack(right, rs.w + gapFor(right), cy - blockOf(right) / 2, "right");
  stack(left, -gapFor(left), cy - blockOf(left) / 2, "left");
  return pos;
}
