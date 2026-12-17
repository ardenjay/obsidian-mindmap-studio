/**
 * Markdown → 節點樹。
 *
 * 節點只有兩種來源：ATX 標題與清單項目。其餘內容不成節點，掛在它前面最近的節點上
 * （見 design.md 決策 1）。剖析時保留每一行原本的換行字元，編輯才能做到「沒改的行逐字不變」。
 */
import { NOTE_LINK } from "./notes";
import { findBlock, treeEnd } from "./object-block";
import { LEADING_IMAGE, TRAILING_IMAGE, parseImage, type NodeImage } from "./images";

export type NodeKind = "root" | "heading" | "list";

export interface MindNode {
  kind: NodeKind;
  /** 顯示與編輯的文字（不含標題井號、清單符號、待辦框） */
  text: string;
  /** 標題：1–6；清單：縮排欄數（tab 以 4 欄計）；根：0 */
  level: number;
  /** 節點所在行（0 起算）；根為 -1 */
  line: number;
  /** 清單項目的待辦框：未完成、完成，或不是待辦 */
  task: "todo" | "done" | null;
  /** Label on the line from the parent (edge-labels): a trailing `%%edge: …%%` comment, peeled off `text` into `suffix`; null when absent */
  edge: string | null;
  /** Left out of the mindmap with its subtree (hide-nodes): a trailing `%%mindmap: hide%%` comment, peeled off `text` */
  hidden: boolean;
  /** Id that free objects attached to the node name it by (free-media): a trailing `%%mindmap: id=n1%%` comment; null when absent */
  id: string | null;
  /** A list item explaining a code line ("Line 4: …"), left out of the map like a hidden node (skip-code-line-notes) */
  skipped: boolean;
  /** Speech-bubble note beside the node (callouts): a trailing `%%callout[ dx=… dy=…]: …%%` comment; null when absent */
  callout: Callout | null;
  /** The node's separate note (node-notes): the trailing `[[…|📝]]` / `[📝](…)` link as written; null when absent */
  note: string | null;
  /** Image in the node box (node-images): a leading embed (kept in `prefix`, image above the text) or a trailing one (in `suffix`, below); null when absent */
  image: NodeImage | null;
  /** 本身範圍的起點：一般節點等於 line；根為 0 */
  bodyStart: number;
  /** 本身＋歸屬內容的結尾（不含），也就是下一個節點所在行 */
  bodyEnd: number;
  /** 整個子樹的結尾（不含） */
  end: number;
  /** 節點行中文字之前的部分（縮排、井號或清單符號、待辦框、空白）；根為空字串 */
  prefix: string;
  /** 節點行中文字之後、換行之前的部分（行尾空白） */
  suffix: string;
  /** 清單項目的縮排字串與符號（如 "  "、"-"、"1."）；其他種類為空字串 */
  indent: string;
  bullet: string;
  children: MindNode[];
}

/** A callout's text and, once moved, the offset of its centre from the node's centre (callouts decision 2) */
export interface Callout { text: string; dx?: number; dy?: number }

export interface ParsedNote {
  root: MindNode;
  /** 原文切成行，每個元素含自己的換行字元；`lines.join("")` 等於原文 */
  lines: string[];
}

/** 切行但保留每行的換行字元（\n 或 \r\n），最後一行可能沒有換行 */
export function splitLines(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\n") {
      out.push(text.slice(start, i + 1));
      start = i + 1;
    }
  }
  if (start < text.length) out.push(text.slice(start));
  return out;
}

/** 去掉行尾換行字元 */
export function content(line: string): string {
  return line.replace(/\r?\n$/, "");
}

