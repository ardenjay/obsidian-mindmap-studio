## ADDED Requirements

### Requirement: Image storage
A heading or list line whose node text is followed by an image embed — `![[<file>]]`,
`![[<file>|<width>]]` or `![<alt>](<path>)` with an image extension (png, jpg, jpeg, gif, webp, svg, bmp,
avif) — SHALL give the node that image. The embed SHALL NOT be part of the node's text and MAY come before
or after edge, callout and hide comments and the note link. Renaming the node SHALL keep it. Embeds of
non-image files and embeds in the middle of the text SHALL stay node text. The root SHALL NOT have an image.

#### Scenario: Image with a width
- **WHEN** a line is `- 牆角 ![[corner.png|200]] %%edge: 例如%%`
- **THEN** the node's text is `牆角`, its image is `corner.png` at width 200, and its edge label is `例如`

#### Scenario: Note embed stays text
- **WHEN** a line is `- see ![[Other note]]`
- **THEN** the node's text is `see ![[Other note]]` and it has no image

### Requirement: Draw node images
A node with an image SHALL show the image inside its box, above the text. Without a width the image SHALL
be at most 240 px wide, keeping its aspect ratio; with a width it SHALL be that wide. While the image
loads, and when its link does not resolve, a placeholder of the same place SHALL be drawn. Boxes SHALL
not overlap once images have loaded.

#### Scenario: Default size
- **WHEN** a node has a 1200 × 600 image with no width
- **THEN** the image is drawn 240 × 120 above the node text

#### Scenario: Missing file
- **WHEN** the embed points at a file that does not exist
- **THEN** the node shows a placeholder with the file name instead of the image

### Requirement: Paste and drop images
With a non-root node selected and no input open, pasting an image (Ctrl/Cmd+V) SHALL save it as an
attachment where Obsidian's attachment setting puts it, named `Pasted image <YYYYMMDDHHmmss>.<ext>`, and
attach it to the node as `![[<link>]]`, replacing any image the node had. Dropping an image file onto a
node SHALL do the same, keeping the file's name. The change to the line SHALL be undoable; undo SHALL
NOT delete the saved file. Pasting anything that is not an image SHALL do nothing on the map.

#### Scenario: Paste a screenshot
- **WHEN** node 牆角 is selected and the user pastes a screenshot
- **THEN** a new file `Pasted image <timestamp>.png` exists and the line becomes `- 牆角 ![[Pasted image <timestamp>.png]]`

#### Scenario: Replace an image
- **WHEN** the user pastes an image on a node that already has one
- **THEN** the old embed is replaced by the new one and the old file is kept

### Requirement: Resize and remove images
The node menu SHALL offer, for a node with an image, sizes Small (120), Medium (240), Large (400) and
Original, written as the embed's width (Original removes it), and Remove image, which removes the embed
but keeps the file. Only the node's line SHALL change.

#### Scenario: Make it large
- **WHEN** the user chooses Image size › Large on `- 牆角 ![[corner.png]]`
- **THEN** the line becomes `- 牆角 ![[corner.png|400]]`

#### Scenario: Remove
- **WHEN** the user chooses Remove image
- **THEN** the line becomes `- 牆角` and `corner.png` still exists
