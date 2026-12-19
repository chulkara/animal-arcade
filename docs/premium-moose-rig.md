# Paid WildMesh moose: rig mapping and re-keyed reactions

The paid moose (WildMesh 3D, Standard License) is **private**: the licence forbids redistributing
the model or anything made from it, and this repo is public. Nothing from it is in git: not the
FBX, its textures, clips keyed on its rig, renders of it, or bone dumps with geometry. This page
and the scripts hold bone **names**, counts and our own code only.

- Source (read only): `$PAID_MOOSE_FBX`, default `/home/claude/private-assets/premium-moose-src/SK_Moose.fbx`
  (+ `T_Moose_Body.png`, `T_Moose_Antler.png`, `LICENSE-STANDARD.txt`). On the Mac: under
  `~/Desktop/animal-arcade/private-assets/` (git-ignored).
- Outputs (private): `/home/claude/private-assets/premium-moose/`: `clips/*.FBX`, `sheets/*.png`,
  `manifest.draft.json`. Both scripts refuse to write inside the repo.

## The rig

105 bones; one skinned body mesh (`Moose.001`, material `M_Moose`, 60 vertex groups) and the
antlers as a separate RIGID mesh (`Antler_Moose`, material `M_Moose_Antler`) parented to the
`Head` bone. Bones go in the Blender import as `Root` → `Pelvis` → … with an armature object scale
of 0.01 (cm units). Its own takes (101: idle, walks/trots/runs, wounded gaits, grazing, sitting,
lying) carry armature-object channels too; our scripts drop them (`lib.bones_only`).
No death, hit or attack takes.

Compared with the free pack moose (37 `Rig*` bones): the same layout (3-bone neck, Collarbone + 3
bones + Ankle per foreleg, 3 bones + Ankle per hind leg, 2-bone tail, jaw + tongue) plus a hoof
digit bone per leg, 3-bone ears, a beard chain, nose/nostrils, eyes + 4 eyelids, 4-bone tongue,
neck/chest fixer bones and `_end` leaves. Its idle carries the head lower and the neck flatter than
its rest pose ("head-high rest"), and its neck chain is short and low on the chest, so equal
neck pitches move its head much less than the free moose's (see "Head calibration").

### Semantic mapping (`tools/blender/rig_table.py`)

| semantic | free moose | free bear | paid moose |
|---|---|---|---|
| root (pinned to idle) | RigRoot | RigRoot | Root |
| pelvis | RigPelvis | RigPelvis | Pelvis |
| spine | RigSpine1, RigSpine2 | RigSpine1, RigSpine2 | Spine1, Spine2 |
| chest | RigChest | RigChest | Chest |
| neck | RigNeck1-3 | RigNeck1-2 | Neck1-3 |
| head / jaw | RigHead / RigJaw1 | RigHead / RigJaw | Head / Jaw |
| muzzle probe | RigTongue3 | RigTongue_3 | Nose1 |
| ears | RigLEar1, RigREar1 | RigRigLEar1, RigRigREar1 | EarL1, EarR1 (chains to EarL2/R2) |
| tail | RigTail1-2 | RigTail1-2 | Tail1-2 |
| front leg collar / upper / mid / lower / foot / tip | RigLFLegCollarbone / RigLFLeg1 / 2 / 3 / RigLFLegAnkle / - | RigLFLegCollarbone / RigLFLeg1 / 2 / - / RigLFLegAnkle / RigLFLegDigit11 | LegFLCollarbone / LegFL1 / 2 / 3 / LegFLAnkle / LegFLDigit11 |
| hind leg upper / mid / lower / foot / tip | RigLBLeg1 / 2 / 3 / RigLBLegAnkle / - | RigLBLeg1 / 2 / - / RigLBLegAnkle / RigLBLegDigit11 | LegBL1 / 2 / 3 / LegBLAnkle / LegBLDigit11 |

(R side and the other legs alike: paid names are `Leg` + `F|B` + `L|R` + part.)

### Axes (armature space, measured)

