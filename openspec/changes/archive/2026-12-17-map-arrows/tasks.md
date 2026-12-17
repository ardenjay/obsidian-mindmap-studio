## 1. Arrow data (pure)

- [x] 1.1 Failing tests: read and write arrows beside objects; root, node and object ends; ids added and dropped; same pair twice; unknown keys; broken entry
- [x] 1.2 Failing tests: deleting a node, a branch or an object removes its arrows; undo text is exact; missing id keeps the data
- [x] 1.3 `src/core/arrows.ts`, `src/core/objects.ts`

## 2. Routes (pure)

- [x] 2.1 Failing tests: facing sides in each direction, stacked boxes on the left and right, overlapping boxes, label place, head direction
- [x] 2.2 Route and head geometry

## 3. On the map

- [x] 3.1 Failing tests: keys with an arrow selected; Esc while drawing; not offered on an ordinary note
- [x] 3.2 Draw arrows, heads and labels; follow a dragged object
- [x] 3.3 *Draw arrow to…*, select, edit label, menu, Delete

## 4. Check

- [x] 4.1 e2e: node to node across branches, node to image, root; label; heads; move, fold, delete and undo; attached objects still work
- [x] 4.2 README; full e2e; deploy for the user's test
