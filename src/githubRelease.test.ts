import { describe, expect, it } from "vitest";

import { assetUrl } from "./githubRelease";

describe("assetUrl", () => {
  const asset = (name: string) => ({ name, browser_download_url: `https://github.com/owner/repo/releases/download/v1/${name}` });

  it("picks the asset whose name matches from a GitHub release", () => {
    const release = { assets: [asset("cleo_redux_1.6.0.x86.zip"), asset("cleo_redux_1.6.0.x64.zip"), asset("cleo_redux_setup.exe")] };

    expect(assetUrl(release, /\.x64\.zip$/i)).toBe("https://github.com/owner/repo/releases/download/v1/cleo_redux_1.6.0.x64.zip");
  });

  it("finds nothing in a release without a match or in an error response", () => {
    expect(assetUrl({ assets: [asset("cleo_redux_1.6.0.x86.zip")] }, /\.x64\.zip$/i)).toBeUndefined();
    expect(assetUrl({}, /\.x64\.zip$/i)).toBeUndefined();
  });
});
