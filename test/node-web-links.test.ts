import { describe, expect, it } from "vitest";
import { displayText } from "../src/core/display";
import { findLinks, labelSegments } from "../src/core/links";

const urls = (text: string) => findLinks(text).map(l => l.url ?? `[[${l.linkpath}]]`);

describe("node-web-links 1.1 findLinks", () => {
  it("a Markdown link shows its label", () => {
    expect(findLinks("Docs: [guide](https://example.com/guide)")).toEqual([
      { linkpath: "", subpath: "", alias: null, display: "guide", embed: false, url: "https://example.com/guide" },
    ]);
    expect(findLinks("[**bold** guide](<https://example.com/a b>)")[0]).toMatchObject({ display: "bold guide", url: "https://example.com/a b" });
  });

  it("<https://…> and a bare address show the address", () => {
    expect(findLinks("<https://example.com/x>")[0]).toMatchObject({ display: "https://example.com/x", url: "https://example.com/x" });
    expect(findLinks("see http://example.com/a_b_c now")[0]).toMatchObject({ display: "http://example.com/a_b_c", url: "http://example.com/a_b_c" });
  });

  it("a sentence's punctuation and an unmatched bracket are not part of a bare address", () => {
    expect(urls("See https://example.com/a.")).toEqual(["https://example.com/a"]);
    expect(urls("(at https://example.com/a), or https://x.org/b?")).toEqual(["https://example.com/a", "https://x.org/b"]);
    expect(urls("https://en.wikipedia.org/wiki/Set_(mathematics)")).toEqual(["https://en.wikipedia.org/wiki/Set_(mathematics)"]);
    expect(urls("**https://example.com/b**")).toEqual(["https://example.com/b"]);
  });

  it("in the order of the text, among note links", () => {
    expect(urls("[[Plan]] then https://a.com and [x](https://b.com) [[Done]]")).toEqual(["[[Plan]]", "https://a.com", "https://b.com", "[[Done]]"]);
  });

  it("not in code, formulas or wikilinks, not images, and not other schemes or note links", () => {
    expect(urls("`curl https://example.com`")).toEqual([]);
    expect(urls("$https://x.com$")).toEqual([]);
    expect(urls("[[https://example.com]]")).toEqual(["[[https://example.com]]"]);
    expect(urls("![pic](https://example.com/a.png)")).toEqual([]);
    expect(urls("[x](Note.md) ftp://example.com mailto:a@b.c https:// plain")).toEqual([]);
  });
});

describe("node-web-links 1.1 labelSegments and displayText", () => {
  it("a web link is one link part, its address untouched by markup stripping", () => {
    expect(labelSegments("See https://example.com/a_b_c.")).toEqual([
      { text: "See " }, { text: "https://example.com/a_b_c", link: 0 }, { text: "." },
    ]);
    expect(labelSegments("**Docs** [guide](https://example.com) and [[Plan|plan]]")).toEqual([
      { text: "Docs " }, { text: "guide", link: 0 }, { text: " and " }, { text: "plan", link: 1 },
    ]);
  });

  it.each(["Docs: [guide](https://example.com/guide)", "<https://example.com/x> **b**", "go https://example.com/a."])(
    "joined segments equal displayText: %s", text => {
      expect(labelSegments(text).map(s => s.text).join("")).toBe(displayText(text));
    });
});

describe("node-web-links 2.1 on the map", () => {
  async function open() {
    const { vi } = await import("vitest");
    vi.doMock("obsidian", async () => await import("./obsidian-stub"));
    (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
    const opened: string[] = [];
    (globalThis as { window?: unknown }).window = { open: (u: string) => { opened.push(u); return null; } };
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const leaf = stub.makeLeaf([stub.makeFile("Plan.md")]);
    const created: string[] = [];
    Object.assign(leaf.app, {
      metadataCache: { getFirstLinkpathDest: () => null, getFileCache: () => null },
      vault: { ...leaf.app.vault, create: async (p: string) => { created.push(p); return null; } },
      fileManager: { getNewFileParent: () => ({ isRoot: () => true, path: "" }) },
    });
    const v = new MindmapView(leaf as never) as never as { follow(l: unknown, tab: boolean): Promise<void>; unresolved(l: unknown): boolean };
    return { v, opened, created };
  }

  it("following a web link opens the browser and creates no note", async () => {
    const { v, opened, created } = await open();
    await v.follow(findLinks("see https://example.com/a")[0], false);
    await v.follow(findLinks("[g](https://example.com/b)")[0], true);
    expect([opened, created]).toEqual([["https://example.com/a", "https://example.com/b"], []]);
  });

  it("a web link is never drawn as unresolved; a missing note is", async () => {
    const { v } = await open();
    expect([v.unresolved(findLinks("https://example.com")[0]), v.unresolved(findLinks("[[Missing]]")[0])]).toEqual([false, true]);
  });
});
