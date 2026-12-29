/**
 * Obsidian tags in node text, and the colour each one gives its node (tag-colours). Pure functions, no Obsidian API.
 */
import { findMath } from "./math";

export interface TagSpan { tag: string; index: number; raw: string }

/** Colours that read on light and dark themes (tag-colours decision 2) */
export const TAG_PALETTE = [
  "#e5484d", "#f08c2e", "#c9a227", "#30a46c", "#12a594", "#0ea5e9", "#3e63dd", "#8e4ec6", "#d6409f", "#a18072",
] as const;

const TAG = /(^|\s)#([\p{L}\p{N}\p{M}_\-/]+)/gu;
const SKIP = [/(`+)[\s\S]*?\1/g, /!?\[\[[^\]]*\]\]/g, /!?\[[^\]]*\]\([^)]*\)/g, /%%[\s\S]*?%%/g];
const isTag = (t: string) => !/^[\p{N}/]+$/u.test(t);

/** Tags as Obsidian reads them: after the start or a space, not only digits, outside code, formulas, links and comments (decision 1) */
export function findTags(text: string): TagSpan[] {
  const taken: [number, number][] = [
    ...SKIP.flatMap(re => [...text.matchAll(re)].map(m => [m.index!, m.index! + m[0].length] as [number, number])),
    ...findMath(text).map(m => [m.index, m.index + m.raw.length] as [number, number]),
  ];
  const out: TagSpan[] = [];
  for (const m of text.matchAll(TAG)) {
    const index = m.index! + m[1]!.length, tag = m[2]!.replace(/\/+$/, "");
    if (!isTag(tag) || taken.some(([a, b]) => index >= a && index < b)) continue;
    out.push({ tag, index, raw: `#${tag}` });
  }
  return out;
}

/** What a person typed as a tag, made into one (spaces become "-"), or null when it cannot be one */
export function cleanTag(input: string): string | null {
  const t = input.trim().replace(/^#+/, "").replace(/\s+/g, "-").replace(/^\/+|\/+$/g, "");
  return t && /^[\p{L}\p{N}\p{M}_\-/]+$/u.test(t) && isTag(t) ? t : null;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The text with the tag at its end, unless it already holds it */
export function addTag(text: string, tag: string): string {
  if (findTags(text).some(s => same(s.tag, tag))) return text;
  return text ? `${text} #${tag}` : `#${tag}`;
}

/** The text without the tag, each time with one space next to it (decision 5) */
export function removeTag(text: string, tag: string): string {
  let out = text;
  for (const s of findTags(text).filter(x => same(x.tag, tag)).reverse()) {
    let a = s.index, b = s.index + s.raw.length;
    if (a > 0 && /\s/.test(out[a - 1]!)) a--; else if (/\s/.test(out[b] ?? "")) b++;
    out = out.slice(0, a) + out.slice(b);
  }
  return out;
}

/** FNV-1a, so a tag's colour does not change between maps or sessions */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (const ch of s) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
}

/** A tag's colour: one set for it or for a parent tag, else its own from the palette (decision 2) */
export function tagColour(tag: string, set: Record<string, string>): string {
  const t = tag.toLowerCase();
  for (let k = t; k; k = k.includes("/") ? k.slice(0, k.lastIndexOf("/")) : "") {
    const c = set[k];
    if (c) return c;
  }
  return TAG_PALETTE[hash(t) % TAG_PALETTE.length]!;
}
