/**
 * Footnotes in node text (node-footnotes). Pure functions, no Obsidian API: references become
 * superscript segments, definitions give their hover text.
 */

export interface FootnoteRef {
  /** The reference as written, e.g. "[^1]" */
  raw: string;
  index: number;
  label: string;
}

/** Size of a reference relative to the label's text; styles.css draws it at the same em (decision 5) */
export const FOOTNOTE_SCALE = 0.7;

const REF = /\[\^([^\]\s]+)\](?!:)/g;
const DEF = /^\[\^([^\]\s]+)\]:[ \t]*(.*)$/;
const CONTINUATION = /^(?:\t| {2,})(\S.*)$/;
const FENCE = /^\s*(```|~~~)/;

/** Footnote references in the text; a "[^x]:" definition is not one (decision 1) */
export function findFootnotes(text: string): FootnoteRef[] {
  return [...text.matchAll(REF)].map(m => ({ raw: m[0], index: m.index!, label: m[1]! }));
}

/** Footnote text by label, from "[^label]: …" lines outside fenced code (decision 2) */
export function footnoteDefs(text: string): Map<string, string> {
  const out = new Map<string, string>();
  let fence: string | null = null;
  let open: { label: string; parts: string[] } | null = null;
  const close = () => {
    if (open && !out.has(open.label)) out.set(open.label, open.parts.join(" ").trim());
    open = null;
  };
  for (const line of text.split(/\r?\n/)) {
    const f = FENCE.exec(line);
    if (fence) { if (f && f[1] === fence) fence = null; continue; }
    if (f) { close(); fence = f[1]!; continue; }
    const def = DEF.exec(line);
    if (def) { close(); open = { label: def[1]!, parts: [def[2]!] }; continue; }
    const more = open && CONTINUATION.exec(line);
    if (open && more) { (open as { parts: string[] }).parts.push(more[1]!.trim()); continue; }
    close();
  }
  close();
  return out;
}
