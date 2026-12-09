import * as path from "node:path";

/** The parts of a path with either separator. */
export const segmentsOf = (filePath: string) => filePath.split(/[\\/]/).filter((part) => part !== "");

export const extensionOf = (filePath: string) => path.extname(filePath).toLowerCase();

/** Script files CLEO Redux runs from its cleo folder. */
export const CLEO_SCRIPT_EXTENSIONS = new Set([".js", ".ts", ".mjs", ".cs"]);
/** names the game loads an ASI loader under: version.dll is CLEO Redux's choice, winmm.dll other mods' */
export const ASI_LOADER_NAMES = new Set(["version.dll", "winmm.dll"]);

const DOCUMENT_EXTENSIONS = new Set([
  ".txt", ".md", ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".url", ".html", ".htm", ".rtf", ".doc", ".docx", ".nfo",
]);
const DOCUMENT_NAMES = new Set(["license", "licence", "copying", "readme"]);

/** Readmes, licences and screenshots mods ship next to their game files. */
export function isDocument(filePath: string): boolean {
  const name = path.basename(filePath).toLowerCase();
  return DOCUMENT_EXTENSIONS.has(path.extname(name)) || DOCUMENT_NAMES.has(name);
}

/** Where the game's Unreal paks and binaries live, relative to the game folder. */
export const GAMEFACE = "Gameface";
export const BINARIES_PATH = path.join(GAMEFACE, "Binaries", "Win64");
export const PAK_MODS_PATH = path.join(GAMEFACE, "Content", "Paks", "~mods");
/** CLEO Redux's folder for scripts and plugins, next to the game exe. */
export const CLEO_FOLDER = "cleo";
export const CLEO_PATH = path.join(BINARIES_PATH, CLEO_FOLDER);
