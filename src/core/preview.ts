/**
 * 拖曳預覽（drag-reorder design 決策 6）：直接用「放下後的結果」來畫，
 * 預覽與實際寫回由同一個 applyEdit 算出，一定一致。
 */
import { applyEdit, nodeAt, type EditOp } from "./edit";
import { parse, type MindNode } from "./parse";

export function previewDrop(text: string, title: string, op: Extract<EditOp, { type: "drop" }>):
  { root: MindNode; moved: MindNode } | null {
  const r = applyEdit(text, op);
  if (!r.ok || !r.focus) return null;
  const root = parse(r.text, title).root;
  const moved = nodeAt(root, r.focus);
  return moved ? { root, moved } : null;
}
