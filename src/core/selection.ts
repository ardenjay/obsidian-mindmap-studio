/**
 * Text a selected node puts in the page selection (node-selection-text): the node's Markdown as written
 * in the note, its own line plus its whole subtree. The root stands for the whole note.
 */
import type { MindNode } from "./parse";

export function subtreeMarkdown(lines: string[], node: MindNode): string {
  const start = node.kind === "root" ? 0 : node.line;
  const part = lines.slice(start, node.end);
  // Blank lines at the end only separate this subtree from what follows
  while (part.length > 1 && part[part.length - 1]!.trim() === "") part.pop();
  return part.join("").replace(/\r?\n$/, "");
}
