# Design

## Context

`apply(op)` writes an edit with `vault.process`; when the node cannot be found any more it shows "The note changed in
the meantime" and returns without saving, but callers cannot tell. `addNote` and `deleteNote` pair that edit with a
file operation. `linkSignature` lists the resolved targets of links in node text; the map re-renders on
`metadataCache` "resolved" when it changes.

## Goals / Non-Goals

**Goals:** the link edit and the file operation succeed or fail together; the icon reflects whether its note exists.

**Non-Goals:** rolling back a trash once it happened; changing other callers of `apply`.

## Decisions

1. **`apply` returns `boolean`**: `true` once the edit is written and recorded for undo, `false` for no file, a stale
   node or an edit that cannot be made. Existing `void this.apply(...)` callers are unaffected.
2. **Delete note**: edit first; only when it returns `true` is the file trashed. Alternative: trash first and restore
   on failure, rejected: restoring from the system trash is not possible from the API.
3. **Add note**: the file must exist to generate its link, so it is still created first. When the edit returns
   `false` (or the node cannot be found), the new file is deleted with `vault.delete`, permanently: it is empty and
   was created a moment ago by this command, so nothing is lost, and the user's trash is not filled with it. The
   pane is not opened.
4. **Redraw check**: `linkSignature` also lists, for every node with a note, the path its note link resolves to (or
   `?`), so deleting, creating or moving the note elsewhere changes the signature and redraws the icon.

## Risks / Trade-offs

- [The new file is deleted permanently] → only a file this command created empty an instant earlier.
