import { describe, expect, it } from "vitest";
import { parse } from "../src/core/parse";
import { subtreeMarkdown } from "../src/core/selection";

const md = (...lines: string[]) => lines.join("\n") + "\n";

describe("node-selection-text 1.1 subtreeMarkdown", () => {
  it("list item: its line and its children, without the final line break", () => {
    const t = md("- 應用", "  - 光流", "- 視覺");
    const { root, lines } = parse(t, "n");
    expect(subtreeMarkdown(lines, root.children[0]!)).toBe("- 應用\n  - 光流");
  });

  it("heading: the whole section, including body text", () => {
    const t = md("# A", "intro", "- a1", "# B", "- b1");
    const { root, lines } = parse(t, "n");
    expect(subtreeMarkdown(lines, root.children[0]!)).toBe("# A\nintro\n- a1");
  });

  it("drops blank lines that only separate it from the next section", () => {
    const t = md("# A", "- a1", "", "# B");
    const { root, lines } = parse(t, "n");
    expect(subtreeMarkdown(lines, root.children[0]!)).toBe("# A\n- a1");
  });

  it("root: the whole note", () => {
    const t = md("# A", "- a1");
    const { root, lines } = parse(t, "n");
    expect(subtreeMarkdown(lines, root)).toBe("# A\n- a1");
  });

  it("keeps whitespace, edge comments and CRLF inside the text as written", () => {
    const t = "- a %%edge: x%%  \r\n\t- b\r\n";
    const { root, lines } = parse(t, "n");
    expect(subtreeMarkdown(lines, root.children[0]!)).toBe("- a %%edge: x%%  \r\n\t- b");
  });
});
