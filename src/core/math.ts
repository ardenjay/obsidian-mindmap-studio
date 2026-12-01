/**
 * Inline math in node text (node-math). Pure functions, no Obsidian API: the view renders the
 * sources with Obsidian's MathJax, measures them once in em and scales them with mathSize.
 */

export interface MathSpan {
  /** The text as written, dollars included */
  raw: string;
  index: number;
  /** The TeX between the dollars */
  src: string;
}

const isSpace = (ch: string | undefined) => ch !== undefined && /\s/.test(ch);
const isDigit = (ch: string | undefined) => ch !== undefined && ch >= "0" && ch <= "9";

/** End of the code span opening at i (index after its closing backticks), or -1 when it never closes */
function codeSpanEnd(text: string, i: number): number {
  let k = i;
  while (text[k] === "`") k++;
  const fence = text.slice(i, k);
  const close = text.indexOf(fence, k);
  return close < 0 ? -1 : close + fence.length;
}

/** Index of the "$" that closes inline math opened at open, or -1 (design decision 1) */
function inlineClose(text: string, open: number): number {
  for (let j = open + 1; j < text.length; j++) {
    if (text[j] === "\\") { j++; continue; }
    if (text[j] !== "$") continue;
    if (!isSpace(text[j - 1]) && !isDigit(text[j + 1])) return j;
  }
  return -1;
}

/** Formulas in the text, following Obsidian's inline rules (node-math decision 1) */
export function findMath(text: string): MathSpan[] {
  const out: MathSpan[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\") { i++; continue; }
    if (ch === "`") {
      const end = codeSpanEnd(text, i);
      if (end > 0) i = end - 1;
      else while (text[i + 1] === "`") i++;
      continue;
    }
    if (ch !== "$") continue;
    if (text[i + 1] === "$") {
      const close = text.indexOf("$$", i + 2);
      const src = close < 0 ? "" : text.slice(i + 2, close).trim();
      if (src) {
        out.push({ raw: text.slice(i, close + 2), index: i, src });
        i = close + 1;
      } else i++;
      continue;
    }
    const next = text[i + 1];
    if (next === undefined || isSpace(next)) continue;
    const close = inlineClose(text, i);
    if (close < 0) continue;
    out.push({ raw: text.slice(i, close + 1), index: i, src: text.slice(i + 1, close) });
    i = close;
  }
  return out;
}

/** A formula measured in em, in px at the node's font size (node-math decision 3) */
export function mathSize(em: { w: number; h: number }, fontPx: number): { w: number; h: number } {
  return { w: em.w * fontPx, h: em.h * fontPx };
}
