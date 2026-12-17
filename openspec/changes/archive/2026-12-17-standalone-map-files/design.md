## Context

The view already draws and edits any Markdown file. What is missing is a file that belongs to the map,
and a way for Obsidian to open such a file as a map.

## Goals / Non-Goals

**Goals:** leave the source note untouched; reuse the parser, editing, layout and folding as they are.

**Non-Goals:** syncing a map with its source note; refreshing a map from the note; freely placed objects
(steps 2 and 3); converting notes that already hold images or line text.

## Decisions

1. **A map is a `.md` file, not `.canvas` or a custom extension.** Obsidian then indexes its links, so
   search and backlinks work and renaming an image or note updates the map. `.canvas` has fixed
   coordinates and no tree; a custom extension would need its own link updating.
2. **Marker: `mindmap-studio: map` in the frontmatter.** Like the existing `mindmap-left` keys, it
   survives renames and sync. Any other value, or no key, means an ordinary note.
3. **Opening: wrap `WorkspaceLeaf.setViewState`.** When a marked file is about to open as Markdown, the
   view type is replaced by the mindmap view. Swapping after `file-open` was rejected because the editor
   would flash first and leave an extra history entry. The wrapper is removed on unload and passes every
   other call through unchanged.
4. **Explicit Markdown opens bypass the swap.** *Open map file as Markdown* and *Show in editor* must
   reach the editor, so they mark that one call as deliberate. A tab already showing the file in the
   editor is also left alone, so switching between editing and reading view works. *Show current note as
   mindmap in this tab* (open-in-current-tab) goes back to the map.
5. **Only node lines are copied.** Headings and list items go over with their trailing data (images, line
   text, callouts, note links); paragraphs, code and tables do not, because the map never shows them.
   Footnote definitions used by the copied nodes go too, since labels display them. Pinned sides are
   copied from the frontmatter; other frontmatter is not.
   Code-line notes, which the map leaves out as well, are not copied.
   A top-level list that is indented in the note is moved to column 0: without the paragraph that
   separated it from the list above, it would otherwise become that list's child.
6. **Heading links stay as they are; block links may go back to the source.** The copy holds the same
   headings, so `[[#Heading]]` keeps jumping inside the map. `[[#^id]]` is pointed at the source note when
   the block was not copied.
7. **The source is recorded as `mindmap-source: "[[VIO]]"`.** In the frontmatter it is a real link that
   Obsidian keeps current, and it does not add a node to the map.
8. **Names:** `<note> mindmap.md` in the note's folder; a new map is `Untitled mindmap.md` in Obsidian's
   default location for new notes. If the name is taken a number is added. Nothing is ever overwritten.

## Risks / Trade-offs

- `setViewState` is public, but wrapping it is not an official extension point → keep the wrapper small
  and cover it in the e2e run against the real app.
- Later additions to the note do not reach the map → intended; the user can create another map.
- Without the plugin a map file opens as ordinary Markdown → its content stays readable.
- Node notes (📝) are separate files, and the copy links to the same ones → both maps show the same node
  note, and deleting it from one removes it for the other. Copying those files too was rejected because
  it would fill the vault with duplicates.
