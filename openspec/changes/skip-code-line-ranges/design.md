## Context

`CODE_LINE_NOTE = /^Line \d+\s*[:：]/` is tested on a list item's text after its comments and note link are peeled off.

## Goals / Non-Goals

**Goals:** catch the range and list forms the vault uses.

**Non-Goals:** items with no colon right after the numbers (`Line 3 的 …`, `Line 4 \`-e\`：…`); a setting for the pattern.

## Decisions

1. **The pattern.** `/^Lines? \d+(?:\s*(?:[-–~,、]|到|至)\s*\d+)*(?:\s*[(（][^)）]*[)）])?\s*[:：]/`:
   - `Line` or `Lines`, a space and a number;
   - any number of further numbers, each after one of `-`, `–`, `~`, `,`, `、`, `到`, `至`, with optional spaces;
   - at most one parenthetical, in ASCII or full-width brackets;
   - a colon, ASCII or full-width.

   On the vault this adds 791 items to the 1,647 the single-number form catches. A colon right after the numbers (or after their note) is still required, so prose such as `Line 3 的 bias` stays on the map.
