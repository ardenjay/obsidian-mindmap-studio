/**
 * 編輯操作：(原文, 操作) → 新原文。
 *
 * 只對原文打補丁，不重新序列化整棵樹（design.md 決策 2）：沒被操作影響的行逐字不變。
 * 每個操作都帶「節點路徑＋預期文字」，在當下的原文裡找不回同一個節點就拒絕（決策 5）。
 */
import { calloutMark, content, HIDE_MARK, ID_MARK, offMap, parse, splitLines, type Callout, type MindNode, type ParsedNote } from "./parse";
import { indentUnit, listPrefix, nextBullet } from "./style";
import { readSides, setSides, type Sides } from "./sides";
import type { Side } from "./layout";
import type { ImagePlace } from "./images";
import { lift, putBack } from "./object-block";
import { withoutOrphans } from "./objects";
import { addTag, removeTag } from "./tags";

/** 從根往下的子節點索引序列；[] 是根 */
export type Path = number[];

export type EditOp =
  | { type: "noop" }
  | { type: "rename"; path: Path; expect: string; text: string }
  | { type: "addChild"; path: Path; expect: string; text: string }
  | { type: "addSibling"; path: Path; expect: string; text: string }
  | { type: "delete"; path: Path; expect: string }
  /** Set (or with an empty label, remove) the label on the line into this node (edge-labels) */
  | { type: "setEdge"; path: Path; expect: string; label: string }
  /** Hide the node from the mindmap, or show it again (hide-nodes) */
  | { type: "setHidden"; path: Path; expect: string; hidden: boolean }
  /** Set, move or (null / blank text) remove the speech-bubble note on this node (callouts) */
  | { type: "setCallout"; path: Path; expect: string; callout: Callout | null }
  /** Set, replace, resize, move or (null) remove the node's image (node-images); `place` defaults to the current side, else above */
  | { type: "setImage"; path: Path; expect: string; embed: string | null; place?: ImagePlace }
  /** Link (the raw `📝` link) or, with null, unlink the node's separate note (node-notes) */
  | { type: "setNote"; path: Path; expect: string; note: string | null }
  /** Add a tag to, or remove it from, this node and the `also` nodes, in one edit (tag-colours decision 5) */
  | { type: "setTag"; path: Path; expect: string; also: { path: Path; expect: string }[]; tag: string; add: boolean }
  | { type: "moveUp" | "moveDown" | "indent" | "outdent"; path: Path; expect: string;
      /** Hidden nodes are not on the map: move past them, relative to the nearest shown sibling (fix-hidden-node-keys) */
      skipHidden?: boolean }
  | { type: "drop"; path: Path; expect: string; target: Path; targetExpect: string; position?: DropPosition;
      /** 落在第一層時要固定的那一側（pinned-sides）；不給就不動固定清單 */
      side?: Side;
      /** 其他第一層節點目前的左右（以文字為鍵）：一併寫入，讓它們不因重新平衡而換邊（design 決策 7） */
      freeze?: Record<string, Side> };

/** 拖放的落點：插在目標之前、之後，或成為目標的最後一個子節點 */
export type DropPosition = "before" | "after" | "inside";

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
  const r = applyEditCore(text, op);
  if (!r.ok || op.type === "noop") return r;
  // 第一層節點的左右固定清單（frontmatter）跟著同步；Obsidian 裡由 view 改用 processFrontMatter 寫入
  const sides = sidesAfterEdit(text, op, r);
  return sides ? { ...r, text: setSides(r.text, sides) } : r;
}

/**
 * 編輯後 frontmatter 的左右固定清單應有的值；不需要變動時回 null（publish-prep 決策 2）。
 * 只算值、不寫檔：view 先用 vault.process 寫內容，再用 processFrontMatter 寫這兩個欄位。
 */
