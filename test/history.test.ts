import { describe, expect, it } from "vitest";
import { History } from "../src/core/history";

describe("5.1 復原／重做", () => {
  it("復原回到前文，重做回到後文", () => {
    const h = new History();
    h.record("A", "B");
    expect(h.undo("B")).toEqual({ ok: true, text: "A" });
    expect(h.redo("A")).toEqual({ ok: true, text: "B" });
  });

  it("多步依序復原", () => {
    const h = new History();
    h.record("A", "B");
    h.record("B", "C");
    expect(h.undo("C")).toEqual({ ok: true, text: "B" });
    expect(h.undo("B")).toEqual({ ok: true, text: "A" });
    expect(h.canUndo()).toBe(false);
  });

  it("新的編輯清掉重做記錄", () => {
    const h = new History();
    h.record("A", "B");
    h.undo("B");
    h.record("A", "X");
    expect(h.canRedo()).toBe(false);
  });

  it("目前內容跟記錄對不上（被別處改過）→ 拒絕並清空", () => {
    const h = new History();
    h.record("A", "B");
    h.record("B", "C");
    expect(h.undo("C 被改過")).toEqual({ ok: false });
    expect(h.canUndo()).toBe(false);
    expect(h.canRedo()).toBe(false);
  });

  it("重做時內容對不上也拒絕並清空", () => {
    const h = new History();
    h.record("A", "B");
    h.undo("B");
    expect(h.redo("A 被改過")).toEqual({ ok: false });
    expect(h.canRedo()).toBe(false);
  });

  it("沒有記錄時復原／重做回報失敗", () => {
    const h = new History();
    expect(h.undo("A")).toEqual({ ok: false });
    expect(h.redo("A")).toEqual({ ok: false });
  });

  it("前後相同的編輯不記", () => {
    const h = new History();
    h.record("A", "A");
    expect(h.canUndo()).toBe(false);
  });
});
