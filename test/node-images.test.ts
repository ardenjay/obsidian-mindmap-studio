import { describe, expect, it } from "vitest";
import { applyEdit, type EditResult } from "../src/core/edit";
import { imageBox, imageEmbed, parseImage, pastedImageName, stackNode, withWidth } from "../src/core/images";
import { parse } from "../src/core/parse";

const md = (...lines: string[]) => lines.join("\n") + "\n";
function ok(r: EditResult): string {
  if (!r.ok) throw new Error(`expected success, got ${r.reason}`);
  return r.text;
}
const first = (t: string) => parse(t, "n").root.children[0]!;

describe("node-images 1.1 parse", () => {
  it("leading wiki embed → image above the text", () => {
    const t = md("- ![[corner.png]] 牆角");
    const n = first(t);
    expect(n.text).toBe("牆角");
    expect(n.image).toEqual({ raw: "![[corner.png]]", linkpath: "corner.png", width: null, place: "above" });
    expect(n.prefix + n.text + n.suffix).toBe("- ![[corner.png]] 牆角");
  });

  it("trailing embed with width, among other trailing parts → below", () => {
    const n = first(md("- 牆角 ![[corner.png|200]] %%edge: 例如%%"));
    expect(n.text).toBe("牆角");
    expect(n.edge).toBe("例如");
    expect(n.image).toEqual({ raw: "![[corner.png|200]]", linkpath: "corner.png", width: 200, place: "below" });
  });

  it("trailing embed after a comment", () => {
    const n = first(md("## 牆角 %%edge: x%% ![[a b/c.JPG|120x80]]"));
    expect(n.text).toBe("牆角");
    expect(n.image?.linkpath).toBe("a b/c.JPG");
    expect(n.image?.width).toBe(120);
  });

  it("Markdown image embed, with width in alt", () => {
    const n = first(md("- ![alt|150](<img/p q.png>) 牆角"));
    expect(n.text).toBe("牆角");
    expect(n.image).toEqual({ raw: "![alt|150](<img/p q.png>)", linkpath: "img/p q.png", width: 150, place: "above" });
  });

  it("image-only node", () => {
    const n = first(md("- ![[corner.png]]"));
    expect(n.text).toBe("");
    expect(n.image?.place).toBe("above");
  });

  it("image-only with edge comment", () => {
    const n = first(md("- ![[corner.png]] %%edge: a%%"));
    expect(n.text).toBe("");
    expect(n.edge).toBe("a");
    expect(n.image?.place).toBe("above");
  });

  it("both leading and trailing → leading wins, trailing stays text", () => {
    const n = first(md("- ![[a.png]] x ![[b.png]]"));
    expect(n.image?.linkpath).toBe("a.png");
    expect(n.text).toBe("x ![[b.png]]");
  });

  it("non-image and mid-text embeds stay text", () => {
    expect(first(md("- see ![[Other note]]")).image).toBeNull();
    expect(first(md("- see ![[Other note]]")).text).toBe("see ![[Other note]]");
    expect(first(md("- ![[Other note]] x")).text).toBe("![[Other note]] x");
    expect(first(md("- a ![[x.png]] b")).text).toBe("a ![[x.png]] b");
    expect(first(md("- a![[x.png]]")).text).toBe("a![[x.png]]");
  });

  it("lines round-trip and root has no image", () => {
    const t = md("# H ![[h.png]]", "- ![[a.png|100]]  x  ", "  - y ![](p.gif) %%mindmap: hide%%");
    const { root, lines } = parse(t, "n");
    expect(lines.join("")).toBe(t);
    expect(root.image).toBeNull();
  });
});

describe("node-images helpers", () => {
  it("parseImage", () => {
    expect(parseImage("![[x.webp|300]]")).toEqual({ linkpath: "x.webp", width: 300 });
    expect(parseImage("![[x.png|caption]]")).toEqual({ linkpath: "x.png", width: null });
    expect(parseImage("![[x.md]]")).toBeNull();
    expect(parseImage("![](https://e.com/a.png?x=1)")).toBeNull();
    expect(parseImage("![](a%20b.png)")).toEqual({ linkpath: "a b.png", width: null });
  });

  it("withWidth", () => {
    expect(withWidth("![[x.png]]", 400)).toBe("![[x.png|400]]");
    expect(withWidth("![[x.png|200]]", null)).toBe("![[x.png]]");
    expect(withWidth("![[x.png|cap]]", 120)).toBe("![[x.png|120]]");
    expect(withWidth("![a|150](p.png)", 400)).toBe("![a|400](p.png)");
    expect(withWidth("![150](p.png)", null)).toBe("![](p.png)");
    expect(withWidth("![a](p.png)", 120)).toBe("![a|120](p.png)");
  });

  it("imageEmbed", () => {
    expect(imageEmbed("Pasted image 1.png")).toBe("![[Pasted image 1.png]]");
  });
});

