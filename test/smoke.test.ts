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
    expect(manifest.description).toBe("Editable mind maps from your notes' headings and lists.");
    expect(manifest.description.length).toBeLessThanOrEqual(60);
    expect(/[\u4e00-\u9fff]/.test(manifest.description)).toBe(false);
  });
});
