export interface IGitHubRelease {
  readonly assets?: ReadonlyArray<{ readonly name: string; readonly browser_download_url: string }>;
}

/** The download link of the asset whose name matches `pattern` in a GitHub release response; undefined if none does. */
export function assetUrl(release: IGitHubRelease, pattern: RegExp): string | undefined {
  return release.assets?.find((asset) => pattern.test(asset.name))?.browser_download_url;
}
