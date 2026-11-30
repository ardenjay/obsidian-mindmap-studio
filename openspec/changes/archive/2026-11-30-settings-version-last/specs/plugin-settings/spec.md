## MODIFIED Requirements

### Requirement: Show the running version

The settings tab SHALL show, last, a `Version` line with the loaded plugin's manifest version and the
short git commit the bundle was built from, as `<version> (<commit>)`. A build from a working tree with
uncommitted changes SHALL append `-dirty` to the commit; a build without git SHALL show `unknown`.

#### Scenario: Release build

- **WHEN** the user opens the settings tab of a plugin installed from Release 0.3.0
- **THEN** the last line reads `Version` with `0.3.0 (<commit of tag 0.3.0>)`

#### Scenario: No git at build time

- **WHEN** the bundle was built where `git` is unavailable
- **THEN** the line reads `<version> (unknown)`