| rig | left | up | muzzle (fwd) | hip height at idle (armature units) |
|---|---|---|---|---|
| free moose | +X | +Y | +Z | 101.0 |
| free bear | +X | +Y | +Z | 89.7 |
| paid moose | +X | +Z | -Y | 136.8 (1.35 x the free moose) |

Sign rules that hold on all three (left = up x fwd; verified by measurement, not assumed):
PITCH about `left`: + = nose / bone tip down (a foot swings back); YAW about `up`: + = turn left;
ROLL about `fwd`: + = top rolls right (a left foot swings out). Head up = -pitch on the head, jaw
open = +pitch on the jaw. Leg joints (`FOLD`): + pitch closes the front shoulder and carpus/knee, -
closes the elbow; - closes the hip and hock, + the stifle. `python3 tools/blender/rig_table.py`
re-measures all of this from the files (up = normal of the four hooves' plane, fwd = pelvis → head)
and exits non-zero if the table is wrong.

## Scripts

- `tools/blender/rig_table.py` — the table + measurement/verification.
- `tools/blender/lib.py` — unchanged raw helpers, plus a thin rig-aware layer at the end:
  `setup_rig(key)` (import + idle pose), `Rig(arm,key)` with `pitch/yaw/roll/fold`, `move` (offsets in
  free-moose units, scaled by hip height), `plant` (CCD about the rig's left axis), `neck_head`,
  `jaw` (× the rig's `jaw_max`), `ears` (pin back toward -fwd, works for upright and sideways ears),
  `bow`, `breath`, `pin_root`, `head_metrics`. The free rigs' scripts (reactions.py etc.) don't use it.
- `tools/blender/premium_moose_rekey.py [brace,braceup,recoil,stagger,splay,down] [--rig moose_free]`
  — keys the moose reactions of `reactions.py` (RIGID VICTIMS: held poses) through `Rig`.
  `--rig moose_free` keys the same intents on the free rig into a scratch folder: Brace, BraceUp,
  Recoil, Stagger and Splay come out identical to reactions.py's clips (bone heads within 0.05 cm),
  which checks the layer. It also prints the head targets below.
- `tools/blender/premium_moose.py` — the re-skin onto the free moose armature (see "Re-skin").
- `tools/premium-moose-three/check.mjs` (+ `view.html`, `sheet.py`) — every free clip on the re-skinned
  paid moose vs the free one in three.js r180, close-ups, jaw at the cap; skeleton difference check.
- `tools/blender/premium_moose_sheet.py [Brace,...] [clips_dir]` — contact sheets on the paid model
  (Workbench, textured; 3/4 + side; lying poses from above on both sides). Each clip is re-imported
  and drives the model through the clip armature's bone matrices, so a sheet is also an FBX
  round-trip check. Renders stay private.

Run (Blender as a module: `pip install bpy --break-system-packages`, bpy 5.3.1 on Python 3.13):

```
python3 tools/blender/rig_table.py
python3 tools/blender/premium_moose_rekey.py          # -> private-assets/premium-moose/clips/
python3 tools/blender/premium_moose_sheet.py          # -> private-assets/premium-moose/sheets/
```

Exports follow the FBX round-trip rules of CLAUDE.md: import with `automatic_bone_orientation=False`,
export armature only, primary Y / secondary X, `armature_nodetype='NULL'`, frame range = the clip,
30 fps, the root bone pinned to the idle (checked: 0 drift), no bone scaling (scale stays 1 within
3e-4; the FBX still carries scale curves, which the loader drops anyway).

### Head calibration

The intents are the free moose's, but its neck differs, so the head's MOVE is matched instead of
the raw pitch: `HEAD_TARGETS` (in the rekey script) are the free moose's head-joint height change
(hip heights) and muzzle elevation change (deg) from its idle at frame 1 of each pose; on the paid
rig a (neck, head) pitch bias is solved (Newton, 2x2) so its head makes the same two changes from
its own idle carriage. Result: neck +26/+45/+34 more for Brace/Recoil/Stagger (its head barely
dropped without it), -9 for BraceUp, -22 for Splay, each with a head counter-pitch; all within
0.01 hip / 0.1 deg of the targets. No skin tearing in close renders at those angles.

### Down

The paid pack has no death take. Down = the pack's `LyingBreathing` frame 1 (on its left side,
legs out, like the free knockout's end; both measured left-hip-down), with the Root's motion
folded into the pelvis, its travel and heading removed (it lies along fwd on its own spot), the
body lifted onto the ground (lowest point = the idle hooves) and the head turned up until the
rigid rack no longer passes through the ground (the take buries it ~30 cm). Then our breath.

## Clips made (private)

| clip | frames | paid result |
|---|---|---|
| Brace | 61 loop | weight back, legs bowed, forelegs braced forward, rack lowered at the threat, one look up |
| BraceUp | 61 loop | crouch, face tipped up, jaw open, rack back; reads a little more "up" than the free one because its idle muzzle sits higher |
| Recoil | 19 | squashed low, head ducked down and away, settles into a held crouch |
| Stagger | 36 | held flinch-cower turned away (no film uses it now) |
| Splay | 61 loop | legs folded to the belly, neck arched back, rack back, jaw open (rigid) |
| Down | 61 | lying on its left side, legs out, rack resting on the ground, one breath |

Hooves sit ~2 cm deeper than at idle in the planted poses (CCD tolerance); the runtime's grounding
IK handles feet in the game. Rise (get-up) was not made.

## Re-skin onto the free moose (H10, 2026-12-18): the paid moose in the game, every clip unchanged

Option 2 below, done: `tools/blender/premium_moose.py` puts the paid mesh on the FREE pack moose's
armature, so the game loads it exactly like the paid bear (`PREMIUM` / `premiumPlan` / `loadPacked`)
and plays every existing moose clip, film, reaction, IK/look-at/jaw rule and contact target as is.
The re-keyed paid-rig clips above are not needed for this path.

### Why the mesh is conformed (and the free skeleton kept exactly)

Every free moose clip keys a TRANSLATION on every bone (the free bone offsets), so in three.js the
skeleton always takes the free proportions whatever the model's bind pose says. Moving free bones to
the paid joints would be undone by the first clip frame (and would change foot heights, IK rest
heights, contact parts). So the free rest pose stays bit-for-bit and the paid mesh is moved onto it:

- Both rigs import in the same world frame (Z up, muzzle -Y; checked by the script). Each mapped paid
  bone gets an affine map T_b: its head to the free joint, its direction (head -> next joint) turned
  onto the free one, stretched ALONG the bone to the free length, a single girth scale ACROSS it
  (0.778 = the length-weighted mean of the trunk/leg stretches, so the paid build's thickness ratio
  is kept on average). Every vertex moves by its own skin weights' blend of those maps (LBS from the
  paid rest to the free rest).
- The head is rigid (girth scale only, turned so its muzzle line head -> tongue tip lies on the free
  one); jaw, tongue, ears, eyes, lids, nose, beard and the antlers ride the head's map. The free jaw /
  ear / lid joints then sit 5.6-7.5 cm off the paid mesh's own hinges: at the moose's 0.12 rad jaw
  cap that moves the lips < 1 cm (close-jaw.png: clean at .12 and .24, no tearing).
- Hooves: the cannon's turn, girth across, and the height ankle -> sole solved (two passes over the
  skinned result) so the lowest skinned point lands on the free mesh's sole height (-0.0023 m).
- Stretches (free/paid length): neck x1.46-1.63 (the free neck is long and high, the paid one short
  and low), spine x0.63-0.65, collarbone x0.37, legs x0.62-0.97, pelvis x0.83, chest x0.86.
  The paid moose thus takes the free moose's proportions (longer neck, head carried higher).
- Weights: paid groups renamed onto free bones - Root -> RigPelvis, Jaw -> RigJaw1, Tongue1-4 ->
  RigTongue1-3, EarX1-3 -> RigXEar1, Eyelid* -> RigXEyelid, eyes/nose/nostrils/beard -> RigHead,
  NeckFix1 (withers hump) + ChestL/R -> RigChest, NeckFix2 (throat) -> RigNeck1, hoof digits ->
  the ankles; summed, top 4, normalised (no vertex had more than 4). 36 free groups used.
- Antlers: the paid `Antler_Moose` (rigid, 436 verts) is moved by the head map, renamed
  `Chifre_Moose` (the name contact-targets-core's `PARTS.moose.antlers.mesh` and the runtime's
  `ctParts` look for: NO runtime change needed), parented to the RigHead BONE, stored in the free
  rack's own object frame, and scaled about the head joint (x0.974) so its top is the free rack's top.
  The game fits each model to the stage by its bounding box (makeActor: height 2.75, length 3.1),
  antlers included, so the rack height decides the model scale.
- ROOT MIRROR: the free base's RigRoot is MIRRORED (FBX Lcl Rotation (0,-180,-180) x Lcl Scaling
  (-1,-1,-1) = scale (-1,1,1) in three.js). Blender's importer drops it, three.js keeps it, so in the
  game every free clip plays mirrored relative to Blender. Without the same mirror the paid moose
  played turns/sweeps the other way round (Trans_Lying_to_Stand came up facing the other way). The
  script mirrors the armature object before export, so RigRoot is scale (-1,1,1) in three.js too.
  Checked: every bone of the paid and free skeletons at the same clip time, in three.js, all 22 clips
  x 5 frames: worst difference 0.00000 m. (The paid BEAR export has RigRoot +1 while the free bear's
  is probably -1 the same way: worth the same check on SK_Bear_Ark.fbx; not done here.)
