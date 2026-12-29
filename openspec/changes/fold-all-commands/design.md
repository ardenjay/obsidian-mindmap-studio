## Decisions

1. **Collapse all keeps the first level.** Folding the root too would leave one box, which says nothing about the map;
   with the first level shown, the map is an outline that can be opened branch by branch.
2. **Which nodes fold** is a pure function of the tree and what is shown: every node but the root with a child the map
   shows. Hidden nodes do not count, as for the dot beside a node.
3. **Buttons are the tab header's view actions** (`addAction`), as Obsidian's own reading-view switch is, so they
   sit with the tab and need no space on the map. Icons: `chevrons-up-down` to expand, `chevrons-down-up` to collapse.
4. **Which map, for the commands:** like *Show current note as mindmap in this tab*, the tab last used in the main area, so the commands
   work while a sidebar has focus.
5. **Selection:** a selected node inside a folded branch moves to its nearest shown ancestor, as when a node is
   hidden, so keys never act on a node out of sight.
6. Folds are saved like hand-made ones, and are not part of undo.
