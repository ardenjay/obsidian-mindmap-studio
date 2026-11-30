import { describe, expect, it } from "vitest";
import { applyEdit, type EditOp } from "../src/core/edit";
import { parse, type MindNode } from "../src/core/parse";
import { shownAncestor } from "../src/core/state";

const md = (...lines: string[]) => lines.join("\n") + "\n";
const H = "%%mindmap: hide%%";
const names = (n: MindNode) => n.children.map(c => c.text);
const run = (text: string, op: EditOp) => {
  const r = applyEdit(text, op);
  return r.ok ? parse(r.text, "N").root : null;
};

describe("fix-hidden-node-keys 1.1 moves and indent skip hidden siblings", () => {
  const list = md("- a", `- b ${H}`, "- c");

  it("Alt+→ makes c the last child of the shown sibling above", () => {
    const root = run(list, { type: "indent", path: [2], expect: "c", skipHidden: true })!;
    expect(names(root)).toEqual(["a", "b"]);
    expect(names(root.children[0]!)).toEqual(["c"]);
    expect(root.children[1]!.hidden).toBe(true);
  });

  it("Alt+↑ moves c above the shown sibling", () => {
    expect(names(run(list, { type: "moveUp", path: [2], expect: "c", skipHidden: true })!)).toEqual(["c", "a", "b"]);
  });

  it("Alt+↓ moves a below the shown sibling", () => {
    expect(names(run(list, { type: "moveDown", path: [0], expect: "a", skipHidden: true })!)).toEqual(["b", "c", "a"]);
  });

  it("a heading indents under the shown heading above", () => {
    const root = run(md("# A", `# B ${H}`, "# C"), { type: "indent", path: [2], expect: "C", skipHidden: true })!;
    expect(names(root)).toEqual(["A", "B"]);
    expect(names(root.children[0]!)).toEqual(["C"]);
    expect(root.children[0]!.children[0]!.level).toBe(2);
  });

  it("no shown sibling in that direction: nothing happens", () => {
    const t = md(`- b ${H}`, "- c");
    expect(applyEdit(t, { type: "moveUp", path: [1], expect: "c", skipHidden: true }).ok).toBe(false);
    expect(applyEdit(t, { type: "indent", path: [1], expect: "c", skipHidden: true }).ok).toBe(false);
  });

  it("without skipHidden, or with a shown neighbour, the result is as before", () => {
    const old = run(list, { type: "indent", path: [2], expect: "c" })!;
    expect(names(old)).toEqual(["a", "b"]);
    expect(names(old.children[1]!)).toEqual(["c"]);
    const plain = md("- a", "- c");
    expect(applyEdit(plain, { type: "indent", path: [1], expect: "c", skipHidden: true }))
      .toEqual(applyEdit(plain, { type: "indent", path: [1], expect: "c" }));
    expect(applyEdit(plain, { type: "moveUp", path: [1], expect: "c", skipHidden: true }))
      .toEqual(applyEdit(plain, { type: "moveUp", path: [1], expect: "c" }));
  });
});

describe("fix-hidden-node-keys 2.1 shownAncestor", () => {
  const { root } = parse(md("- a", `  - b ${H}`, "    - c", "- d"), "N");
  const a = root.children[0]!, b = a.children[0]!, c = b.children[0]!, d = root.children[1]!;
  const isHidden = (n: MindNode) => n.hidden;

  it("a shown node is itself", () => {
    expect(shownAncestor(root, d, isHidden)).toBe(d);
    expect(shownAncestor(root, root, isHidden)).toBe(root);
  });

  it("a hidden node gives its parent", () => {
    expect(shownAncestor(root, b, isHidden)).toBe(a);
  });

  it("a node under a hidden node gives the hidden node's parent", () => {
    expect(shownAncestor(root, c, isHidden)).toBe(a);
  });
});
