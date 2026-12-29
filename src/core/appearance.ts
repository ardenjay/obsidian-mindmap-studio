/**
 * 設定（settings change）：型別、預設值，以及由設定算出字級、間距、自動縮放的純函式。
 * 預設值等於加設定之前的行為，升級後外觀不變（另外「開啟時自動縮放」預設開）。
 */
import { cleanTag } from "./tags";

export type Direction = "balanced" | "right";
export type OpenIn = "split" | "tab" | "current";
export type Theme = "business" | "accent" | "colorful";
export type FontSize = "small" | "medium" | "large";
export type Spacing = "compact" | "normal" | "loose";

export interface Settings {
  direction: Direction;
  openIn: OpenIn;
  fitOnOpen: boolean;
  theme: Theme;
  fontSize: FontSize;
  spacing: Spacing;
  /** Colour nodes by their tags (tag-colours) */
  tagColours: boolean;
  /** Colours chosen for tags, by lower-case tag without `#` */
  tagColourMap: Record<string, string>;
}

export const DEFAULT_SETTINGS: Settings = {
  direction: "balanced", openIn: "split", fitOnOpen: true, theme: "business", fontSize: "medium", spacing: "normal",
  tagColours: true, tagColourMap: {},
};

const CHOICES: { [K in Exclude<keyof Settings, "tagColourMap">]: readonly Settings[K][] } = {
  direction: ["balanced", "right"],
  openIn: ["split", "tab", "current"],
  fitOnOpen: [true, false],
  theme: ["business", "accent", "colorful"],
  fontSize: ["small", "medium", "large"],
  spacing: ["compact", "normal", "loose"],
  tagColours: [true, false],
};

/** 讀到的資料與預設合併；不認得的值改回預設（舊版或手改的 data.json 不會讓外掛壞掉） */
export function normalizeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const k of Object.keys(CHOICES) as (keyof typeof CHOICES)[]) {
    if ((CHOICES[k] as readonly unknown[]).includes(r[k])) out[k] = r[k];
  }
  const map: Record<string, string> = {};
  const given = r.tagColourMap;
  if (given && typeof given === "object") {
    for (const [k, v] of Object.entries(given as Record<string, unknown>)) {
      const tag = cleanTag(k);
      if (tag && typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) map[tag.toLowerCase()] = v.toLowerCase();
    }
  }
  out.tagColourMap = map;
  return out as unknown as Settings;
}

export type Tier = "root" | "d1" | "deep";
export interface TierStyle { size: number; weight: number; padX: number; h: number; rx: number }

/** 依層級的字級與留白（字級「中」）。CSS 以 --mm-scale 乘上同一組字級，兩邊才一致 */
const BASE: Record<Tier, TierStyle> = {
  root: { size: 18, weight: 600, padX: 18, h: 42, rx: 6 },
  d1:   { size: 14.5, weight: 600, padX: 12, h: 32, rx: 5 },
  deep: { size: 13.5, weight: 400, padX: 10, h: 28, rx: 5 },
};

export function fontScale(f: FontSize): number {
  return f === "small" ? 0.88 : f === "large" ? 1.15 : 1;
}

export function tiersFor(f: FontSize): Record<Tier, TierStyle> {
  const s = fontScale(f);
  const scale = (t: TierStyle): TierStyle =>
    ({ ...t, size: Math.round(t.size * s * 10) / 10, padX: Math.round(t.padX * s), h: Math.round(t.h * s) });
  return { root: scale(BASE.root), d1: scale(BASE.d1), deep: scale(BASE.deep) };
}

export function gapsFor(sp: Spacing): { hGap: number; vGap: number } {
  const m = sp === "compact" ? 0.75 : sp === "loose" ? 1.35 : 1;
  return { hGap: Math.round(40 * m), vGap: Math.round(10 * m) };
}

/** 讓整張圖放進視窗：不放大（上限 1）、下限 0.3，四周留 pad，置中 */
export function fitTransform(
  b: { minX: number; minY: number; maxX: number; maxY: number }, view: { w: number; h: number }, pad = 24,
): { zoom: number; x: number; y: number } {
  const bw = Math.max(b.maxX - b.minX, 1), bh = Math.max(b.maxY - b.minY, 1);
  const zoom = Math.min(1, Math.max(0.3, Math.min((view.w - pad * 2) / bw, (view.h - pad * 2) / bh)));
  return { zoom, x: view.w / 2 - ((b.minX + b.maxX) / 2) * zoom, y: view.h / 2 - ((b.minY + b.maxY) / 2) * zoom };
}
