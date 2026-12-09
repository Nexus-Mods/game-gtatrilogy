import * as path from "node:path";
import { pathToFileURL } from "node:url";

import { OptionsFilter, selectors, type types } from "@nexusmods/vortex-api";
import * as React from "react";

import { GAMES, Game, gameById, gamesOfDownload } from "./games";

/** the row attributes that hold a download's names */
const DOWNLOAD_NAME_ATTRIBUTES = ["customFileName", "logicalFileName", "modName", "name", "fileName"];

const LOGO_URLS = Object.fromEntries(
  Object.values(Game).map((game) => [game, pathToFileURL(path.join(__dirname, GAMES[game].logo)).href]),
) as Record<Game, string>;

/** each row's games, worked out once per row object; the Mods page builds new row objects when a mod or download changes */
const gamesByRow = new WeakMap<types.IMod, Game[]>();

const activeTrilogyGame = (state: types.IState) => gameById(selectors.activeGameId(state));

/**
 * The games a Mods page row is for. An installed mod is the active game's; a download, which every trilogy game lists
 * because they share one Nexus Mods page, is for the game it was installed in or the games its names mention.
 */
function gamesOfRow(state: types.IState, mod: types.IMod): Game[] {
  const cached = gamesByRow.get(mod);
  if (cached !== undefined) {
    return cached;
  }
  let games: Game[];
  if (mod.state === "downloaded") {
    const names = DOWNLOAD_NAME_ATTRIBUTES.map((key) => mod.attributes?.[key]).filter((name) => typeof name === "string");
    games = gamesOfDownload(state.persistent.downloads.files[mod.archiveId]?.installed?.gameId, names);
  } else {
    const activeGame = activeTrilogyGame(state);
    games = activeGame === undefined ? [] : [activeGame.game];
  }
  gamesByRow.set(mod, games);
  return games;
}

function renderGame(game: Game): React.ReactElement {
  return React.createElement(
    "div",
    { key: game, style: { display: "flex", alignItems: "center", gap: "0.5em" } },
    React.createElement("img", { src: LOGO_URLS[game], alt: "", style: { height: "1.5em" } }),
    React.createElement("span", {}, GAMES[game].shortName),
  );
}

/** A Mods page column naming the trilogy game each mod or download is for. */
export function gamesColumn(api: types.IExtensionApi): types.ITableAttribute<types.IMod> {
  return {
    id: "gtadeGames",
    name: "Game",
    description: "The trilogy game this mod is for",
    icon: "inspect",
    placement: "table",
    calc: (mod) => gamesOfRow(api.getState(), mod),
    customRenderer: (mod) =>
      React.createElement(React.Fragment, {}, gamesOfRow(api.getState(), mod as types.IMod).map(renderGame)),
    filter: new OptionsFilter(
      [
        { value: OptionsFilter.EMPTY, label: "<None>" },
        ...Object.values(GAMES).map((info) => ({ value: info.game, label: info.shortName })),
      ],
      true,
      false,
    ),
    isToggleable: true,
    isSortable: false,
    isGroupable: (mod) => {
      const games = gamesOfRow(api.getState(), mod);
      if (games.length === 0) return "None";
      return games.length === 1 ? GAMES[games[0]].shortName : "Multiple";
    },
    edit: {},
    condition: () => activeTrilogyGame(api.getState()) !== undefined,
  };
}
