# Mindmap Studio

Editable mindmaps from your notes' headings and lists.

![Mindmap Studio](docs/screenshot.png)

Mindmap Studio shows a Markdown file as a mindmap: `#` headings and nested `-` lists become nodes. Edit the map directly, and every change is written back to the file as plain Markdown, touching only the lines you changed.

## Two kinds of map

| | Map of a note | Map file |
| --- | --- | --- |
| What it is | Another view of a note you also read and write as text | A file that is a map first, marked `mindmap-studio: map` in its properties |
| Opening it, or following a link to it | Shows the text; the map opens with a command | Shows the map |
| Nodes, labels, callouts, images in nodes | Yes, saved in the note | Yes, saved in the map file |
| Images, videos, web pages and arrows anywhere on the map | No, so the note stays free of them | Yes |
| How to get one | Run **Open current note as mindmap** on any note | Run **Create mindmap from current note**, **Turn current note into a map file** or **Create new mindmap** |

## Features

- **Any note works.** A note needs no special syntax or frontmatter to be shown as a map. Headings and lists (including numbered lists and `- [ ]` tasks) become nodes; paragraphs, code blocks and tables stay attached to the node above them.
- **Or a map of its own.** Make a separate map file from a note, so that what you do on the map stays out of the note, or turn the note itself into a map file.
- **Images and videos anywhere.** On a map file, drop pictures and clips into empty space, as on a whiteboard. Resize them, let them snap into line, play videos in place, or attach one to a node so that it moves and folds with it.
- **Web pages and YouTube.** On a map file, paste an address to place the live page or video on the map. Double-click to use it.
- **Arrows between anything.** On a map file, draw an arrow from any node, image or page to any other, with a label if you like. The tree does not change.
- **Balanced layout.** The root sits in the middle and top-level branches are split across both sides automatically. They follow the note clockwise: top right, bottom right, bottom left, top left. Below them, children go from top to bottom on both sides.
- **Edit on the map.** Rename, add, delete, reorder and indent/outdent nodes; undo and redo.
- **Drag and drop with preview.** Drop on a node's top or bottom edge to place it above or below, on its middle to make it a child, or into empty space next to a node. A preview shows where the node will land before you release.
- **Drag to the other side.** Dragging a top-level node to the left or right keeps it there, and automatic balancing stops: every other top-level node stays on the side it is on.
- **Minimal diffs.** Only the edited lines change; list markers, indentation and blank lines elsewhere are preserved.
- **Stays in sync.** Edits in the editor update the map immediately.
- **Links in nodes.** `[[wikilinks]]` are clickable and open what the target is: a map file as a mindmap, any other note as text. Back returns to the map.
- **Colours by tag.** A node with a `#tag` takes that tag's colour, so nodes of one kind stand out wherever they are in the tree. Every tag has a colour by itself; right-click a tagged node → **Colour of #tag…** to choose another, for every map. Shift + click several nodes to tag them at once.
- **Labels on lines.** Write a short label on the line between two nodes, drawn like connector text in draw.io: no box, the line breaks around the text.
- **Jump to the section.** Clicking a node (or moving to it with the arrow keys) scrolls the note's open editor to that line and outlines the section in yellow for a moment. A note behind another tab is brought to the front. The map keeps focus, so you can keep navigating.
- **Callouts.** Add a speech-bubble note that points at a node, for a formula or a side remark that should not be a child node. Drag it wherever you like; it stays there.
- **Node notes.** Give a node its own note for longer writing. A 📝 icon on the node opens it in a pane beside the map, ready to type in.
- **Images in nodes.** Paste a screenshot onto a node (or drop an image file on it), as in XMind. The picture sits in the node box with the text above or below it, and shows in the Markdown too.
- **Hide nodes.** Leave bookkeeping sections (progress, review dates…) out of the map without removing them from the note. Hidden nodes can be shown faded and brought back at any time.
- **Use the selection.** The selected node's Markdown, with its children, becomes the page's text selection: `Ctrl/Cmd` + `C` copies it, and plugins that read the current selection (such as AI chat sidebars) receive it.
- **Remembers your view.** Zoom, position and folded branches are kept when you go Back and Forward and when Obsidian restarts.

## Usage

