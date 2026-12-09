import { readdir } from "node:fs/promises";
import * as path from "node:path";

import { ifExists } from "./errors";
import { ASI_LOADER_NAMES, BINARIES_PATH, CLEO_PATH, CLEO_SCRIPT_EXTENSIONS, extensionOf } from "./paths";

/** entries of the cleo folder that aren't scripts: what CLEO Redux writes itself, and its plugins */
const CLEO_NON_SCRIPTS = new Set(["tsconfig.json", ".config", "cleo_plugins", "cleo_text"]);

const entriesIn = async (folder: string) => (await ifExists(readdir(folder, { withFileTypes: true }))) ?? [];
const lowerNamesIn = async (folder: string) => (await entriesIn(folder)).map((entry) => entry.name.toLowerCase());

/** Whether a loader the game loads ASI plugins with sits next to the game exe. */
export async function hasAsiLoader(gamePath: string): Promise<boolean> {
  return (await lowerNamesIn(path.join(gamePath, BINARIES_PATH))).some((name) => ASI_LOADER_NAMES.has(name));
}

/** Whether the cleo folder holds scripts but CLEO Redux, which runs them, isn't installed. */
export async function needsCleoRedux(gamePath: string): Promise<boolean> {
  if ((await lowerNamesIn(path.join(gamePath, BINARIES_PATH))).includes("cleo_redux64.asi")) {
    return false;
  }
  return (await entriesIn(path.join(gamePath, CLEO_PATH))).some(
    (entry) => !CLEO_NON_SCRIPTS.has(entry.name.toLowerCase()) && (entry.isDirectory() || CLEO_SCRIPT_EXTENSIONS.has(extensionOf(entry.name))),
  );
}

/** Whether ASI plugins sit next to the game exe without a loader to load them. */
export async function needsAsiLoader(gamePath: string): Promise<boolean> {
  const binaries = await lowerNamesIn(path.join(gamePath, BINARIES_PATH));
  return binaries.some((name) => extensionOf(name) === ".asi") && !binaries.some((name) => ASI_LOADER_NAMES.has(name));
}
