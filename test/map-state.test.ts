import { describe, expect, it } from "vitest";
import { mapState, readMapState } from "../src/core/mapstate";

describe("remember-map-view 1.1 saved map state", () => {
  it("round-trips zoom, pan and fold keys", () => {
    const s = mapState(1.5, { x: 10, y: -20 }, new Set(["0.1\u0000a", "2\u0000b"]));
    expect(JSON.parse(JSON.stringify(s))).toEqual({ zoom: 1.5, pan: { x: 10, y: -20 }, folds: ["0.1\u0000a", "2\u0000b"] });
    expect(readMapState(JSON.parse(JSON.stringify(s)))).toEqual({ zoom: 1.5, pan: { x: 10, y: -20 }, folds: ["0.1\u0000a", "2\u0000b"] });
  });

  it("a state with only the file has nothing to restore", () => {
    expect(readMapState({ file: "A.md" })).toEqual({ folds: [] });
    expect(readMapState(undefined)).toEqual({ folds: [] });
  });

  it("ignores non-finite or malformed numbers field by field", () => {
    expect(readMapState({ zoom: "2", pan: { x: 1, y: 2 } })).toEqual({ pan: { x: 1, y: 2 }, folds: [] });
    expect(readMapState({ zoom: 2, pan: { x: Infinity, y: 2 } })).toEqual({ zoom: 2, folds: [] });
    expect(readMapState({ zoom: NaN, pan: [1, 2] })).toEqual({ folds: [] });
  });

  it("clamps zoom to the wheel limits 0.2–3", () => {
    expect(readMapState({ zoom: 10 }).zoom).toBe(3);
    expect(readMapState({ zoom: 0.01 }).zoom).toBe(0.2);
  });

  it("keeps only string fold keys", () => {
    expect(readMapState({ folds: ["a", 1, null, "b"] }).folds).toEqual(["a", "b"]);
    expect(readMapState({ folds: "a" }).folds).toEqual([]);
  });
});
