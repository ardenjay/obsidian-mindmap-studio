/**
 * Wikilinks (note-links) and web addresses (node-web-links) inside node text. Pure functions, no Obsidian API:
 * the view resolves linkpaths with metadataCache and draws the segments.
 */
import { displayText } from "./display";
import { findFootnotes } from "./footnotes";
import { findMath } from "./math";
import type { MindNode } from "./parse";

export interface Link {
  /** Note path as written ("" for a link to a heading in the same note) */
  linkpath: string;
  /** "#Heading", "#A#B" or "#^block"; "" when there is none */
  subpath: string;
  alias: string | null;
  /** What the node shows for this link */
  display: string;
  embed: boolean;
  /** A web address (node-web-links); such a link has no linkpath */
  url?: string;
}

/** A label part: plain text, link number `link`, a formula `math` (its raw `$…$` in text), or a footnote reference (its label in text) */
export interface Segment { text: string; link?: number; math?: string; footnote?: string }

interface Match { raw: string; index: number; link: Link }

/** Private-use placeholders for links, formulas and footnote references while displayText strips markup */
const LINK_MARK = 0xe000, MATH_MARK = 0xe800, FOOTNOTE_MARK = 0xec00;

const WIKILINK = /(!?)\[\[([^\]]+)\]\]/g;

function scan(text: string): Match[] {
  const notes = noteLinks(text);
  return [...notes, ...webLinks(text, notes)].sort((a, b) => a.index - b.index);
}