- Blender re-imports the exported base wrongly (LIMBNODE root: the importer makes the Moose_Animated
  empty the armature and lays the mesh on its side); three.js loads it right. So all checks run in
  three.js r180, the game's own loader path.

### Run

```
python3 tools/blender/premium_moose.py [path/to/SK_Moose.fbx]       # ~20 s
node tools/premium-moose-three/check.mjs all 5 --close              # ~45 s, needs /home/claude/rig/harness.mjs
```

`$PAID_MOOSE_FBX` (default `/home/claude/private-assets/premium-moose-src/SK_Moose.fbx`),
`$PREMIUM_MOOSE_DIR` (output, default `/home/claude/private-assets/premium-moose/wildmesh-moose/`),
`$MOOSE_BODY_4K=1` puts the 4096 body texture in the manifest instead of the 2048 copy,
`$MOOSE_NO_MIRROR=1` skips the root mirror (debug only). Both scripts refuse paths inside the repo;
check.mjs serves a scratch folder outside the repo (`$PREMIUM_MOOSE_WWW`, `/tmp/premium-moose-www`) on
`$PORT` (4198) and stops the server when done.

### Output (private, never commit)

`$PREMIUM_MOOSE_DIR`:
- `SK_Moose_Ark.fbx` (~0.66 MB): one skinned mesh `MoosePremium` (7,534 verts, material `M_Moose`,
  UV set 1 only) + rigid `Chifre_Moose` (material `M_Moose_Antler`) on the free armature (37 bones
  incl. RigRoot as a LimbNode, the free `_end` empties), exported like SK_Bear_Ark.fbx.
