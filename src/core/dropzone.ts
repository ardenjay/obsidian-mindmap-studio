/**
 * 拖曳的落點判定（drag-reorder design 決策 1、7）。
 *
 * 判定一律用拖曳開始時的版面：預覽會讓節點移位，若用畫面上的元素判斷，
 * 節點一讓開目標就換了，預覽會來回跳。
 */
import type { DropPosition } from "./edit";
import type { Box } from "./layout";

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