export function sidesAfterEdit(before: string, op: EditOp, r: Extract<EditResult, { ok: true }>): Sides | null {
  const old = readSides(before);
  const has = (x: string) => old.left.includes(x) || old.right.includes(x);
  const map = (f: (xs: string[]) => string[]): Sides => ({ left: f(old.left), right: f(old.right) });
  let next: Sides | null = null;
  if (op.type === "rename" && op.path.length === 1 && has(op.expect)) {
    const to = clean(op.text);
    next = map(xs => xs.map(x => (x === op.expect ? to : x)));
  } else if (op.type === "setTag") {
    // A first-level node keeps its pinned side under its new text
    const renamed = new Map<string, string>();
    for (const t of [{ path: op.path, expect: op.expect }, ...op.also]) {
      if (t.path.length === 1 && has(t.expect)) renamed.set(t.expect, op.add ? addTag(t.expect, op.tag) : removeTag(t.expect, op.tag));
    }
    if (renamed.size) next = map(xs => xs.map(x => renamed.get(x) ?? x));
  } else if (op.type === "delete" && op.path.length === 1 && has(op.expect)) {
    next = map(xs => xs.filter(x => x !== op.expect));
  } else if (op.type === "drop") {
    const firstLevel = r.focus?.length === 1;
    if (firstLevel && op.side && op.freeze) {
      // 依放下後的第一層順序整組寫入；不在 freeze、也不是被拖的節點，保留原本的記錄
      const sideOf = (x: string): Side | undefined =>
        x === op.expect ? op.side : op.freeze![x] ?? (old.left.includes(x) ? "left" : old.right.includes(x) ? "right" : undefined);
      const names = [...new Set(parse(r.text, "").root.children.map(c => c.text))];
      next = { left: names.filter(x => sideOf(x) === "left"), right: names.filter(x => sideOf(x) === "right") };
    } else if (firstLevel && op.side) {
      const other = op.side === "left" ? "right" : "left";
      next = { left: [], right: [] };
      next[other] = old[other].filter(x => x !== op.expect);
      next[op.side] = old[op.side].includes(op.expect) ? old[op.side] : [...old[op.side], op.expect];
    } else if (!firstLevel && op.path.length === 1 && has(op.expect)) {
      next = map(xs => xs.filter(x => x !== op.expect));
    }
  }
  return next && JSON.stringify(next) !== JSON.stringify(old) ? next : null;
}

/**
 * The block of free objects is lifted out, so no edit can move or delete it, and put back at the end
 * (free-media decision 3). Deleting a node also removes the objects attached to it (decision 8).
 */
export function applyEditCore(text: string, op: EditOp): EditResult {
  if (op.type === "noop") return { ok: true, text, focus: null };
  const l = lift(splitLines(text));
  if (!l) return editTree(text, op);
  const r = editTree(l.rest, op);
  if (!r.ok) return r;
  const { rest, block } = op.type === "delete" ? withoutOrphans(l.rest, r.text, l.block, l.closed) : { rest: r.text, block: l.block };
  return { ...r, text: block ? putBack(rest, block, l.sep) : rest };
}

function editTree(text: string, op: Exclude<EditOp, { type: "noop" }>): EditResult {
  const note = parse(text, "");
  const target = nodeAt(note.root, op.path);
  if (!target || (target.kind !== "root" && target.text !== op.expect)) return fail("stale");
  if ((op.type === "moveUp" || op.type === "moveDown" || op.type === "indent") && op.skipHidden) {
    const past = pastHidden(note, op.path, op.type);
    if (past) return past;
  }

  switch (op.type) {
    case "rename":     return rename(note, target, op.path, op.text);
    case "setTag":     return setTag(note, op);
    case "addChild":   return addChild(note, target, op.path, clean(op.text));
    case "addSibling": return addSibling(note, op.path, clean(op.text));
    case "delete":     return remove(note, target, op.path);
    case "setEdge":    return setEdge(note, target, op.path, op.label);
    case "setHidden":  return setHidden(note, target, op.path, op.hidden);
    case "setCallout": return setCallout(note, target, op.path, op.callout);
    case "setImage":   return setImage(note, target, op.path, op.embed, op.place);
    case "setNote":
      return target.kind === "root" ? fail("invalid") : rewriteTail(note, target, { ...tailOf(target), note: op.note }, op.path);
    case "moveUp":     return swap(note, op.path, -1);
    case "moveDown":   return swap(note, op.path, +1);
    case "indent":     return target.kind === "heading" ? shiftHeading(note, target, +1) : indentList(note, op.path);
    case "outdent":    return target.kind === "heading" ? shiftHeading(note, target, -1) : outdentList(note, op.path);
    case "drop": {
      const dest = nodeAt(note.root, op.target);
      if (!dest || (dest.kind !== "root" && dest.text !== op.targetExpect)) return fail("stale");
      return dropInto(note, op.path, op.target, op.position ?? "inside");
    }
  }
}

/**
 * A move or indent whose neighbour in that direction is hidden: jump over the hidden siblings as a drop before
 * (up), after (down) or into (indent) the nearest shown sibling (fix-hidden-node-keys decision 2). Returns null
 * when the neighbour is shown, so the usual swap / indent runs unchanged.
 */
