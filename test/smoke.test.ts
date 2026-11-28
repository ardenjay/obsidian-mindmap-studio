import { describe, expect, it } from "vitest";
import manifest from "../manifest.json";

describe("名稱與說明（settings 1.1）", () => {
  it("id 為 mindmap-studio、名稱為 Mindmap Studio、桌機版", () => {
    expect(manifest.id).toBe("mindmap-studio");
    expect(manifest.name).toBe("Mindmap Studio");
    expect(manifest.isDesktopOnly).toBe(true);
    expect(["obsidian-enhancing-mindmap", "obsidian-mindmap-nextgen"]).not.toContain(manifest.id);
  });

  it("說明是簡短英文：提到心智圖、拖曳、寫回 Markdown，不超過 120 字元", () => {
    for (const word of ["mind map", "drag", "Markdown"]) expect(manifest.description).toContain(word);
    expect(manifest.description.length).toBeLessThanOrEqual(120);
    expect(/[\u4e00-\u9fff]/.test(manifest.description)).toBe(false);
  });
});
