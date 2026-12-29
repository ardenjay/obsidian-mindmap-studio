## ADDED Requirements

### Requirement: Tag colours
A node whose text holds an Obsidian tag SHALL be drawn with a border, a light fill and the tag text in that tag's
colour; the first coloured tag counts. Each tag SHALL have a colour without setup, the same in every map. A colour set
in the settings SHALL win, and a nested tag SHALL take its parent's set colour unless it has one. The settings SHALL
be able to switch tag colours off. Tags in code, formulas, links and comments SHALL not count.

#### Scenario: Same tag, same colour
- **WHEN** two nodes in different branches hold `#idea`
- **THEN** both have the same border and fill colour, and nodes without tags keep the theme's look

#### Scenario: Colour from the settings
- **WHEN** the settings give `#topic` red and a node holds `#topic/sub`
- **THEN** the node is red

#### Scenario: Choose a colour on the map
- **WHEN** the user right-clicks a node holding `#idea`, chooses **Colour of #idea…** and picks green
- **THEN** every `#idea` node in every open map turns green, and **Use its own colour** brings the first colour back

#### Scenario: Not a tag
- **WHEN** a node's text is `issue #12` or `` `#x` ``
- **THEN** it is not coloured
