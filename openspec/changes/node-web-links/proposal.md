## Why

A node can hold a web address, as a bare `https://…`, a Markdown link `[label](https://…)` or `<https://…>`, but the
map shows it as plain text. Only `[[wikilinks]]` get the ↗ badge and can be followed. The user wants web addresses
in nodes to open in the browser the same way.

## What Changes

- A web address in a node's text is drawn as a link, like a wikilink: underlined, with the ↗ badge on the node.
- Clicking the badge, or Ctrl/Cmd + click on the node, opens the address in the browser. A node with several links,
  of either kind, shows a menu to pick one, as today.
- A Markdown link shows its label, `<https://…>` and a bare address show the address. Only `http` and `https` count.
  Addresses inside code, formulas and wikilinks are left alone.
- Unchanged: how wikilinks behave, the node's text in the note, and Markdown links to notes (`[x](Note.md)`), which
  stay plain text.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: web addresses in nodes.

## Impact

- `src/core/links.ts`, `src/core/display.ts`, link drawing and following in `src/view/MindmapView.ts`; unit tests,
  e2e, README.
