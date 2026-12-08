import { describe, expect, it } from "vitest";
import { applyEdit } from "../src/core/edit";
import { parse } from "../src/core/parse";

const md = (...lines: string[]) => lines.join("\n") + "\n";
const first = (t: string) => parse(t, "n").root.children[0]!;

describe("fix-image-node-note 1.1 an image-only node keeps its note", () => {
  it("reads the note link right after a leading image", () => {
    const n = first(md("- ![[x.svg|502]] [[視覺殘差圖|📝]]"));
    expect(n.image?.raw).toBe("![[x.svg|502]]");
    expect(n.note).toBe("[[視覺殘差圖|📝]]");
    expect(n.text).toBe("");
    expect(n.prefix + n.text + n.suffix).toBe("- ![[x.svg|502]] [[視覺殘差圖|📝]]");
  });

  it("with a Markdown note link and an edge comment after it", () => {
    const n = first(md("- ![[x.png]] [📝](notes/a.md) %%edge: e%%"));
    expect([n.text, n.note, n.edge]).toEqual(["", "[📝](notes/a.md)", "e"]);
  });

  it("a line with only a note link is still text", () => {
    const n = first(md("- [[a|📝]]"));
    expect([n.text, n.note]).toEqual(["[[a|📝]]", null]);
  });
});

describe("fix-image-node-note 2.1 typing text keeps the note", () => {
  it("puts a space between the text and the note link", () => {
    const r = applyEdit(md("- ![[x.svg|502]] [[n|📝]]"), { type: "rename", path: [0], expect: "", text: "殘差" });
    expect(r.ok && r.text).toBe(md("- ![[x.svg|502]] 殘差 [[n|📝]]"));
    expect(r.ok && first(r.text).note).toBe("[[n|📝]]");
  });
});
