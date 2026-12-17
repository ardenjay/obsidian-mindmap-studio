/**
 * Where the `%%mindmap-objects … %%` block of a map file is (free-media decisions 2 and 3). It is not part of
 * the tree: the parser skips its lines, and edits run on the text without it. No imports, so the parser can use it.
 */
const OPEN = /^%%mindmap-objects\s*$/, CLOSE = /^%%\s*$/, FENCE = /^[ \t]*(`{3,}|~{3,})/;

export interface BlockRange {
  /** Line of the opening mark, and the line after the closing one (or after the last line when it is cut off) */
  start: number; end: number;
  closed: boolean;
}

const bare = (l: string) => l.replace(/\r?\n$/, "");
const blank = (l: string) => l.trim() === "";

export function findBlock(lines: string[]): BlockRange | null {
  let fence: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = bare(lines[i]!);
    const f = FENCE.exec(line)?.[1];
    if (fence) {
      if (f && f[0] === fence[0] && f.length >= fence.length && line.trim() === f) fence = null;
      continue;
    }
    if (f) { fence = f; continue; }
    if (!OPEN.test(line)) continue;
    const close = lines.findIndex((l, k) => k > i && CLOSE.test(bare(l)));
    return close < 0 ? { start: i, end: lines.length, closed: false } : { start: i, end: close + 1, closed: true };
  }
  return null;
}

/** First line of the blank lines and the block that end the file; the number of lines when it does not end in one */
export function treeEnd(lines: string[], b: BlockRange | null): number {
  if (!b || !lines.slice(b.end).every(blank)) return lines.length;
  let at = b.start;
  while (at > 0 && blank(lines[at - 1]!)) at--;
  return at;
}

export interface Lifted { rest: string; block: string; sep: string; closed: boolean }

/** The text without the block, and what putBack needs to restore it at the end */
export function lift(lines: string[]): Lifted | null {
  const b = findBlock(lines);
  if (!b) return null;
  const end = treeEnd(lines, b);
  return end < lines.length
    ? { rest: lines.slice(0, end).join(""), sep: lines.slice(end, b.start).join(""), block: lines.slice(b.start).join(""), closed: b.closed }
    : { rest: [...lines.slice(0, b.start), ...lines.slice(b.end)].join(""), sep: "", block: lines.slice(b.start, b.end).join(""), closed: b.closed };
}

/** Put a block after the text, with a blank line between them */
export function putBack(rest: string, block: string, sep = ""): string {
  if (!block || !rest) return rest + block;
  const eol = /\r?\n/.exec(rest + block)?.[0] ?? "\n";
  const ended = rest.endsWith("\n") ? rest : rest + eol;
  return ended + (sep || (/(^|\n)\s*\n$/.test(ended) ? "" : eol)) + block;
}
