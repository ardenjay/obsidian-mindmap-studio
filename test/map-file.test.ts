import { describe, expect, it } from "vitest";
import { applyEdit } from "../src/core/edit";
import { EMPTY_MAP, isMapFrontmatter, isMapText, mapFromNote, markAsMap } from "../src/core/map-file";
import { parse, type MindNode } from "../src/core/parse";

const md = (...lines: string[]) => lines.join("\n") + "\n";
const body = (s: string) => s.replace(/^---\n[\s\S]*?\n---\n/, "");
const tree = (n: MindNode): unknown => [n.text, n.children.map(tree)];
const shape = (s: string) => tree(parse(s, "x").root);

describe("standalone-map-files 1 map file content", () => {
  it("only `mindmap-studio: map` marks a map file", () => {
    expect(isMapFrontmatter({ "mindmap-studio": "map" })).toBe(true);
    expect(isMapFrontmatter({ "mindmap-studio": "note" })).toBe(false);
    expect(isMapFrontmatter({})).toBe(false);
    expect(isMapFrontmatter(null)).toBe(false);
    expect(isMapFrontmatter(undefined)).toBe(false);
  });

  it("copies headings and lists, not paragraphs, code or tables", () => {
    const note = md("---", "tags: x", "---", "intro", "# A", "text", "- a1", "  - [ ] a2", "```", "- code", "```", "| t |", "## B", "1. one");
    const out = mapFromNote(note, "VIO");
    expect(out).toBe(md("---", "mindmap-studio: map", 'mindmap-source: "[[VIO]]"', "---", "# A", "- a1", "  - [ ] a2", "", "## B", "1. one"));
    expect(shape(out)).toEqual(shape(note));
  });

  it("keeps trailing map data, hidden nodes and pinned sides", () => {
    const line = "- ![[c.png|200]] a [[n|📝]] %%edge: why%% %%callout dx=1 dy=2: hm%%";
    const out = mapFromNote(md("---", "mindmap-left: [\"b\"]", "---", line, "- b %%mindmap: hide%%"), "VIO");
    expect(body(out)).toBe(md(line, "- b %%mindmap: hide%%"));
    expect(out).toContain('mindmap-left: ["b"]\n');
  });

  it("leaves out code-line notes with their subtree", () => {
    expect(body(mapFromNote(md("- a", "- Line 4: x", "  - y", "- b"), "VIO"))).toBe(md("- a", "- b"));
  });

  it("keeps the tree when the paragraph between two lists is gone", () => {
    const note = md("- a", "", "para", "  - b", "    - c", "para", "\t- d", "\t\t- e");
    const out = mapFromNote(note, "VIO");
    expect(body(out)).toBe(md("- a", "- b", "  - c", "- d", "\t- e"));
    expect(shape(out)).toEqual(shape(note));
  });

  it("copies only the footnote definitions the nodes use", () => {
    const out = mapFromNote(md("- a[^1]", "", "para[^2]", "", "[^1]: one", "  more", "[^2]: two"), "VIO");
    expect(body(out)).toBe(md("- a[^1]", "", "[^1]: one more"));
  });

  it("keeps heading links; points links to blocks that are not copied at the source", () => {
    const out = mapFromNote(md("- [[#R]] [[#^para|p]] ![[#^item]]", "- x ^item", "", "text ^para", "# R"), "sub/VIO");
    expect(body(out)).toBe(md("- [[#R]] [[sub/VIO#^para|p]] ![[#^item]]", "- x ^item", "", "# R"));
  });

  it("CRLF notes become a consistent file", () => {
    expect(body(mapFromNote("# A\r\n- b\r\n", "VIO"))).toBe("# A\n- b\n");
  });

  it("a note without nodes, and an empty map, have only a root, and nodes can be added", () => {
    for (const s of [mapFromNote("just text\n", "VIO"), EMPTY_MAP]) {
      expect(parse(s, "x").root.children).toEqual([]);
      const r = applyEdit(s, { type: "addChild", path: [], expect: "", text: "n" } as never);
      expect(r.ok).toBe(true);
      if (r.ok) { expect(shape(r.text)).toEqual(["x", [["n", []]]]); expect(r.text).toContain("mindmap-studio: map\n"); }
    }
  });
});

describe("free-media 6 turn a note into a map file", () => {
  it.each([
    ["no frontmatter", "# A\n- b\n", "---\nmindmap-studio: map\n---\n# A\n- b\n"],
    ["an empty note", "", "---\nmindmap-studio: map\n---\n"],
    ["CRLF", "# A\r\n", "---\r\nmindmap-studio: map\r\n---\r\n# A\r\n"],
    ["other properties, formatting kept", "---\ntags:   [a,b]  # mine\nup: '[[X]]'\n---\n- b\n", "---\ntags:   [a,b]  # mine\nup: '[[X]]'\nmindmap-studio: map\n---\n- b\n"],
    ["empty frontmatter", "---\n---\n- b\n", "---\nmindmap-studio: map\n---\n- b\n"],
    ["another value", "---\nmindmap-studio: note\nx: 1\n---\n- b\n", "---\nmindmap-studio: map\nx: 1\n---\n- b\n"],
    ["a rule at the top, not frontmatter", "---\n# A\n", "---\nmindmap-studio: map\n---\n---\n# A\n"],
  ])("%s", (_name, from, to) => {
    expect(markAsMap(from)).toBe(to);
    expect(isMapText(to)).toBe(true);
    expect(markAsMap(to)).toBe(to);
  });
});
