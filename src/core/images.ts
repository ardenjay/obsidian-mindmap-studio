/**
 * Node images (node-images): an image embed at the start (image above the text) or end (below) of a node line.
 * Pure helpers; the view loads images, measures them and saves pasted files with the Obsidian API.
 */

export type ImagePlace = "above" | "below";

export interface NodeImage {
  /** The embed as written, e.g. `![[corner.png|200]]` */
  raw: string;
  /** Path to resolve (wiki target, or the Markdown URL decoded) */
  linkpath: string;
  /** Width from `|200` / `|200x100`; null when not given */
  width: number | null;
  place: ImagePlace;
}

export const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;

/** One image embed: `![[…]]` or `![alt](url)` / `![alt](<url>)` with an optional title (decision 1) */
const EMBED = String.raw`(?:!\[\[[^\]]+\]\]|!\[[^\]]*\]\((?:<[^>]*>|[^)\s]+)(?:\s+"[^"]*")?\s*\))`;
/** Embed at the start of the node text, followed by spaces or the end */
export const LEADING_IMAGE = new RegExp(`^(${EMBED})(?:\\s+|$)`);
/** Embed at the end of the node text, after at least one space */
export const TRAILING_IMAGE = new RegExp(`\\s+(${EMBED})$`);

const WIDTH = /^(\d+)(?:x\d+)?$/;

/** The image an embed points at, or null when it is not an image embed */
export function parseImage(raw: string): { linkpath: string; width: number | null } | null {
  const wiki = /^!\[\[([^\]|]+)(?:\|([^\]]*))?\]\]$/.exec(raw);
  if (wiki) {
    const linkpath = wiki[1]!.split("#")[0]!.trim();
    if (!IMAGE_EXT.test(linkpath)) return null;
    const w = WIDTH.exec((wiki[2] ?? "").trim());
    return { linkpath, width: w ? Number(w[1]) : null };
  }
  const mdl = /^!\[([^\]]*)\]\((?:<([^>]*)>|([^)\s]+))(?:\s+"[^"]*")?\s*\)$/.exec(raw);
  if (!mdl) return null;
  let url = (mdl[2] ?? mdl[3] ?? "").trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return null;               // only files in the vault
  try { url = decodeURIComponent(url); } catch { /* keep as written */ }
  if (!IMAGE_EXT.test(url)) return null;
  const alt = mdl[1]!;
  const w = /(?:^|\|)(\d+)(?:x\d+)?$/.exec(alt);
  return { linkpath: url, width: w ? Number(w[1]) : null };
}

/** The same embed with another width (null: none, i.e. original size) */
export function withWidth(raw: string, width: number | null): string {
  const wiki = /^!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/.exec(raw);
  if (wiki) return `![[${wiki[1]}${width === null ? "" : `|${width}`}]]`;
  const mdl = /^!\[([^\]]*)\](\(.*\))$/.exec(raw);
  if (!mdl) return raw;
  const alt = mdl[1]!.replace(/(?:^|\|)\d+(?:x\d+)?$/, "");
  const next = width === null ? alt : alt ? `${alt}|${width}` : `${width}`;
  return `![${next}]${mdl[2]}`;
}

/** Embed for a file in the vault, by its link text */
export function imageEmbed(linktext: string): string {
  return `![[${linktext}]]`;
}

/** Default width cap and the placeholder used while loading or when the file is missing (decision 3) */
export const IMAGE_MAX = 240;
const PLACEHOLDER = { w: 160, h: 100 };

/** Drawn size of a node image: given width, else the natural width capped at 240; aspect ratio kept */
export function imageBox(natural: { w: number; h: number } | null, width: number | null): { w: number; h: number } {
  const n = natural && natural.w > 0 && natural.h > 0 ? natural : PLACEHOLDER;
  const w = width ?? Math.min(n.w, IMAGE_MAX);
  return { w, h: Math.round((w * n.h) / n.w) };
}

/**
 * Node box with an image and (optionally) a text row, stacked in `place` order.
 * `text` is the text-only box (its height includes the text row's padding); `pad` is the box's side padding.
 */
export function stackNode(text: { w: number; h: number }, img: { w: number; h: number }, place: ImagePlace,
                          hasText: boolean, pad: number): { w: number; h: number; imageY: number; textCY: number | null } {
  const w = Math.max(hasText ? text.w : 0, img.w + pad * 2);
  if (!hasText) return { w, h: img.h + pad * 2, imageY: pad, textCY: null };
  if (place === "above") return { w, h: pad + img.h + text.h, imageY: pad, textCY: pad + img.h + text.h / 2 };
  return { w, h: text.h + img.h + pad, imageY: text.h, textCY: text.h / 2 };
}

/** Obsidian's name for a pasted image: `Pasted image YYYYMMDDHHmmss.<ext>`, local time (decision 4) */
export function pastedImageName(d: Date, ext: string): string {
  const p = (x: number) => String(x).padStart(2, "0");
  return `Pasted image ${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${ext}`;
}
