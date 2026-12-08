## ADDED Requirements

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
