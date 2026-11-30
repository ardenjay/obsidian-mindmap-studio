# Spec Delta

## ADDED Requirements

### Requirement: The drop side follows the pointer across the root
While a node is dragged, the preview and the drop SHALL use the side of the root the pointer is on at the moment
of release, also when the target stays "inside the root" while the pointer moves from one half to the other.

#### Scenario: Dragging from the left to the right of the root
- **WHEN** the user drags the left first-level node 全貌 over the root and releases it below 進度 on the right
- **THEN** the preview shows 全貌 on the right, and after release 全貌 is on the right and listed in `mindmap-right`

#### Scenario: Back to the left
- **WHEN** the user drags a node to the root's right half and then back to its left half before releasing
- **THEN** the preview and the drop are on the left
