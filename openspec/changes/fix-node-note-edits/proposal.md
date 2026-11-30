# Proposal

## Why

An ocr review of callouts and node-notes (1e10eb8..edaaac6) found three defects in node notes:

1. *Delete note* moves the note file to the trash even when removing the link was refused (the mindmap note changed
   in the meantime), leaving a broken 📝 link to a trashed file.
2. *Add note* creates the file first; when writing the link is then refused, the new empty file stays behind and is
   opened, with no node pointing at it.
3. The map redraws on link changes by comparing the resolved targets of links in node text only, so a 📝 icon stays
   normal after its note is deleted elsewhere, and clicking it silently creates a new empty note.

## What Changes

- Writing an edit to the note reports whether it was saved.
- *Delete note* trashes the file only after the link was removed.
- *Add note* removes the file it just created, and opens nothing, when the link could not be written.
- The redraw check includes note links, so the icon fades as soon as its note stops resolving.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `node-notes`: adding and deleting notes are all-or-nothing; the icon follows its note's existence.

## Impact

- `src/view/MindmapView.ts`: `apply` returns whether it saved; `addNote`, `deleteNote`, `linkSignature`.
