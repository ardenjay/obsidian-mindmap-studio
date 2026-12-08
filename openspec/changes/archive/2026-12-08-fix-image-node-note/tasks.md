## 1. Parse

- [x] 1.1 Test: `- ![[x.svg|502]] [[n|📝]]` has image, note `[[n|📝]]`, empty text; the line round-trips
- [x] 1.2 Peel a note link right after a leading image in `split`

## 2. Edit

- [x] 2.1 Test: renaming that node gives `- ![[x.svg|502]] 殘差 [[n|📝]]`
- [x] 2.2 `rename` puts a space before a suffix that starts with a non-space

## 3. Check

- [x] 3.1 Typecheck, unit tests, deploy for the user's test in Obsidian
