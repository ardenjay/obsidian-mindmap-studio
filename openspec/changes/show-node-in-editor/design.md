## Context

`followInEditors(n)` moves the cursor of every editor showing the map's note to n's line and boxes the
section; it brings a background tab forward only when it is in another pane (follow-same-pane) and then
gives focus back to the map. `showNote(file)` opens a file in the pane split off to the right of the
map, reused while it is open (node-notes decision 6), and focuses it.

## Decisions

### 1. Which tab

A Markdown tab of the note in another pane than the map's is revealed. Otherwise the note opens through
`showNote`, so the map's own tab is never covered and no new pane is made while the notes pane is open.
A tab of the note in the map's own pane does not count: bringing it forward would hide the map.

### 2. Reuse `followInEditors`, then focus

Once the tab is shown, `followInEditors(n)` places the cursor and boxes the section in it (and in the
note's other editors, as a click does). Then the tab is made active with focus and its editor focused,
so the user can type at once. `showNote` returns its pane so the caller knows which tab to focus.

### 3. Every node, the root too

The root goes to the note's first line, like `sourceLine`. The item is first in the menu.
