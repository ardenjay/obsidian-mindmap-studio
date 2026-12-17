import { describe, expect, it } from "vitest";
import { asMarkdown, openMapFilesAsMaps } from "../src/view/open-map-files";

type State = { type: string; active?: boolean; state?: Record<string, unknown> };
function setup() {
  class Leaf {
    calls: [State, unknown][] = [];
    view: unknown = null;
    async setViewState(s: State, e?: unknown) { this.calls.push([s, e]); }
  }
  const original = Leaf.prototype.setViewState;
  const undo = openMapFilesAsMaps(Leaf.prototype as never, p => p === "M.md", "map-view");
  return { Leaf, leaf: new Leaf(), original, undo };
}
const open = (file: string, type = "markdown"): State => ({ type, active: true, state: { file, mode: "source" } });

describe("standalone-map-files 2 opening", () => {
  it("a map file opens as a map, at the linked heading", async () => {
    const { leaf } = setup();
    await leaf.setViewState(open("M.md"));
    await leaf.setViewState(open("M.md"), { subpath: "#H" });
    expect(leaf.calls[0]![0]).toEqual({ type: "map-view", active: true, state: { file: "M.md" } });
    expect(leaf.calls[1]).toEqual([{ type: "map-view", active: true, state: { file: "M.md", subpath: "#H" } }, { subpath: "#H" }]);
  });
  it("ordinary notes, other views and empty states pass through unchanged", async () => {
    const { leaf } = setup();
    const states = [open("N.md"), open("M.md", "map-view"), open("M.md", "graph"), { type: "markdown" }, { type: "empty" }];
    for (const s of states) await leaf.setViewState(s);
    leaf.calls.forEach(([s], i) => expect(s).toBe(states[i]));
  });
  it("a deliberate Markdown open passes through, the next one does not", async () => {
    const { leaf } = setup();
    await asMarkdown(leaf as never, () => leaf.setViewState(open("M.md")));
    await leaf.setViewState(open("M.md"));
    expect(leaf.calls.map(c => c[0].type)).toEqual(["markdown", "map-view"]);
    await expect(asMarkdown(leaf as never, async () => { throw new Error("x"); })).rejects.toThrow("x");
    await leaf.setViewState(open("M.md"));
    expect(leaf.calls.at(-1)![0].type).toBe("map-view");
  });
  it("a tab already showing the file in the editor stays there (reading view toggle)", async () => {
    const { leaf } = setup();
    leaf.view = { getViewType: () => "markdown", file: { path: "M.md" } };
    await leaf.setViewState(open("M.md"));
    expect(leaf.calls[0]![0].type).toBe("markdown");
    leaf.view = { getViewType: () => "markdown", file: { path: "N.md" } };
    await leaf.setViewState(open("M.md"));
    expect(leaf.calls[1]![0].type).toBe("map-view");
  });
  it("removed on unload, also when another plugin wrapped it later", async () => {
    const a = setup();
    a.undo();
    expect(a.Leaf.prototype.setViewState).toBe(a.original);
    const b = setup();
    const ours = b.Leaf.prototype.setViewState;
    const theirs = function (this: never, s: State, e?: unknown) { return ours.call(this, s, e); };
    b.Leaf.prototype.setViewState = theirs;
    b.undo();
    expect(b.Leaf.prototype.setViewState).toBe(theirs);
    await b.leaf.setViewState(open("M.md"));
    expect(b.leaf.calls[0]![0].type).toBe("markdown");
  });
});
