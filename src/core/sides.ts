/**
 * 第一層節點的手動左右固定，記在筆記 frontmatter 的 `mindmap-left`／`mindmap-right`（pinned-sides）。
 *
 * 只動這兩個欄位所在的行：其他 frontmatter 欄位與內文逐字不變。
 * 讀取支援 flow 清單（`[a, "b"]`）與 Obsidian 屬性面板寫出的區塊清單（`- a`）；
 * 寫入一律用 flow 清單、元素加雙引號（JSON 字串格式也是合法的 YAML 雙引號字串）。
 */
import { content, splitLines } from "./parse";
import type { Side } from "./layout";

export interface Sides { left: string[]; right: string[] }
const KEY: Record<Side, string> = { left: "mindmap-left", right: "mindmap-right" };

interface Front { lines: string[]; start: number; end: number }   // start＝開頭 ---、end＝結尾 --- 的行號

function frontOf(lines: string[]): Front | null {
  if (!lines.length || content(lines[0]!) !== "---") return null;
  for (let i = 1; i < lines.length; i++) if (/^(---|\.\.\.)$/.test(content(lines[i]!))) return { lines, start: 0, end: i };
  return null;
}

/** 某個欄位佔用的行範圍 [from, to)；不存在回 null */
function keyRange(f: Front, key: string): [number, number] | null {
  for (let i = f.start + 1; i < f.end; i++) {
    if (!new RegExp(`^${key}:(\\s|$)`).test(content(f.lines[i]!))) continue;
    let j = i + 1;
    while (j < f.end && /^\s+(-\s|-$)/.test(content(f.lines[j]!))) j++;   // 區塊清單的續行
    return [i, j];
  }
  return null;
}

function unquote(v: string): string {
  v = v.trim();
  if (v.startsWith('"') && v.endsWith('"') && v.length >= 2) {
    try { return JSON.parse(v) as string; } catch { return v.slice(1, -1); }
  }
  if (v.startsWith("'") && v.endsWith("'") && v.length >= 2) return v.slice(1, -1).replace(/''/g, "'");
  return v;
}

/** 拆 flow 清單的元素（尊重引號裡的逗號） */
function splitFlow(inner: string): string[] {
  const out: string[] = [];
  let cur = "", q: string | null = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i]!;
    if (q) {
      cur += ch;
      if (ch === "\\" && q === '"') { cur += inner[++i] ?? ""; continue; }
      if (ch === q) q = null;
    } else if (ch === '"' || ch === "'") { q = ch; cur += ch; }
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out.map(unquote).filter(s => s !== "");
}

function readKey(f: Front, key: string): string[] {
  const r = keyRange(f, key);
  if (!r) return [];
  const first = content(f.lines[r[0]]!).replace(new RegExp(`^${key}:`), "").trim();
  if (first.startsWith("[")) return splitFlow(first.replace(/^\[/, "").replace(/\]\s*$/, ""));
  if (first) return [unquote(first)];
  return f.lines.slice(r[0] + 1, r[1]).map(l => unquote(content(l).replace(/^\s+-\s?/, ""))).filter(s => s !== "");
}

/** The values of one frontmatter key */
export function readKeys(text: string, key: string): string[] {
  const f = frontOf(splitLines(text));
  return f ? readKey(f, key) : [];
}

export function readSides(text: string): Sides {
  const f = frontOf(splitLines(text));
  return f ? { left: readKey(f, KEY.left), right: readKey(f, KEY.right) } : { left: [], right: [] };
}

const eolOf = (lines: string[]) => {
  for (const l of lines) { if (l.endsWith("\r\n")) return "\r\n"; if (l.endsWith("\n")) return "\n"; }
  return "\n";
};

/** 依新的清單改寫 frontmatter；只動這兩個欄位的行 */
function writeSides(text: string, next: Sides): string {
  const before = readSides(text);
  if (JSON.stringify(before) === JSON.stringify(next)) return text;
  let lines = splitLines(text);
  const eol = eolOf(lines);
  let f = frontOf(lines);
  if (!f) {
    if (!next.left.length && !next.right.length) return text;
    lines = ["---" + eol, "---" + eol, ...lines];
    f = frontOf(lines)!;
  }
  for (const side of ["left", "right"] as const) {
    const key = KEY[side], items = next[side];
    const line = items.length ? `${key}: [${items.map(s => JSON.stringify(s)).join(", ")}]${eol}` : null;
    const r = keyRange(f, key);
    if (r) lines.splice(r[0], r[1] - r[0], ...(line ? [line] : []));
    else if (line) lines.splice(f.end, 0, line);
    f = frontOf(lines)!;
  }
  // frontmatter 只剩空殼：整個拿掉
  if (f.end - f.start === 1 || lines.slice(f.start + 1, f.end).every(l => content(l).trim() === "")) {
    lines.splice(f.start, f.end - f.start + 1);
  }
  return lines.join("");
}

/** 整組寫入兩側清單（只動這兩個欄位） */
export function setSides(text: string, sides: Sides): string {
  return writeSides(text, sides);
}

/** Set one frontmatter key to a plain value; every other line stays as it is */
export function setKey(text: string, key: string, value: string): string {
  const lines = splitLines(text), eol = eolOf(lines), line = `${key}: ${value}${eol}`;
  const f = frontOf(lines);
  if (!f) return [`---${eol}`, line, `---${eol}`, ...lines].join("");
  const r = keyRange(f, key);
  lines.splice(r ? r[0] : f.end, r ? r[1] - r[0] : 0, line);
  return lines.join("");
}

const without = (xs: string[], x: string) => xs.filter(s => s !== x);

/** 把節點固定在某一側（並從另一側移除） */
export function setSide(text: string, nodeText: string, side: Side): string {
  const s = readSides(text);
  const other: Side = side === "left" ? "right" : "left";
  const next: Sides = { left: [], right: [] };
  next[other] = without(s[other], nodeText);
  next[side] = s[side].includes(nodeText) ? s[side] : [...s[side], nodeText];
  return writeSides(text, next);
}

export function renameInSides(text: string, from: string, to: string): string {
  const s = readSides(text);
  if (!s.left.includes(from) && !s.right.includes(from)) return text;
  const r = (xs: string[]) => xs.map(x => (x === from ? to : x));
  return writeSides(text, { left: r(s.left), right: r(s.right) });
}

export function removeFromSides(text: string, nodeText: string): string {
  const s = readSides(text);
  if (!s.left.includes(nodeText) && !s.right.includes(nodeText)) return text;
  return writeSides(text, { left: without(s.left, nodeText), right: without(s.right, nodeText) });
}
