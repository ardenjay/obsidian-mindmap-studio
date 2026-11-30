## 1. Version text

- [x] 1.1 Write failing tests for `versionText(version, commit)` (normal, empty commit → `unknown`)
- [x] 1.2 Implement `versionText` and show it first in the settings tab
- [x] 1.3 Inject `__BUILD_COMMIT__` in `esbuild.config.mjs` (short hash, `-dirty`, fallback `unknown`)
- [x] 1.4 E2E: settings tab shows `Version` with the manifest version and a commit

## 2. Release 0.3.0

- [x] 2.1 Bump version to 0.3.0 in manifest.json, package.json, package-lock.json, versions.json (smoke test keeps them in sync)
- [ ] 2.2 After merge to main: push main and tag `0.3.0`; confirm the release workflow publishes main.js, manifest.json, styles.css
- [ ] 2.3 Deploy the build to the local vault
