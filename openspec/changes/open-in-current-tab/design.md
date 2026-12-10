## Context

`open()` in `src/main.ts` reveals an existing map of the note, otherwise opens one per the `openIn`
setting. The new command must not reuse that path: the user asked for *this* tab.

## Decisions

- **Which tab:** the leaf of the active `MarkdownView` (`workspace.getActiveViewOfType(MarkdownView)`),
  not `getActiveFile()`. `getActiveFile()` is also set while a map is the active view, and the command
  must not turn a map into another map.
- **Existing maps:** ignored. The command changes the current tab; a map elsewhere stays as it is.
- **How:** `leaf.setViewState({ type: VIEW_TYPE, active: true, state: { file } })` on that leaf, the same
  state the other command uses, so zoom, folds and recent-map memory behave the same.

## Risks / Trade-offs

- Two maps of one note can be open at once. Both already stay in sync with the note, so this is harmless.
