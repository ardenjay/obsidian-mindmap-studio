/**
 * Standalone map files (standalone-map-files): a Markdown file that belongs to a map, marked in its
 * frontmatter. Pure functions, no Obsidian API.
 */
import { findFootnotes, footnoteDefs } from "./footnotes";
import { content, indentWidth, parse, type MindNode } from "./parse";
import { readKeys, readSides, setKey, setSides } from "./sides";

const KEY = "mindmap-studio", VALUE = "map";

export function isMapFrontmatter(fm: Record<string, unknown> | null | undefined): boolean {
  return fm?.[KEY] === VALUE;
}

/** The same from the text, which is newer than Obsidian's cache right after an edit */
export function isMapText(text: string): boolean {
  return readKeys(text, KEY)[0] === VALUE;
}

/** Turn a note into a map file in place: only the marker is added (free-media decision 1) */
export function markAsMap(text: string): string {
  return isMapText(text) ? text : setKey(text, KEY, VALUE);
}

/** A map with only its root */
export const EMPTY_MAP = `---\n${KEY}: ${VALUE}\n---\n`;

/** Take `by` columns of indentation off a line */
function dedent(line: string, indent: string): string {
  if (line.startsWith(indent)) return line.slice(indent.length);
  const ws = /^[ \t]*/.exec(line)![0];
  return " ".repeat(Math.max(0, indentWidth(ws) - indentWidth(indent))) + line.slice(ws.length);
}

/**
 * A map file's text with the note's nodes (decision 5): node lines as written, in the same tree, the
 * footnotes they use and the pinned sides. `source` is the link path from the map file to the note.
 */
export function mapFromNote(text: string, source: string): string {
  const { root, lines } = parse(text, "");
  const out: string[] = [];
  // `indent`: what the node's top-level list item had; without the text before it, it must start at column 0
  const copy = (n: MindNode, indent: string) => {
    if (n.skipped) return;
    if (n.kind === "heading" && out.length) out.push("");
    out.push(dedent(content(lines[n.line]!), indent));
    for (const c of n.children) copy(c, n.kind === "list" ? indent : c.indent);
  };
  for (const c of root.children) copy(c, c.indent);

  const defs = footnoteDefs(text);
  const used = new Set(out.flatMap(l => findFootnotes(l).map(f => f.label)).filter(l => defs.has(l)));
  if (used.size) out.push("", ...[...used].map(l => `[^${l}]: ${defs.get(l)!}`));

  // Links to headings keep working inside the copy; a block that was not copied is still in the note (decision 6)
  const blocks = new Set(out.flatMap(l => /\s\^([A-Za-z0-9-]+)\s*$/.exec(l)?.[1] ?? []));
  const body = out.map(l => l.replace(/\[\[#\^([A-Za-z0-9-]+)/g, (m, id: string) => blocks.has(id) ? m : `[[${source}#^${id}`));

  const front = ["---", `${KEY}: ${VALUE}`, `mindmap-source: ${JSON.stringify(`[[${source}]]`)}`, "---"];
  return setSides([...front, ...body].join("\n") + "\n", readSides(text));
}
