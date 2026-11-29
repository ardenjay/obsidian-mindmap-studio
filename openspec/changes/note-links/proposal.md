## Why

Notes link to each other with `[[wikilinks]]`, but in the mindmap a link is only plain text: you
cannot follow it. The user wants a mindmap to link to another mindmap, so a big topic can be split
into several notes and browsed as connected maps.

## What Changes

- **Links look like links.** In a node, `[[Note]]`, `[[Note|alias]]` and `[[Note#Heading]]` are drawn
  in the link colour. A link whose note does not exist yet is drawn faded (like Obsidian's
  unresolved links).
- **Follow a link as a mindmap.** Ctrl/Cmd+click on a node with a link, or a plain click on the small
  ↗ badge drawn on linked nodes, opens the target note **as a mindmap in the same tab**. Obsidian's
  Back / Forward (Ctrl/Cmd+Alt+← / →) moves between the maps.
  - Middle-click the badge or Ctrl/Cmd+Shift+click to open in a new tab instead.
  - `[[Note#Heading]]`: the target map opens with that heading's node selected and centred.
  - A node with several links: the badge opens a menu that lists them.
  - Not a Markdown note (PDF, image…): opened with Obsidian's normal viewer.
  - The note does not exist yet: Obsidian creates it (same as clicking an unresolved link in a note),
    then it opens as an empty mindmap.
- **Hover preview.** Hovering a linked node with Ctrl/Cmd held shows Obsidian's page preview
  (needs the core Page Preview plugin, as everywhere else in Obsidian).
- **`[[` autocomplete while editing a node.** Typing `[[` in the node editor suggests vault notes;
  picking one inserts `[[Note]]`.
- Unchanged: a plain click still selects, double-click still edits, drag still moves. The link is plain
  Markdown in the note, so backlinks, the graph view and renaming a note keep working on their own.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `mindmap-view`: new requirements "Note links in nodes" and "Follow a link to another mindmap".
- `mindmap-editing`: new requirement "Link autocomplete in the node editor".

## Impact

- `src/core/links.ts` (new, pure): find links in a node's text and split the label into plain and
  link segments, so the display text and link positions are unit-testable.
- `src/view/MindmapView.ts`: link segments as `<tspan>`, the ↗ badge, Ctrl/Cmd+click and badge
  handling, hover-link event, `navigation = true` so the tab records history, select-and-centre a
  heading when opened with a subpath.
- Node editor: an `AbstractInputSuggest` for `[[`.
- `styles.css`: link and unresolved-link colours per theme, the badge.
- Tests: vitest for links.ts; e2e for click-through, Back, heading target, new tab and autocomplete.
- No change to how the note is parsed or written.
