# Spec Delta

## ADDED Requirements

### Requirement: Inline math in node labels
Node labels SHALL draw inline math written as `$…$` (or `$$…$$` inline) with Obsidian's math renderer, in line with the surrounding text, in the node's text colour. The node SHALL be sized to fit the rendered math. Editing a node SHALL still show its raw text. When math cannot be rendered, the raw text SHALL be shown.

#### Scenario: Formula in a node
- **WHEN** a node's text is `座標為 ($U_{C1}$, $V_{C1}$)`
- **THEN** the node shows the text with `U_{C1}` and `V_{C1}` rendered as math, and the node is wide enough to hold them

#### Scenario: Dollar amounts stay text
- **WHEN** a node's text is `costs $5 and $6`
- **THEN** the node shows the text as written

#### Scenario: Math renderer not ready
- **WHEN** the map opens before Obsidian's math renderer has loaded
- **THEN** the node first shows the raw `$…$` text, and the map redraws with rendered math once the renderer has loaded
