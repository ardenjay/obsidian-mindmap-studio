# Mindmap Studio

Editable mindmaps from your notes' headings and lists.

![Mindmap Studio](docs/screenshot.png)

Mindmap Studio turns an ordinary Markdown note into a mindmap: `#` headings and nested `-` lists become nodes. Edit the map directly, and every change is written back to the note as plain Markdown, touching only the lines you changed.

## Features

- **Any note works.** No special syntax or frontmatter required. Headings and lists (including numbered lists and `- [ ]` tasks) become nodes; paragraphs, code blocks and tables stay attached to the node above them.
- **Balanced layout.** The root sits in the middle and top-level branches are split across both sides automatically.
- **Edit on the map.** Rename, add, delete, reorder and indent/outdent nodes; undo and redo.
- **Drag and drop with preview.** Drop on a node's top or bottom edge to insert before or after it, on its middle to make it a child, or into empty space next to a node. A preview shows where the node will land before you release.
- **Drag to the other side.** Dragging a top-level node to the left or right pins it there; untouched nodes keep balancing automatically.
- **Minimal diffs.** Only the edited lines change; list markers, indentation and blank lines elsewhere are preserved.
- **Stays in sync.** Edits in the editor update the map immediately.
- **Linked maps.** `[[wikilinks]]` in nodes are clickable: follow one to open that note as a mindmap, and use Back to return.

## Usage

Open a note and run **Mindmap Studio: Open current note as mindmap** from the command palette, or click the ribbon icon.

| Action | Keys / mouse |
| --- | --- |
| Select | Click, or arrow keys |
| Rename | Double-click or `F2`; `Enter` to save, `Esc` to cancel |
| Add child / sibling | `Tab` / `Enter` |
| Delete (with subtree) | `Delete` |
| Move up / down | `Alt` + `↑` / `↓` |
| Indent / outdent | `Alt` + `→` / `←` |
| Fold / unfold | `Space`, or click the dot next to a node |
| Undo / redo | `Ctrl/Cmd` + `Z` / `Ctrl/Cmd` + `Shift` + `Z` |
| Pan / zoom | Drag the background / mouse wheel |
| Cancel a drag | `Esc` |
| Follow a `[[link]]` | `Ctrl/Cmd` + click the node, or click its ↗ badge (same tab; `Back` returns) |
| Follow in a new tab | `Ctrl/Cmd` + `Shift` + click, or middle-click the ↗ badge |
| Insert a link | Type `[[` while renaming a node and pick a note |

## Settings

| Setting | Options |
| --- | --- |
| Layout | Balanced (both sides), Right only |
| Open in | Split pane, New tab, Current tab |
| Fit on open | Zoom out so the whole map is visible |
| Theme | Business navy, Obsidian accent, Colorful branches |
| Font size | Small, Medium, Large |
| Spacing | Compact, Normal, Loose |

## Frontmatter

When you drag a top-level node to a side (in the balanced layout), the plugin records which side each top-level node is on in the note's frontmatter, so your arrangement is kept:

```yaml
mindmap-left:
  - Video
mindmap-right:
  - Actions
  - Notes
```

Remove these properties to return to automatic balancing. In the "Right only" layout nothing is written.

## Notes

- Desktop only.
- The plugin does not use the network and collects no data.
- Nodes show plain text; links show their display text.

## License

[MIT](LICENSE) © Jay Tu
