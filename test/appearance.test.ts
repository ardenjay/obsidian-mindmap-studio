import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, fitTransform, gapsFor, normalizeSettings, tiersFor } from "../src/core/appearance";

describe("settings 2.1 設定的純函式", () => {
  it("預設值＝目前的行為（另外自動縮放開）", () => {
    expect(DEFAULT_SETTINGS).toEqual({ direction: "balanced", openIn: "split", fitOnOpen: true, theme: "business", fontSize: "medium", spacing: "normal",
      tagColours: true, tagColourMap: {} });
  });

  it("讀到的設定與預設合併，不合法的值改回預設", () => {
    expect(normalizeSettings({ theme: "colorful", fontSize: "huge", extra: 1 })).toEqual({ ...DEFAULT_SETTINGS, theme: "colorful" });
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("字級：中＝現值，大小依倍率縮放字級、留白與高度", () => {
    expect(tiersFor("medium").d1).toEqual({ size: 14.5, weight: 600, padX: 12, h: 32, rx: 5 });
    expect(tiersFor("large").d1.size).toBeGreaterThan(14.5);
    expect(tiersFor("small").root.h).toBeLessThan(42);
    expect(tiersFor("large").deep.weight).toBe(400);
  });

  it("間距：標準＝40／10，緊湊較小、寬鬆較大", () => {
    expect(gapsFor("normal")).toEqual({ hGap: 40, vGap: 10 });
    expect(gapsFor("compact").hGap).toBeLessThan(40);
    expect(gapsFor("loose").vGap).toBeGreaterThan(10);
  });

  it("fitTransform：圖比視窗小不放大，置中", () => {
    const t = fitTransform({ minX: -50, minY: -20, maxX: 50, maxY: 20 }, { w: 800, h: 600 });
    expect(t.zoom).toBe(1);
    expect([t.x, t.y]).toEqual([400, 300]);
  });

  it("fitTransform：圖比視窗大就縮小到放得下（留邊），下限 0.3", () => {
    const t = fitTransform({ minX: 0, minY: 0, maxX: 1552, maxY: 200 }, { w: 800, h: 600 });
    expect(t.zoom).toBeCloseTo((800 - 48) / 1552);
    expect(fitTransform({ minX: 0, minY: 0, maxX: 100000, maxY: 10 }, { w: 800, h: 600 }).zoom).toBe(0.3);
  });
});
