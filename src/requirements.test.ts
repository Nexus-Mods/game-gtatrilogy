import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { needsAsiLoader, needsCleoRedux } from "./requirements";

describe("requirements", () => {
  let gamePath: string;
  const put = async (...segments: string[]) => {
    const filePath = path.join(gamePath, "Gameface", "Binaries", "Win64", ...segments);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, "x");
  };

  beforeEach(async () => {
    gamePath = await mkdtemp(path.join(tmpdir(), "gtade-requirements-"));
  });
  afterEach(async () => {
    await rm(gamePath, { recursive: true, force: true });
  });

  describe("needsCleoRedux", () => {
    it.each(["SADodgeRoll.js", "Open all interiors.cs", "trainer.ts"])("needs it for a script like %s in the cleo folder", async (script) => {
      await put("cleo", script);

      expect(await needsCleoRedux(gamePath)).toBe(true);
    });

    it("needs it for a script folder in the cleo folder", async () => {
      await put("cleo", "cheat-menu", "index.ts");

      expect(await needsCleoRedux(gamePath)).toBe(true);
    });

    it("doesn't need it once CLEO Redux is installed", async () => {
      await put("cleo", "SADodgeRoll.js");
      await put("cleo_redux64.asi");

      expect(await needsCleoRedux(gamePath)).toBe(false);
    });

    it("doesn't need it for the files CLEO Redux writes itself", async () => {
      await put("cleo", "tsconfig.json");
      await put("cleo", ".config", "sa.d.ts");

      expect(await needsCleoRedux(gamePath)).toBe(false);
    });
  });

  describe("needsAsiLoader", () => {
    it("needs one for an ASI plugin next to the game exe", async () => {
      await put("NoControllerCam.asi");

      expect(await needsAsiLoader(gamePath)).toBe(true);
    });

    it.each(["version.dll", "winmm.dll"])("doesn't need one when %s is there", async (loader) => {
      await put("NoControllerCam.asi");
      await put(loader);

      expect(await needsAsiLoader(gamePath)).toBe(false);
    });

    it("needs one when the loader carries a name the game doesn't load", async () => {
      await put("NoControllerCam.asi");
      await put("dinput8.dll");

      expect(await needsAsiLoader(gamePath)).toBe(true);
    });

    it("doesn't need one without ASI plugins", async () => {
      await put("dxgi.dll");

      expect(await needsAsiLoader(gamePath)).toBe(false);
    });
  });
});
