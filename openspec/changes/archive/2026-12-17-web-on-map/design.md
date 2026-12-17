## Context

Objects are HTML in a layer over the SVG, kept in place by id (free-media decision 9), and stored as a link line
plus a JSON entry.

Checked in Obsidian 1.15.1 (Electron 43) with a throwaway vault:

- An `iframe` shows Wikipedia, GitHub and a local page that forbids framing with `X-Frame-Options` and
  `frame-ancestors`. It scales correctly with the map.
- An Electron `webview`, which Canvas uses, also loads them, but at half scale its content was cut off.
- In a sandboxed `iframe` without `allow-top-navigation`, a page cannot replace Obsidian's window, and has no
  access to Node.
- A YouTube embed in that sandbox plays and pauses when told to from outside (`enablejsapi=1`, `postMessage`).
- With `pointer-events: none` on the page, the wheel reaches the map; without it the page takes it.
- Obsidian does not index external links in the block and leaves them as they are.

## Goals / Non-Goals

**Goals:** see and use a page beside the nodes it belongs to.

**Non-Goals:** address bar, back and forward, tabs; signing in to sites that refuse to be embedded; saving a page
offline; other video sites' own players (they open as ordinary pages); web pages on ordinary notes.

## Decisions

1. **A sandboxed `iframe`, not a `webview`.** It scales with the map and needs no Electron-only element. The
   sandbox allows scripts, the page's own storage, forms and pop-ups, but not navigating the top window.
2. **Stored like a file, with an address instead of a wiki link:** `m3: [en.wikipedia.org/wiki/Mind_map](https://…)`.
   Only `http` and `https` are accepted. The address is kept as written, not decoded. Version 0.8.0 draws such
   an object as a placeholder and keeps its data.
3. **YouTube addresses become the embedded player.** `watch`, `youtu.be`, `shorts`, `live` and `embed` addresses
   are recognised, with their start time, and shown through `youtube-nocookie.com`. The block keeps the
   address the user gave.
4. **Same use as a video on the map:** a page is first something to drag. Double-click makes it active, which for
   YouTube also starts playing; clicking elsewhere on the map ends it and pauses the video. Esc pressed
   inside a page goes to the page, so clicking is the way out. An active page has an outline in the accent
   colour.
5. **A page loads when it first comes into view** and then stays loaded until the tab closes or the object is
   folded away. Loading every page when the map opens was rejected: each costs memory and traffic. Loading
   only on double-click was rejected: the map would show empty cards instead of the material. Until then, and
   when a page cannot load, a card with the address is behind it.
6. **Adding needs a single address.** Pasted text counts only when it is one `http(s)` address and nothing else, and
   no node or only the root is selected. With a node selected, paste does what it does today.
7. **Free resizing for pages.** An edge changes one side, a corner both, at least 120 × 80. YouTube keeps its ratio.
   First sizes: page 480 × 360, YouTube 320 × 180 like other videos.
8. **No page titles.** An embedded page does not tell its title, and fetching it would be a second request. The
   card and the menus show the address.

## Risks / Trade-offs

- Pages can see that they were opened, as in a browser → only addresses the user placed are loaded; stated in the
  README, as Obsidian's plugin rules require.
- A map synced from someone else could hold addresses → same as images from the web in a note; the sandbox limits
  what a page can do.
- Some sites refuse to work when embedded, and some YouTube videos forbid it → *Open in browser*.
- Many pages use much memory → only those that were in view are loaded.
- e2e must not depend on the internet → pages come from a local server; YouTube is checked through the address it
  is given and by the user.
