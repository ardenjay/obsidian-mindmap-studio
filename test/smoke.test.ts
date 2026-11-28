import { describe, expect, it } from "vitest";
import manifest from "../manifest.json";

describe("專案骨架", () => {
  it("manifest 是桌機版，id 不與已安裝的心智圖外掛衝突", () => {
    expect(manifest.id).toBe("mindmap-lab");
    expect(manifest.isDesktopOnly).toBe(true);
    expect(["obsidian-enhancing-mindmap", "obsidian-mindmap-nextgen"]).not.toContain(manifest.id);
  });
});
