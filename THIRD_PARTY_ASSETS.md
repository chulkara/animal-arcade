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

## BBH Bartle, Play and Press Start 2P fonts (chosen by the user, 2026-11-30)
- BBH Bartle (© 2025 The BBH Project Authors): `assets/fonts/bbh-bartle-regular.woff2`, licence `assets/fonts/BBHBartle-OFL.txt`. Primary face: titles, names, big words.
- Play (© 2011 Jonas Hecksher, Playtypes, e-types AS; Reserved Font Name "Play"): `assets/fonts/play-regular.woff2`, `assets/fonts/play-bold.woff2`, licence `assets/fonts/Play-OFL.txt`. Secondary face: labels and body text.
- Press Start 2P (© 2012 The Press Start 2P Project Authors; Reserved Font Name "Press Start 2P"): `assets/fonts/press-start-2p-regular.woff2`, licence `assets/fonts/PressStart2P-OFL.txt`. Every pixel-lettered spot (menu buttons, pills, key hints).
- All SIL Open Font License 1.1, converted from the user's TTF downloads to WOFF2 without subsetting or other changes to the glyphs.

## M PLUS Rounded 1c font (replica phase, 2026-12-01)
- Files: `assets/fonts/m-plus-rounded-1c-latin-800-normal.woff2`, `assets/fonts/m-plus-rounded-1c-latin-900-normal.woff2` (from the `@fontsource/m-plus-rounded-1c` npm package, unmodified).
- Licence: SIL Open Font License 1.1 — `assets/fonts/MPLUSRounded1c-OFL.txt`.

## Brown Bear and Mountain Moose models and animations (packed 2026-12-05)
- Source: the user's "Animated Animals 1.0" pack (Bear 1.0, Moose 1.0 + its Cervid Animations), by WildMesh 3D as identified by the user.
- Use and redistribution in this game confirmed by the user (2026-11-23); the game is non-commercial.
- Files: `assets/models/bear/` and `assets/models/moose/` (base FBX, the three diffuse textures the game binds, and the animation FBXs it plays). The base FBXs have their embedded preview PNGs blanked in place (same byte length); nothing else was changed. The Moose "Warm" textures are the earlier colour-graded variants from the motion labs; since 2026-12-10 the game uses the pack's own `Moose Body.png`/`Moose Head.png`.

- `assets/models/bear/clips/Roar_Quad.FBX`, `assets/models/*/clips/Recoil.FBX` the Bear's `Bull_Rush.FBX` (over the pack's Loco_Run), `Claw_Swipe.FBX` and `Twin_Maul.FBX` (the maul retimes the pack's own Attack_StandAngry_01_High rear-up), and the Moose's `Charge_Antler.FBX`, `Antler_Sweep.FBX`, `Rear_Stomp.FBX`, `Leap_Drive.FBX` are our own animation, keyed in Blender on those rigs by `tools/blender/*.py` (the charge blends the pack's own Loco_Run; the leap retimes the pack's own JumpStand).
