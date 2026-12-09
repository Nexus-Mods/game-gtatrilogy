import { describe, expect, it } from "vitest";

import { GAMES, Game, compatibleDownloads, gamesOfDownload } from "./games";

describe("gamesOfDownload", () => {
  it("is the game the download was installed in, whatever its name says", () => {
    expect(gamesOfDownload("gtavicecityde", ["GTA VC Cheat Menu"])).toEqual([Game.ViceCity]);
  });

  it("is every game the download's names mention when it was never installed", () => {
    expect(gamesOfDownload(undefined, ["Ultrawide Fix - Vice City and San Andreas", "ultrawide_gta3.zip"])).toEqual([
      Game.Gta3,
      Game.ViceCity,
      Game.SanAndreas,
    ]);
  });

  it("is no game when the names mention none", () => {
    expect(gamesOfDownload(undefined, ["Better Rain", "Sanity Check"])).toEqual([]);
  });
});

describe("compatibleDownloads", () => {
  it("lets each game install downloads Vortex files under either of the other two", () => {
    expect(compatibleDownloads(GAMES[Game.SanAndreas])).toEqual(["gta3de", "gtavicecityde"]);
    expect(compatibleDownloads(GAMES[Game.Gta3])).toEqual(["gtavicecityde", "gtasanandreasde"]);
  });
});
