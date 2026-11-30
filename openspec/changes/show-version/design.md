## Context

`main.js` is git-ignored; users get builds either from a local `npm run deploy` or from a GitHub
Release. Both can carry the same manifest version, so the version alone does not identify a build.

## Goals / Non-Goals

**Goals:** see at a glance in Obsidian which version and commit is running.

**Non-Goals:** update checks, changelog display.

## Decisions

1. **Version from `this.manifest.version`** (what Obsidian actually loaded), not a copy baked into code.
2. **Commit via esbuild `define`** (`__BUILD_COMMIT__`), read from `git rev-parse --short HEAD` when the
   build runs; falls back to `"unknown"`. A dirty working tree adds `-dirty`, so a local build with
   uncommitted changes is visible as such. In CI the checkout is clean, so releases show the tag's commit.
3. **Placement:** a plain `Setting` with name `Version` and the text as description, first in the tab,
   above the existing headings.

## Risks / Trade-offs

- [Builds outside a git checkout] → show `unknown`; still shows the manifest version.
