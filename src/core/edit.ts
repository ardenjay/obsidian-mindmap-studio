/**
 * 編輯操作：(原文, 操作) → 新原文。
 *
 * 只對原文打補丁，不重新序列化整棵樹（design.md 決策 2）：沒被操作影響的行逐字不變。
 * 每個操作都帶「節點路徑＋預期文字」，在當下的原文裡找不回同一個節點就拒絕（決策 5）。
 */
import { content, parse, type MindNode, type ParsedNote } from "./parse";
import { indentUnit, listPrefix, nextBullet } from "./style";

/** 從根往下的子節點索引序列；[] 是根 */
export type Path = number[];

export type EditOp =
  | { type: "noop" }
  | { type: "rename"; path: Path; expect: string; text: string }
  | { type: "addChild"; path: Path; expect: string; text: string }
  | { type: "addSibling"; path: Path; expect: string; text: string }
  | { type: "delete"; path: Path; expect: string };

export type EditResult =
  | { ok: true; text: string; focus: Path | null }
  | { ok: false; reason: "stale" | "invalid" };

export function nodeAt(root: MindNode, path: Path): MindNode | null {
  let n: MindNode | undefined = root;
  for (const i of path) {
    n = n.children[i];
    if (!n) return null;
  }
  return n;
}

/** 行尾換行字元（沒有就回 ""） */
export function eolOf(line: string): string {
  return line.endsWith("\r\n") ? "\r\n" : line.endsWith("\n") ? "\n" : "";
}

const fail = (reason: "stale" | "invalid"): EditResult => ({ ok: false, reason });

export function applyEdit(text: string, op: EditOp): EditResult {
  if (op.type === "noop") return { ok: true, text, focus: null };

  const note = parse(text, "");
  const target = nodeAt(note.root, op.path);
  if (!target || (target.kind !== "root" && target.text !== op.expect)) return fail("stale");

  switch (op.type) {
    case "rename":     return rename(note, target, op.path, op.text);
    case "addChild":   return addChild(note, target, op.path, clean(op.text));
    case "addSibling": return addSibling(note, op.path, clean(op.text));
    case "delete":     return remove(note, target, op.path);
  }
}

function rename(note: ParsedNote, n: MindNode, path: Path, newText: string): EditResult {
  if (n.kind === "root") return fail("invalid");
  const t = newText.split(/\r?\n/)[0]!.trim();
  const lines = note.lines.slice();
  const raw = lines[n.line]!;
  // 「-」後面沒空白的空項目：補一個空白再接文字
  const prefix = t && !/\s$/.test(n.prefix) ? n.prefix + " " : n.prefix;
  lines[n.line] = prefix + t + n.suffix + eolOf(raw);
  return { ok: true, text: lines.join(""), focus: path };
}

/** 節點文字只取第一行、去頭尾空白 */
const clean = (t: string) => t.split(/\r?\n/)[0]!.trim();

const isBlank = (line: string | undefined) => line !== undefined && content(line).trim() === "";

/** 往回略過範圍尾端的空行（但不早於 min），新內容插在空行之前比較自然 */
function trimBlankEnd(lines: string[], end: number, min: number): number {
  while (end > min && isBlank(lines[end - 1])) end--;
  return end;
}

/** 文件慣用的換行字元：第一個有換行的行，沒有就 \n */
function docEol(lines: string[]): string {
  for (const l of lines) { const e = eolOf(l); if (e) return e; }
  return "\n";
}

/**
 * 在第 at 行之前插入幾行（不含換行字元）。插在檔尾且原本最後一行沒有換行時，
 * 先幫那一行補上換行，新的最後一行同樣不帶換行——「檔案結尾沒有換行」這件事保持不變。
 */
function insertLines(lines: string[], at: number, add: string[]): string[] {
  const eol = docEol(lines);
  const out = lines.slice();
  const atEofWithoutNewline = at === out.length && out.length > 0 && eolOf(out[out.length - 1]!) === "";
  if (atEofWithoutNewline) out[out.length - 1] += eol;
  const rows = add.map((l, i) => (atEofWithoutNewline && i === add.length - 1 ? l : l + eol));
  out.splice(at, 0, ...rows);
  return out;
}

const listChildren = (n: MindNode) => n.children.filter(c => c.kind === "list");
const headingChildren = (n: MindNode) => n.children.filter(c => c.kind === "heading");

function addChild(note: ParsedNote, parent: MindNode, path: Path, text: string): EditResult {
  const { lines, root } = note;
  const lists = listChildren(parent);
  const last = lists[lists.length - 1];

  // 根底下已經有標題：新增同層標題，放在檔尾
  if (parent.kind === "root" && headingChildren(root).length) {
    const level = headingChildren(root)[0]!.level;
    return done(insertLines(lines, lines.length, ["#".repeat(level) + " " + text]), [...path, parent.children.length]);
  }

  let line: string, at: number;
  if (last) {
    // 沿用最後一個清單子節點的寫法，插在它整個子樹之後
    line = listPrefix(last.indent, nextBullet(last.bullet), last.task !== null) + text;
    at = trimBlankEnd(lines, last.end, last.line + 1);
  } else if (parent.kind === "list") {
    const bullet = /^\d/.test(parent.bullet) ? "1" + parent.bullet.slice(-1) : parent.bullet;
    line = listPrefix(parent.indent + indentUnit(root), bullet, false) + text;
    at = trimBlankEnd(lines, parent.bodyEnd, parent.line + 1);
  } else {
    // 標題或根，還沒有清單子節點：頂格清單，接在本身內文之後（子標題之前）
    line = listPrefix("", "-", false) + text;
    at = trimBlankEnd(lines, parent.bodyEnd, parent.kind === "root" ? 0 : parent.line + 1);
  }
  return done(insertLines(lines, at, [line]), [...path, lists.length]);
}

function addSibling(note: ParsedNote, path: Path, text: string): EditResult {
  if (!path.length) return fail("invalid");
  const n = nodeAt(note.root, path)!;
  const at = trimBlankEnd(note.lines, n.end, n.line + 1);
  const line = n.kind === "heading"
    ? "#".repeat(n.level) + " " + text
    : listPrefix(n.indent, nextBullet(n.bullet), n.task !== null) + text;
  const focus = [...path.slice(0, -1), path[path.length - 1]! + 1];
  return done(insertLines(note.lines, at, [line]), focus);
}

function remove(note: ParsedNote, n: MindNode, path: Path): EditResult {
  if (n.kind === "root") return fail("invalid");
  const lines = note.lines.slice();
  lines.splice(n.bodyStart, n.end - n.bodyStart);
  const parentPath = path.slice(0, -1);
  const i = path[path.length - 1]!;
  const siblings = nodeAt(note.root, parentPath)!.children.length;
  // 刪掉後選取：前一個兄弟 → 原位置（後一個兄弟遞補）→ 父節點
  const focus = i > 0 ? [...parentPath, i - 1] : siblings > 1 ? path : parentPath;
  return done(lines, focus);
}

const done = (lines: string[], focus: Path | null): EditResult => ({ ok: true, text: lines.join(""), focus });
