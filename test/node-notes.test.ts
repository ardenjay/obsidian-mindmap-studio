import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { applyEdit } from "../src/core/edit";
import { noteFileName, noteLinkpath, uniqueNotePath } from "../src/core/notes";
import { parse } from "../src/core/parse";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

// The view measures text with a canvas created at construction; node has no DOM
beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

const md = (...lines: string[]) => lines.join("\n") + "\n";
const first = (text: string) => parse(text, "N").root.children[0]!;

describe("node-notes 1.1 the note link", () => {
  it("a trailing 📝 wikilink is the note and leaves the text", () => {
    const n = first(md("## 視覺量測怎麼變成殘差 [[視覺量測怎麼變成殘差|📝]]"));
    expect([n.text, n.note]).toEqual(["視覺量測怎麼變成殘差", "[[視覺量測怎麼變成殘差|📝]]"]);
  });

  it("with a heading, or as a Markdown link", () => {
    expect(first(md("- a [[x#h|📝]]")).note).toBe("[[x#h|📝]]");
    expect(first(md("- a [📝](x.md)")).note).toBe("[📝](x.md)");
    expect(first(md("- a [📝](<Notes/a b.md>)")).note).toBe("[📝](<Notes/a b.md>)");
    expect(first(md("- a [📝](Notes/a%20b.md)")).text).toBe("a");
  });

  it("in any order with edge, callout and hide comments", () => {
    for (const line of [
      "- a [[x|📝]] %%edge: why%% %%callout: c%% %%mindmap: hide%%",
      "- a %%edge: why%% [[x|📝]] %%mindmap: hide%% %%callout: c%%",
    ]) {
      const n = first(md(line));
      expect([n.text, n.note, n.edge, n.callout, n.hidden]).toEqual(["a", "[[x|📝]]", "why", { text: "c" }, true]);
    }
  });

  it("other links stay in the text", () => {
    expect([first(md("- see [[Other]]")).text, first(md("- see [[Other]]")).note]).toEqual(["see [[Other]]", null]);
    expect(first(md("- see [[Other|more]]")).note).toBeNull();
    expect(first(md("- a [[x|📝]] b")).note).toBeNull();
  });

  it("a line that is only the link keeps it as text", () => {
    const n = first(md("- [[x|📝]]"));
    expect([n.text, n.note]).toEqual(["[[x|📝]]", null]);
  });
});

describe("node-notes 2.1 setNote", () => {
  const set = (text: string, path: number[], expect: string, note: string | null) =>
    applyEdit(text, { type: "setNote", path, expect, note } as never);
  const textOf = (r: ReturnType<typeof applyEdit>) => (r.ok ? r.text : r.reason);

  it("adds the link right after the text, before comments and trailing spaces", () => {
    expect(textOf(set(md("## 視覺  "), [0], "視覺", "[[視覺|📝]]"))).toBe(md("## 視覺 [[視覺|📝]]  "));
    expect(textOf(set(md("- a %%edge: e%% %%callout: c%%"), [0], "a", "[[x|📝]]")))
      .toBe(md("- a [[x|📝]] %%edge: e%% %%callout: c%%"));
  });

  it("null removes it", () => {
    expect(textOf(set(md("- a [[x|📝]] %%edge: e%%"), [0], "a", null))).toBe(md("- a %%edge: e%%"));
  });

  it("focuses the node; the root is invalid", () => {
    const r = set(md("- a", "  - b"), [0, 0], "b", "[[b|📝]]");
    expect(r.ok && r.focus).toEqual([0, 0]);
    expect(textOf(set(md("- a"), [], "N", "[[n|📝]]"))).toBe("invalid");
  });

  it("rename, setEdge, setCallout and setHidden keep it", () => {
    const src = md("- a [[x|📝]]");
    expect(textOf(applyEdit(src, { type: "rename", path: [0], expect: "a", text: "b" }))).toBe(md("- b [[x|📝]]"));
    expect(textOf(applyEdit(src, { type: "setEdge", path: [0], expect: "a", label: "e" }))).toBe(md("- a [[x|📝]] %%edge: e%%"));
    expect(textOf(applyEdit(src, { type: "setCallout", path: [0], expect: "a", callout: { text: "c" } })))
      .toBe(md("- a [[x|📝]] %%callout: c%%"));
    expect(textOf(applyEdit(src, { type: "setHidden", path: [0], expect: "a", hidden: true })))
      .toBe(md("- a [[x|📝]] %%mindmap: hide%%"));
  });
});

