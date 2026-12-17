# map-objects Specification

## Purpose

Images, videos, web pages and YouTube videos placed anywhere on a map file: storing, drawing, adding, moving, resizing, attaching to nodes, playing and using them.

## Requirements

### Requirement: Object storage
A map file SHALL store its free objects in one `%%mindmap-objects … %%` block at its end: each file as a wiki
link, each web page as a link to its address, and positions and sizes as JSON. Renaming or moving a file in
Obsidian SHALL keep its object. The block SHALL NOT appear as a node or belong to one, and node edits SHALL leave
it unchanged and last. Removing the last object SHALL remove the block.

#### Scenario: Deleting the last node
- **WHEN** a map file has objects and the user deletes the last node
- **THEN** the free objects are still on the map

#### Scenario: Renamed file
- **WHEN** `corner.png` is on a map and is renamed to `wall.png` in Obsidian
- **THEN** the map still shows it at the same place and size

#### Scenario: Address kept as given
- **WHEN** the user places `https://example.com/a%2Fb?q=(x)` and reopens the map
- **THEN** the same address is loaded

### Requirement: Unreadable object data
When the block's JSON cannot be read, the map SHALL draw its nodes, show a notice and refuse object edits. It
MUST NOT overwrite the block. Data the plugin does not know SHALL be kept when it writes the block.

#### Scenario: Broken by a sync conflict
- **WHEN** the JSON is incomplete and the user drops an image in empty space
- **THEN** a notice says the object data cannot be read, and the file is unchanged

### Requirement: Add images and videos
On a map file, dropping an image or video file in empty space, from the desktop or Obsidian's file explorer,
SHALL place it there. Pasting an image with no node or only the root selected SHALL place it at the pointer, and
*Add image or video…* SHALL offer the vault's files. Files from outside the vault SHALL be saved where
Obsidian's attachment setting says. Each addition SHALL be one undoable edit.

#### Scenario: Drop from the desktop
- **WHEN** the user drops `demo.mp4` from the desktop in empty space
- **THEN** the file is saved as an attachment and the video appears where it was dropped, 320 wide

#### Scenario: Drop on a node
- **WHEN** the user drops an image on a node
- **THEN** it becomes the node's image, as before

### Requirement: Ordinary notes get no objects
On the map of a note that is not a map file, dropping or pasting in empty space SHALL leave the note
unchanged and show a notice naming *Turn current note into a map file* and *Create mindmap from current note*. The menu item SHALL NOT be offered.

#### Scenario: Drop on a note's map
- **WHEN** the user drops an image in empty space on the map of an ordinary note
- **THEN** the notice appears, the note is unchanged and no attachment is saved

### Requirement: Draw objects
Objects SHALL be drawn over the tree at their stored place and size, follow pan and zoom, and be included when
the map is fitted on open. They SHALL NOT change the tree's layout. A file that is missing or cannot be shown
SHALL appear as a placeholder with its name. A change to the tree MUST NOT restart a playing video.

#### Scenario: Missing file
- **WHEN** an object's file was deleted
- **THEN** a placeholder with the file name is drawn at the same place and size

### Requirement: Move and resize objects
Dragging an object SHALL move it, and dragging its edge or corner SHALL resize it: with its aspect ratio kept, or
for a web page freely, down to 120 × 80. Releasing SHALL write one undoable edit; Esc SHALL cancel. A selected
object SHALL have a thin outline and no handles. Delete SHALL remove the selected object from the map but keep
its file.

#### Scenario: Resize
- **WHEN** the user drags the right edge of a 300 × 200 image until it is 450 wide, with Alt held
- **THEN** it is 450 × 300 and its left edge has not moved

#### Scenario: Resize a web page
- **WHEN** the user drags the right edge of a 480 × 360 web page until it is 600 wide, with Alt held
- **THEN** it is 600 × 360

#### Scenario: Remove
- **WHEN** the user selects an object and presses Delete
- **THEN** it disappears, its file still exists, and undo brings it back

