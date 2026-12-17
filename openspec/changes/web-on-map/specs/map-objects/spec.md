## MODIFIED Requirements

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

## ADDED Requirements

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
