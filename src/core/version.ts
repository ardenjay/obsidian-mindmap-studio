/** Text of the settings tab's Version line (show-version): manifest version plus the build commit */
export function versionText(version: string, commit: string | undefined): string {
  return `${version} (${commit || "unknown"})`;
}
