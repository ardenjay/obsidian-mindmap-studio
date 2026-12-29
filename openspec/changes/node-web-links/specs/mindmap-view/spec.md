## ADDED Requirements

### Requirement: Web addresses in nodes
A web address in a node's text SHALL be drawn and followed like a note link: underlined, with the ↗ badge, opened in
the browser by the badge or Ctrl/Cmd + click, and listed in the menu of a node with several links. It SHALL be found as
`[label](https://…)`, shown as its label, and as `<https://…>` or a bare address, shown as the address. Only `http` and
`https` SHALL count, and not inside code, formulas or wikilinks. A bare address SHALL not end in `.,;:!?` or an
unmatched `)`.

#### Scenario: Markdown link
- **WHEN** a node's text is `Docs: [guide](https://example.com/guide)`
- **THEN** the node shows "Docs: guide" with "guide" underlined and the ↗ badge, and clicking the badge opens `https://example.com/guide` in the browser

#### Scenario: Bare address in a sentence
- **WHEN** a node's text is `See https://example.com/a_b_c.`
- **THEN** the node shows the address with its underscores, without the full stop, as a link

#### Scenario: A note link and a web address
- **WHEN** a node holds `[[Plan]]` and `https://example.com`
- **THEN** clicking ↗ shows a menu with both

#### Scenario: Not a web link
- **WHEN** a node's text is `` `curl https://example.com` `` or `[x](Note.md)`
- **THEN** it has no badge and nothing is underlined
