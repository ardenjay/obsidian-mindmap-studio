## Context

`MindmapView extends ItemView` and keeps its own `private file: TFile | null`. `setState({ file, subpath })`
resolves the path, resets history/fold/selection, reloads, reveals `subpath`, and sets
`result.history = true` when switching notes so Back/Forward works. `onOpen` registers its own vault
listeners: `modify` (reload), `delete` (detach the leaf) and `rename` (update root text, redraw). About 25
call sites read `this.file`. `navigation = true` and a view scope that keeps F2 for renaming nodes are
already in place.

## Goals / Non-Goals

**Goals:**
- Obsidian treats the mindmap tab as a view of its note (active file, file menu, rename/delete handling).
- No visible change to opening, navigation, link following or editing.

**Non-Goals:**
- Sending the selected node to Claudian (follow-up change once this lands).
- Opening notes as mindmaps from the file explorer or making the mindmap the default view for `.md`.

## Decisions

1. **Extend `FileView`, not `TextFileView`.** `TextFileView` owns reading and saving the file through
   `getViewData` / `setViewData` / `requestSave`; the map writes through `vault.process` and
   `processFrontMatter` so untouched lines stay byte-identical, and it must keep doing so. `FileView` only
   ties the tab to a `TFile`.
2. **Use the inherited `file` field.** Drop the private `file`; `FileView.file` has the same type, so the
   existing call sites keep working.
3. **Load in `onLoadFile`, keep `setState` thin.** `setState` remembers the previous file, calls
   `super.setState` (which resolves `state.file` and calls `onUnloadFile` / `onLoadFile`), sets
   `result.history` when the file changed, then reveals `subpath`. `onLoadFile` resets history, fold,
   selection and centring and reloads; `onUnloadFile` clears the drawn tree. Alternative: keep loading in
   `setState` — rejected, it would load twice and fight `FileView`'s own state handling.
4. **Let `FileView` handle rename and delete.** Remove the custom `rename` and `delete` listeners;
   implement `onRename` to set the root text to the new basename and redraw. `allowNoFile = false`, so a
   deleted note closes the tab, matching the existing spec. The `modify` listener stays: `FileView` does
   not reload on content changes.
5. **`canAcceptExtension` stays `false`.** If it returned `true` for `md`, Obsidian would reuse the map tab
   for other notes opened from the explorer, turning every note into a mindmap. Keeping the default means
   opening another note replaces the map with the editor, as today.
6. **Keep `getDisplayText` as `Mindmap: <note>` and the existing icon**, overriding `FileView`'s default of
   the bare file name, so a map and an editor of the same note stay distinguishable.
7. **Tests.** The view imports `obsidian`, so unit tests stub it with `vi.mock` (as `test/settings.test.ts`
   does) with minimal `ItemView` / `FileView` classes, and assert the class contract (is a `FileView`,
   `allowNoFile` false, `canAcceptExtension("md")` false, display text, `onRename` updates the root). Real
   Obsidian behaviour (active file, file menu, delete, explorer open) is covered by e2e checks and by the
   manual test.

## Risks / Trade-offs

- [Plugins reacting to `file-open` now also run when a map opens] → expected for a file view; check the
  user's vault in the manual test.
- [Commands that assume the active file is in an editor do nothing on the map tab] → same as on PDF or
  Canvas tabs; acceptable.
- [Clicking the note itself in the explorer while its map is open may focus the map tab instead of
  opening an editor] → depends on Obsidian; record what happens in the manual test and decide then.
- [Stubbed `obsidian` in unit tests can drift from the real API] → keep the stub minimal and cover real
  behaviour in e2e.
