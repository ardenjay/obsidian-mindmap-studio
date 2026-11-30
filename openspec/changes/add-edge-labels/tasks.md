## 1. Parse

- [ ] 1.1 Write failing tests: trailing `%%edge: …%%` is peeled into `node.edge` and `suffix` for list items and headings; unrelated `%%…%%` stays in text; `lines.join("")` is unchanged
- [ ] 1.2 Implement the `edge` field in `parse`

## 2. Edit operation

- [ ] 2.1 Write failing tests for `setEdge`: add, replace, remove, `%%` sanitizing, root path is a no-op, other lines byte-identical, rename keeps the label
- [ ] 2.2 Implement `setEdge` in `edit.ts`

## 3. Layout

- [ ] 3.1 Write failing tests: parent→children gap grows by the widest child label; no labels → identical boxes
- [ ] 3.2 Implement the optional `edgeWidth` in `layout`

## 4. Keymap

- [ ] 4.1 Write failing test: Shift+F2 → `editEdge`, plain F2 still `rename`
- [ ] 4.2 Add `editEdge` to `keyToAction`

## 5. View

- [ ] 5.1 Draw labels at the line midpoint with a background; add an invisible wide hit stroke per line
- [ ] 5.2 Double-click on line/label and Shift+F2 open the label input; commit/cancel via `setEdge`
- [ ] 5.3 Styles for label text, background and hover in light/dark themes
- [ ] 5.4 E2E check in a temporary vault: add, edit, remove a label; undo; drag keeps it

## 6. Deploy

- [ ] 6.1 Build and copy `main.js`, `manifest.json`, `styles.css` to the vault plugin folder
