## ADDED Requirements

### Requirement: Note links in nodes
A node whose text contains `[[Note]]`, `[[Note|alias]]` or `[[Note#Heading]]` SHALL draw the link part
in the theme's link colour and SHALL show a ↗ badge. A link whose target does not resolve to an
existing file SHALL be drawn in the unresolved-link style. The node's width SHALL include the badge.

#### Scenario: Resolved link
- **WHEN** a node's text is `see [[Travel plan|plan]]` and `Travel plan.md` exists
- **THEN** the node shows "see plan" with "plan" in the link colour, and a ↗ badge

#### Scenario: Unresolved link
- **WHEN** a node's text is `[[Not written yet]]` and no such note exists
- **THEN** "Not written yet" is drawn in the unresolved-link style

### Requirement: Follow a link to another mindmap
Ctrl/Cmd+click on a linked node, or a click on its ↗ badge, SHALL open the link's target as a mindmap
in the same tab, and Obsidian's Back SHALL return to the previous mindmap. Ctrl/Cmd+Shift+click or a
middle-click on the badge SHALL open it in a new tab. A plain click SHALL still only select the node.
A target that is not a Markdown note SHALL open in Obsidian's normal viewer; a target that does not
exist SHALL be created the way Obsidian creates notes from unresolved links, then opened as a mindmap.

#### Scenario: Open and go back
- **WHEN** the user Ctrl/Cmd+clicks a node `[[Packing list]]` in the mindmap of `Trip`
- **THEN** the same tab shows the mindmap of `Packing list`, and Back shows the mindmap of `Trip` again

#### Scenario: Heading target
- **WHEN** the user follows `[[Trip#Day 2]]`
- **THEN** the mindmap of `Trip` opens with the `Day 2` node selected and centred, its ancestors expanded

#### Scenario: Several links in one node
- **WHEN** a node contains two links and the user clicks its badge
- **THEN** a menu lists both targets and choosing one opens it

#### Scenario: Plain click does not navigate
- **WHEN** the user clicks a linked node without a modifier
- **THEN** the node is selected and the view stays on the same mindmap

#### Scenario: Hover preview
- **WHEN** the user hovers a linked node while holding Ctrl/Cmd
- **THEN** Obsidian's page preview of the target is shown (if the Page Preview core plugin is on)
