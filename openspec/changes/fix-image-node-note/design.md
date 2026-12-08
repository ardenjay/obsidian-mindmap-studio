## Context

`split` peels a leading image embed together with the spaces after it (they go into `prefix`), then
peels trailing parts in a loop. `NOTE_LINK` requires at least one space before the link, so that a
line holding only a note link stays text (node-notes decision 1). After a leading image there is no
space left, and the link is never peeled.

## Decisions

### 1. Test the note link with a space in front when an image was peeled from the start

When the node has a leading image, `NOTE_LINK` is run on `" " + text` and the match index is shifted
back by one. The space is already in `prefix`, so the line still round-trips byte for byte, and a node
without an image keeps the old rule. Alternative: leave the space out of `prefix` — changes what every
leading-image node's prefix and text are, and the rename/setImage code built on it.

### 2. `rename` adds a space before a suffix that starts with a non-space

An image-only node's `suffix` starts right at the note link (`[[…|📝]]`). Typing `牆角` would give
`![[x.png]] 牆角[[…|📝]]`, which no longer reads as a note. `rename` puts one space between non-empty
text and a suffix that does not start with whitespace.
