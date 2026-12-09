import * as path from "node:path";

import { fs, selectors, type types, util } from "@nexusmods/vortex-api";

import { DEPLOYED_CHECK_EVENT, checkAsiLoader, checkCleoRedux } from "./checks";
import { GAMES, NEXUS_PAGE_ID, compatibleDownloads, gameById, type IGameInfo } from "./games";
import { gamesColumn } from "./gamesColumn";
import { planInstall } from "./installer";
import { ModType } from "./modTypes";
import { BINARIES_PATH, GAMEFACE, PAK_MODS_PATH, segmentsOf } from "./paths";

async function findGame(game: IGameInfo): Promise<string> {
  try {
    return (await util.GameStoreHelper.findByAppId([game.steamAppId])).gamePath;
  } catch {
    return (await util.GameStoreHelper.findByName(game.name)).gamePath;
  }
}

async function prepareForModding(discovery: types.IDiscoveryResult): Promise<void> {
  for (const folder of [PAK_MODS_PATH, BINARIES_PATH]) {
    await fs.ensureDirWritableAsync(path.join(discovery.path, folder), () => Promise.resolve());
  }
}

function registerGame(context: types.IExtensionContext, game: IGameInfo): void {
  context.registerGame({
    id: game.gameId,
    name: game.name,
    shortName: game.shortName,
    mergeMods: true,
    queryPath: util.toBlue(() => findGame(game)),
    queryModPath: () => PAK_MODS_PATH,
    logo: game.logo,
    executable: () => game.exe,
    requiredFiles: [game.exe],
    setup: util.toBlue(prepareForModding),
    environment: { SteamAPPId: game.steamAppId },
    details: {
      nexusPageId: NEXUS_PAGE_ID,
      compatibleDownloads: compatibleDownloads(game),
      steamAppId: Number(game.steamAppId),
    },
  });
}

function notifyUnplaced(api: types.IExtensionApi, modName: string, unplaced: readonly string[]): void {
  if (unplaced.length === 0) {
    return;
  }
  api.sendNotification({
    type: "warning",
    message: "{{count}} files of {{mod}} weren't installed",
    replace: { count: unplaced.length, mod: modName },
    actions: [
      {
        title: "More",
        action: () => {
          api.showDialog(
            "info",
            "Files not installed",
            { text: "Vortex doesn't know where these files go in the game:\n\n" + unplaced.join("\n") },
            [{ label: "Close" }],
          );
        },
      },
    ],
  });
}

function makeInstaller(api: types.IExtensionApi) {
  return async (
    files: string[],
    destinationPath: string,
    gameId: string,
    _progress: unknown,
    _choices?: unknown,
    _unattended?: boolean,
    archivePath?: string,
  ): Promise<types.IInstallResult> => {
    const plan = planInstall(files, gameById(gameId).game);
    const source = archivePath ?? destinationPath;
    const modName = path.basename(source, path.extname(source));
    notifyUnplaced(api, modName, plan.unplaced);
    const instructions: types.IInstruction[] = plan.copies.map((entry) => ({ type: "copy", ...entry }));
    return { instructions: plan.modType === ModType.Default ? instructions : [...instructions, { type: "setmodtype", value: plan.modType }] };
  };
}

const isFomod = (files: readonly string[]) =>
  files.some((file) => path.basename(file).toLowerCase() === "moduleconfig.xml" && path.basename(path.dirname(file)).toLowerCase() === "fomod");

function main(context: types.IExtensionContext) {
  for (const game of Object.values(GAMES)) {
    registerGame(context, game);
  }

  // anything that isn't only paks, deployed to the game folder with full paths
  context.registerModType(
    ModType.Root,
    25,
    (gameId: string) => gameById(gameId) !== undefined,
    (game: types.IGame) => selectors.discoveryByGame(context.api.getState(), game.id)?.path,
    util.toBlue(async (instructions: types.IInstruction[]) =>
      instructions.some((instruction) => segmentsOf(instruction.destination ?? "")[0]?.toLowerCase() === GAMEFACE.toLowerCase()),
    ),
    { mergeMods: true, name: "Game Folder" },
  );

  context.registerInstaller(
    "gtade-mod",
    25,
    util.toBlue(
      async (files: string[], gameId: string): Promise<types.ISupportedResult> => ({
        supported: gameById(gameId) !== undefined && !isFomod(files),
        requiredFiles: [],
      }),
    ),
    util.toBlue(makeInstaller(context.api)),
  );

  context.registerTableAttribute("mods", gamesColumn(context.api));

  for (const event of ["gamemode-activated", DEPLOYED_CHECK_EVENT]) {
    context.registerTest("gtade-cleo-redux", event, checkCleoRedux(context.api));
    context.registerTest("gtade-asi-loader", event, checkAsiLoader(context.api));
  }

  context.once(() => {
    context.api.onAsync("did-deploy", async (profileId: string) => {
      if (gameById(selectors.profileById(context.api.getState(), profileId)?.gameId) !== undefined) {
        context.api.events.emit("trigger-test-run", DEPLOYED_CHECK_EVENT);
      }
    });
  });

  return true;
}

export default main;
