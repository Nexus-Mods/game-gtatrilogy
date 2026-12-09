import * as path from "node:path";
import { describe, expect, it } from "vitest";

import { Game } from "./games";
import { planInstall } from "./installer";
import { ModType } from "./modTypes";

const archive = path.join;
const copy = (source: string, destination: string) => ({ source, destination });
const binaries = (...segments: string[]) => path.join("Gameface", "Binaries", "Win64", ...segments);
const cleo = (...segments: string[]) => binaries("cleo", ...segments);
const pakMods = (...segments: string[]) => path.join("Gameface", "Content", "Paks", "~mods", ...segments);

describe("planInstall", () => {
  describe("paks", () => {
    it("installs paks flat into the mods folder as the default type", () => {
      const files = [archive("Better Rain", "BetterRain_P.pak"), archive("Better Rain", "readme.txt")];

      const plan = planInstall(files, Game.SanAndreas);

      expect(plan.modType).toBe(ModType.Default);
      expect(plan.copies).toEqual([copy(files[0], "BetterRain_P.pak")]);
      expect(plan.unplaced).toEqual([]);
    });

    it("drops a game path an archive ships in front of its paks", () => {
      const files = [archive("Gameface", "Content", "Paks", "~mods", "Radar_P.pak")];

      expect(planInstall(files, Game.Gta3).copies).toEqual([copy(files[0], "Radar_P.pak")]);
    });
  });

  describe("per-game folders", () => {
    it("installs only the folder for the game being managed", () => {
      const files = [
        archive("MEGA FIXES", "SA", "AnimatedTexturesFix.pak"),
        archive("MEGA FIXES", "VC", "VCInvisSignFix.pak"),
        archive("MEGA FIXES", "III", "IIIMegaRetex.pak"),
      ];

      expect(planInstall(files, Game.SanAndreas).copies).toEqual([copy(files[0], "AnimatedTexturesFix.pak")]);
      expect(planInstall(files, Game.ViceCity).copies).toEqual([copy(files[1], "VCInvisSignFix.pak")]);
      expect(planInstall(files, Game.Gta3).copies).toEqual([copy(files[2], "IIIMegaRetex.pak")]);
    });

    it("recognises the game names archives use for their folders", () => {
      const files = [
        archive("GTA 3 DE", "Gameface", "Binaries", "Win64", "SUWSF.asi"),
        archive("GTA VC DE", "Gameface", "Binaries", "Win64", "SUWSF.asi"),
        archive("GTA SA DE", "Gameface", "Binaries", "Win64", "SUWSF.asi"),
        archive("San Andreas", "extra.pak"),
        archive("Liberty City", "extra.pak"),
      ];

      expect(planInstall(files, Game.SanAndreas).copies).toEqual([
        copy(files[2], binaries("SUWSF.asi")),
        copy(files[3], pakMods("extra.pak")),
      ]);
      expect(planInstall(files, Game.Gta3).copies).toEqual([
        copy(files[0], binaries("SUWSF.asi")),
        copy(files[4], pakMods("extra.pak")),
      ]);
    });

    it("lists the files as unplaced when the archive has no folder for the game being managed", () => {
      const files = [archive("SA", "Fix.pak"), archive("VC", "Fix.pak")];

      const plan = planInstall(files, Game.Gta3);

      expect(plan.copies).toEqual([]);
      expect(plan.unplaced).toEqual(files);
    });

    it("keeps a folder that only looks like a game name when the archive has no other game's folder", () => {
      const files = [archive("SA Open all interior", "SA Open all interior.cs")];

      expect(planInstall(files, Game.SanAndreas).copies).toEqual([copy(files[0], cleo("SA Open all interior.cs"))]);
    });
  });

  describe("CLEO scripts", () => {
    it("installs a script file into the cleo folder", () => {
      const files = ["SADodgeRoll.js", "readme.txt"];

      const plan = planInstall(files, Game.SanAndreas);

      expect(plan.modType).toBe(ModType.Root);
      expect(plan.copies).toEqual([copy("SADodgeRoll.js", cleo("SADodgeRoll.js"))]);
    });

    it("keeps a script folder with an index file together, and puts CLEO plugins in cleo_plugins", () => {
      const files = [
        archive("cheat-menu", "index.ts"),
        archive("cheat-menu", "tabs", "main.ts"),
        archive("CLEO_PLUGINS", "ImGuiReduxWin64.cleo"),
        "tsconfig.json",
        "LICENSE",
        "README.md",
      ];

      const plan = planInstall(files, Game.ViceCity);

      expect(plan.copies).toEqual([
        copy(files[0], cleo("cheat-menu", "index.ts")),
        copy(files[1], cleo("cheat-menu", "tabs", "main.ts")),
        copy(files[2], cleo("cleo_plugins", "ImGuiReduxWin64.cleo")),
      ]);
      expect(plan.unplaced).toEqual([]);
    });

    it("installs every file of the CLEO Redux release", () => {
      const plugins = ["Audio64", "Dylib64", "Events64", "FxtLoader64", "IdeLoader64", "IniFiles64", "Input64", "TextLoader64"];
      const files = [
        "bass64.dll",
        `cleo${path.sep}`,
        archive("cleo", `cleo_plugins${path.sep}`),
        ...plugins.map((plugin) => archive("cleo", "cleo_plugins", `${plugin}.cleo`)),
        "cleo_redux64.asi",
      ];

      expect(planInstall(files, Game.SanAndreas).copies).toEqual([
        copy("bass64.dll", binaries("bass64.dll")),
        ...plugins.map((plugin) => copy(archive("cleo", "cleo_plugins", `${plugin}.cleo`), cleo("cleo_plugins", `${plugin}.cleo`))),
        copy("cleo_redux64.asi", binaries("cleo_redux64.asi")),
      ]);
    });

    it("keeps the layout of files an archive ships in a cleo folder", () => {
      const files = [archive("cleo", "cleo_plugins", "Audio64.cleo"), "cleo_redux64.asi", "bass64.dll"];

      expect(planInstall(files, Game.SanAndreas).copies).toEqual([
        copy(files[0], cleo("cleo_plugins", "Audio64.cleo")),
        copy(files[1], binaries("cleo_redux64.asi")),
        copy(files[2], binaries("bass64.dll")),
      ]);
    });
  });

  describe("ASI plugins and ReShade", () => {
    it("installs an ASI plugin and the files beside it next to the game exe", () => {
      const files = [archive("NoControllerCam", "NoControllerCam.asi"), archive("NoControllerCam", "NoControllerCam.ini")];

      const plan = planInstall(files, Game.SanAndreas);

      expect(plan.modType).toBe(ModType.Root);
      expect(plan.copies).toEqual([
        copy(files[0], binaries("NoControllerCam.asi")),
        copy(files[1], binaries("NoControllerCam.ini")),
      ]);
    });

    it("installs a ReShade preset next to the game exe", () => {
      const files = [
        archive("Natural Aesthetics", "dxgi.dll"),
        archive("Natural Aesthetics", "ReShadePreset.ini"),
        archive("Natural Aesthetics", "reshade-shaders", "Shaders", "Tonemap.fx"),
      ];

      expect(planInstall(files, Game.SanAndreas).copies).toEqual([
        copy(files[0], binaries("dxgi.dll")),
        copy(files[1], binaries("ReShadePreset.ini")),
        copy(files[2], binaries("reshade-shaders", "Shaders", "Tonemap.fx")),
      ]);
    });

    it("installs a lone ASI loader under the name CLEO Redux uses", () => {
      expect(planInstall(["dinput8.dll"], Game.Gta3).copies).toEqual([copy("dinput8.dll", binaries("version.dll"))]);
    });
  });

  it("installs an archive mixing paks with a plugin as one game-folder mod", () => {
    const files = ["Fix_P.pak", "Fix.asi"];

    const plan = planInstall(files, Game.SanAndreas);

    expect(plan.modType).toBe(ModType.Root);
    expect(plan.copies).toEqual([copy("Fix_P.pak", pakMods("Fix_P.pak")), copy("Fix.asi", binaries("Fix.asi"))]);
  });

  it("lists files it can't place as unplaced", () => {
    const files = [archive("AK47", "ak47.uasset"), archive("Config", "Engine.ini"), "readme.txt"];

    const plan = planInstall(files, Game.SanAndreas);

    expect(plan.copies).toEqual([]);
    expect(plan.unplaced).toEqual([files[0], files[1]]);
  });

  it("ignores directory entries", () => {
    expect(planInstall([`Mod${path.sep}`, archive("Mod", "x_P.pak")], Game.SanAndreas).copies).toEqual([copy(archive("Mod", "x_P.pak"), "x_P.pak")]);
  });
});