describe("node-notes 3.1 note helpers", () => {
  it("noteLinkpath gives the target to resolve", () => {
    expect(noteLinkpath("[[視覺|📝]]")).toBe("視覺");
    expect(noteLinkpath("[[Notes/a#h|📝]]")).toBe("Notes/a");
    expect(noteLinkpath("[📝](Notes/a%20b.md)")).toBe("Notes/a b.md");
    expect(noteLinkpath("[📝](<Notes/a b.md#h>)")).toBe("Notes/a b.md");
  });

  it("noteFileName uses the display text without forbidden characters", () => {
    expect(noteFileName("視覺量測怎麼變成殘差")).toBe("視覺量測怎麼變成殘差");
    expect(noteFileName("**A/B**: [[x|why]]?")).toBe("AB why");
    expect(noteFileName("  #^[]|  ")).toBe("Untitled");
  });

  it("uniqueNotePath adds a number when the name is taken", () => {
    const taken = new Set(["F/a.md", "F/a 1.md"]);
    expect(uniqueNotePath("F", "b", p => taken.has(p))).toBe("F/b.md");
    expect(uniqueNotePath("F", "a", p => taken.has(p))).toBe("F/a 2.md");
    expect(uniqueNotePath("/", "a", () => false)).toBe("a.md");
    expect(uniqueNotePath("", "a", () => false)).toBe("a.md");
  });
});

describe("node-notes 4.1 style", () => {
  it("the icon has a style, faded when the link does not resolve", () => {
    const css = readFileSync("styles.css", "utf8");
    expect(css).toMatch(/\.mindmap-studio-note-icon\b/);
    expect(css).toMatch(/\.mindmap-studio-note-icon\.is-unresolved\s*\{[^}]*opacity/);
  });
});

describe("node-notes 4.4 Delete note", () => {
  async function setup(trashFile: boolean) {
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const plan = stub.makeFile("Plan.md"), note = stub.makeFile("視覺.md");
    const leaf = stub.makeLeaf([plan, note]);
    const calls: string[] = [];
    const app = leaf.app as unknown as Record<string, unknown>;
    app.metadataCache = { getFirstLinkpathDest: (p: string) => (p === "視覺" ? note : null) };
    app.fileManager = trashFile ? { trashFile: async (f: { path: string }) => { calls.push(`trashFile ${f.path}`); } } : {};
    (app.vault as Record<string, unknown>).trash = async (f: { path: string }, system: boolean) => { calls.push(`trash ${f.path} ${system}`); };
    const v = new MindmapView(leaf as never) as unknown as {
      file: unknown; root: unknown;
      apply(op: unknown): Promise<boolean>; deleteNote(n: unknown): Promise<void>;
    };
    v.file = plan;
    v.apply = async (op: unknown) => { calls.push(`apply ${JSON.stringify(op)}`); return true; };
    return { v, calls };
  }

  it("removes the link in one edit, then moves the file to the trash", async () => {
    const { v, calls } = await setup(true);
    v.root = parse(md("- 視覺 [[視覺|📝]]"), "Plan").root;
    const n = (v.root as { children: unknown[] }).children[0];
    await v.deleteNote(n);
    expect(calls).toEqual([
      `apply ${JSON.stringify({ type: "setNote", path: [0], expect: "視覺", note: null })}`,
      "trashFile 視覺.md",
    ]);
  });

  it("uses vault.trash on Obsidian before 1.6.6", async () => {
    const { v, calls } = await setup(false);
    v.root = parse(md("- 視覺 [[視覺|📝]]"), "Plan").root;
    await v.deleteNote((v.root as { children: unknown[] }).children[0]);
    expect(calls[1]).toBe("trash 視覺.md true");
  });

  it("an unresolved link is only removed", async () => {
    const { v, calls } = await setup(true);
    v.root = parse(md("- 視覺 [[Gone|📝]]"), "Plan").root;
    await v.deleteNote((v.root as { children: unknown[] }).children[0]);
    expect(calls).toHaveLength(1);
  });
});

