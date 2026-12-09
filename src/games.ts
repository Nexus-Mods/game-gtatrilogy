import * as path from "node:path";

import { BINARIES_PATH } from "./paths";

/** The three games of the trilogy. */
export const Game = {
  Gta3: "gta3",
  ViceCity: "vicecity",
  SanAndreas: "sanandreas",
} as const;
export type Game = (typeof Game)[keyof typeof Game];

// a word ends at anything but a letter or digit, so "GTA SA DE" names San Andreas but "Sanity" doesn't
const GAME_WORDS: Record<Game, RegExp> = {
  [Game.Gta3]: /(?<![a-z0-9])(gta ?(3|iii)|iii|liberty ?city)(?![a-z0-9])/i,
  [Game.ViceCity]: /(?<![a-z0-9])(gta ?vc|vc|vice ?city)(?![a-z0-9])/i,
  [Game.SanAndreas]: /(?<![a-z0-9])(gta ?sa|sa|san ?andreas)(?![a-z0-9])/i,
};

/** All three games share one Nexus Mods page. */
export const NEXUS_PAGE_ID = "grandtheftautothetrilogy";

export interface IGameInfo {
  readonly game: Game;
  readonly gameId: string;
  readonly name: string;
  readonly shortName: string;
  readonly steamAppId: string;
  /** the game's Unreal executable, relative to the game folder */
  readonly exe: string;
  readonly logo: string;
}

export const GAMES: Record<Game, IGameInfo> = {
  [Game.Gta3]: {
    game: Game.Gta3,
    gameId: "gta3de",
    name: "Grand Theft Auto III - The Definitive Edition",
    shortName: "GTA III",
    steamAppId: "1546970",
    exe: path.join(BINARIES_PATH, "LibertyCity.exe"),
    logo: "gameart-gta3.jpg",
  },
  [Game.ViceCity]: {
    game: Game.ViceCity,
    gameId: "gtavicecityde",
    name: "Grand Theft Auto: Vice City - The Definitive Edition",
    shortName: "Vice City",
    steamAppId: "1546990",
    exe: path.join(BINARIES_PATH, "ViceCity.exe"),
    logo: "gameart-vicecity.jpg",
  },
  [Game.SanAndreas]: {
    game: Game.SanAndreas,
    gameId: "gtasanandreasde",
    name: "Grand Theft Auto: San Andreas - The Definitive Edition",
    shortName: "San Andreas",
    steamAppId: "1547000",
    exe: path.join(BINARIES_PATH, "SanAndreas.exe"),
    logo: "gameart-sanandreas.jpg",
  },
};

export const gameById = (gameId: string): IGameInfo | undefined => Object.values(GAMES).find((info) => info.gameId === gameId);

/** The games a piece of text names, e.g. a folder, file or mod name. */
export const gamesNamedIn = (text: string): Game[] => Object.values(Game).filter((game) => GAME_WORDS[game].test(text));

/** The games a download is for: the game it was installed in, else every game its names mention. */
export function gamesOfDownload(installedInGameId: string | undefined, names: readonly string[]): Game[] {
  const installedIn = gameById(installedInGameId)?.game;
  if (installedIn !== undefined) {
    return [installedIn];
  }
  return Object.values(Game).filter((game) => names.some((name) => GAME_WORDS[game].test(name)));
}

/**
 * The game ids whose downloads a game accepts. Vortex files a download from the shared Nexus page under the first game
 * registered for it and installs it into the active game only if that game is listed as compatible.
 */
export const compatibleDownloads = (game: IGameInfo): string[] =>
  Object.values(GAMES).map((info) => info.gameId).filter((gameId) => gameId !== game.gameId);
