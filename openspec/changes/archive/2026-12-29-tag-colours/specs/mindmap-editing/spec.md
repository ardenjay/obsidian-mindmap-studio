## ADDED Requirements

### Requirement: Tag several nodes at once
Shift + click SHALL add a node to the picked set, or take it out, shown with a dashed outline; a plain click or `Esc`
SHALL empty it. Right-click on a picked node SHALL offer **Add tag…**, with the vault's tags suggested, writing the tag
at the end of each picked node's text before any mindmap comment, and **Remove tag** for each tag they hold. The root
SHALL not be picked. Each SHALL be one undo step. Other keys SHALL act on the selected node only.

#### Scenario: Add a tag to three nodes
- **WHEN** the user Shift + clicks three nodes in different branches, right-clicks one, chooses **Add tag…** and enters `idea`
- **THEN** each of the three lines ends with ` #idea`, they share one colour, and one undo removes all three tags

#### Scenario: Remove a tag
- **WHEN** two picked nodes hold `#idea` and the user chooses **Remove tag** → `#idea`
- **THEN** the tag and the space before it are gone from both lines

#### Scenario: Before a mindmap comment
- **WHEN** a picked node's line is `- Plan %%mindmap: side right%%` and `#idea` is added
- **THEN** the line becomes `- Plan #idea %%mindmap: side right%%`
