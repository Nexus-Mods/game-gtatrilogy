# GTA The Trilogy - The Definitive Edition support for Vortex

This extension lets Vortex manage mods for all three games:

- Grand Theft Auto III - The Definitive Edition
- Grand Theft Auto: Vice City - The Definitive Edition
- Grand Theft Auto: San Andreas - The Definitive Edition

Steam installs are found automatically. If Vortex doesn't find your game, choose its folder by hand.

## One Nexus Mods page for three games

All three games share the Grand Theft Auto: The Trilogy page on Nexus Mods. A mod from that page installs into whichever game you are managing in Vortex.

On the Mods page, the Game column shows which game each download is for. Use it to filter or group the list.

## What gets installed where

- **Pak mods** go to `Gameface\Content\Paks\~mods`.
- **CLEO Redux scripts** go to the `cleo` folder next to the game exe. Scripts that come in their own folder keep it.
- **ASI plugins** with their settings files, and **ReShade** with its presets, go next to the game exe.
- Archives that combine these install each file in its own place.
- Archives with a folder for each game install only the folder of the game you are managing.
- Archives with a FOMOD installer use it.

If an archive has files Vortex doesn't know where to put, a notification tells you, and its More button lists them.

## CLEO Redux and the ASI loader

CLEO scripts only run with CLEO Redux, and ASI plugins only load with an ASI loader.

- When you deploy CLEO scripts without CLEO Redux, Vortex shows "CLEO Redux is missing".
- When you deploy ASI plugins without an ASI loader, Vortex shows "ASI loader is missing".

Each has a Fix button. The CLEO Redux Fix installs CLEO Redux by Seemann, plus Ultimate ASI Loader by ThirteenAG if you don't have a loader. The ASI loader Fix installs Ultimate ASI Loader. Both download from the authors' official release pages and install as mods. Neither tool is bundled with this extension.

CLEO Redux writes its own log and settings files while the game runs. Vortex leaves those files in place when you purge your mods.

## Not supported yet

- Config tweaks in the game's Documents folder
- Save games
- UE4SS mods
