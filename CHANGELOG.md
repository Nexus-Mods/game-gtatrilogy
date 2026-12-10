# Changelog

All notable changes to this extension are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.1]

### Fixed

- Nexus Mods lists the extension as a game extension for Grand Theft Auto: The Trilogy.

## [0.1.0] - Unreleased

### Added

- Support for GTA III, Vice City and San Andreas - The Definitive Edition. Steam installs are found automatically.
- Mods from the shared Grand Theft Auto: The Trilogy page on Nexus Mods install into whichever of the three games is active.
- Pak mods install to `Gameface\Content\Paks\~mods`.
- CLEO Redux scripts, ASI plugins and ReShade presets install next to the game exe. Paks in the same archive still go to `~mods`.
- Archives with a folder for each game install only the active game's folder. Archives with a FOMOD installer use it.
- A notification lists any files Vortex doesn't know where to put.
- Checks for a missing CLEO Redux and a missing ASI loader. Each has a Fix that downloads the tool from its official release page and installs it as a mod.
- A Game column on the Mods page shows which trilogy game each mod is for.