### Requirement: Snapping
While an object is moved or resized, its edges and centre SHALL snap to those of nodes and other objects within 6
screen pixels, showing a guide line, and otherwise to a 20-unit grid. Holding Alt SHALL turn snapping off.

#### Scenario: Line up with another image
- **WHEN** the left edge of a dragged image comes within 6 pixels of another image's left edge
- **THEN** the two edges line up and a guide line shows it

### Requirement: Attach objects to nodes
An object's menu SHALL offer *Attach to a node…*, after which clicking a node attaches it without moving it, and
Esc cancels; an attached object SHALL offer *Detach*. It SHALL keep its distance from the node when the node
moves, and SHALL NOT be drawn when the node is not drawn. A thin line SHALL join the two.

#### Scenario: The node moves
- **WHEN** a video is attached to a node and the node is dragged to another branch
- **THEN** the video is at the same distance from the node at its new place

#### Scenario: Folded away
- **WHEN** the parent of a node with an attached image is folded
- **THEN** the image is not drawn, and unfolding brings it back

### Requirement: Objects whose node is gone
Deleting a node on the map SHALL also remove the objects attached to it and its descendants, in the same undo
step, and keep their files. When the node disappears by an edit elsewhere, its objects SHALL be drawn as
free objects.

#### Scenario: Delete and undo
- **WHEN** the user deletes a node with an attached image and then undoes it
- **THEN** both the node and the image are back

### Requirement: Play videos
A video SHALL show its first frame and SHALL NOT play by itself. Double-clicking it SHALL play it on the map with
playback controls, which then receive the mouse. Clicking elsewhere on the map SHALL pause it.

#### Scenario: Play
- **WHEN** the user double-clicks a video and then drags its time slider
- **THEN** the video plays from the chosen time and does not move on the map

### Requirement: Add web pages
On a map file, pasting a single `http` or `https` address with no node or only the root selected, or dropping a link
in empty space, SHALL place that page there, and *Add web page…* SHALL ask for an address. Each addition SHALL be
one undoable edit. On an ordinary note's map the note SHALL stay unchanged, with the same notice as for images.

#### Scenario: Paste an address
- **WHEN** no node is selected and the user pastes `https://en.wikipedia.org/wiki/Mind_map`
- **THEN** the page appears at the pointer, 480 × 360

#### Scenario: Text that is not only an address
- **WHEN** the user pastes `see https://example.com`
- **THEN** nothing is added

### Requirement: Show web pages
A web page object SHALL show the live page, scaled with the map. It SHALL be loaded when it first comes into view,
and a change to the tree MUST NOT reload it. Before that, or when it cannot load, a card SHALL show its address. The
page MUST NOT be able to replace Obsidian's window. Its menu SHALL offer *Open in browser* and *Copy address*.

#### Scenario: Out of view
- **WHEN** a map is opened with a page far outside the view
- **THEN** that page is not requested until the user moves the map to it

#### Scenario: Page that tries to take over
- **WHEN** a placed page tries to navigate the top window
- **THEN** Obsidian stays as it is

### Requirement: Use a web page on the map
A web page SHALL NOT receive the mouse until it is double-clicked: dragging moves it and the wheel zooms the map.
After a double-click the page SHALL receive the mouse and keyboard, and SHALL be marked by an outline. Clicking
elsewhere on the map SHALL end this.

#### Scenario: Scroll the page
- **WHEN** the user double-clicks a page and turns the wheel over it
- **THEN** the page scrolls and the map does not zoom

### Requirement: YouTube videos
A YouTube address SHALL be shown as the embedded player, at the start time in the address, with its ratio kept. It SHALL
NOT play by itself. Double-clicking SHALL play it, and clicking elsewhere on the map SHALL pause it.

#### Scenario: Short address
- **WHEN** the user pastes `https://youtu.be/aqz-KE-bpKQ?t=30` with no node selected
- **THEN** the video appears 320 × 180, and a double-click plays it from 0:30
