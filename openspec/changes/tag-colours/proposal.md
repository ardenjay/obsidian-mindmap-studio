## Why

The user wants to mark nodes in different branches as belonging to the same kind, and see it on the map. The layout
places nodes by the tree, so a frame round them cannot work; a colour can. Obsidian already has a way to say "this is
of kind X": a tag. So nodes are coloured by their tags, and several nodes can be picked to tag them at once.

## What Changes

- A node whose text holds an Obsidian tag (`#idea`, `#topic/sub`) is coloured by that tag: its border and a light fill
  in the tag's colour. The tag stays in the text, also drawn in that colour.
- Every tag gets a colour by itself, the same one each time and in every map. Right-click a tagged node → **Colour of
  #tag…** picks another one, for every map; the settings list these colours and can switch tag colours off.
- A node with several tags takes the colour of the first. `#topic/sub` takes the colour set for `#topic` unless it
  has its own.
- Shift + click picks several nodes. Right-click one of them → **Add tag…** writes a tag at the end of each picked
  node's line, with the vault's tags suggested; **Remove tag** lists the tags they have. One undo step.
- Plain click or `Esc` drops the picked set. Other keys and commands still act on one node.
- Unchanged: the theme's branch colours for nodes without a tag, and the root, which cannot be tagged.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: tag colours.
- `mindmap-editing`: picking several nodes, adding and removing tags.

## Impact

- New `src/core/tags.ts` (finding tags, colour for a tag, adding and removing a tag in a line), `src/core/appearance.ts`
  and `src/settings.ts` (tag colours), `src/view/MindmapView.ts`, `styles.css`; unit tests, e2e, README.
