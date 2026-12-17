## 1. Map file content (pure)

- [ ] 1.1 Failing tests: marker detection; copying node lines, trailing data, used footnotes and sides; same-note links; empty note; free name
- [ ] 1.2 `src/core/map-file.ts`

## 2. Opening

- [ ] 2.1 Failing tests: marked file opens as a map; ordinary note, deliberate Markdown open and other view types pass through; wrapper removed on unload
- [ ] 2.2 `setViewState` wrapper in `src/main.ts`
- [ ] 2.3 Failing test: Show in editor on a map file opens the editor
- [ ] 2.4 Deliberate Markdown opens in `src/view/MindmapView.ts`; command Open map file as Markdown

## 3. Commands

- [ ] 3.1 Failing tests: create from note (source unchanged, name taken), create empty, open in this tab with each "Open in" setting
- [ ] 3.2 Add the commands

## 4. Check

- [ ] 4.1 e2e in real Obsidian: create from note, open from the explorer, Back, Markdown and back, image on the map leaves the note unchanged
- [ ] 4.2 README; typecheck, unit tests, full e2e; deploy for the user's test
