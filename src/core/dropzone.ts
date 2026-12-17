/**
 * 拖曳的落點判定（drag-reorder design 決策 1、7）。
 *
 * 判定一律用拖曳開始時的版面：預覽會讓節點移位，若用畫面上的元素判斷，
 * 節點一讓開目標就換了，預覽會來回跳。
 */
import type { DropPosition } from "./edit";
import type { Box, Side } from "./layout";
import type { MindNode } from "./parse";

/** 上 30% → before、下 30% → after、中間 → inside；根節點只能 inside */
export function dropZone(box: Box, y: number, isRoot: boolean): DropPosition {
  if (isRoot) return "inside";
  const r = (y - box.y) / box.h;
  return r < 0.3 ? "before" : r > 0.7 ? "after" : "inside";
}

/** 游標（版面座標）落在哪個節點的外框上；exclude 用來略過被拖的節點與其子樹 */
export function hitTest<N>(
  boxes: Map<N, Box>, p: { x: number; y: number },
  isRoot: (n: N) => boolean, exclude: (n: N) => boolean = () => false,
): { node: N; position: DropPosition } | null {
  for (const [n, b] of boxes) {
    if (exclude(n)) continue;
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      return { node: n, position: dropZone(b, p.y, isRoot(n)) };
    }
  }
  return null;
}


export interface SlotOptions {
  /** 被拖的節點與其子樹：不當目標也不當父節點 */
  excluded: (n: MindNode) => boolean;
  isCollapsed: (n: MindNode) => boolean;
  /** 被拖節點的種類：決定插入位置要跳過哪種子節點 */
  dragKind: "list" | "heading";
  /** 游標與左側父節點的最大水平距離（版面座標） */
  maxReach: number;
}

/**
 * 落點判定（drag-reorder design 決策 8）：游標在節點上照上／中／下區段；
 * 在空白處則以左側最近的節點當父節點、以高度決定插在哪兩個子節點之間。
 */
export function findSlot(
  root: MindNode, boxes: Map<MindNode, Box>, p: { x: number; y: number }, o: SlotOptions,
): { node: MindNode; position: DropPosition } | null {
  const over = hitTest(boxes, p, n => n === root, o.excluded);
  if (over) {
    // The first level goes upwards on the left, so above a node is after it in the note (clockwise-order decision 3)
    const upwards = over.position !== "inside" && boxes.get(over.node)!.side === "left" && root.children.includes(over.node);
    return upwards ? { ...over, position: over.position === "before" ? "after" : "before" } : over;
  }

  const rootBox = boxes.get(root);
  /** 游標在根的哪一側；根的子節點只看那一側（balanced-layout 決策 4） */
  const cursorSide = rootBox && p.x < rootBox.x + rootBox.w / 2 ? "left" : "right";
  const kidsOf = (n: MindNode) => {
    if (o.isCollapsed(n)) return [];
    const kids = n.children.filter(c => !o.excluded(c) && boxes.has(c));
    return n === root ? kids.filter(c => (boxes.get(c)!.side ?? "right") === cursorSide) : kids;
  };

  let best: { n: MindNode; score: number } | null = null;
  for (const [n, b] of boxes) {
    if (o.excluded(n)) continue;
    // 右側節點往右長、左側往左長：父節點要在游標的「內側」（根兩邊都可）
    const side = n === root ? cursorSide : (b.side ?? "right");
    const gap = side === "right" ? p.x - (b.x + b.w) : b.x - p.x;
    if (gap < 0 || gap > o.maxReach) continue;
    let top = b.y, bottom = b.y + b.h;
    for (const c of kidsOf(n)) { const cb = boxes.get(c)!; top = Math.min(top, cb.y); bottom = Math.max(bottom, cb.y + cb.h); }
    const dy = p.y < top ? top - p.y : p.y > bottom ? p.y - bottom : 0;
    const score = gap + dy * 2;                    // 垂直偏離比水平距離更不像「要放這裡」
    if (!best || score < best.score) best = { n, score };
  }
  if (!best) return null;

  const parent = best.n;
  if (o.dragKind === "heading" && parent.kind === "list") return null;     // 標題不進清單
  let kids = kidsOf(parent);
  const center = (c: MindNode) => { const cb = boxes.get(c)!; return cb.y + cb.h / 2; };
  const upwards = parent === root && cursorSide === "left";
  let k = kids.findIndex(c => (upwards ? center(c) < p.y : center(c) > p.y));
  if (k < 0 && parent === root && cursorSide === "right") {
    // 超過右側最後一個：插在左側第一個之前（分界處），沒有左側就成為最後一個子節點
    const all = root.children.filter(c => !o.excluded(c) && boxes.has(c));
    const firstLeft = all.findIndex(c => boxes.get(c)!.side === "left");
    if (firstLeft >= 0) { kids = all; k = firstLeft; }
  }
  if (k < 0) return { node: parent, position: "inside" };
  if (o.dragKind === "list") {
    // 清單插到標題前面會被收進上一個章節：改成接在父節點的清單項目之後
    return kids[k]!.kind === "list" ? { node: kids[k]!, position: "before" } : { node: parent, position: "inside" };
  }
  while (k < kids.length && kids[k]!.kind !== "heading") k++;
  return k < kids.length ? { node: kids[k]!, position: "before" } : { node: parent, position: "inside" };
}

/**
 * The side a drop pins the dragged node to (pinned-sides decision 5): when the node becomes a first-level node
 * (inside the root, or before or after a first-level node), the half of the root the pointer is on; otherwise
 * none. A map that only grows to the right records no side.
 */
export function dropSide(
  root: MindNode, boxes: Map<MindNode, Box>, slot: { node: MindNode; position: DropPosition } | null,
  p: { x: number; y: number }, direction: "balanced" | "right",
): Side | undefined {
  if (!slot || direction === "right") return undefined;
  const becomesFirstLevel = slot.node === root ? slot.position === "inside"
    : slot.position !== "inside" && root.children.includes(slot.node);
  if (!becomesFirstLevel) return undefined;
  // Always the half of the root the pointer is on, never the slot node's side: the slot only fixes the order in
  // the note, and past the last right node it is "before the first left node" (fix-drop-past-right-end decision 1)
  const rb = boxes.get(root);
  return rb && p.x < rb.x + rb.w / 2 ? "left" : "right";
}

/**
 * What the drag preview is keyed on: a new key means a new drop op and preview. The side is part of it, since
 * "inside the root" is one target on both halves (fix-drop-side-across-root).
 */
export function slotKey(path: number[] | null, position: DropPosition, side: Side | undefined): string {
  return path ? `${path.join(".")}|${position}|${side ?? ""}` : "";
}
