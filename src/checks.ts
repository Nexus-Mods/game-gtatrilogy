import { actions, selectors, type types, util } from "@nexusmods/vortex-api";

import { gameById } from "./games";
import { type IGitHubRelease, assetUrl } from "./githubRelease";
import { hasAsiLoader, needsAsiLoader, needsCleoRedux } from "./requirements";

/** fetched from the authors' own release pages, never bundled; CLEO Redux's asset name carries its version */
const CLEO_REDUX_RELEASE = "https://api.github.com/repos/cleolibrary/CLEO-Redux/releases/latest";
const CLEO_REDUX_ASSET = /\.x64\.zip$/i;
const ASI_LOADER_DOWNLOAD =
  "https://github.com/ThirteenAG/Ultimate-ASI-Loader/releases/latest/download/Ultimate-ASI-Loader-NoPDB_x64.zip";

/** The check event raised once a deployment has finished writing the game folder. */
export const DEPLOYED_CHECK_EVENT = "gtade-deployed";

type Check = () => Promise<types.ITestResult | undefined>;

/** The active game's id and folder when it is one of ours. */
function activeGame(api: types.IExtensionApi): { gameId: string; gamePath: string } | undefined {
  const game = gameById(selectors.activeGameId(api.getState()));
  const gamePath = game === undefined ? undefined : selectors.discoveryByGame(api.getState(), game.gameId)?.path;
  return gamePath === undefined ? undefined : { gameId: game.gameId, gamePath };
}

/** Starts a download with Vortex's downloader, without auto-install, which would race the explicit install; resolves with its id once it finishes. */
function startDownload(api: types.IExtensionApi, urls: string[], modInfo: Record<string, unknown>): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    api.events.emit(
      "start-download",
      urls,
      modInfo,
      undefined,
      (err: Error | null, downloadId: string) => (err ? reject(err) : resolve(downloadId)),
      undefined,
      { allowInstall: false },
    );
  });
}

/** Downloads a release archive with Vortex's downloader and installs it as an enabled mod. */
async function installFromRelease(api: types.IExtensionApi, gameId: string, url: string, name: string): Promise<void> {
  const downloadId = await startDownload(api, [url], { game: gameId, name });
  const modId = await new Promise<string>((resolve, reject) => {
    api.events.emit("start-install-download", downloadId, true, (err: Error | null, id: string) =>
      err ? reject(err) : resolve(id),
    );
  });
  api.store.dispatch(actions.setModEnabled(selectors.activeProfile(api.getState()).id, modId, true));
}

async function deploy(api: types.IExtensionApi): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    api.events.emit("deploy-mods", (err: Error | null) => (err ? reject(err) : resolve()));
  });
}

/** The download link of a repository's latest release asset matching `pattern`, from its api.github.com URL. */
async function latestAssetUrl(releaseApiUrl: string, pattern: RegExp): Promise<string> {
  const url = assetUrl(await util.jsonRequest<IGitHubRelease>(releaseApiUrl), pattern);
  if (url === undefined) {
    throw new Error(`no matching download in the latest release at ${releaseApiUrl}`);
  }
  return url;
}

/** A warning check with a Fix: `needs` decides whether it shows, `install` puts what's missing in place before one deployment. */
function makeCheck(
  api: types.IExtensionApi,
  needs: (gamePath: string) => Promise<boolean>,
  description: types.ITestResult["description"],
  install: (gameId: string, gamePath: string) => Promise<void>,
): Check {
  return async () => {
    const active = activeGame(api);
    if (active === undefined || !(await needs(active.gamePath))) {
      return undefined;
    }
    const { gameId, gamePath } = active;
    return {
      description,
      severity: "warning",
      automaticFix: util.toBlue(async () => {
        if (await needs(gamePath)) {
          await install(gameId, gamePath);
          await deploy(api);
        }
      }),
    };
  };
}

const installAsiLoaderIfMissing = async (api: types.IExtensionApi, gameId: string, gamePath: string) => {
  if (!(await hasAsiLoader(gamePath))) {
    await installFromRelease(api, gameId, ASI_LOADER_DOWNLOAD, "Ultimate ASI Loader");
  }
};

/** Warns when CLEO scripts are deployed but CLEO Redux, which runs them, isn't installed. */
export const checkCleoRedux = (api: types.IExtensionApi): Check =>
  makeCheck(
    api,
    needsCleoRedux,
    {
      short: "CLEO Redux is missing",
      long:
        "CLEO scripts in the cleo folder only run with CLEO Redux and an ASI loader. Fix downloads CLEO Redux by "
        + "Seemann and Ultimate ASI Loader by ThirteenAG from their official release pages and installs them as mods.",
    },
    async (gameId, gamePath) => {
      await installFromRelease(api, gameId, await latestAssetUrl(CLEO_REDUX_RELEASE, CLEO_REDUX_ASSET), "CLEO Redux");
      await installAsiLoaderIfMissing(api, gameId, gamePath);
    },
  );

/** Warns when ASI plugins are deployed without a loader to load them. */
export const checkAsiLoader = (api: types.IExtensionApi): Check =>
  makeCheck(
    api,
    needsAsiLoader,
    {
      short: "ASI loader is missing",
      long:
        "ASI plugins next to the game exe only load with an ASI loader. Fix downloads Ultimate ASI Loader by "
        + "ThirteenAG from its official release page and installs it as a mod.",
    },
    (gameId, gamePath) => installAsiLoaderIfMissing(api, gameId, gamePath),
  );
