# map-arrows Specification

## Purpose

Arrows between any two things on a map file - nodes, the root, images, videos and web pages: storing, drawing, adding, labelling, changing and removing them, without changing the tree.

## Requirements

### Requirement: Arrow storage
A map file SHALL store each arrow as an entry in its `%%mindmap-objects … %%` block, naming its two ends by node id,
object id or `root`. A node SHALL get an id on its line when an arrow first needs it, and lose it when nothing uses it.
Entries and keys the plugin does not know SHALL be kept. The block SHALL stay while it holds an object or an arrow.

#### Scenario: Node renamed and moved
- **WHEN** an arrow joins two nodes and one of them is renamed and moved to another branch in the editor
- **THEN** the arrow still joins the same two nodes

### Requirement: Draw an arrow
On a map file, the menu of a node, the root or an object SHALL offer *Draw arrow to…*, after which a click on another
node or object SHALL add an arrow from the first to the second as one undoable edit, and Esc SHALL cancel. The same
arrow SHALL NOT be added twice. On the map of an ordinary note the item SHALL NOT be offered.

#### Scenario: Across branches
- **WHEN** the user chooses Draw arrow to… on one node and clicks a node in another branch
- **THEN** an arrow from the first to the second is shown, and no node has moved

#### Scenario: To an image
- **WHEN** the user chooses Draw arrow to… on a node and clicks a free image
- **THEN** an arrow from the node to the image is shown

### Requirement: Arrow appearance
Arrows SHALL be curves between the facing sides of what they join, going round others in the way where there is
room, over the lines of the tree and behind nodes and objects, in a style distinct from both tree lines and attachment lines. They SHALL follow their ends, also while an
object is dragged, and SHALL NOT change the layout. An arrow SHALL be drawn only when both ends are drawn.

#### Scenario: An end is folded away
- **WHEN** the parent of one end is folded
- **THEN** the arrow is not drawn, and unfolding brings it back

#### Scenario: Between siblings
- **WHEN** an arrow joins the first and third of three siblings
- **THEN** it bows out beside them and does not run through the second

#### Scenario: Between the two sides of the root
- **WHEN** an arrow joins a node left of the root and one right of it
- **THEN** it goes over or under the root, and its label can be read

### Requirement: Edit arrows
Clicking an arrow SHALL select it. Double-clicking SHALL edit its label in place, and an empty label SHALL remove it. Its
menu SHALL offer editing the label, reversing the direction, a head at the end, at both ends or at neither, and
removal. Each SHALL be one undoable edit.

#### Scenario: Label
- **WHEN** the user double-clicks an arrow, types `causes` and presses Enter
- **THEN** `causes` is shown in the middle of the arrow

#### Scenario: Two-way
- **WHEN** the user chooses a head at both ends
- **THEN** the arrow has a head at each end

### Requirement: Remove arrows
Delete SHALL remove the selected arrow and nothing else. Deleting a node or object on the map SHALL also remove the
arrows of everything deleted with it, in the same undo step. When an end disappears by an edit elsewhere, the arrow SHALL
NOT be drawn and its data SHALL be kept.

#### Scenario: Delete a branch
- **WHEN** the user deletes a node whose child has an arrow to another branch, and then undoes it
- **THEN** the arrow disappears with the node and comes back with it
