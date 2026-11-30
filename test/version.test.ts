import { describe, expect, it } from "vitest";
import { versionText } from "../src/core/version";

describe("show-version 1.1 versionText", () => {
  it("version and commit", () => {
    expect(versionText("0.3.0", "a41eb84")).toBe("0.3.0 (a41eb84)");
    expect(versionText("0.3.0", "a41eb84-dirty")).toBe("0.3.0 (a41eb84-dirty)");
  });
  it("missing commit shows unknown", () => {
    expect(versionText("0.3.0", "")).toBe("0.3.0 (unknown)");
    expect(versionText("0.3.0", undefined)).toBe("0.3.0 (unknown)");
  });
});
