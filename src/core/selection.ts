/**
 * Text a selected node puts in the page selection (node-selection-text): the node's Markdown as written
 * in the note, its own line plus its whole subtree. The root stands for the whole note.
 */
import type { MindNode } from "./parse";

/** The note line a node starts on, for showing it in an editor (follow-in-editor); the root is the top */
export function sourceLine(node: MindNode): number {
  return node.kind === "root" ? 0 : node.line;
}

/** First and last line (0-based, both included) of a node's section, without blank lines that only separate it */
export function sectionRange(lines: string[], node: MindNode): { from: number; to: number } {
  const from = sourceLine(node);
  let to = Math.max(from, node.end - 1);
  while (to > from && lines[to]?.trim() === "") to--;
  return { from, to };
}

export function subtreeMarkdown(lines: string[], node: MindNode): string {
  const start = node.kind === "root" ? 0 : node.line;
  const part = lines.slice(start, node.end);
  // Blank lines at the end only separate this subtree from what follows
  while (part.length > 1 && part[part.length - 1]!.trim() === "") part.pop();
  return part.join("").replace(/\r?\n$/, "");
}
