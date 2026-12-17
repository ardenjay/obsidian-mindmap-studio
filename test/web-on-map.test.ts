import { describe, expect, it } from "vitest";
import { applyObjectOp, readObjects } from "../src/core/objects";
import { resizeFree, snapFree } from "../src/core/snap";
import { cardText, isWeb, typedAddress, webAddress, webBox, webSrc } from "../src/core/web";

describe("web-on-map 1.1 addresses", () => {
  it("one http(s) address and nothing else", () => {
    for (const ok of ["https://example.com", "HTTP://example.com/a?b=(c)#d", " https://zh.wikipedia.org/wiki/心智圖\n", "http://localhost:3000/x"])
      expect(webAddress(ok), ok).toBe(ok.trim());
    for (const no of ["", "example.com", "see https://example.com", "https://a.com https://b.com", "https://", "ftp://a.com", "javascript:alert(1)", "file:///etc/passwd", "obsidian://open?vault=x"])
      expect(webAddress(no), no).toBeNull();
  });

  it("characters that would break the block are escaped, the rest is kept as given", () => {
    expect(webAddress("https://a.com/x%2Fy?q=%%z<b>")).toBe("https://a.com/x%2Fy?q=%25%25z%3Cb%3E");
  });

  it("typed without a scheme", () => {
    expect([typedAddress("example.com/a"), typedAddress(" https://a.com "), typedAddress("hello"), typedAddress("a b.com")])
      .toEqual(["https://example.com/a", "https://a.com", null, null]);
  });

  it.each([
    ["https://www.youtube.com/watch?v=aqz-KE-bpKQ", 0], ["https://youtu.be/aqz-KE-bpKQ?t=30", 30], ["https://m.youtube.com/watch?app=x&v=aqz-KE-bpKQ&t=1m30s", 90],
    ["https://www.youtube.com/shorts/aqz-KE-bpKQ", 0], ["https://youtube.com/live/aqz-KE-bpKQ?si=q", 0], ["https://www.youtube.com/embed/aqz-KE-bpKQ?start=12", 12],
    ["https://youtu.be/aqz-KE-bpKQ?t=1h2m3s", 3723],
  ])("%s is the player", (url, start) => {
    const src = webSrc(url);
    expect(src.player).toBe(true);
    const u = new URL(src.src);
    expect([u.origin, u.pathname, u.searchParams.get("start") ?? "0", u.searchParams.get("enablejsapi")]).toEqual(["https://www.youtube-nocookie.com", "/embed/aqz-KE-bpKQ", String(start), "1"]);
    expect(webBox(url)).toEqual({ w: 320, h: 180 });
  });

  it("other pages of YouTube, and hosts that only look like it, are ordinary pages", () => {
    for (const url of ["https://www.youtube.com/@obsdmd", "https://youtube.com.evil.example/watch?v=aqz-KE-bpKQ", "https://notyoutube.com/watch?v=aqz-KE-bpKQ", "https://www.youtube.com/watch?v=%22onload"]) {
      expect(webSrc(url)).toEqual({ src: url, player: false });
      expect(webBox(url)).toEqual({ w: 480, h: 360 });
    }
  });

  it("the card shows the address without what is the same for all", () => {
    expect(cardText("https://www.example.com/")).toBe("example.com");
    expect(cardText("https://zh.wikipedia.org/wiki/%E5%BF%83")).toBe("zh.wikipedia.org/wiki/心");
    expect(cardText("https://a.com/%E5%")).toBe("a.com/%E5%");
  });
});

describe("web-on-map 2.1 addresses in the block", () => {
  it.each(["https://a.com/x%2Fy?q=(z)", "https://a.com/[b]/c", "https://a.com/wiki/心智圖", webAddress("https://a.com/%%")!, "https://a.com/a(b"])("%s is read back as written", link => {
    const r = applyObjectOp("- a\n", { type: "addObjects", items: [{ link, x: 1, y: 2, w: 480, h: 360 }] });
    if (!r.ok) throw new Error(r.reason);
    expect(readObjects(r.text).objects).toEqual([{ id: "m1", link, x: 1, y: 2, w: 480, h: 360, node: null }]);
    expect(r.text.split("%%mindmap-objects")[1]!.match(/%%/g)).toHaveLength(1);
    expect(isWeb(link)).toBe(true);
  });
  it("a file is still a wiki link", () => {
    const r = applyObjectOp("- a\n", { type: "addObjects", items: [{ link: "a b.png", x: 1, y: 2, w: 3, h: 4 }] });
    expect(r.ok && r.text).toContain("m1: [[a b.png]]\n");
    expect(isWeb("a b.png")).toBe(false);
  });
});

describe("web-on-map 2.1 resizing without a ratio", () => {
  const b = { x: 100, y: 100, w: 480, h: 360 };
  it("an edge changes one side, a corner both, the opposite side stays", () => {
    expect(resizeFree(b, "e", 120, 50)).toEqual({ ...b, w: 600 });
    expect(resizeFree(b, "n", 9, -40)).toEqual({ ...b, y: 60, h: 400 });
    expect(resizeFree(b, "sw", -20, 40)).toEqual({ x: 80, y: 100, w: 500, h: 400 });
  });
  it("not smaller than 120 × 80", () => {
    expect(resizeFree(b, "w", 900, 0)).toEqual({ x: 460, y: 100, w: 120, h: 360 });
    expect(resizeFree(b, "se", -900, -900)).toEqual({ ...b, w: 120, h: 80 });
  });
  it("snaps each edge to a box, else to the grid; off without a tolerance", () => {
    const other = { x: 703, y: 0, w: 50, h: 20 };
    const r = snapFree(b, "se", 121, 27, [other], 6);
    expect(r.box).toEqual({ ...b, w: 603, h: 380 });
    expect(r.guides).toEqual([{ axis: "x", at: 703, from: 0, to: 480 }]);
    expect(snapFree(b, "se", 121, 27, [other], 0)).toEqual({ box: { ...b, w: 601, h: 387 }, guides: [] });
  });
});
