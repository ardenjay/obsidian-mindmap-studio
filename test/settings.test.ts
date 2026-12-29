import { describe, expect, it, vi } from "vitest";

// Stub obsidian: Setting records names in creation order; every builder method chains
const names: string[] = [];
vi.mock("obsidian", () => {
  const chain = (): unknown => new Proxy(() => undefined, {
    get: () => (...args: unknown[]) => {
      for (const a of args) if (typeof a === "function") (a as (x: unknown) => void)(chain());
      return chain();
    },
  });
  class Setting {
    constructor(_el: unknown) { return new Proxy(this, {
      get: (_t, k) => k === "setName" ? (n: string) => { names.push(n); return chain(); } : () => chain(),
    }); }
  }
  class PluginSettingTab {
    containerEl = { empty() {} };
    constructor(_app: unknown, _plugin: unknown) {}
  }
  return { Setting, PluginSettingTab, App: class {} };
});

describe("settings-version-last 1.1 Version is the last line", () => {
  it("display() ends with Version, shown once", async () => {
    const { MindmapSettingTab } = await import("../src/settings");
    const host = {
      prefs: { direction: "balanced", openIn: "split", fitOnOpen: true, theme: "business", fontSize: "medium", spacing: "normal", tagColours: true, tagColourMap: {} },
      updateSettings: async () => {}, manifest: { version: "0.3.0" },
    };
    new MindmapSettingTab({} as never, host as never).display();
    expect(names.at(-1)).toBe("Version");
    expect(names.filter(n => n === "Version")).toHaveLength(1);
  });
});
