## 1. Arrow data (pure)

- [ ] 1.1 Failing tests: read and write arrows beside objects; root, node and object ends; ids added and dropped; same pair twice; unknown keys; broken entry
- [ ] 1.2 Failing tests: deleting a node, a branch or an object removes its arrows; undo text is exact; missing id keeps the data
- [ ] 1.3 `src/core/arrows.ts`, `src/core/objects.ts`

## 2. Routes (pure)

- [ ] 2.1 Failing tests: facing sides in each direction, stacked boxes on the left and right, overlapping boxes, label place, head direction
- [ ] 2.2 Route and head geometry

## 3. On the map

- [ ] 3.1 Failing tests: keys with an arrow selected; Esc while drawing; not offered on an ordinary note
- [ ] 3.2 Draw arrows, heads and labels; follow a dragged object
- [ ] 3.3 *Draw arrow to…*, select, edit label, menu, Delete

## 4. Check

- [ ] 4.1 e2e: node to node across branches, node to image, root; label; heads; move, fold, delete and undo; attached objects still work
- [ ] 4.2 README; full e2e; deploy for the user's test
