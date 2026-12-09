/** The mod types this extension registers. */
export const ModType = {
  /** paks only, deployed to Gameface\Content\Paks\~mods */
  Default: "",
  /** anything else, deployed to the game folder with full paths */
  Root: "gtade-root",
} as const;
export type ModType = (typeof ModType)[keyof typeof ModType];