const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+|$)(.*)$/;
/** 縮排、符號（- * + 或 1. 1)）、符號後空白、可有可無的待辦框、文字 */
const LIST = /^([ \t]*)([-*+]|\d{1,9}[.)])(?:([ \t]+)(?:\[([ xX])\](?:[ \t]+|$))?(.*)|)$/;
/** 分隔線：--- *** ___（中間可夾空白），不是清單 */
const THEMATIC_BREAK = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const FENCE_OPEN = /^[ \t]*(`{3,}|~{3,})/;

/** 縮排的欄數：tab 跳到下一個 4 的倍數 */
export function indentWidth(ws: string): number {
  let col = 0;
  for (const ch of ws) col = ch === "\t" ? col + 4 - (col % 4) : col + 1;
  return col;
}

function node(kind: NodeKind, text: string, level: number, line: number, task: MindNode["task"]): MindNode {
  return { kind, text, level, line, task, edge: null, hidden: false, id: null, skipped: false, callout: null, note: null, image: null, bodyStart: Math.max(line, 0), bodyEnd: 0, end: 0,
           prefix: "", suffix: "", indent: "", bullet: "", children: [] };
}

/** Trailing edge-label comment (edge-labels design decision 1); the label cannot contain `%%` */
export const EDGE = /\s*%%edge:\s*((?:(?!%%).)*?)\s*%%$/;

/** Trailing hide comment (hide-nodes design decision 1); spaces inside are optional */
export const HIDE = /\s*%%\s*mindmap:\s*hide\s*%%$/;
export const HIDE_MARK = "%%mindmap: hide%%";

/** Trailing node id comment (free-media decision 6) */
export const ID = /\s*%%\s*mindmap:\s*id=([\w-]+)\s*%%$/;
export const ID_MARK = (id: string) => `%%mindmap: id=${id}%%`;

/** Trailing callout comment (callouts decision 1): optional offset, then the text, which cannot contain `%%` */
export const CALLOUT = /\s*%%callout(?:\s+dx=(-?\d+(?:\.\d+)?)\s+dy=(-?\d+(?:\.\d+)?))?\s*:\s*((?:(?!%%).)*?)\s*%%$/;

/** The comment for a callout; the offset is rounded to whole map units */
export function calloutMark(c: Callout): string {
  const at = c.dx !== undefined && c.dy !== undefined ? ` dx=${Math.round(c.dx)} dy=${Math.round(c.dy)}` : "";
  return `%%callout${at}: ${c.text}%%`;
}

/** 依「行」與「行尾那段原始文字」切出 prefix／文字／suffix */
function split(n: MindNode, line: string, tail: string): void {
  const lead = /^\s*/.exec(tail)![0].length;
  let text = tail.trim();
  let start = line.length - tail.length + lead;
  // A leading image embed: image above the text (node-images decision 1)
  const li = LEADING_IMAGE.exec(text);
  const lim = li && parseImage(li[1]!);
  if (li && lim) {
    n.image = { raw: li[1]!, ...lim, place: "above" };
    text = text.slice(li[0].length);
    start += li[0].length;
  }
  // After a leading image its space is in the prefix: test the note link as if it were still there (fix-image-node-note)
  const pad = n.image ? 1 : 0;
  // Edge, callout and hide comments and the note link may come in any order at the end of the line
  for (;;) {
    const k = n.note === null ? NOTE_LINK.exec(pad ? ` ${text}` : text) : null;
    if (k) { text = text.slice(0, Math.max(0, k.index - pad)); n.note = k[1]!; continue; }
    const m = EDGE.exec(text);
    if (m) { text = text.slice(0, m.index); n.edge = m[1]!; continue; }
    const h = HIDE.exec(text);
    if (h) { text = text.slice(0, h.index); n.hidden = true; continue; }
    const d = ID.exec(text);
    if (d) { text = text.slice(0, d.index); n.id = d[1]!; continue; }
    const ti = n.image === null ? TRAILING_IMAGE.exec(text) : null;
    const tim = ti && parseImage(ti[1]!);
    if (ti && tim) { text = text.slice(0, ti.index); n.image = { raw: ti[1]!, ...tim, place: "below" }; continue; }
    const c = CALLOUT.exec(text);
    if (c) {
      text = text.slice(0, c.index);
      n.callout = c[1] !== undefined ? { text: c[3]!, dx: Number(c[1]), dy: Number(c[2]) } : { text: c[3]! };
      continue;
    }
    break;
  }
  n.text = text;
  n.skipped = n.kind === "list" && CODE_LINE_NOTE.test(text);
  n.prefix = line.slice(0, start);
  n.suffix = line.slice(start + text.length);
}

/**
 * A list item about lines of code (skip-code-line-notes decision 1): "Line 4：…", "Lines 5-8: …", "Line 4、7：…",
 * "Line 2 到 6：…", "Line 3 (第一個 cell)：…" (skip-code-line-ranges decision 1)
 */
const CODE_LINE_NOTE = /^Lines? \d+(?:\s*(?:[-–~,、]|到|至)\s*\d+)*(?:\s*[(（][^)）]*[)）])?\s*[:：]/;

/** Whether the map leaves n out with its subtree: hidden by its comment, or a code-line note (decision 2) */
export const offMap = (n: MindNode): boolean => n.hidden || n.skipped;

export function parse(text: string, title: string): ParsedNote {
  const lines = splitLines(text);
  const root = node("root", title, 0, -1, null);
  const order: MindNode[] = [root];              // 文件順序（也是前序）

  const headings: MindNode[] = [];               // 目前的標題鏈
  let lists: MindNode[] = [];                    // 目前的清單鏈（都在最近標題之下）

  const container = () => headings[headings.length - 1] ?? root;

  // frontmatter：只有第一行是 --- 才算，到下一個 --- 或 ... 為止
  let skipUntil = -1;
  if (lines.length && content(lines[0]!) === "---") {
    const close = lines.findIndex((l, i) => i > 0 && /^(---|\.\.\.)$/.test(content(l)));
    if (close > 0) skipUntil = close;
  }

  // The block of free objects is not part of the tree (free-media decision 3)
  const block = findBlock(lines);
  const end = treeEnd(lines, block);

  let fence: string | null = null;              // 目前所在圍欄的開頭（如 "```"、"~~~~"）

  lines.forEach((raw, i) => {
    if (i <= skipUntil) return;
    if (block && i >= block.start && i < block.end) { lists = []; return; }
    const line = content(raw);
    let m: RegExpExecArray | null;

    // 圍欄程式碼區塊：收尾要同一種字元、長度不短於開頭，且後面只能有空白
    if (fence) {
      const t = line.trim();
      if (t.startsWith(fence[0]!.repeat(fence.length)) && /^(`+|~+)$/.test(t) && t[0] === fence[0]) fence = null;
      return;
    }
    // 頂格的非節點內容（段落、程式碼、表格、分隔線）中斷清單
    const breaksList = line.trim() !== "" && !/^[ \t]/.test(line) && !LIST.exec(line) && !HEADING.exec(line);
    if (breaksList) lists = [];
    if ((m = FENCE_OPEN.exec(line))) { fence = m[1]!; return; }
    if (THEMATIC_BREAK.test(line)) return;

    if ((m = HEADING.exec(line))) {
      const level = m[1]!.length;
      while (headings.length && headings[headings.length - 1]!.level >= level) headings.pop();
      const n = node("heading", "", level, i, null);
      split(n, line, m[2]!);
      container().children.push(n);
      headings.push(n);
      order.push(n);
      lists = [];
      return;
    }

    if ((m = LIST.exec(line))) {
      const level = indentWidth(m[1]!);
      while (lists.length && lists[lists.length - 1]!.level >= level) lists.pop();
      const box = m[4];
      const task = box === undefined ? null : box === " " ? "todo" : "done";
      const n = node("list", "", level, i, task);
      split(n, line, m[5] ?? "");
      n.indent = m[1]!;
      n.bullet = m[2]!;
      (lists[lists.length - 1] ?? container()).children.push(n);
      lists.push(n);
      order.push(n);
    }
  });

  // 本身範圍：到下一個節點為止；子樹範圍：到最後一個子孫的本身範圍為止
  order.forEach((n, k) => { n.bodyEnd = order[k + 1]?.line ?? end; });
  const fillEnd = (n: MindNode): number => {
    n.end = n.bodyEnd;
    for (const c of n.children) n.end = Math.max(n.end, fillEnd(c));
    return n.end;
  };
  fillEnd(root);
  root.end = end;

  return { root, lines };
}