- `T_Moose_Body.png` 4096x4096 RGBA, 25.5 MB (as supplied); `T_Moose_Body_2k.png` 2048x2048, 9.0 MB
  (the manifest's default; alpha is all 255); `T_Moose_Antler.png` 2560x2560 RGB, 4.9 MB.
- `manifest.json`: `{id:'moose', base:'SK_Moose_Ark.fbx', textures:{body,antler},
  materials:{M_Moose:{role:'body',map:'body'}, M_Moose_Antler:{role:'body',map:'antler'}}, clips:{}}`
  - no `mouth:'native'` on purpose: the jaw stays capped at the moose's 0.12 rad.
- `build.json`: girth, antler scale, per-bone stretches, hinge offsets, sizes.
- `sheets/`: `three-<Clip>.png` for all 22 clips, `close-body.png`, `close-jaw.png`,
  `game-moose-G.png` (the Moose's Guts film in the real game renderer).

### Wiring it into the game (lead)

1. `src/arena3d-core.js`:

```diff
-  const PREMIUM=Object.freeze({bear:Object.freeze({dir:'./private-assets/wildmesh/bear/',manifest:'manifest.json'})});
+  const PREMIUM=Object.freeze({bear:Object.freeze({dir:'./private-assets/wildmesh/bear/',manifest:'manifest.json'}),
+    moose:Object.freeze({dir:'./private-assets/wildmesh/moose/',manifest:'manifest.json'})});
```

   That is the whole source change: `premiumPlan('moose',…)` accepts the manifest (no
   `PREMIUM_CLIPS.moose` needed - clips is empty), `packedFiles` adds the free moose clips, the
   loader binds the two materials through `premiumBinding`, and every bear-only premium branch in the
   runtime (`setPremium`, `roarQuad`, `mouth==='native'`) is id- or clip-guarded. Tested in a scratch
   copy (not a worktree): the console shows `[arena3d] moose premium model SK_Moose_Ark.fbx 0 extra
   clips`, 22 clips, meshes `MoosePremium` + `Chifre_Moose`, the IK finds 4 legs, and the full Guts
   film plays (sheets/game-moose-G.png). `window.__arkNoPremium=true` still forces the free moose.
   A test like tests/premium-bear.test.mjs could check `premiumPlan('moose', <that manifest>)`.
2. Copy the private files (FBX, the two PNGs the manifest names, manifest.json) to
   `private-assets/wildmesh/moose/` (git-ignored) - on the Mac with device_commit_files, never pushed.

### Still off / known differences

- The paid moose wears the free moose's proportions (longer, higher neck; shorter-legged, longer body
  than the WildMesh sculpt). The sheets read as a natural moose, but it is not the paid sculpt's own
  silhouette; the neck carries the biggest stretch (up to x1.63 along, girth x0.78 across).
- Stage fit: three.js boxes the rigid rack by its local box's corners, which differ from the free
  rack's; the paid moose fits 0.7% smaller (scale .01178 vs .01186) and sits 2.5 cm / 1.6 cm off the
  free one's centring. IK rest heights 0.154/0.152/0.159/0.159 vs free 0.155/0.153/0.160/0.160.
- Clips that open the jaw past the cap (Splay) show the paid mouth open; the runtime's hard cap
  (0.12 rad) applies in the game.
- The tail is short (the paid tail is tiny; x0.66 on the free tail bones).
- Eyelids follow RigL/REyelid; if a clip blinks, the paid lids pivot 6 cm off their own hinge.

## Re-keying on the paid rig (option 1, NOT done)


The bear premium path (`PREMIUM`/`premiumPlan`/`loadPacked`) works because the paid bear was
re-skinned onto the FREE bear armature, so every free clip and every `Rig*` bone rule applies. The
paid moose is a different rig, so either:

1. **Re-key everything on the paid rig** (this path): the idle/run/walk come from the pack's own
   takes, but every move clip (Charge_Antler, Antler_Sweep, Rear_Stomp, Leap_Drive), the victory and
   Rise must be re-keyed on it too, and the runtime needs per-species bone aliases for the paid
   names (`RigHead`→`Head`, `RigJaw1`→`Jaw`, `RigNeck1-3`→`Neck1-3`, `Rig?FLeg*`→`LegF?*`, …: IK
   `LEGS`, look-at `NECKS`, jaw caps, contact-target parts incl. `Antler_Moose` instead of
   `Chifre_Moose`, flinch bones), a `PREMIUM.moose` entry + `PREMIUM_CLIPS.moose`, and a manifest
   whose base is the paid FBX. Big.
2. **Re-skin the paid mesh onto the free moose armature** like `premium_bear.py`: every free clip
   and rule works at once. The rest poses differ (the paid one is 1.35x bigger, neck and legs
   proportioned differently), so the free skeleton would first be fitted to the paid mesh (move bone
   heads to the paid joints, keep names) and the free clips checked for stretching. Probably the
   cheaper path to see the paid moose in a fight; the clips made here are then not needed.
   DONE (see "Re-skin" above), but the other way round: the free skeleton is kept exactly and the
   MESH is conformed to it, because the clips' translation keys would undo moved bones.
