/**
 * 拖曳預覽（drag-reorder design 決策 6）：直接用「放下後的結果」來畫，
 * 預覽與實際寫回由同一個 applyEdit 算出，一定一致。
 */
import { applyEdit, nodeAt, type EditOp } from "./edit";
import { parse, type MindNode } from "./parse";

export function previewDrop(text: string, title: string, op: Extract<EditOp, { type: "drop" }>):
  { root: MindNode; moved: MindNode; text: string } | null {
  const r = applyEdit(text, op);
  if (!r.ok || !r.focus) return null;
  const root = parse(r.text, title).root;
  const moved = nodeAt(root, r.focus);
  return moved ? { root, moved, text: r.text } : null;
}

/**
 * 在預覽樹裡，於被拖節點原本的父節點、原本的索引放一個佔位節點（畫成橙色小標記，design 決策 10）。
 * 原父節點用「舊路徑逐層比對文字與種類」在新樹裡找回；找不回就回 null、不插。
 * 直接修改傳入的預覽樹（它本來就是拋棄式的）。
 */
export function withPlaceholder(pvRoot: MindNode, oldRoot: MindNode, srcPath: number[], moved: MindNode): MindNode | null {
  if (!srcPath.length) return null;
  let oldNode = oldRoot, newNode = pvRoot;
  for (const i of srcPath.slice(0, -1)) {
    const want = oldNode.children[i];
    if (!want) return null;
    const cands = newNode.children
      .map((c, j) => ({ c, j }))
      .filter(({ c }) => c !== moved && c.text === want.text && c.kind === want.kind);
    if (!cands.length) return null;
    cands.sort((a, b) => Math.abs(a.j - i) - Math.abs(b.j - i));            // 同名時取索引最接近的
    oldNode = want;
    newNode = cands[0]!.c;
  }
  const idx = srcPath[srcPath.length - 1]!;
  const movedAt = newNode.children.indexOf(moved);
  const at = Math.min(movedAt >= 0 && movedAt <= idx ? idx + 1 : idx, newNode.children.length);
  const placeholder: MindNode = {
    kind: "list", text: "", level: 0, line: -1, task: null, edge: null, hidden: false, id: null, skipped: false, callout: null, note: null, image: null, bodyStart: 0, bodyEnd: 0, end: 0,
    prefix: "", suffix: "", indent: "", bullet: "", children: [],
  };
  newNode.children.splice(at, 0, placeholder);
  return placeholder;
}
