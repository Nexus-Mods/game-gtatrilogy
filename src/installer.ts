import * as path from "node:path";

import { type Game, gamesNamedIn } from "./games";
import { ModType } from "./modTypes";
import { BINARIES_PATH, CLEO_FOLDER, CLEO_PATH, CLEO_SCRIPT_EXTENSIONS, GAMEFACE, PAK_MODS_PATH, extensionOf, isDocument, segmentsOf } from "./paths";

export interface IInstallPlan {
  readonly modType: ModType;
  readonly copies: ReadonlyArray<{ readonly source: string; readonly destination: string }>;
  /** game files the installer can't place */
  readonly unplaced: readonly string[];
}

const PLUGIN_EXTENSIONS = new Set([".asi", ".dll"]);
const SCRIPT_INDEX_NAMES = new Set(["index.js", "index.ts", "index.mjs"]);
/** the name Ultimate ASI Loader ships under, which the game doesn't load; a lone one is installed as version.dll */
const SHIPPED_LOADER_NAME = "dinput8.dll";
const LOADER_TARGET_NAME = "version.dll";
/** files CLEO Redux writes itself, never installed */
const CLEO_WRITES_ITSELF = new Set(["tsconfig.json"]);

const isPak = (filePath: string) => extensionOf(filePath) === ".pak";
const folderIndex = (segments: readonly string[], name: string) =>
  segments.findIndex((part, i) => i < segments.length - 1 && part.toLowerCase() === name.toLowerCase());

function variantOf(filePath: string): Game | undefined {
  for (const folder of segmentsOf(filePath).slice(0, -1)) {
    const games = gamesNamedIn(folder);
    if (games.length === 1) return games[0];
  }
  return undefined;
}

/**
 * When an archive ships a folder per game, the other games' folders are dropped. Without a folder for this game,
 * their files are returned as unplaced.
 */
function forGame(files: readonly string[], game: Game): { files: string[]; unplaced: string[] } {
  const variantByFile = new Map(files.map((file) => [file, variantOf(file)]));
  const variants = new Set([...variantByFile.values()].filter((variant) => variant !== undefined));
  if (variants.size < 2) {
    return { files: [...files], unplaced: [] };
  }
  const isOurs = (file: string) => {
    const variant = variantByFile.get(file);
    return variant === undefined || variant === game;
  };
  return { files: files.filter(isOurs), unplaced: variants.has(game) ? [] : files.filter((file) => !isOurs(file)) };
}

/** Where a file goes relative to the game folder, or undefined when this installer can't tell. */
function placeFile(file: string, scriptDirs: readonly string[], pluginDirs: readonly string[]): string | undefined {
  const segments = segmentsOf(file);
  const name = segments.at(-1);
  const gameface = folderIndex(segments, GAMEFACE);
  if (gameface !== -1) {
    return path.join(...segments.slice(gameface));
  }
  const cleoFolder = folderIndex(segments, CLEO_FOLDER);
  if (cleoFolder !== -1) {
    return path.join(CLEO_PATH, ...segments.slice(cleoFolder + 1));
  }
  if (extensionOf(file) === ".cleo") {
    return path.join(CLEO_PATH, "cleo_plugins", name);
  }
  const joined = segments.join("/");
  const scriptDir = scriptDirs.find((dir) => joined.startsWith(`${dir}/`));
  if (scriptDir !== undefined) {
    const depth = segmentsOf(scriptDir).length;
    return path.join(CLEO_PATH, ...segments.slice(depth - 1));
  }
  if (CLEO_SCRIPT_EXTENSIONS.has(extensionOf(file))) {
    return path.join(CLEO_PATH, name);
  }
  // the deepest plugin folder holding the file, so a variant in a subfolder lands where the main copy does
  const pluginDir = pluginDirs.filter((dir) => dir === "" || joined.startsWith(`${dir}/`)).sort((a, b) => b.length - a.length)[0];
  if (pluginDir !== undefined) {
    return path.join(BINARIES_PATH, ...segments.slice(pluginDir === "" ? 0 : segmentsOf(pluginDir).length));
  }
  return undefined;
}

/** When several files would land on one path, keeps the one nearest the archive root (others are variants). */
function shallowestPerDestination(copies: Array<{ source: string; destination: string }>) {
  const depth = (file: string) => segmentsOf(file).length;
  /** chosen source keyed by lower-case destination */
  const chosen = new Map<string, string>();
  for (const { source, destination } of copies) {
    const key = destination.toLowerCase();
    const current = chosen.get(key);
    if (current === undefined || depth(source) < depth(current)) chosen.set(key, source);
  }
  return copies.filter(({ source, destination }) => chosen.get(destination.toLowerCase()) === source);
}

/**
 * How to install an archive's files for one game. Paks go to the paks mods folder; plugins, ReShade and CLEO Redux
 * scripts go next to the game exe. An archive with only paks uses the default mod type, anything else is installed
 * into the game folder with full paths. Documentation is ignored; files it can't place are listed as unplaced.
 */
export function planInstall(archiveFiles: readonly string[], game: Game): IInstallPlan {
  const gameFiles = archiveFiles.filter((file) => !file.endsWith(path.sep) && !file.endsWith("/") && !isDocument(file));
  const { files: forThisGame, unplaced: otherGames } = forGame(gameFiles, game);
  const files = forThisGame.filter((file) => !CLEO_WRITES_ITSELF.has(path.basename(file).toLowerCase()));

  if (files.length === 1 && path.basename(files[0]).toLowerCase() === SHIPPED_LOADER_NAME) {
    return { modType: ModType.Root, copies: [{ source: files[0], destination: path.join(BINARIES_PATH, LOADER_TARGET_NAME) }], unplaced: [] };
  }

  const scriptDirs = files
    .filter((file) => SCRIPT_INDEX_NAMES.has(path.basename(file).toLowerCase()) && segmentsOf(file).length > 1)
    .map((file) => segmentsOf(file).slice(0, -1).join("/"));
  const pluginDirs = [...new Set(files.filter((file) => PLUGIN_EXTENSIONS.has(extensionOf(file))).map((file) => segmentsOf(file).slice(0, -1).join("/")))];

  const placed: Array<{ source: string; destination: string }> = [];
  const unplaced = [...otherGames];
  for (const file of files) {
    const destination = isPak(file) ? path.basename(file) : placeFile(file, scriptDirs, pluginDirs);
    if (destination === undefined) unplaced.push(file);
    else placed.push({ source: file, destination });
  }

  if (placed.every(({ source }) => isPak(source))) {
    return { modType: ModType.Default, copies: placed, unplaced };
  }
  const copies = placed.map((entry) => (isPak(entry.source) ? { ...entry, destination: path.join(PAK_MODS_PATH, entry.destination) } : entry));
  return { modType: ModType.Root, copies: shallowestPerDestination(copies), unplaced };
}
