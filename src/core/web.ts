/** Web pages and YouTube videos on a map file (web-on-map): which text is an address, and how it is shown. Pure. */

export const isWeb = (link: string): boolean => /^https?:\/\//i.test(link);

/** The address when the text is a single http(s) address and nothing else (decision 6); otherwise null */
export function webAddress(text: string): string | null {
  const t = text.trim();
  if (!isWeb(t) || /\s/.test(t)) return null;
  try { if (!new URL(t).hostname) return null; } catch { return null; }
  // These would end the link or the comment it is written in
  return t.replace(/%%/g, "%25%25").replace(/</g, "%3C").replace(/>/g, "%3E");
}

/** Typed into the dialog, where the scheme may be left out */
export function typedAddress(text: string): string | null {
  const t = text.trim();
  return webAddress(t) ?? (/^[^\s/:]+\.[^\s/:]+(:\d+)?([/?#]|$)/.test(t) ? webAddress(`https://${t}`) : null);
}

/** The address as people read it, for the card behind a page and the link's text */
export function cardText(address: string): string {
  const short = address.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  try { return decodeURI(short); } catch { return short; }
}

/** The link as written in the block; `[` and `]` would end its text */
export function webLink(address: string): string {
  const text = cardText(address).replace(/[[\]]/g, "").replace(/%%/g, "%").slice(0, 80);
  return `[${text}](<${address}>)`;
}

const YOUTUBE = /^(?:(?:www|m|music)\.)?(?:youtube\.com|youtube-nocookie\.com)$/i;

/** "90", "90s" or "1h2m3s" in seconds */
function seconds(t: string | null): number {
  if (!t) return 0;
  if (/^\d+$/.test(t)) return Number(t);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

/** What to load: the embedded player for a YouTube video (decision 3), any other page as it is */
export function webSrc(address: string): { src: string; player: boolean } {
  const page = { src: address, player: false };
  let u: URL;
  try { u = new URL(address); } catch { return page; }
  const id = u.hostname.toLowerCase() === "youtu.be" ? u.pathname.slice(1)
    : !YOUTUBE.test(u.hostname) ? null
    : u.pathname === "/watch" ? u.searchParams.get("v")
    : /^\/(?:shorts|live|embed)\/([^/]+)\/?$/.exec(u.pathname)?.[1] ?? null;
  if (!id || !/^[\w-]{11}$/.test(id)) return page;
  const start = seconds(u.searchParams.get("t") ?? u.searchParams.get("start"));
  return { src: `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&rel=0${start ? `&start=${start}` : ""}`, player: true };
}

/** First size (decision 7) */
export const webBox = (address: string) => (webSrc(address).player ? { w: 320, h: 180 } : { w: 480, h: 360 });
/** A page cannot be made smaller than this */
export const WEB_MIN = { w: 120, h: 80 };