Open a note and run **Mindmap Studio: Open current note as mindmap** from the command palette, or click the ribbon icon. It opens where the *Open in* setting says.
To show the map in the note's own tab instead, run **Mindmap Studio: Show current note as mindmap in this tab**. Neither changes the note. A map file needs no command: click it in the file explorer.

| Action | Keys / mouse |
| --- | --- |
| Select (and jump to it in the open note) | Click, or arrow keys |
| Edit a node in the note | Right-click it → **Show in editor**: the note opens beside the map (or its tab in another pane comes forward) with the cursor on the node's line |
| Rename | Double-click or `F2`; `Enter` to save, `Esc` to cancel |
| Add child / sibling | `Tab` / `Enter`. The sibling comes next in the note: below the node, or above it for a top-level node on the left |
| Delete (with subtree) | `Delete` |
| Move up / down | `Alt` + `↑` / `↓` |
| Indent / outdent | `Alt` + `→` / `←` |
| Fold / unfold | `Space`, or click the dot next to a node |
| Pick several nodes | `Shift` + click (the node selected before is picked too); a plain click or `Esc` drops them |
| Tag nodes | Right-click a node, or one of the picked nodes → **Add tag…** writes `#tag` at the end of each line; **Remove #tag** takes it off. One undo brings it back. **Colour of #tag…** picks the tag's colour for every map |
| Fold / unfold everything | **Collapse all** / **Expand all** in the tab's header, beside its ⋮ menu (also commands, so they can have hotkeys). Collapse all keeps the first level in view |
| Undo / redo | `Ctrl/Cmd` + `Z` / `Ctrl/Cmd` + `Shift` + `Z` |
| Pan / zoom | Drag the background / mouse wheel |
| Cancel a drag | `Esc` |
| Follow a `[[link]]` | `Ctrl/Cmd` + click the node, or click its ↗ badge (same tab; `Back` returns). A map file opens as a map, any other note as text at the linked heading |
| Follow in a new tab | `Ctrl/Cmd` + `Shift` + click, or middle-click the ↗ badge |
| Open a web address | A node can hold `https://…`, `<https://…>` or `[label](https://…)`; it is underlined, and `Ctrl/Cmd` + click or the ↗ badge opens it in your browser. A node with several links shows a menu |
| Insert a link | Type `[[` while renaming a node and pick a note |
| Preview a linked note | Hover a linked node with `Ctrl/Cmd` held (Page Preview core plugin) |
| Label a line | Double-click the line or its label, or `Shift` + `F2` for the line into the selected node; save an empty label to remove it |
| Add a callout | Right-click a node → **Add callout**; drag the bubble to move it, double-click it to edit; **Remove callout** or an empty text removes it |
| Add a note to a node | Right-click it → **Add note**: a note named after the node is created in your default folder for new notes, linked from the node's line, and opened beside the map to type in. Click 📝 to open it again; **Delete note** removes the link and moves the note to the trash |
| Add an image to a node | Select it and paste (`Ctrl/Cmd` + `V`), or drop an image on it from the desktop or the file explorer; a new file is saved where Obsidian saves attachments. Right-click → **Image size**, **Text above/below image**, **Remove image** (the file is kept) |
| Hide a node (with subtree) | Right-click it → **Hide from mindmap** |
| Show hidden nodes | Right-click → **Show hidden nodes** (faded, this tab only); right-click one → **Show in mindmap** to bring it back |

## Map files

A map file opens as a map wherever you open it: from the file explorer, the quick switcher or a link.

| Command | What it does |
| --- | --- |
| **Create mindmap from current note** | Copies the note's headings and lists into `<note> mindmap.md` beside it and shows it in the same tab. The note is not changed, and later edits to either one do not reach the other |
| **Turn current note into a map file** | Makes the note itself a map file, without a copy: adds `mindmap-studio: map` to its properties and changes nothing else |
| **Create new mindmap** | Starts an empty map in your default folder for new notes |
| **Open map file as Markdown** | Shows the file's text in the editor; **Show current note as mindmap in this tab** goes back |

It is still an ordinary Markdown file, so links, backlinks and search work. Remove the `mindmap-studio` property to make it a normal note again. **Create mindmap from current note** does not copy node notes (📝): both maps link to the same ones.

### Images, videos and web pages on a map file

