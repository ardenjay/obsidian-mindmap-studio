/**
 * Node notes (node-notes): a node's separate note is linked from its line with a link whose text is 📝.
 * Pure helpers; the view resolves, creates and opens files with the Obsidian API.
 */
import { displayText } from "./display";

/** Text of a note link (node-notes decision 1) */
export const NOTE_MARK = "📝";

/**
 * The trailing note link on a node line, after at least one space of node text: `[[target|📝]]` or
 * `[📝](target)` / `[📝](<target>)` (node-notes decision 1)
 */
export const NOTE_LINK = /\s+(\[\[[^\]|]+\|📝\]\]|\[📝\]\((?:<[^>]*>|[^)\s]*)\))$/u;

/** The path to resolve for a note link: without a `#heading`, Markdown link targets URL-decoded */
export function noteLinkpath(raw: string): string {
  const wiki = /^\[\[([^\]|]+)\|/.exec(raw);
  let target = wiki ? wiki[1]! : (/^\[📝\]\((.*)\)$/u.exec(raw)?.[1] ?? "");
  if (!wiki) {
    target = target.replace(/^<(.*)>$/, "$1");
    try { target = decodeURIComponent(target); } catch { /* keep as written */ }
  }
  const hash = target.indexOf("#");
  return (hash < 0 ? target : target.slice(0, hash)).trim();
}

/** File name (without `.md`) for a node's new note: its display text without characters files cannot have */
export function noteFileName(text: string): string {
  const name = displayText(text).replace(/[\\/:*?"<>|#^[\]]/g, "").replace(/\s+/g, " ").trim();
  return name || "Untitled";
}

/** `folder/name.md`, or `folder/name N.md` with the first free N when that is taken */
export function uniqueNotePath(folder: string, name: string, exists: (path: string) => boolean): string {
  const dir = folder === "/" || folder === "" ? "" : `${folder.replace(/\/$/, "")}/`;
  let path = `${dir}${name}.md`;
  for (let i = 1; exists(path); i++) path = `${dir}${name} ${i}.md`;
  return path;
}
