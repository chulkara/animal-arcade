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

## To use it in the game (not done)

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
