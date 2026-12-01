## Context

`followInEditors` reveals the first tab of the note when none is shown, then gives the map focus back. A leaf's `parent` is its tab group (`WorkspaceTabs`), so revealing a leaf with the map's parent replaces the map in that pane.

## Goals / Non-Goals

**Goals:** a click never hides the map.

**Non-Goals:** opening the note beside the map when it is only in the map's pane; following deferred tabs that cannot be revealed.

## Decisions

1. **Reveal only in other panes.** When no tab of the note is shown, the map reveals the first one whose `parent` differs from the map leaf's. If there is none, nothing is revealed and the map is not re-activated.
2. **Still follow what is loaded.** Hidden editors that are loaded still get the cursor or scroll. A deferred tab in the map's pane stays as it is.
