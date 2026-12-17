## 1. Map file content (pure)

- [x] 1.1 Failing tests: marker detection; copying node lines, trailing data, used footnotes and sides; same-note links; empty note; free name
- [x] 1.2 `src/core/map-file.ts`

## 2. Opening

- [x] 2.1 Failing tests: marked file opens as a map; ordinary note, deliberate Markdown open and other view types pass through; wrapper removed on unload
- [x] 2.2 `setViewState` wrapper in `src/main.ts`
- [x] 2.3 Failing test: Show in editor on a map file opens the editor
- [x] 2.4 Deliberate Markdown opens in `src/view/MindmapView.ts`; command Open map file as Markdown

## 3. Commands

- [x] 3.1 Failing tests: create from note (source unchanged, name taken), create empty
- [x] 3.2 Add the commands

## 4. Check

- [x] 4.1 e2e in real Obsidian: create from note, open from the explorer, Back, Markdown and back, image on the map leaves the note unchanged
- [x] 4.2 README; typecheck, unit tests, full e2e; deploy for the user's test