function pastHidden(note: ParsedNote, path: Path, type: "moveUp" | "moveDown" | "indent"): EditResult | null {
  if (!path.length) return null;
  const parentPath = path.slice(0, -1);
  const parent = nodeAt(note.root, parentPath)!;
  const step = type === "moveDown" ? 1 : -1;
  let j = path[path.length - 1]! + step;
  const off = (k: number) => { const c = parent.children[k]; return !!c && offMap(c); };
  if (!off(j)) return null;
  while (off(j)) j += step;
  if (!parent.children[j]) return fail("invalid");
  const position: DropPosition = type === "moveUp" ? "before" : type === "moveDown" ? "after" : "inside";
  return dropInto(note, path, [...parentPath, j], position);
}

function rename(note: ParsedNote, n: MindNode, path: Path, newText: string): EditResult {
  if (n.kind === "root") return fail("invalid");
  const t = newText.split(/\r?\n/)[0]!.trim();
  const lines = note.lines.slice();
  const raw = lines[n.line]!;
  // 「-」後面沒空白的空項目：補一個空白再接文字
  const prefix = t && !/\s$/.test(n.prefix) ? n.prefix + " " : n.prefix;
  // An image-only node's suffix can start right at its note link: keep a space before it (fix-image-node-note)
  const gap = t && n.suffix && !/^\s/.test(n.suffix) ? " " : "";
  lines[n.line] = prefix + t + gap + n.suffix + eolOf(raw);
  return { ok: true, text: lines.join(""), focus: path };
}

/** Change the text of every target, keeping each line's prefix and comments (tag-colours decision 5) */
function setTag(note: ParsedNote, op: Extract<EditOp, { type: "setTag" }>): EditResult {
  const lines = note.lines.slice();
  for (const t of [{ path: op.path, expect: op.expect }, ...op.also]) {
    const n = nodeAt(note.root, t.path);
    if (!n || n.kind === "root") return fail(n ? "invalid" : "stale");
    if (n.text !== t.expect) return fail("stale");
    const text = op.add ? addTag(n.text, op.tag) : removeTag(n.text, op.tag);
    if (text === n.text) continue;
    const prefix = text && !/\s$/.test(n.prefix) ? n.prefix + " " : n.prefix;
    const gap = text && n.suffix && !/^\s/.test(n.suffix) ? " " : "";
    lines[n.line] = prefix + text + gap + n.suffix + eolOf(lines[n.line]!);
  }
  return { ok: true, text: lines.join(""), focus: op.path };
}

/** Rewrite only the node line's tail: drop any edge comment, then append the new one (edge-labels decision 3) */
function setEdge(note: ParsedNote, n: MindNode, path: Path, label: string): EditResult {
  if (n.kind === "root") return fail("invalid");
  const l = label.replace(/\r?\n/g, " ").replace(/%%+/g, "%").trim();
  return rewriteTail(note, n, { ...tailOf(n), edge: l || null }, path);
}

/** Add or remove the hide comment; hiding focuses the parent, since the node leaves the map (hide-nodes decision 2) */
function setHidden(note: ParsedNote, n: MindNode, path: Path, hidden: boolean): EditResult {
  if (n.kind === "root") return fail("invalid");
  return rewriteTail(note, n, { ...tailOf(n), hidden }, hidden ? path.slice(0, -1) : path);
}

/** Set, move or (null / blank text) remove the node's callout (callouts decision 5) */
function setCallout(note: ParsedNote, n: MindNode, path: Path, callout: Callout | null): EditResult {
  if (n.kind === "root") return fail("invalid");
  const text = (callout?.text ?? "").replace(/\r?\n/g, " ").replace(/%%+/g, "%").trim();
  const next = text && callout ? { ...callout, text } : null;
  return rewriteTail(note, n, { ...tailOf(n), callout: next }, path);
}

/** Node image (node-images decision 2): leading embeds live in the prefix, trailing ones first in the tail */
function setImage(note: ParsedNote, n: MindNode, path: Path, embed: string | null, place?: ImagePlace): EditResult {
  if (n.kind === "root") return fail("invalid");
  let base = n.prefix;
  if (n.image?.place === "above") base = base.slice(0, base.lastIndexOf(n.image.raw));
  if (embed && !/\s$/.test(base)) base += " ";
  const where: ImagePlace = !n.text ? "above" : place ?? n.image?.place ?? "above";
  if (!embed) return rewriteTail(note, n, { ...tailOf(n), image: null }, path, base + n.text);
  if (where === "above") return rewriteTail(note, n, { ...tailOf(n), image: null }, path, base + embed + (n.text ? " " : "") + n.text);
  return rewriteTail(note, n, { ...tailOf(n), image: embed }, path, base + n.text);
}

