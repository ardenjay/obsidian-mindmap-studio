## Context

Labels are SVG `<text>`, measured with canvas `measureText`. `labelSegments` splits a label into plain, link and math parts with private-use placeholders so `displayText` never touches them. Footnote definitions (`[^1]: …`) are ordinary lines in the note; they are not nodes.

## Goals / Non-Goals

**Goals:** a superscript reference like Obsidian's, with the footnote's text on hover; correct node widths.

**Non-Goals:** inline footnotes `^[…]`; clicking to jump to the definition; edge labels and callouts.

## Decisions

1. **References (pure).** `findFootnotes(text)` matches `[^label]`, where the label has no spaces or `]`. A match followed by `:` is a definition, not a reference. References inside a link or a formula are left alone.
2. **Definitions (pure).** `footnoteDefs(text)` reads every line `[^label]: text` outside fenced code blocks. Following lines indented by a tab or at least two spaces continue the text, joined with a space. The first definition of a label wins. The view reads the definitions whenever it reloads the note.
3. **Segments.** `labelSegments` gives a reference its own placeholder range, like math. It yields `{ text: label, footnote: label }`.
4. **Drawing.** A reference is a `tspan.mindmap-studio-footnote` drawn at `.7em` with `baseline-shift: super`. It holds a `<title>` with the footnote text, or has `is-unresolved` when there is no definition. Labels with footnotes take the segment path the link labels already use, and the math path draws them the same way.
5. **Width.** The canvas measures a reference at the full size, times `FOOTNOTE_SCALE` (0.7, the same factor as the CSS), so the node fits the smaller text.

## Risks / Trade-offs

- An SVG `<title>` inside a `tspan` shows the native tooltip after the browser's usual delay; there is no custom popover.
