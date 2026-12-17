# Mindmap Studio

Editable mindmaps from your notes' headings and lists.

![Mindmap Studio](docs/screenshot.png)

Mindmap Studio turns an ordinary Markdown note into a mindmap: `#` headings and nested `-` lists become nodes. Edit the map directly, and every change is written back to the note as plain Markdown, touching only the lines you changed.

## Features

- **Any note works.** No special syntax or frontmatter required. Headings and lists (including numbered lists and `- [ ]` tasks) become nodes; paragraphs, code blocks and tables stay attached to the node above them.
- **Or a map of its own.** Make a separate map file from a note: images, labels and changes on the map then stay out of the note, and the two no longer affect each other.
- **Balanced layout.** The root sits in the middle and top-level branches are split across both sides automatically.
- **Edit on the map.** Rename, add, delete, reorder and indent/outdent nodes; undo and redo.
- **Drag and drop with preview.** Drop on a node's top or bottom edge to insert before or after it, on its middle to make it a child, or into empty space next to a node. A preview shows where the node will land before you release.
- **Drag to the other side.** Dragging a top-level node to the left or right pins it there; untouched nodes keep balancing automatically.
- **Minimal diffs.** Only the edited lines change; list markers, indentation and blank lines elsewhere are preserved.
- **Stays in sync.** Edits in the editor update the map immediately.
- **Linked maps.** `[[wikilinks]]` in nodes are clickable: follow one to open that note as a mindmap, and use Back to return.
- **Labels on lines.** Write a short label on the line between two nodes, drawn like connector text in draw.io: no box, the line breaks around the text.
- **Jump to the section.** Clicking a node (or moving to it with the arrow keys) scrolls the note's open editor to that line and outlines the section in yellow for a moment. A note behind another tab is brought to the front. The map keeps focus, so you can keep navigating.
- **Callouts.** Add a speech-bubble note that points at a node, for a formula or a side remark that should not be a child node. Drag it wherever you like; it stays there.
- **Node notes.** Give a node its own note for longer writing. A 📝 icon on the node opens it in a pane beside the map, ready to type in.
- **Images in nodes.** Paste a screenshot onto a node (or drop an image file on it), as in XMind. The picture sits in the node box with the text above or below it, and the note shows it too.
- **Hide nodes.** Leave bookkeeping sections (progress, review dates…) out of the map without removing them from the note. Hidden nodes can be shown faded and brought back at any time.
- **Use the selection.** The selected node's Markdown, with its children, becomes the page's text selection: `Ctrl/Cmd` + `C` copies it, and plugins that read the current selection (such as AI chat sidebars) receive it.
- **Remembers your view.** Zoom, position and folded branches are kept when you go Back and Forward and when Obsidian restarts.

## Usage

Open a note and run **Mindmap Studio: Open current note as mindmap** from the command palette, or click the ribbon icon. It opens where the *Open in* setting says.
To turn the note's own tab into the map instead, run **Mindmap Studio: Show current note as mindmap in this tab**.

| Action | Keys / mouse |
| --- | --- |
| Select (and jump to it in the open note) | Click, or arrow keys |
| Edit a node in the note | Right-click it → **Show in editor**: the note opens beside the map (or its tab in another pane comes forward) with the cursor on the node's line |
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
| Preview a linked note | Hover a linked node with `Ctrl/Cmd` held (Page Preview core plugin) |
| Label a line | Double-click the line or its label, or `Shift` + `F2` for the line into the selected node; save an empty label to remove it |
| Add a callout | Right-click a node → **Add callout**; drag the bubble to move it, double-click it to edit; **Remove callout** or an empty text removes it |
| Add a note to a node | Right-click it → **Add note**: a note named after the node is created in your default folder for new notes, linked from the node's line, and opened beside the map to type in. Click 📝 to open it again; **Delete note** removes the link and moves the note to the trash |
| Add an image to a node | Select it and paste (`Ctrl/Cmd` + `V`), or drop an image file on it; the file is saved where Obsidian saves attachments. Right-click → **Image size**, **Text above/below image**, **Remove image** (the file is kept) |
| Hide a node (with subtree) | Right-click it → **Hide from mindmap** |
| Show hidden nodes | Right-click → **Show hidden nodes** (faded, this tab only); right-click one → **Show in mindmap** to bring it back |

## Map files

A map file is a map kept apart from your notes. Opening one, from the file explorer or a link, shows the map.

| Command | What it does |
| --- | --- |
| **Create mindmap from current note** | Copies the note's headings and lists into `<note> mindmap.md` beside it and shows it in the same tab. The note is not changed, and later edits to either one do not reach the other |
| **Create new mindmap** | Starts an empty map in your default folder for new notes |
| **Open map file as Markdown** | Shows the file's text in the editor; **Show current note as mindmap in this tab** goes back |

It is an ordinary Markdown file with `mindmap-studio: map` in its properties, so links, backlinks and search work. Remove that property to make it a normal note again. Node notes (📝) are not copied: both maps link to the same ones.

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

## Comments in your note

Line labels, callouts and hidden nodes are stored as Obsidian comments at the end of the node's line, so they stay with the node when you rename or move it, and they do not show in reading view:

```markdown
# Progress %%mindmap: hide%%
- Vision %%edge: used for%%
## How a measurement becomes a residual %%callout dx=120 dy=-40: residual = predicted − actual%%
```

A node's note is a normal link at the end of its line whose text is 📝, so Obsidian keeps it up to date when you rename or move the note, and it is clickable in reading view:

```markdown
## How a measurement becomes a residual [[How a measurement becomes a residual|📝]]
```

A node's image is an ordinary embed at the start or the end of its line; the order on the line is the order in the node box (image on top, or text on top), and `|width` sets its width:

```markdown
- ![[Pasted image 20261207101500.png]] corner
- corner ![[corner.png|400]]
```

You can also type these comments and links yourself in the editor; delete one to remove the label or callout, or show the node again. `dx`/`dy` is where you dragged the callout, relative to the node; without it the callout sits above the node.

## Notes

- Desktop only.
- The plugin does not use the network and collects no data.
- Nodes show plain text; links show their display text.

## License

[MIT](LICENSE) © Jay Tu
