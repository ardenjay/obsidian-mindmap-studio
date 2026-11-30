## Why

The `Version` line sits first in the settings tab, above every option the user actually came to change.
It is reference information and belongs at the end.

## What Changes

- Show the `Version` line as the last item of the settings tab, after the `Style` section, instead of
  the first.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `plugin-settings`: "Show the running version" moves the line from first to last.

## Impact

- `src/settings.ts`: create the `Version` setting after the last section.
- `e2e/run.mjs`: the show-version check reads the last setting item instead of the first.
- New unit test that renders the settings tab against a stubbed `obsidian` module.
