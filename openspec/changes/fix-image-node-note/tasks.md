## 1. Parse

- [ ] 1.1 Test: `- ![[x.svg|502]] [[n|📝]]` has image, note `[[n|📝]]`, empty text; the line round-trips
- [ ] 1.2 Peel a note link right after a leading image in `split`

## 2. Edit

- [ ] 2.1 Test: renaming that node gives `- ![[x.svg|502]] 殘差 [[n|📝]]`
- [ ] 2.2 `rename` puts a space before a suffix that starts with a non-space

## 3. Check

- [ ] 3.1 Typecheck, unit tests, deploy for the user's test in Obsidian
