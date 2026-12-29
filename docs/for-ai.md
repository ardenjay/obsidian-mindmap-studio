# Mindmap Studio file format, for an AI that edits the files

You do not click the map. You read and write the Markdown file, and Obsidian draws the map from it. This page says
what each part of the file means, with one example of each, and what to leave alone.

## 1. Which files are maps

- **Any note** can be shown as a map. Its headings and list items are the nodes.
- **A map file** is a note whose frontmatter has `mindmap-studio: map`. It opens as a map, and only a map file can
  hold images, videos, web pages and arrows placed freely on the map (section 6).

```markdown
---
mindmap-studio: map
---
```

## 2. Nodes

- **The root** is the file name, without `.md`. It is not written in the file. Do not add a line for it.
- **Headings** (`#` to `######`) and **list items** (`-`, `*`, `+`, `1.`, `1)`) are nodes. Nothing else is.
- **The tree:** a heading holds the headings of lower levels and the lists under it, until the next heading of the same or
  a higher level. A list item holds the items indented under it. A list directly under the frontmatter, or before the
  first heading, hangs from the root.
- **Text that is not a node** (paragraphs, code blocks, tables, block quotes) belongs to the node above it. It is not
  drawn, and it moves with that node.
- **Tasks:** `- [ ] text` is drawn with ☐, `- [x] text` with ☑ and struck through.
- **Order:** the first-level nodes go round the root clockwise in the order of the file: top right, bottom right,
  bottom left, top left. Children go from top to bottom.

```markdown
# Research
- Interviews
  - [x] Five users
  - [ ] Notes
# Design
Paragraphs here belong to Design and are not drawn.
```

## 3. What a node's text can hold

All of these are drawn inside the node and still read as normal Markdown in Obsidian.

| Write | The map shows |
| --- | --- |
| `**bold**`, `*italic*`, `~~struck~~`, `==marked==`, `` `code` `` | The text without the marks |
| `[[Note]]`, `[[Note#Heading]]`, `[[Note\|label]]` | A link with a ↗ badge; it opens the note |
| `https://example.com`, `<https://example.com>`, `[label](https://example.com)` | A link that opens the browser |
| `#tag`, `#topic/sub` | The node in that tag's colour; nodes with the same first tag share a colour |
| `$E = mc^2$` | A formula |
| `[^1]` with a `[^1]: …` line anywhere in the note | A footnote mark; its text shows on hover |
| `![[picture.png]] text` or `![[picture.png\|240]] text` | The picture above the text (`\|240`: width) |
| `text ![[picture.png]]` | The picture below the text |

A tag is `#` after the start or a space, then letters, digits, `_`, `-` or `/`, not only digits. `issue #12` is not
a tag. Use tags to mark nodes in different branches as one kind.

## 4. Comments at the end of a node's line

These are Obsidian comments, hidden in reading view. They go at the very end of the node's line, after the text,
in any order. Do not put `%%` inside them.

| Comment | Meaning |
| --- | --- |
| `%%edge: because%%` | A label on the line from the parent to this node |
| `%%callout: a remark%%` | A speech bubble beside the node; `%%callout dx=120 dy=-40: …%%` once it was moved |
| `%%mindmap: hide%%` | The node and everything under it are left out of the map |
| `%%mindmap: id=n1%%` | The node's id, written by the plugin for arrows and attached objects (section 6) |

A list item that starts with `Line 4:` or `Lines 5-8:` (notes about lines of code) is also left out of the map.

A node can have a **note of its own**: a link whose text is 📝 at the end of the line, `[[Plan details|📝]]`. The map
shows a 📝 icon that opens it.

```markdown
- Cause %%edge: because%%
  - Effect %%callout: measured twice%%
- Progress %%mindmap: hide%%
- Plan [[Plan details|📝]]
```

## 5. Frontmatter the plugin writes

```yaml
mindmap-left:
  - Timeline
mindmap-right:
  - Research
```

These list first-level nodes by their exact text and keep them on that side. Without them the plugin balances the
sides itself. When you rename a first-level node listed here, rename it in the list too, or remove both lists to let
the plugin balance again.

## 6. The object block of a map file

Free images, videos, web pages and arrows are in one comment block at the end of a map file:

````markdown
%%mindmap-objects
m1: [[corner.png]]
m2: [Docs](https://example.com/docs)
```json
{
"m1": { "x": 320, "y": -120, "w": 240, "h": 120, "node": null },
"m2": { "x": -40, "y": 30, "w": 480, "h": 360, "node": "n1" },
"a1": { "from": "n1", "to": "root", "label": "feeds", "heads": "end" }
}
```
%%
````

- **Objects** (`m1`, `m2`, …): each has a line before the JSON with its link (a vault file or a web address) and an
  entry with its centre `x`, `y` and size `w`, `h`, in map units. The centre is measured from the root's centre, or,
  when `node` names a node id, from that node's centre; then it moves and folds with the node.
- **Arrows** (`a1`, …): `from` and `to` are a node id (`n1`, from `%%mindmap: id=n1%%`), `root`, or an object id.
  `heads` is `end`, `both` or `none`; `label` is optional.
- Keep one entry per line, keep the JSON valid, and keep the block last in the file.

## 7. Do and do not

- **Do** change only the lines you mean to: the plugin writes small diffs and expects the rest of the file to stay as
  it is.
- **Do** add nodes as headings or list items, with the indentation of their siblings.
- **Do not** remove or change `%%mindmap: id=…%%` comments, or the ids in the object block. Arrows and attached objects
  find their nodes by them.
- **Do not** give two lines the same id. When you copy a line that has one, take the comment off the copy.
- **Do not** write `%%` inside a comment, a label or the JSON.
- **Do not** move the object block, or put text after it.
- **To delete a node** that has an id, also delete the arrows that name it and the objects attached to it, or leave
  the node and hide it with `%%mindmap: hide%%`.

## 8. A whole example

````markdown
---
mindmap-studio: map
mindmap-right:
  - Research
---
# Research #phase
- Interviews %%mindmap: id=n1%%
  - [x] Five users
  - [ ] Notes [[Interview notes|📝]]
# Design #phase
- Sketches %%edge: from interviews%%
  - See https://example.com/style_guide.
# Risks
- Late data #risk %%callout: ask the vendor%%
- Budget #risk
# Bookkeeping %%mindmap: hide%%
- Review on Friday

%%mindmap-objects
m1: [Style guide](https://example.com/style_guide)
```json
{
"m1": { "x": 0, "y": 40, "w": 480, "h": 360, "node": "n1" },
"a1": { "from": "n1", "to": "root", "label": "feeds", "heads": "end" }
}
```
%%
````

Research stays on the right side; the plugin places Design and Risks. Research and Design share the colour of
`#phase`, the two risks the colour of `#risk`. Bookkeeping and its child are not drawn. A web page is attached to Interviews, and an arrow
labelled "feeds" goes from Interviews to the root.
