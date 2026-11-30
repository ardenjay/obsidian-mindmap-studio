import { beforeAll, describe, expect, it, vi } from "vitest";
import { parse } from "../src/core/parse";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

// The view measures text with a canvas created at construction; node has no DOM
beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

const md = (...lines: string[]) => lines.join("\n") + "\n";

type View = {
  file: unknown; root: unknown;
  apply(op: unknown): Promise<boolean>;
  showNote(f: unknown): Promise<void>;
  addNote(n: unknown): Promise<void>;
  deleteNote(n: unknown): Promise<void>;
  linkSignature(): string;
};

async function setup(saved: boolean, resolves = true) {
  const stub = await import("./obsidian-stub");
  const { MindmapView } = await import("../src/view/MindmapView");
  const plan = stub.makeFile("Plan.md"), note = stub.makeFile("x.md");
  const leaf = stub.makeLeaf([plan]);
  const calls: string[] = [];
  const state = { resolves };
  const app = leaf.app as unknown as Record<string, Record<string, unknown>>;
  app.metadataCache = {
    getFirstLinkpathDest: (p: string) => (p === "x" && state.resolves ? note : null),
    fileToLinktext: () => "x",
  };
  app.fileManager = {
    getNewFileParent: () => ({ path: "/" }),
    generateMarkdownLink: () => "[[x|📝]]",
    trashFile: async (f: { path: string }) => { calls.push(`trash ${f.path}`); },
  };
  Object.assign(app.vault!, {
    create: async (p: string) => { calls.push(`create ${p}`); return stub.makeFile(p); },
    delete: async (f: { path: string }) => { calls.push(`delete ${f.path}`); },
  });
  const v = new MindmapView(leaf as never) as unknown as View;
  v.file = plan;
  v.apply = async (op: unknown) => { calls.push(`apply ${(op as { type: string }).type}`); return saved; };
  v.showNote = async (f: unknown) => { calls.push(`show ${(f as { path: string }).path}`); };
  return { v, calls, state };
}

describe("fix-node-note-edits 1.1 note edits are all-or-nothing", () => {
  it("Delete note does not trash the file when the edit is refused", async () => {
    const { v, calls } = await setup(false);
    v.root = parse(md("- a [[x|📝]]"), "Plan").root;
    await v.deleteNote((v.root as { children: unknown[] }).children[0]);
    expect(calls).toEqual(["apply setNote"]);
  });

  it("Delete note trashes the file once the link is removed", async () => {
    const { v, calls } = await setup(true);
    v.root = parse(md("- a [[x|📝]]"), "Plan").root;
    await v.deleteNote((v.root as { children: unknown[] }).children[0]);
    expect(calls).toEqual(["apply setNote", "trash x.md"]);
  });

  it("Add note deletes the file it created and opens nothing when the edit is refused", async () => {
    const { v, calls } = await setup(false);
    v.root = parse(md("- a"), "Plan").root;
    await v.addNote((v.root as { children: unknown[] }).children[0]);
    expect(calls).toEqual(["create a.md", "apply setNote", "delete a.md"]);
  });

  it("Add note opens the note once the link is written", async () => {
    const { v, calls } = await setup(true);
    v.root = parse(md("- a"), "Plan").root;
    await v.addNote((v.root as { children: unknown[] }).children[0]);
    expect(calls).toEqual(["create a.md", "apply setNote", "show a.md"]);
  });
});

describe("fix-node-note-edits 2.1 the icon follows its note", () => {
  it("the redraw signature changes when a note stops resolving", async () => {
    const { v, state } = await setup(true);
    v.root = parse(md("- a [[x|📝]]"), "Plan").root;
    const before = v.linkSignature();
    state.resolves = false;
    expect(v.linkSignature()).not.toBe(before);
  });
});
