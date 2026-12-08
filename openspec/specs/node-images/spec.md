# node-images Specification

## Purpose
TBD - created by archiving change node-images. Update Purpose after archive.

## Requirements

### Requirement: Image storage
An image embed — `![[<file>]]`, `![[<file>|<width>]]` or `![<alt>](<path>)` with an image extension (png,
jpg, jpeg, gif, webp, svg, bmp, avif) — at the start of a heading or list line's node text, or right after
it, SHALL give the node that image: at the start the image is placed above the text, at the end below it.
A trailing embed MAY come before or after edge, callout and hide comments and the note link. The embed
SHALL NOT be part of the node's text; renaming the node SHALL keep it where it is. When a line has both a
leading and a trailing image embed, the leading one SHALL be the image and the trailing one SHALL stay text.
Embeds of non-image files and embeds in the middle of the text SHALL stay node text. The root SHALL NOT
have an image.

#### Scenario: Image above the text
- **WHEN** a line is `- ![[corner.png]] 牆角`
- **THEN** the node's text is `牆角` and its image `corner.png` is placed above the text

#### Scenario: Image-only node
- **WHEN** a line is `- ![[corner.png]]`
- **THEN** the node's text is empty and it shows only the image

#### Scenario: Image below the text, with a width
- **WHEN** a line is `- 牆角 ![[corner.png|200]] %%edge: 例如%%`
- **THEN** the node's text is `牆角`, its image is `corner.png` at width 200 placed below the text, and its
  edge label is `例如`

#### Scenario: Note embed stays text
- **WHEN** a line is `- see ![[Other note]]`
- **THEN** the node's text is `see ![[Other note]]` and it has no image

### Requirement: Draw node images
A node with an image SHALL show the image and the text inside one box, stacked in the order they have on
the line. Without a width the image SHALL
be at most 240 px wide, keeping its aspect ratio; with a width it SHALL be that wide. While the image
loads, and when its link does not resolve, a placeholder of the same place SHALL be drawn. Boxes SHALL
not overlap once images have loaded.

#### Scenario: Default size
- **WHEN** a node has a 1200 × 600 image with no width
- **THEN** the image is drawn 240 × 120 in the node box

#### Scenario: Missing file
- **WHEN** the embed points at a file that does not exist
- **THEN** the node shows a placeholder with the file name instead of the image

### Requirement: Paste and drop images
With a non-root node selected and no input open, pasting an image (Ctrl/Cmd+V) SHALL save it as an
attachment where Obsidian's attachment setting puts it, named `Pasted image <YYYYMMDDHHmmss>.<ext>`, and
attach it to the node as `![[<link>]]`, replacing any image the node had and keeping its place; a node
without an image SHALL get it above the text. Dropping an image file onto a
node SHALL do the same, keeping the file's name. The change to the line SHALL be undoable; undo SHALL
NOT delete the saved file. Pasting anything that is not an image SHALL do nothing on the map.

#### Scenario: Paste a screenshot
- **WHEN** node 牆角 is selected and the user pastes a screenshot
- **THEN** a new file `Pasted image <timestamp>.png` exists and the line becomes `- ![[Pasted image <timestamp>.png]] 牆角`

#### Scenario: Replace an image
- **WHEN** the user pastes an image on a node that already has one
- **THEN** the old embed is replaced by the new one and the old file is kept

### Requirement: Text with image nodes
The text of a node with an image SHALL be edited like any node's text (double-click or F2); the editor
SHALL show only the text, and saving SHALL keep the image and its place. The node menu SHALL offer
"Text above image" or "Text below image" (whichever is not current), which moves the embed to the other
end of the node text.

#### Scenario: Type text on an image-only node
- **WHEN** the user presses F2 on `- ![[corner.png]]`, types `牆角` and presses Enter
- **THEN** the line becomes `- ![[corner.png]] 牆角`

#### Scenario: Put the text on top
- **WHEN** the user chooses "Text above image" on `- ![[corner.png]] 牆角 %%edge: 例如%%`
- **THEN** the line becomes `- 牆角 ![[corner.png]] %%edge: 例如%%`

### Requirement: Resize and remove images
The node menu SHALL offer, for a node with an image, sizes Small (120), Medium (240), Large (400) and
Original, written as the embed's width (Original removes it), and Remove image, which removes the embed
but keeps the file. Only the node's line SHALL change.

#### Scenario: Make it large
- **WHEN** the user chooses Image size › Large on `- ![[corner.png]] 牆角`
- **THEN** the line becomes `- ![[corner.png|400]] 牆角`

#### Scenario: Remove
- **WHEN** the user chooses Remove image
- **THEN** the line becomes `- 牆角` and `corner.png` still exists

### Requirement: Image-only nodes keep their note
On a node line with a leading image and no text, a note link right after the image SHALL be the node's
note, shown with the 📝 icon and opened as text beside the map. Typing text into the node SHALL keep the
note link as its note.

#### Scenario: Image and note
- **WHEN** a node line reads `- ![[視覺殘差.svg|502]] [[視覺殘差圖|📝]]`
- **THEN** the node shows the image and the 📝 icon, has no text and no ↗ link, and clicking 📝 opens `視覺殘差圖` as text beside the map

#### Scenario: Typing text
- **WHEN** the user types `殘差` into that node
- **THEN** the line becomes `- ![[視覺殘差.svg|502]] 殘差 [[視覺殘差圖|📝]]`