describe("node-notes 4.5 notes open in a pane beside the map", () => {
  async function setup() {
    const stub = await import("./obsidian-stub");
    const { MindmapView } = await import("../src/view/MindmapView");
    const plan = stub.makeFile("Plan.md"), a = stub.makeFile("a.md"), b = stub.makeFile("b.md");
    const leaf = stub.makeLeaf([plan, a, b]);
    const log: string[] = [];
    const panes: { id: number; file: string | null; openFile(f: { path: string }): Promise<void> }[] = [];
    let made = 0;
    const ws = leaf.app.workspace as unknown as Record<string, unknown>;
    ws.createLeafBySplit = (from: unknown, dir: string) => {
      log.push(`split ${from === v.leaf ? "map" : "?"} ${dir}`);
      const p = { id: made++, file: null as string | null,
                  async openFile(f: { path: string }) { p.file = f.path; log.push(`open ${p.id} ${f.path}`); } };
      panes.push(p);
      return p;
    };
    ws.getLeavesOfType = (t: string) => (t === "markdown" ? panes : []);
    ws.setActiveLeaf = (p: { id: number }, o: { focus: boolean }) => log.push(`focus ${p.id} ${o.focus}`);
    const app = leaf.app as unknown as Record<string, unknown>;
    app.metadataCache = { getFirstLinkpathDest: (p: string) => (p === "a" ? a : p === "b" ? b : null) };
    const v = new MindmapView(leaf as never) as unknown as {
      leaf: unknown; file: unknown; openNote(n: unknown): Promise<void>;
    };
    v.file = plan;
    const { root } = parse(md("- x [[a|📝]]", "- y [[b|📝]]"), "Plan");
    return { v, log, panes, x: root.children[0], y: root.children[1] };
  }

  it("splits a pane off the map, opens the note there and focuses it", async () => {
    const { v, log, x } = await setup();
    await v.openNote(x);
    expect(log).toEqual(["split map vertical", "open 0 a.md", "focus 0 true"]);
  });

  it("a second note reuses the pane", async () => {
    const { v, log, x, y } = await setup();
    await v.openNote(x);
    await v.openNote(y);
    expect(log.filter(l => l.startsWith("split"))).toHaveLength(1);
    expect(log).toContain("open 0 b.md");
  });

  it("a closed pane is replaced by a new split", async () => {
    const { v, log, panes, x, y } = await setup();
    await v.openNote(x);
    panes.length = 0;                                  // the user closed it
    await v.openNote(y);
    expect(log.filter(l => l.startsWith("split"))).toHaveLength(2);
    expect(log).toContain("open 1 b.md");
  });
});

describe("node-notes 4.6 the icon reacts to the pointer", () => {
  const css = readFileSync("styles.css", "utf8");
  it("hovering shows a highlight behind the icon and enlarges it", () => {
    expect(css).toMatch(/\.mindmap-studio-note-icon:hover \.mm-note-hover\s*\{[^}]*fill:/);
    expect(css).toMatch(/\.mindmap-studio-note-icon:hover text\s*\{[^}]*transform:\s*scale\(/);
    expect(css).toMatch(/\.mindmap-studio-note-icon text\s*\{[^}]*transform-box:\s*fill-box/);
  });
});
