import { beforeAll, describe, expect, it, vi } from "vitest";
import * as stub from "./obsidian-stub";

vi.mock("obsidian", async () => await import("./obsidian-stub"));

// The view measures text with a canvas created at construction; node has no DOM
beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => ({}) }) };
});

const plan = stub.makeFile("Plan.md");

async function view(files = [plan]) {
  const { MindmapView } = await import("../src/view/MindmapView");
  return new MindmapView(stub.makeLeaf(files) as never);
}

describe("mindmap-file-view 1.1 the mindmap tab is a file view", () => {
  it("is a FileView that needs a file", async () => {
    const v = await view();
    expect(v).toBeInstanceOf(stub.FileView);
    expect((v as unknown as stub.FileView).allowNoFile).toBe(false);
  });

  it("does not take over other Markdown notes opened in its tab", async () => {
    const v = await view();
    expect(v.canAcceptExtension("md")).toBe(false);
  });

  it("keeps the Mindmap: <note> tab title", async () => {
    const v = await view();
    expect(v.getDisplayText()).toBe("Mindmap");
    await v.setState({ file: "Plan.md" }, {} as never);
    expect(v.getDisplayText()).toBe("Mindmap: Plan");
  });
});

describe("mindmap-file-view 2.1 loading, history and rename", () => {
  type Inner = { selected: unknown; collapsed: Set<unknown>; root: { text: string } | null; file: stub.TFile | null };
  const roadmap = stub.makeFile("Roadmap.md");

  it("switching to another note asks Obsidian to record Back/Forward history", async () => {
    const v = await view([plan, roadmap]);
    const first: { history?: boolean } = {};
    await v.setState({ file: "Plan.md" }, first as never);
    expect(first.history).toBeUndefined();
    const second: { history?: boolean } = {};
    await v.setState({ file: "Roadmap.md" }, second as never);
    expect(second.history).toBe(true);
  });

  it("loading a note resets selection and fold state", async () => {
    const v = await view();
    const inner = v as unknown as Inner;
    inner.selected = {};
    inner.collapsed.add({});
    await v.onLoadFile(plan as never);
    expect(inner.selected).toBeNull();
    expect(inner.collapsed.size).toBe(0);
  });

  it("renaming the note renames the root", async () => {
    const v = await view();
    const inner = v as unknown as Inner;
    await v.setState({ file: "Plan.md" }, {} as never);
    inner.root = { text: "Plan" };
    inner.file = roadmap;
    await v.onRename(roadmap as never);
    expect(inner.root.text).toBe("Roadmap");
  });
});