/** The comments at the end of a node's line, after a trailing (below) image */
interface Tail { image: string | null; note: string | null; edge: string | null; callout: Callout | null; hidden: boolean; id: string | null }
const tailOf = (n: MindNode): Tail => ({ image: n.image?.place === "below" ? n.image.raw : null,
  note: n.note, edge: n.edge, callout: n.callout, hidden: n.hidden, id: n.id });

/** Node line = prefix, text, then the note link and the edge, callout and hide comments, then the original trailing spaces */
function rewriteTail(note: ParsedNote, n: MindNode, tail: Tail, focus: Path, head = n.prefix + n.text): EditResult {
  const lines = note.lines.slice();
  const raw = lines[n.line]!;
  const trailing = /\s*$/.exec(n.suffix)![0];
  const parts = [
    ...(tail.image ? [tail.image] : []),
    ...(tail.note ? [tail.note] : []),
    ...(tail.edge ? [`%%edge: ${tail.edge}%%`] : []),
    ...(tail.callout ? [calloutMark(tail.callout)] : []),
    ...(tail.hidden ? [HIDE_MARK] : []),
    ...(tail.id ? [ID_MARK(tail.id)] : []),
  ];
  const comment = parts.length ? `${/\s$/.test(head) ? "" : " "}${parts.join(" ")}` : "";
  lines[n.line] = head + comment + trailing + eolOf(raw);
  return { ok: true, text: lines.join(""), focus };
}

/** The note with this node's id set or (null) removed (free-media decision 6) */
export function setNodeId(note: ParsedNote, n: MindNode, id: string | null): string {
  const r = rewriteTail(note, n, { ...tailOf(n), id }, []);
  return r.ok ? r.text : note.lines.join("");
}

/** 節點文字只取第一行、去頭尾空白 */
const clean = (t: string) => t.split(/\r?\n/)[0]!.trim();

const isBlank = (line: string | undefined) => line !== undefined && content(line).trim() === "";

/** 往回略過範圍尾端的空行（但不早於 min），新內容插在空行之前比較自然 */
function trimBlankEnd(lines: string[], end: number, min: number): number {
  while (end > min && isBlank(lines[end - 1])) end--;
  return end;
}

/**
 * 縮排的清單項目只能插在「清單還沒被頂格內容中斷」的地方：從 from 往後找第一個
 * 頂格的非空行（段落、程式碼圍欄、表格），新行要插在它之前，否則會被當成清單外的內容。
 */
function beforeColumnZero(lines: string[], from: number, to: number): number {
  for (let i = from; i < to; i++) {
    const c = content(lines[i]!);
    if (c.trim() !== "" && !/^[ \t]/.test(c)) return i;
  }
  return to;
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
    // 用根底下最高的層級（數字最小）：用第一個的話，後面若有更高層的標題，新標題會被收進它底下
    const level = Math.min(...headingChildren(root).map(h => h.level));
    return done(insertLines(lines, lines.length, ["#".repeat(level) + " " + text]), [...path, parent.children.length]);
  }

  let line: string, at: number;
  if (last) {
    // 沿用最後一個清單子節點的寫法，插在它整個子樹之後
    line = listPrefix(last.indent, nextBullet(last.bullet), last.task !== null) + text;
    at = trimBlankEnd(lines, last.indent ? beforeColumnZero(lines, last.line + 1, last.end) : last.end, last.line + 1);
  } else if (parent.kind === "list") {
    const bullet = /^\d/.test(parent.bullet) ? "1" + parent.bullet.slice(-1) : parent.bullet;
    line = listPrefix(parent.indent + indentUnit(root), bullet, false) + text;
    at = trimBlankEnd(lines, beforeColumnZero(lines, parent.line + 1, parent.bodyEnd), parent.line + 1);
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
  const end = n.kind === "list" && n.indent ? beforeColumnZero(note.lines, n.line + 1, n.end) : n.end;
  const at = trimBlankEnd(note.lines, end, n.line + 1);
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
  const text = finish(note.lines, lines, -2).text;
  const parentPath = path.slice(0, -1);
  const i = path[path.length - 1]!;
  const siblings = nodeAt(note.root, parentPath)!.children.length;
  // 刪掉後選取：前一個兄弟 → 原位置（後一個兄弟遞補）→ 父節點
  const focus = i > 0 ? [...parentPath, i - 1] : siblings > 1 ? path : parentPath;
  return { ok: true, text, focus };
}