describe("node-images 2.1 setImage", () => {
  const set = (t: string, path: number[], expect: string, embed: string | null, place?: "above" | "below") =>
    ok(applyEdit(t, { type: "setImage", path, expect, embed, place }));

  it("adds above by default; other lines unchanged", () => {
    expect(set(md("- a", "  - 牆角", "- c"), [0, 0], "牆角", "![[p.png]]"))
      .toBe(md("- a", "  - ![[p.png]] 牆角", "- c"));
  });

  it("adds below when asked, before the other trailing parts", () => {
    expect(set(md("- 牆角 %%edge: e%%"), [0], "牆角", "![[p.png]]", "below")).toBe(md("- 牆角 ![[p.png]] %%edge: e%%"));
  });

  it("replace keeps the place", () => {
    expect(set(md("- 牆角 ![[old.png]]"), [0], "牆角", "![[new.png]]")).toBe(md("- 牆角 ![[new.png]]"));
    expect(set(md("- ![[old.png]] 牆角"), [0], "牆角", "![[new.png]]")).toBe(md("- ![[new.png]] 牆角"));
  });

  it("resize via withWidth keeps the place", () => {
    expect(set(md("- ![[c.png]] 牆角"), [0], "牆角", "![[c.png|400]]")).toBe(md("- ![[c.png|400]] 牆角"));
  });

  it("move above ↔ below", () => {
    expect(set(md("- ![[c.png]] 牆角 %%edge: 例如%%"), [0], "牆角", "![[c.png]]", "below"))
      .toBe(md("- 牆角 ![[c.png]] %%edge: 例如%%"));
    expect(set(md("- 牆角 ![[c.png]] %%edge: 例如%%"), [0], "牆角", "![[c.png]]", "above"))
      .toBe(md("- ![[c.png]] 牆角 %%edge: 例如%%"));
  });

  it("image-only node stays above even when asked below", () => {
    expect(set(md("- ![[c.png]]"), [0], "", "![[c.png]]", "below")).toBe(md("- ![[c.png]]"));
  });

  it("remove (both places), keeps task box and heading marks", () => {
    expect(set(md("- [ ] ![[c.png]] 牆角"), [0], "牆角", null)).toBe(md("- [ ] 牆角"));
    expect(set(md("## 牆角 ![[c.png]] %%edge: x%%"), [0], "牆角", null)).toBe(md("## 牆角 %%edge: x%%"));
  });

  it("root is invalid; stale is rejected", () => {
    expect(applyEdit(md("- a"), { type: "setImage", path: [], expect: "", embed: "![[p.png]]" })).toEqual({ ok: false, reason: "invalid" });
    expect(applyEdit(md("- a"), { type: "setImage", path: [0], expect: "b", embed: "![[p.png]]" })).toEqual({ ok: false, reason: "stale" });
  });

  it("rename keeps the image and its place; typing on an image-only node", () => {
    expect(ok(applyEdit(md("- ![[c.png]] 牆角"), { type: "rename", path: [0], expect: "牆角", text: "角落" }))).toBe(md("- ![[c.png]] 角落"));
    expect(ok(applyEdit(md("- 牆角 ![[c.png]]"), { type: "rename", path: [0], expect: "牆角", text: "角落" }))).toBe(md("- 角落 ![[c.png]]"));
    expect(ok(applyEdit(md("- ![[c.png]]"), { type: "rename", path: [0], expect: "", text: "牆角" }))).toBe(md("- ![[c.png]] 牆角"));
  });

  it("editing another trailing part keeps a below image", () => {
    expect(ok(applyEdit(md("- 牆角 ![[c.png]]"), { type: "setEdge", path: [0], expect: "牆角", label: "例如" })))
      .toBe(md("- 牆角 ![[c.png]] %%edge: 例如%%"));
    expect(ok(applyEdit(md("- ![[c.png]] 牆角"), { type: "setEdge", path: [0], expect: "牆角", label: "例如" })))
      .toBe(md("- ![[c.png]] 牆角 %%edge: 例如%%"));
  });
});

describe("node-images 3.1 sizes", () => {
  it("imageBox: default cap, explicit width, aspect ratio, placeholder", () => {
    expect(imageBox({ w: 1200, h: 600 }, null)).toEqual({ w: 240, h: 120 });
    expect(imageBox({ w: 100, h: 50 }, null)).toEqual({ w: 100, h: 50 });
    expect(imageBox({ w: 1200, h: 600 }, 400)).toEqual({ w: 400, h: 200 });
    expect(imageBox(null, null)).toEqual({ w: 160, h: 100 });
    expect(imageBox(null, 320)).toEqual({ w: 320, h: 200 });
  });

  it("stackNode: image above / below text, image-only", () => {
    const text = { w: 80, h: 30 }, img = { w: 200, h: 100 }, pad = 8;
    const above = stackNode(text, img, "above", true, pad);
    expect(above).toEqual({ w: 216, h: 30 + 100 + pad, imageY: pad, textCY: pad + 100 + 15 });
    const below = stackNode(text, img, "below", true, pad);
    expect(below).toEqual({ w: 216, h: 30 + 100 + pad, imageY: 30, textCY: 15 });
    const only = stackNode(text, img, "above", false, pad);
    expect(only).toEqual({ w: 216, h: 100 + pad * 2, imageY: pad, textCY: null });
    // wide text: box follows the text
    expect(stackNode({ w: 300, h: 30 }, img, "above", true, pad).w).toBe(300);
  });
});

describe("node-images 4.2 pasted file name", () => {
  it("Pasted image YYYYMMDDHHmmss.<ext> in local time", () => {
    expect(pastedImageName(new Date(2026, 11, 7, 9, 5, 3), "png")).toBe("Pasted image 20261207090503.png");
  });
});
