## Why

skip-code-line-notes leaves `Line 4：…` items out of the map, but only for a single line number. Items about several lines still show: `Line 5-8：`, `Line 4、7：`, `Lines 3, 9:`, `Line 2 到 6：`, `Line 3 (第一個 cell)：`. The vault has about 790 of them in about 230 notes, such as [[clockevent]] and [[GPIO 子系統]].

## What Changes

- The pattern also accepts:
  - `Lines`;
  - more numbers joined by `-`, `–`, `~`, `,`, `、`, `到` or `至`;
  - one parenthetical note in ASCII or full-width brackets before the colon.
- Everything else about these items stays as skip-code-line-notes made it.

## Capabilities

### New Capabilities

### Modified Capabilities
- `mindmap-view`: code-line notes also cover line ranges and lists.

## Impact

- `src/core/parse.ts`: `CODE_LINE_NOTE`.
- `test/skip-code-line-notes.test.ts`: `Lines 3:` is now skipped; new cases for ranges, lists and parentheticals.