/** 節點在樹中的路徑（以節點所在行找） */
export function pathOfLine(root: MindNode, line: number): Path | null {
  const walk = (n: MindNode, path: Path): Path | null => {
    if (n.line === line) return path;
    for (let i = 0; i < n.children.length; i++) {
      const r = walk(n.children[i]!, [...path, i]);
      if (r) return r;
    }
    return null;
  };
  return walk(root, []);
}

/**
 * 重新排列過行之後收尾：每一行都要有換行字元（搬到中間的原最後一行會缺），
 * 再依「原文結尾有沒有換行」決定新的最後一行要不要帶。
 */
function finish(original: string[], rows: string[], focusLine: number): { ok: true; text: string; focus: Path | null } {
  const eol = docEol(original);
  const endedWithNewline = original.length === 0 || eolOf(original[original.length - 1]!) !== "";
  const out = rows.map(r => (eolOf(r) ? r : r + eol));
  // 新的最後一行若是空行，拿掉換行等於把這行刪掉——那種情況寧可讓檔尾多一個換行
  const last = out.length ? content(out[out.length - 1]!) : "";
  if (!endedWithNewline && out.length && last !== "") out[out.length - 1] = last;
  const text = out.join("");
  return { ok: true, text, focus: pathOfLine(parse(text, "").root, focusLine) };
}

const block = (lines: string[], n: MindNode) => lines.slice(n.bodyStart, n.end);

/** 把一段行的縮排前綴 from 換成 to；空行與沒有該前綴的行不動 */
function reindent(rows: string[], from: string, to: string): string[] {
  return rows.map(r => (content(r).trim() !== "" && r.startsWith(from) ? to + r.slice(from.length) : r));
}

function swap(note: ParsedNote, path: Path, dir: -1 | 1): EditResult {
  if (!path.length) return fail("invalid");
  const parent = nodeAt(note.root, path.slice(0, -1))!;
  const i = path[path.length - 1]!;
  const n = parent.children[i]!;
  const other = parent.children[i + dir];
  if (!other || other.kind !== n.kind) return fail("invalid");
  const [first, second] = dir < 0 ? [n, other] : [other, n];          // 交換後的先後
  const { lines } = note;
  const start = Math.min(n.bodyStart, other.bodyStart);
  const end = Math.max(n.end, other.end);
  const rows = [...lines.slice(0, start), ...block(lines, first), ...block(lines, second), ...lines.slice(end)];
  const focusLine = dir < 0 ? start : start + (other.end - other.bodyStart);
  return finish(lines, rows, focusLine);
}

