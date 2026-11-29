/**
 * Wikilinks inside node text (note-links). Pure functions, no Obsidian API:
 * the view resolves linkpaths with metadataCache and draws the segments.
 */
import { displayText } from "./display";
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
}

export interface Segment { text: string; link?: number }

interface Match { raw: string; index: number; link: Link }

const WIKILINK = /(!?)\[\[([^\]]+)\]\]/g;

function scan(text: string): Match[] {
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
 * The node's display label split into plain and link parts. Joined, the parts equal
 * displayText(text): each link is swapped for a private-use placeholder, the whole text goes
 * through displayText (so markup around a link is still stripped), then split on the placeholders.
 */
export function labelSegments(text: string): Segment[] {
  const matches = scan(text);
  let marked = "", last = 0;
  matches.forEach((m, i) => {
    marked += text.slice(last, m.index) + String.fromCharCode(0xe000 + i);
    last = m.index + m.raw.length;
  });
  marked += text.slice(last);
  const shown = displayText(marked);
  const out: Segment[] = [];
  let plain = "";
  for (const ch of shown) {
    const code = ch.charCodeAt(0) - 0xe000;
    if (code >= 0 && code < matches.length) {
      if (plain) out.push({ text: plain });
      plain = "";
      out.push({ text: displayText(matches[code]!.raw), link: code });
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
