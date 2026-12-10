## Context

`open()` in `src/main.ts` reveals an existing map of the note, otherwise opens one per the `openIn`
setting. The new command must not reuse that path: the user asked for *this* tab.

## Decisions

- **Which tab:** the most recent leaf of the main area (`workspace.getMostRecentLeaf()`), offered only
  when it shows a Markdown note. Not the focused view: with focus in a sidebar view (an agent panel, the
  file explorer) the command must still be offered. Not `getActiveFile()` alone: that is also set while
  a map is in front, and the command must not turn a map into another map.
- **Existing maps:** ignored. The command changes the current tab; a map elsewhere stays as it is.
- **How:** `leaf.setViewState({ type: VIEW_TYPE, active: true, state: { file } })` on that leaf, the same
  state the other command uses, so zoom, folds and recent-map memory behave the same.

## Risks / Trade-offs

- Two maps of one note can be open at once. Both already stay in sync with the note, so this is harmless.
