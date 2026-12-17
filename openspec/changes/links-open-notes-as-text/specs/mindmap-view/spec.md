## RENAMED Requirements

- FROM: `### Requirement: Follow a link to another mindmap`
- TO: `### Requirement: Follow a link in a node`

## MODIFIED Requirements

### Requirement: Follow a link in a node
Ctrl/Cmd+click on a linked node, or a click on its ↗ badge, SHALL open the link's target in the same tab, and
Obsidian's Back SHALL return to the previous mindmap. Ctrl/Cmd+Shift+click, or a middle-click on the badge,
SHALL open it in a new tab. A plain click SHALL still only select the node. A link to a heading in the note
already shown SHALL only select and centre that heading, keeping undo history and fold state.

#### Scenario: Open and go back
- **WHEN** `Packing list` is an ordinary note and the user Ctrl/Cmd+clicks a node `[[Packing list]]` in the mindmap of `Trip`
- **THEN** the same tab shows the text of `Packing list`, and Back shows the mindmap of `Trip` again

#### Scenario: Heading target
- **WHEN** the user follows `[[Trip#Day 2]]`
- **THEN** the editor shows `Trip` at `Day 2`, or if `Trip` is a map file, its mindmap opens with the `Day 2` node selected and centred, its ancestors expanded

#### Scenario: Heading in the same note
- **WHEN** the user has edited the map of `Trip`, folded a branch, and follows `[[#Day 2]]`
- **THEN** `Day 2` is selected and centred, the other folded branch stays folded, and Ctrl/Cmd+Z still undoes the edit

#### Scenario: Badge with Ctrl/Cmd
- **WHEN** the user Ctrl/Cmd+clicks the ↗ badge without Shift
- **THEN** the target opens in the same tab, as with a plain click on the badge

#### Scenario: Several links in one node
- **WHEN** a node contains two links and the user clicks its badge
- **THEN** a menu lists both targets and choosing one opens it

#### Scenario: Plain click does not navigate
- **WHEN** the user clicks a linked node without a modifier
- **THEN** the node is selected and the view stays on the same mindmap

#### Scenario: Hover preview
- **WHEN** the user hovers a linked node while holding Ctrl/Cmd
- **THEN** Obsidian's page preview of the target is shown (if the Page Preview core plugin is on)

### Requirement: Links reopen a map as it was left
Following a link from a map to a map file whose map was shown earlier in the same Obsidian session SHALL open that map with the zoom, position and folds it last had. When the link names a heading, the heading SHALL still be revealed. Renaming the note SHALL keep this. The open command SHALL NOT use it.

#### Scenario: Following the same link again
- **WHEN** `B.md` is a map file and the user follows a link from the map of `A.md` to it, zooms and folds the map of `B.md`, goes Back to `A.md`, and follows the link again
- **THEN** the map of `B.md` shows the same zoom, position and folds as when the user left it

#### Scenario: Link to a heading
- **WHEN** the map of the map file `B.md` was zoomed earlier and the user follows a link to `B#Design`
- **THEN** the map of `B.md` keeps that zoom and folds, and the `Design` node is revealed

## ADDED Requirements

### Requirement: What a followed link opens
A followed link whose target is a map file SHALL open its mindmap. Any other Markdown note SHALL open in
Obsidian's Markdown editor, whatever kind of map the link is on. A target that does not exist SHALL be created
the way Obsidian creates notes from unresolved links, then opened in the editor. Any other file SHALL open in
Obsidian's normal viewer.

#### Scenario: Ordinary note
- **WHEN** `B.md` is not a map file and the user follows `[[B]]` on a map
- **THEN** the text of `B.md` is shown, also if its mindmap was shown earlier

#### Scenario: Map file
- **WHEN** `B.md` is a map file and the user follows `[[B]]` on a map
- **THEN** the mindmap of `B.md` is shown

#### Scenario: Unresolved link
- **WHEN** no `New.md` exists and the user follows `[[New]]`
- **THEN** `New.md` is created and shown in the editor