| Action | Keys / mouse |
| --- | --- |
| Add | Drop an image or video in empty space, from the desktop or the file explorer; paste an image with no node, or only the root, selected; or right-click empty space → **Add image or video…** |
| Add a web page or YouTube video | Copy its address and paste it with no node, or only the root, selected; drop a link from a browser in empty space; or right-click empty space → **Add web page…** |
| Move, resize | Drag its middle, or an edge or corner. It snaps to nodes, other objects and a grid; hold Alt to turn that off. Images and videos keep their shape, a web page can have any |
| Attach to a node | Right-click it → **Attach to a node…**, then click the node. It then moves, folds and hides with the node; **Detach** undoes it |
| Play a video | Double-click it; click elsewhere on the map to pause |
| Use a web page | Double-click it: it gets an outline, and the mouse and keyboard work inside it. Click elsewhere on the map to stop. Until then, dragging moves it and the wheel zooms the map. Right-click → **Open in browser**, **Copy address** |
| Remove | Select it and press Delete. The file stays in the vault |

Deleting a node also removes what is attached to it from the map; undo brings both back. On the map of an ordinary note, dropping a file in empty space changes nothing and tells you how to get a map file.

### Arrows on a map file

| Action | Keys / mouse |
| --- | --- |
| Draw | Right-click a node, the root, an image, a video or a web page → **Draw arrow to…**, then click what it should point to. `Esc` cancels |
| Label | Double-click the arrow; an empty label removes it |
| Change | Right-click it → **Reverse direction**, **Heads** (end, both, none) |
| Remove | Click it and press Delete, or right-click → **Remove arrow** |

An arrow follows its two ends and goes round what is between them. It is hidden while one end is folded away, and goes when you delete a node or object it belongs to; undo brings both back.

## Settings

| Setting | Options |
| --- | --- |
| Layout | Balanced (both sides), Right only |
| Open in | Split pane, New tab, Current tab |
| Fit on open | Zoom out so the whole map is visible |
| Theme | Business navy, Obsidian accent, Colorful branches |
| Font size | Small, Medium, Large |
| Spacing | Compact, Normal, Loose |
| Colour nodes by tag | On or off. Below it, set a colour for a tag; a nested tag such as `#topic/sub` uses the colour set for `#topic` |

## Frontmatter

When you drag a top-level node to a side (in the balanced layout), the plugin records which side each top-level node is on in the frontmatter, so your arrangement is kept:

```yaml
mindmap-left:
  - Video
mindmap-right:
  - Actions
  - Notes
```

Remove these properties to return to automatic balancing. In the "Right only" layout nothing is written.

## What is written in the file

To have another AI read or write maps, give it [docs/for-ai.md](docs/for-ai.md): the whole file format, with examples and what to leave alone.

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

A map file with images, videos, web pages or arrows also ends with one block that holds their links, places and sizes, and what each arrow joins. It is a comment, so reading view does not show it. Files are ordinary links there, so renaming or moving them in Obsidian keeps them on the map. The block appears with the first of these and goes with the last. A node that something is attached to, or that an arrow joins, gets an `id` comment on its line:

````markdown
- corner %%mindmap: id=n1%%

%%mindmap-objects
m1: [[corner.png]]
m2: [[demo.mp4]]
m3: [en.wikipedia.org/wiki/Mind_map](<https://en.wikipedia.org/wiki/Mind_map>)
```json
{
"m1": { "x": 420, "y": -130, "w": 300, "h": 200 },
"m2": { "node": "n1", "x": 160, "y": 40, "w": 320, "h": 180 },
"m3": { "x": -500, "y": 0, "w": 480, "h": 360 },
"a1": { "from": "n1", "to": "m3", "label": "see" }
}
```
%%
````

You can also type the labels, callouts, `hide` comments and links yourself in the editor; delete one to remove the label or callout, or show the node again. `dx`/`dy` is where you dragged the callout, relative to the node; without it the callout sits above the node.

## Notes

- Desktop only.
- The plugin collects no data, and uses the network only for the web pages and YouTube videos you place on a map file yourself. Each is loaded from its site when it comes into view, as in a browser. Anyone who opens the map file with this plugin loads them too.
- A web page on a map cannot replace Obsidian's window or read your notes. Some sites may refuse to be shown; **Open in browser** always works.
- Nodes show plain text; links show their display text.
- Videos play if Obsidian can decode them. One that it cannot, and a file that is missing, shows as a box with its name.

## License

[MIT](LICENSE) © Jay Tu
