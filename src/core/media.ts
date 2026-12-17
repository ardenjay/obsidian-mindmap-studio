/** Files that can be placed on a map (free-media decisions 12 and 13) */
import { IMAGE_EXT, imageBox } from "./images";

export type MediaKind = "image" | "video";
const VIDEO_EXT = /\.(mp4|webm|ogv|mov|mkv)$/i;
const VIDEO_WIDTH = 320;

export function mediaKind(path: string): MediaKind | null {
  return IMAGE_EXT.test(path) ? "image" : VIDEO_EXT.test(path) ? "video" : null;
}

/** Size a new object gets from its file's own size, or without it when the file could not be read */
export function mediaBox(kind: MediaKind, natural: { w: number; h: number } | null): { w: number; h: number } {
  if (kind === "image") return imageBox(natural, null);
  const r = natural && natural.w > 0 && natural.h > 0 ? natural.h / natural.w : 9 / 16;
  return { w: VIDEO_WIDTH, h: Math.round(VIDEO_WIDTH * r) };
}
