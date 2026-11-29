import { describe, expect, it } from "vitest";
import manifest from "../manifest.json";

describe("名稱與說明（settings 1.1）", () => {
  it("id 為 mindmap-studio、名稱為 Mindmap Studio、桌機版", () => {
    expect(manifest.id).toBe("mindmap-studio");
    expect(manifest.name).toBe("Mindmap Studio");
    expect(manifest.isDesktopOnly).toBe(true);
    expect(["obsidian-enhancing-mindmap", "obsidian-mindmap-nextgen"]).not.toContain(manifest.id);
  });

  it("說明是使用者選定的簡短英文（A 案），不超過 60 字元", () => {
    expect(manifest.description).toBe("Editable mindmaps from your notes' headings and lists.");
    expect(manifest.description.length).toBeLessThanOrEqual(60);
    expect(/[\u4e00-\u9fff]/.test(manifest.description)).toBe(false);
  });
});

import versions from "../versions.json";
import pkg from "../package.json";
import { existsSync, readFileSync } from "node:fs";

describe("publish-prep 2：上架所需檔案", () => {
  it("manifest 有作者與網址；版本在 manifest、package.json、versions.json 一致", () => {
    expect(manifest.author).toBe("Jay Tu");
    expect(manifest.authorUrl).toBe("https://github.com/ardenjay");
    expect(pkg.version).toBe(manifest.version);
    expect((versions as Record<string, string>)[manifest.version]).toBe(manifest.minAppVersion);
  });
  it("README、MIT LICENSE、釋出流程都在", () => {
    expect(readFileSync("README.md", "utf8")).toContain("# Mindmap Studio");
    expect(readFileSync("LICENSE", "utf8")).toMatch(/MIT License[\s\S]*Jay Tu/);
    expect(readFileSync(".github/workflows/release.yml", "utf8")).toContain("gh release create");
    expect(existsSync("versions.json")).toBe(true);
  });
});
