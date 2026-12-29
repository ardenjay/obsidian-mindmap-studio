import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isMapText } from "../src/core/map-file";
import { readObjects } from "../src/core/objects";
import { offMap, parse, type MindNode } from "../src/core/parse";
import { readSides } from "../src/core/sides";
import { findTags } from "../src/core/tags";

// The examples in docs/for-ai.md must read the way the guide says
const guide = readFileSync(new URL("../docs/for-ai.md", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const after = (heading: string, fence: string) => {
  const from = guide.indexOf(`${fence}markdown\n`, guide.indexOf(heading)) + fence.length + "markdown\n".length;
  return guide.slice(from, guide.indexOf(`\n${fence}\n`, from) + 1);
};

describe("docs/for-ai.md", () => {
  it("the whole example reads as the guide says", () => {
    const text = after("## 8. A whole example", "````");
    const root = parse(text, "Plan").root;
    const all = (n: MindNode): MindNode[] => [n, ...n.children.flatMap(all)];
    const by = (t: string) => all(root).find(n => n.text === t)!;
    expect(isMapText(text)).toBe(true);
    expect(root.children.map(n => n.text)).toEqual(["Research #phase", "Design #phase", "Risks", "Bookkeeping"]);
    expect(readSides(text)).toEqual({ left: [], right: ["Research"] });
    expect([by("Interviews").id, by("Sketches").edge, by("Late data #risk").callout?.text, by("Notes").note, by("Bookkeeping").hidden])
      .toEqual(["n1", "from interviews", "ask the vendor", "[[Interview notes|📝]]", true]);
    expect([by("Five users").task, by("Notes").task]).toEqual(["done", "todo"]);
    expect(root.children.map(n => findTags(n.text)[0]?.tag ?? null)).toEqual(["phase", "phase", null, null]);
    expect(offMap(by("Bookkeeping"))).toBe(true);
    const { objects, arrows, broken } = readObjects(text);
    expect(broken).toBe(false);
    expect(objects).toEqual([{ id: "m1", link: "https://example.com/style_guide", x: 0, y: 40, w: 480, h: 360, node: "n1" }]);
    expect(arrows).toEqual([{ id: "a1", from: "n1", to: "root", label: "feeds", heads: "end" }]);
  });

  it("the object block example reads as the guide says", () => {
    const text = "- a\n\n" + after("## 6. The object block", "````");
    const { objects, arrows, broken } = readObjects(text);
    expect(broken).toBe(false);
    expect(objects.map(o => [o.id, o.link, o.node])).toEqual([["m1", "corner.png", null], ["m2", "https://example.com/docs", "n1"]]);
    expect(arrows.map(a => [a.from, a.to, a.label, a.heads])).toEqual([["n1", "root", "feeds", "end"]]);
  });

  it("the comments example reads as the guide says", () => {
    const text = guide.slice(guide.indexOf("```markdown\n- Cause") + 12, guide.indexOf("\n```", guide.indexOf("```markdown\n- Cause") + 12) + 1);
    const [cause, progress, plan] = parse(text, "x").root.children;
    expect([cause!.edge, cause!.children[0]!.callout?.text, progress!.hidden, plan!.note, plan!.text])
      .toEqual(["because", "measured twice", true, "[[Plan details|📝]]", "Plan"]);
  });
});
