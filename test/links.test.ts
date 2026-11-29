import { describe, expect, it } from "vitest";
import { displayText } from "../src/core/display";
import { findLinks, labelSegments, nodeForSubpath, openLinkQuery } from "../src/core/links";
import { parse } from "../src/core/parse";

describe("note-links 1.1 findLinks", () => {
  it("finds a plain link", () => {
    expect(findLinks("see [[Packing list]]")).toEqual([
      { linkpath: "Packing list", subpath: "", alias: null, display: "Packing list", embed: false },
    ]);
  });
  it("finds alias, heading and block subpaths", () => {
    expect(findLinks("[[Trip#Day 2|day two]] and [[Trip#^abc]]")).toEqual([
      { linkpath: "Trip", subpath: "#Day 2", alias: "day two", display: "day two", embed: false },
      { linkpath: "Trip", subpath: "#^abc", alias: null, display: "Trip > ^abc", embed: false },
    ]);
  });
  it("a link to a heading in the same note has an empty linkpath", () => {
    expect(findLinks("[[#Day 2]]")[0]).toMatchObject({ linkpath: "", subpath: "#Day 2" });
  });
  it("embeds are links too", () => {
    expect(findLinks("![[Map.pdf]]")[0]).toMatchObject({ linkpath: "Map.pdf", embed: true });
  });
  it("trims whitespace around target and alias", () => {
    expect(findLinks("[[ Trip | the trip ]]")[0]).toMatchObject({ linkpath: "Trip", alias: "the trip" });
  });
  it("no links, Markdown links and empty brackets are ignored", () => {
    expect(findLinks("plain [x](Note.md) [[]] text")).toEqual([]);
  });
});

describe("note-links 1.1 labelSegments", () => {
  it("splits the display label into plain and link parts", () => {
    expect(labelSegments("see [[Travel plan|plan]] now")).toEqual([
      { text: "see " }, { text: "plan", link: 0 }, { text: " now" },
    ]);
  });
  it("several links keep their order", () => {
    expect(labelSegments("[[A]] or [[B]]")).toEqual([{ text: "A", link: 0 }, { text: " or " }, { text: "B", link: 1 }]);
  });
  it.each([
    "**[[連結|別名]]** and *x*", "[[IGX#Safety]]", "見 [[SMCU]] `code`", "no links here", "__[[A]]__ ==b==",
  ])("joined segments equal displayText: %s", text => {
    expect(labelSegments(text).map(s => s.text).join("")).toBe(displayText(text));
  });
  it("plain text is a single segment", () => {
    expect(labelSegments("**bold** text")).toEqual([{ text: "bold text" }]);
  });
});

describe("note-links 3.3 nodeForSubpath", () => {
  const { root } = parse("# Trip\n## Day 1\n- museum\n## Day 2\n- **beach**\n- [[Day 2]] notes\n", "Trip");
  it("finds a heading by its text", () => {
    expect(nodeForSubpath(root, "#Day 2")?.text).toBe("Day 2");
  });
  it("nested heading path uses the last part", () => {
    expect(nodeForSubpath(root, "#Trip#Day 1")?.text).toBe("Day 1");
  });
  it("prefers headings over list items with the same text, then matches display text", () => {
    expect(nodeForSubpath(root, "#beach")?.text).toBe("**beach**");
  });
  it("no match, empty or block subpaths give null", () => {
    expect(nodeForSubpath(root, "#Day 9")).toBeNull();
    expect(nodeForSubpath(root, "")).toBeNull();
    expect(nodeForSubpath(root, "#^abc")).toBeNull();
  });
});

describe("note-links 4 openLinkQuery", () => {
  it("finds the unfinished link before the caret", () => {
    expect(openLinkQuery("see [[pack", 10)).toEqual({ start: 4, query: "pack" });
    expect(openLinkQuery("[[", 2)).toEqual({ start: 0, query: "" });
  });
  it("only looks before the caret", () => {
    expect(openLinkQuery("[[pa]] x", 4)).toEqual({ start: 0, query: "pa" });
  });
  it("closed links, aliases, headings and plain text are not open queries", () => {
    expect(openLinkQuery("[[done]] ", 9)).toBeNull();
    expect(openLinkQuery("[[a|b", 5)).toBeNull();
    expect(openLinkQuery("[[a#h", 5)).toBeNull();
    expect(openLinkQuery("text", 4)).toBeNull();
  });
});
