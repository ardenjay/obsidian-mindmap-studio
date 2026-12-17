## Context

The map is an SVG that is emptied and redrawn on every change. Everything on it belongs to a node line. Any
text after the last node counts as that node's content, so it moves and is deleted with it. Undo keeps
snapshots of the whole file.

Checked in Obsidian 1.15.1 with a throwaway vault: links inside a `%% … %%` block are indexed, and renaming
the image or video updates them, also when the block holds a JSON code fence.

## Goals / Non-Goals

**Goals:** place material anywhere without touching the source note; keep automatic layout and folding.

**Non-Goals:** web pages, YouTube and lines between objects (step 3); PDF and audio; moving the tree out of an
object's way; selecting several objects; grouping; changing which object is on top; objects on ordinary notes.

## Decisions

1. **Only map files have objects.** Otherwise a note would again have to accommodate its map. On another
   note's map, dropping a file in empty space shows a notice that names *Turn current note into a map file* and
   *Create mindmap from current note*. The first only sets the frontmatter marker, with our own line edit:
   Obsidian's `processFrontMatter` would rewrite the formatting of the other properties. The marker alone adds
   no object block; the block appears with the first object and goes with the last.
2. **One block at the end of the file.** Links stay outside the JSON, because Obsidian does not update
   links written inside it. One object per line keeps diffs and sync conflicts small.

   ````
   %%mindmap-objects
   m1: [[corner.png]]
   m2: [[demo.mp4]]
   ```json
   {
   "m1": { "x": 420, "y": -130, "w": 300, "h": 200 },
   "m2": { "node": "n1", "x": 160, "y": 40, "w": 320, "h": 180 }
   }
   ```
   %%
   ````

   Frontmatter was rejected: it also updates links, but fills the Properties panel with coordinates.
3. **The block is not part of the tree.** The parser skips it and ends the last node before it. Edits lift it
   out, run on the rest and put it back at the end, so no node edit can move or delete it. Text someone
   adds after the block is still read.
4. **Unknown data survives.** Unknown keys are written back unchanged. If the JSON cannot be read, no
   objects are drawn, a notice says so, and object edits are refused instead of overwriting the block.
5. **Positions are the object's centre, in map units.** For a free object they are measured from the root's
   centre, for an attached one from its node's centre. Both width and height are stored, so the size is
   known before the file has loaded.
6. **Attached objects name their node by an id on its line:** `%%mindmap: id=n1%%`, peeled off like the other
   trailing comments and written only when something is attached. It survives renames, moves and edits in
   the editor. The node's text or position in the tree would not. Step 3 needs the same ids for lines.
   If two lines carry one id, the first one has it.
7. **Attaching is explicit:** *Attach to a node…* in the object's menu, then click the node. Attaching by
   dropping an object on a node was rejected: it would happen by accident, and cover the node. A thin
   dashed line behind the nodes shows the link. *Detach* leaves the object where it is.
8. **Losing the node.** Deleting a node on the map also removes the objects attached to its subtree, in the
   same undo step; files are kept. If the id disappears by an edit elsewhere, the object is drawn as a free
   one so it is never lost from sight.
9. **Objects are HTML in a layer over the SVG** that shares its pan and zoom. The layer is updated in place,
   by object id, because redrawing it would restart a playing video. SVG `foreignObject` was rejected for
   that reason. Step 3's web pages need the same layer.
10. **No visible resize handles.** The user rejected handles on node images as ugly (2026-12-10). A selected
    object gets a thin outline; its edges and corners change the cursor and can be dragged. The aspect
    ratio is always kept.
11. **Snapping:** the edges and centre snap to those of nodes and other objects within 6 screen pixels, with
    a guide line; otherwise to a 20-unit grid. Holding Alt turns it off.
12. **Videos** show their first frame and can be dragged like images. Double-click starts playing with the
    usual controls, which then receive the mouse; clicking elsewhere on the map pauses and returns to
    dragging. Nothing plays by itself. Types: mp4, webm, ogv, mov, mkv; one that cannot be decoded shows its
    file name.
13. **First size:** images as in node images (at most 240 wide), videos 320 wide.

## Risks / Trade-offs

- A free object is not moved when the tree grows over it → intended; attach it to a node to keep it near.
- Objects cover nodes they overlap → the object can be dragged away; nodes stay reachable by keyboard.
- The block is visible as a comment when the file is opened as Markdown → it is at the very end.
- A drag from Obsidian's own file explorer uses `app.dragManager`, which is not a documented API → without it,
  the menu and drops from the desktop still work; covered by e2e.