const MD_LINK = /(!?)\[([^\]]+)\]\((<[^>]*>|[^)\s]+)(?:\s+"[^"]*")?\)/g;
const AUTOLINK = /<(https?:\/\/[^\s>]+)>/g;
const BARE = /https?:\/\/[^\s<>]+/g;
const CODE = /(`+)[\s\S]*?\1/g;
const isWeb = (u: string) => /^https?:\/\/[^\s/]/.test(u);

/** A bare address without the sentence round it: trailing punctuation and an unmatched ")" (node-web-links decision 2) */
function trimBare(u: string): string {
  for (;;) {
    const last = u[u.length - 1]!;
    if (".,;:!?*_~'\"".includes(last)) u = u.slice(0, -1);
    else if (last === ")" && u.split("(").length < u.split(")").length) u = u.slice(0, -1);
    else return u;
  }
}

/** Markdown links, `<…>` and bare addresses to web pages, outside wikilinks, code and formulas (node-web-links decision 2) */
function webLinks(text: string, notes: Match[]): Match[] {
  const taken: [number, number][] = [
    ...notes.map(m => [m.index, m.index + m.raw.length] as [number, number]),
    ...[...text.matchAll(CODE)].map(m => [m.index!, m.index! + m[0].length] as [number, number]),
    ...findMath(text).map(m => [m.index, m.index + m.raw.length] as [number, number]),
  ];
  const free = (i: number, raw: string) => !taken.some(([a, b]) => i < b && i + raw.length > a);
  const out: Match[] = [];
  const add = (raw: string, index: number, url: string, display: string) =>
    out.push({ raw, index, link: { linkpath: "", subpath: "", alias: null, display, embed: false, url } });
  for (const m of text.matchAll(MD_LINK)) {
    if (!free(m.index!, m[0])) continue;
    taken.push([m.index!, m.index! + m[0].length]);
    const url = m[3]!.replace(/^<|>$/g, "");
    if (!m[1] && isWeb(url)) add(m[0], m.index!, url, displayText(m[2]!));
  }
  for (const m of text.matchAll(AUTOLINK)) {
    if (!free(m.index!, m[0])) continue;
    taken.push([m.index!, m.index! + m[0].length]);
    add(m[0], m.index!, m[1]!, m[1]!);
  }
  for (const m of text.matchAll(BARE)) {
    const url = trimBare(m[0]);
    if (isWeb(url) && free(m.index!, url)) add(url, m.index!, url, url);
  }
  return out;
}

function noteLinks(text: string): Match[] {
  const out: Match[] = [];
  for (const m of text.matchAll(WIKILINK)) {
    const inner = m[2]!;
    const bar = inner.indexOf("|");
    const target = (bar < 0 ? inner : inner.slice(0, bar)).trim();
    const alias = bar < 0 ? null : inner.slice(bar + 1).trim() || null;
    const hash = target.indexOf("#");
    const linkpath = (hash < 0 ? target : target.slice(0, hash)).trim();
    const subpath = hash < 0 ? "" : target.slice(hash).trim();
    if (!linkpath && subpath.replace(/#/g, "") === "") continue;
    out.push({
      raw: m[0], index: m.index!,
      link: { linkpath, subpath, alias, display: alias ?? target.replace(/#/g, " > ").trim(), embed: m[1] === "!" },
    });
  }
  return out;
}

export function findLinks(text: string): Link[] {
  return scan(text).map(m => m.link);
}

/**
 * The node's display label split into plain, link, math and footnote parts. Joined, the parts equal
 * displayText(text), except that formulas keep their raw text and footnote references show their label:
 * each link, and each formula or reference outside a link or formula, is swapped for a private-use placeholder, the whole text goes through displayText (so markup
 * around them is still stripped), then split on the placeholders.
 */
export function labelSegments(text: string): Segment[] {
  const links = scan(text);
  const inLink = (i: number) => links.some(l => i >= l.index && i < l.index + l.raw.length);
  const maths = findMath(text).filter(m => !inLink(m.index) && !inLink(m.index + m.raw.length - 1));
  const inMath = (i: number) => maths.some(m => i >= m.index && i < m.index + m.raw.length);
  const notes = findFootnotes(text).filter(f => !inLink(f.index) && !inMath(f.index));
  const marks = [
    ...links.map((m, i) => ({ index: m.index, raw: m.raw, mark: LINK_MARK + i })),
    ...maths.map((m, i) => ({ index: m.index, raw: m.raw, mark: MATH_MARK + i })),
    ...notes.map((f, i) => ({ index: f.index, raw: f.raw, mark: FOOTNOTE_MARK + i })),
  ].sort((a, b) => a.index - b.index);
  let marked = "", last = 0;
  for (const m of marks) {
    marked += text.slice(last, m.index) + String.fromCharCode(m.mark);
    last = m.index + m.raw.length;
  }
  marked += text.slice(last);
  const shown = displayText(marked);
  const out: Segment[] = [];
  let plain = "";
  const flush = () => { if (plain) out.push({ text: plain }); plain = ""; };
  for (const ch of shown) {
    const code = ch.charCodeAt(0);
    if (code >= LINK_MARK && code - LINK_MARK < links.length) {
      flush();
      const l = links[code - LINK_MARK]!;
      out.push({ text: l.link.url ? l.link.display : displayText(l.raw), link: code - LINK_MARK });
    } else if (code >= MATH_MARK && code - MATH_MARK < maths.length) {
      flush();
      const m = maths[code - MATH_MARK]!;
      out.push({ text: m.raw, math: m.src });
    } else if (code >= FOOTNOTE_MARK && code - FOOTNOTE_MARK < notes.length) {
      flush();
      const label = notes[code - FOOTNOTE_MARK]!.label;
      out.push({ text: label, footnote: label });
    } else plain += ch;
  }
  if (plain || !out.length) out.push({ text: plain });
  return out;
}

/** The node a "#Heading" subpath points at: headings first, then any node; by raw text, then display text */
export function nodeForSubpath(root: MindNode, subpath: string): MindNode | null {
  if (!subpath || subpath.startsWith("#^")) return null;
  const want = subpath.split("#").map(s => s.trim()).filter(Boolean).pop();
  if (!want) return null;
  const all: MindNode[] = [];
  const walk = (n: MindNode) => { if (n.kind !== "root") all.push(n); n.children.forEach(walk); };
  walk(root);
  const tests = [
    (n: MindNode) => n.kind === "heading" && n.text.trim() === want,
    (n: MindNode) => n.kind === "heading" && displayText(n.text).trim() === want,
    (n: MindNode) => n.text.trim() === want,
    (n: MindNode) => displayText(n.text).trim() === want,
  ];
  for (const t of tests) { const hit = all.find(t); if (hit) return hit; }
  return null;
}

/** The unfinished `[[query` right before the caret (for the editor's autocomplete), or null */
export function openLinkQuery(value: string, caret: number): { start: number; query: string } | null {
  const m = /\[\[([^[\]|#]*)$/.exec(value.slice(0, caret));
  return m ? { start: m.index, query: m[1]! } : null;
}
