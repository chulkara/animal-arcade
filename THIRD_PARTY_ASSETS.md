# Third-party 3D asset credits — experimental tiger model swap

The assets are licensed third-party work, not original Noah's Arkade models. Their creators do not endorse this project.

- **CGJAY1111**, [White Tiger (RIGGED ANIMATED)](https://sketchfab.com/3d-models/white-tiger-rigged-animated-9dd099d283e54f99b7cbd40b531b1a29) — Creative Commons Attribution 4.0. High-detail mesh, textures, rig and original Idle. Adaptations in this work: amber-orange diffuse recolor and transferred Howl animation.
- **Blender Artist**, [Tiger](https://sketchfab.com/3d-models/tiger-67bbedd727a047869ef7c7b608445484) — Creative Commons Attribution 4.0. Source of the previously transferred Howl motion.
- **Amil / francescolima74**, [Running Tiger](https://sketchfab.com/3d-models/running-tiger-fc2c7fd74dd04e39935803b884c77258) — Creative Commons Attribution 4.0. Native Run animation and separate low-poly runner model.
- Full license: https://creativecommons.org/licenses/by/4.0/.

**Status:** Model binaries are packaged for local preview but not yet committed to this public development branch. Keep these credits when packaging models for the game. See `docs/tiger-model-swap.md`.

## Bear and Moose 3D models, textures and animations
- Source: "Animated Animals 1.0" Bear and Moose packs (local "Motion Lab V2" extracts).
- Licence: per the user (2026-11-23), the original owner permits use for any
  purpose, including redistribution; the project is non-commercial for now.
  Keep a copy of the owner's written permission with the project.

## Russo One font
- File: `assets/fonts/russo-one-latin-400.woff2` (from the `@fontsource/russo-one` npm package).
- Licence: SIL Open Font License 1.1 — `assets/fonts/RussoOne-OFL.txt`.
- Used for the PS2-era arcade titles, damage numbers and win stamp in battle cinematics.

## Great White Shark 3D model (playable shark)
- File: `assets/models/shark/great_white_shark.glb` (bundled, loaded automatically).
- Creator: **Mateus Schwaab** ([Mehrus on Sketchfab](https://sketchfab.com/Mehrus)),
  [Great White Shark](https://sketchfab.com/3d-models/great-white-shark-69d7911ee12f44889c6ae9c9c2a99ba0).
- Licence: Creative Commons Attribution 4.0 — https://creativecommons.org/licenses/by/4.0/.
- Used unmodified as a file: mesh, textures, rig and its six clips (Swim, SwimFast,
  Bite1, Bite2, Hit, Hit01). Adaptations in this work: the game's own procedural
  motion layered at runtime (hover, tail lash, breach, knockout roll, victory),
  the arena's matte material settings and gold/aura tints.
- The creator does not endorse this project. Credited in-game under SETTINGS → CREDITS
  and on the animal select screen.

## BBH Bartle and Boldonse fonts (chosen by the user, 2026-11-30)
- Files: `assets/fonts/bbh-bartle-regular.woff2` (BBH Bartle, © 2025 The BBH Project Authors) and `assets/fonts/boldonse-regular.woff2` (Boldonse, © 2024 The Boldonse Project Authors), converted to WOFF2 from the user's TTF downloads.
- Licence: SIL Open Font License 1.1 — `assets/fonts/BBHBartle-OFL.txt`, `assets/fonts/Boldonse-OFL.txt`.
- BBH Bartle is the primary face (titles, names, big words), Boldonse the secondary (labels, body text); see `src/arcade-skin.css`.
