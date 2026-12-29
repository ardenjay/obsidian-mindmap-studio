## Context

`findLinks` finds wikilinks, and the view draws, measures and follows whatever it returns. `labelSegments` swaps each
link for a placeholder while `displayText` strips markup, so markup round a link is still stripped.

## Decisions

1. **Web addresses are links of the same list.** `findLinks` returns wikilinks and web addresses in the order of the
   text; a web address carries its `url`. The badge, the underline, the menu for several links and Ctrl/Cmd + click
   then work for both without a second path.
2. **Three forms:** `[label](https://…)` (not `![…](…)`, which is an image), `<https://…>`, and a bare address. A bare
   address ends at a space or `<`, and trailing `.,;:!?` and an unmatched `)` are not part of it, so a sentence's full
   stop or a bracket round it stays text.
3. **The address is taken out before markup is stripped**, like a wikilink, so `_` and `*` in an address are kept.
   Labels with links are measured from the same segments that are drawn.
4. **Opening:** `window.open(url)`, which Obsidian hands to the system browser. A web link is never "unresolved".
   Page preview stays for note links only.

## Risks / Trade-offs

- A long bare address makes a wide node, as it does today.
