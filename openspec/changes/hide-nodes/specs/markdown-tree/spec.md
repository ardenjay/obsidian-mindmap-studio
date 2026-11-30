# Spec Delta

## ADDED Requirements

### Requirement: Hide comment
A heading or list line ending with the comment `%%mindmap: hide%%` SHALL produce a hidden node. The comment SHALL
NOT be part of the node's text, and it MAY come before or after an edge-label comment.

#### Scenario: Hidden heading
- **WHEN** the note has `# 進度 %%mindmap: hide%%`
- **THEN** the node's text is `進度` and it is hidden

#### Scenario: With an edge label
- **WHEN** a line is `- a %%edge: why%% %%mindmap: hide%%`
- **THEN** the node's text is `a`, its edge label is `why`, and it is hidden
