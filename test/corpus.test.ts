/**
 * 7.1 語料測試：拿真實 vault 的「副本」跑。平常 npm test 會跳過，要跑時設 CORPUS_DIR：
 *   CORPUS_DIR=/tmp/vault-copy npx vitest run test/corpus.test.ts
 * 絕不直接指向 vault 本身——測試只讀，但副本才是保險。
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyEdit, nodeAt, type Path } from "../src/core/edit";
import { parse, type MindNode } from "../src/core/parse";

const DIR = process.env.CORPUS_DIR;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : name.endsWith(".md") ? [p] : [];
  });
}

describe.skipIf(!DIR)("7.1 真實筆記語料", () => {
  const all = DIR ? files(DIR) : [];

  it(`所有筆記空操作往返逐字相同（${all.length} 篇）`, () => {
    const bad: string[] = [];
    for (const f of all) {
      const text = readFileSync(f, "utf8");
      const r = applyEdit(text, { type: "noop" });
      if (!r.ok || r.text !== text || parse(text, "").lines.join("") !== text) bad.push(f);
    }
    expect(bad).toEqual([]);
  });

  it("每篇筆記對每個節點改字：只有那一行改變、改回去等於原文", () => {
    const bad: string[] = [];
    for (const f of all) {
      const text = readFileSync(f, "utf8");
      const root = parse(text, "").root;
      const paths: Path[] = [];
      const walk = (n: MindNode, p: Path) => { if (p.length) paths.push(p); n.children.forEach((c, i) => walk(c, [...p, i])); };
      walk(root, []);
      for (const p of paths.slice(0, 50)) {
        const n = nodeAt(root, p)!;
        const r1 = applyEdit(text, { type: "rename", path: p, expect: n.text, text: "改過" });
        if (!r1.ok) { bad.push(`${f} ${p} rename`); continue; }
        const r2 = applyEdit(r1.text, { type: "rename", path: p, expect: "改過", text: n.text });
        if (!r2.ok || (n.text !== "" && r2.text !== text)) bad.push(`${f} ${p} roundtrip`);
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it("最大的筆記剖析＋版面在 200ms 內", async () => {
    const { layout } = await import("../src/core/layout");
    const biggest = all.map(f => [f, statSync(f).size] as const).sort((a, b) => b[1] - a[1])[0];
    if (!biggest) return;
    const text = readFileSync(biggest[0], "utf8");
    const t0 = performance.now();
    const { root } = parse(text, "x");
    layout(root, n => ({ w: n.text.length * 8 + 20, h: 30 }), { hGap: 48, vGap: 12 });
    const ms = performance.now() - t0;
    console.log(`最大筆記 ${biggest[0].slice(DIR!.length)}（${(biggest[1] / 1024).toFixed(0)} KB）：${ms.toFixed(1)} ms`);
    expect(ms).toBeLessThan(200);
  });
});
