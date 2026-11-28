import { describe, expect, it } from "vitest";
import manifest from "../manifest.json";

describe("名稱與說明（settings 1.1）", () => {
  it("id 為 mindmap-studio、名稱為 Mindmap Studio、桌機版", () => {
    expect(manifest.id).toBe("mindmap-studio");
    expect(manifest.name).toBe("Mindmap Studio");
    expect(manifest.isDesktopOnly).toBe(true);
    expect(["obsidian-enhancing-mindmap", "obsidian-mindmap-nextgen"]).not.toContain(manifest.id);
  });

  it("說明涵蓋現有功能：左右平衡、拖曳、寫回 Markdown", () => {
    for (const word of ["左右", "拖曳", "Markdown"]) expect(manifest.description).toContain(word);
  });
});
