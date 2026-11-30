## Why

The plugin is installed on other machines from GitHub Releases (BRAT). After pushing new code the user
could not tell that the installed copy was still the old 0.2.0 build: nothing in Obsidian shows which
build is running. The edge-labels feature also has not been released yet.

## What Changes

- The settings tab shows the running version at the top, e.g. `Version 0.3.0 (a41eb84)`: the manifest
  version plus the git commit the bundle was built from, so a local build and a release build of the
  same version can be told apart.
- The commit is injected at build time by esbuild (`git rev-parse --short HEAD`); `unknown` when git is
  not available.
- Release 0.3.0: bump `manifest.json`, `package.json`, `versions.json`; push tag `0.3.0` so the existing
  release workflow builds and publishes the assets (includes edge-labels).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `plugin-settings`: the settings tab also shows the running version and build commit.

## Impact

- `esbuild.config.mjs`: `define` for the build commit.
- `src/settings.ts`: version line at the top of the tab; small pure helper for the text.
- `manifest.json`, `package.json`, `package-lock.json`, `versions.json`: 0.3.0.
- GitHub: tag `0.3.0` → Release 0.3.0 via `.github/workflows/release.yml`.
