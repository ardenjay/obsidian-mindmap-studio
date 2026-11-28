/**
 * 上架準則的原始碼檢查（publish-prep）：不直接寫 inline style、不用 innerHTML。
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p) : p.endsWith(".ts") ? [p] : [];
});

describe("publish-prep 1.1 原始碼符合外掛準則", () => {
  const src = files("src").map(f => [f, readFileSync(f, "utf8")] as const);
  it("沒有直接指定 inline style（改用 CSS class 或 setCssProps）", () => {
    expect(src.filter(([, t]) => /\.style(\.|\s*=|\[)/.test(t)).map(([f]) => f)).toEqual([]);
  });
  it("沒有 innerHTML／outerHTML／insertAdjacentHTML", () => {
    expect(src.filter(([, t]) => /innerHTML|outerHTML|insertAdjacentHTML/.test(t)).map(([f]) => f)).toEqual([]);
  });
});