function shiftHeading(note: ParsedNote, n: MindNode, delta: 1 | -1): EditResult {
  const heads = headingsIn(n);
  if (heads.some(h => h.level + delta < 1 || h.level + delta > 6)) return fail("invalid");
  const rows = note.lines.slice();
  for (const h of heads) rows[h.line] = rows[h.line]!.replace(/^( {0,3})#{1,6}/, (_, sp: string) => sp + "#".repeat(h.level + delta));
  return finish(note.lines, rows, n.line);
}

/** 某個清單節點的子清單該用的縮排 */
function childIndent(root: MindNode, p: MindNode): string {
  const first = listChildren(p)[0];
  return first ? first.indent : p.indent + indentUnit(root);
}

function indentList(note: ParsedNote, path: Path): EditResult {
  const parent = nodeAt(note.root, path.slice(0, -1))!;
  const i = path[path.length - 1]!;
  const n = parent.children[i]!;
  const prev = parent.children[i - 1];
  if (!prev || prev.kind !== "list") return fail("invalid");
  const { lines } = note;
  const rows = [...lines.slice(0, n.bodyStart), ...reindent(block(lines, n), n.indent, childIndent(note.root, prev)), ...lines.slice(n.end)];
  return finish(lines, rows, n.line);
}

function outdentList(note: ParsedNote, path: Path): EditResult {
  const parent = nodeAt(note.root, path.slice(0, -1))!;
  if (parent.kind !== "list") return fail("invalid");
  const n = nodeAt(note.root, path)!;
  const { lines } = note;
  const moved = reindent(block(lines, n), n.indent, parent.indent);
  const rest = [...lines.slice(0, n.bodyStart), ...lines.slice(n.end)];
  const at = parent.end - moved.length;                                // 父節點子樹結尾（移除後的位置）
  rest.splice(at, 0, ...moved);
  return finish(lines, rest, at);
}

const headingsIn = (n: MindNode): MindNode[] => {
  const out: MindNode[] = [];
  const walk = (x: MindNode) => { if (x.kind === "heading") out.push(x); x.children.forEach(walk); };
  walk(n);
  return out;
};

/** 拖到 target 時標題要變成的層級差；不允許時回 null。只看樹，拖曳中的畫面也直接用它 */
export function dropCheck(
  root: MindNode, path: Path, target: Path, position: DropPosition = "inside",
): { n: MindNode; t: MindNode; delta: number } | null {
  if (!path.length) return null;
  const n = nodeAt(root, path), t = nodeAt(root, target);
  if (!n || !t) return null;
  if (target.length >= path.length && path.every((x, i) => target[i] === x)) return null;   // 自己或子孫
  if (position !== "inside") {
    // 插在前後＝成為目標的兄弟：只允許同種類（design 決策 3），根沒有兄弟
    if (t.kind === "root" || t.kind !== n.kind) return null;
    if (n.kind !== "heading") return { n, t, delta: 0 };
    const delta = t.level - n.level;
    return headingsIn(n).some(h => h.level + delta < 1 || h.level + delta > 6) ? null : { n, t, delta };
  }
  if (n.kind === "heading" && t.kind === "list") return null;                              // 標題不進清單
  if (n.kind !== "heading") return { n, t, delta: 0 };
  const delta = (t.kind === "root" ? 1 : t.level + 1) - n.level;
  if (headingsIn(n).some(h => h.level + delta < 1 || h.level + delta > 6)) return null;
  return { n, t, delta };
}

/** 給畫面用：拖曳中判斷能不能放 */
export function canDrop(text: string, path: Path, target: Path, position: DropPosition = "inside"): boolean {
  return dropCheck(parse(text, "").root, path, target, position) !== null;
}

function dropInto(note: ParsedNote, path: Path, target: Path, position: DropPosition): EditResult {
  const ok = dropCheck(note.root, path, target, position);
  if (!ok) return fail("invalid");
  const { n, t, delta } = ok;
  const { lines, root } = note;

  let moved = block(lines, n);
  let at: number;
  if (position !== "inside") {
    // 成為目標的兄弟：清單用目標的縮排、標題用目標的層級
    if (n.kind === "heading") {
      for (const h of headingsIn(n)) {
        const k = h.line - n.bodyStart;
        moved[k] = moved[k]!.replace(/^( {0,3})#{1,6}/, (_, sp: string) => sp + "#".repeat(h.level + delta));
      }
    } else moved = reindent(moved, n.indent, t.indent);
    if (position === "before") at = t.bodyStart;
    else {
      const end = t.kind === "list" && t.indent ? beforeColumnZero(lines, t.line + 1, t.end) : t.end;
      at = trimBlankEnd(lines, end, t.line + 1);
    }
  } else if (n.kind === "heading") {
    for (const h of headingsIn(n)) {
      const k = h.line - n.bodyStart;
      moved[k] = moved[k]!.replace(/^( {0,3})#{1,6}/, (_, sp: string) => sp + "#".repeat(h.level + delta));
    }
    at = t.kind === "root" ? lines.length : t.end;
  } else {
    moved = reindent(moved, n.indent, t.kind === "list" ? childIndent(root, t) : "");
    const lastList = listChildren(t).filter(c => c !== n).pop();
    // 跟新增子節點同一條規則：縮排的項目不能插在頂格內容之後，否則會脫離清單
    if (t.kind === "list") at = trimBlankEnd(lines, beforeColumnZero(lines, t.line + 1, t.end), t.line + 1);
    else if (lastList) at = trimBlankEnd(lines, lastList.end, lastList.line + 1);
    else at = trimBlankEnd(lines, t.bodyEnd, t.kind === "root" ? 0 : t.line + 1);
  }

  // 往回略過空行時可能退進被拖的那段裡（它結尾的空行），那就等於緊接在它之後
  if (at > n.bodyStart && at < n.end) at = n.end;
  const rows = [...lines.slice(0, n.bodyStart), ...lines.slice(n.end)];
  if (at > n.bodyStart) at -= n.end - n.bodyStart;
  rows.splice(at, 0, ...moved);
  return finish(lines, rows, at);
}

const done = (lines: string[], focus: Path | null): EditResult => ({ ok: true, text: lines.join(""), focus });
