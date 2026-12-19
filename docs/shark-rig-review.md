# Shark films on the rig — review (H6, 2026-12-18)

Review only; no game code changed. Every Shark film rendered on the packed Bear/Moose
rigs and the bundled shark glb (`assets/`), branch `menu-feel-integration-20261122` @ 2142729.

## How it was staged

- The cinematic review (`NoahsArena3D.startBearReview`, `src/bear-review-core.js`) stages
  ANY attacker found in the battle: `window.__arkReviewAs` picks it by id, and the defender
  can be a bear, moose or shark. It refuses to start unless the Bear is loaded
  (`loaded.bear` in `startBearReview`).
- Battles started from the page with the public `window.NoahsCombat.start({mode:'DUEL',picks})`
  (no src edits): `['shark','bear']` (review as shark, then as bear) and `['moose','shark']`.
  For Moose vs Shark a Bear duel was opened first so the Bear rig was loaded, then the
  Moose/Shark duel; the review then ran with `__arkReviewAs='moose'`.
- `__arkReviewMoves = move+move`; only review step 0 (a non-final film: survives, no KO)
  was captured. Headless Chrome + SwiftShader (`/home/claude/rig/harness.mjs`) with a
  virtual rAF clock; the renderer is gated so only chosen film times render.
- Still times: one per shot segment (in / mid / out) from `NoahsCinematicCore.shot()`, plus
  contact+20 ms, each combo blow's hit+25 ms, launch+120 ms and land+150 ms. Contact numbers
  from `getContactSolve()` (the solve) and `measureContact()` (live tip→spot, m).
- Stills + per-film contact sheets: `/home/claude/rig/out/shark/` (not in the repo):
  `shark-v-bear-{G,T,P,S}-NN-<ms>-<shot>.png` (~35 per film), `bear-v-shark-*` and
  `moose-v-shark-*` (~18 per film), extra hit frames `shark-v-bear-*-xN-<ms>-extra.png`,
  sheets `sheet-<who>-v-<victim>-<move>-N.png`, logs `log-*.json`.
- Not rendered: KO/victory steps, Gold Change arts and Miracle films with a shark,
  Resurrection, the shark vs the Moose as ATTACKER (Moose victim), reduced motion. The DOM
  power-clash plates don't appear in the review, so the clash wide was only checked for staging.

## Shark attacking the Bear

### G RAMMING BITE (launcher combo → far crash) — film 19.8 s

| What | Film ms / shot | Still | Sev | Likely cause | Fix |
|---|---|---|---|---|---|
| Second blow (smash) lands in the air: at the hit the jaws are 1.65 m from the bear along the approach; the spark sits on the falling bear by the ground while the shark hangs mid-frame | 14455 comboSmash (hit) | `shark-v-bear-G-x1-14455-extra.png`, `-G-28-14320-comboSmash-mid.png` | high | `ctComboBlow` (arena3d-runtime) plans no step-in for the shark: `ctProbeTip` only probes bear/moose clips, so `plan.dx=0`; the smash is marked `aerial` too | give `ctProbeTip` a shark branch (scrub `SHARK_CONTACT` on its own clip) or place the shark from the victim's live position in the smash |
| Contact frame: shark's body mostly out of the top of frame, its jaws just over the bear's nape; solve was clamped (gap 1.74 → 0.79 m) | 9660 contact | `-G-17-9660-contactHit.png` | med | `place` hits `LIMITS` (offset 1.008 clamped); the contact two-shot doesn't frame a hovering attacker | raise the camera target by the shark's hover in the contact shot; allow a larger fwd limit for the shark G |
| Far crash: in the first launch frame the bear is a sliver in the top-left corner over a rock that fills the frame; it is never seen hitting the rocks | 14890 crash | `-G-29-14890-launch+120.png` | med | `crash` shot is a long lens on the outcrop (`CRASH_AT`), victim enters from outside the frame | hold the flying victim in frame for ~150 ms before the impact, or widen the crash shot |
| Gather shot opens on a pink/violet haze band over the sky before the fire void | 12630 comboGather-in | `-G-24-12630-comboGather-in.png` | low | fire-void fade-in drawn over the blue sky | start the void opaque or fade through orange |
| Knock-up is a head-butt, not the Tail Lash the combo names (`combo.up:'T'`; ctLog tail gap 3.57 m) — reads fine as a bump, but the tail never touches | 10420 comboUp | `-G-20-10420-comboUp-mid.png` | low | the shark's T clip scrubbed as the knock-up; contact measured on the tail | either retitle the beat or aim the tail at the victim |

Reads well: title (rank + RAMMING BITE over the gold-rimmed shark), the head-on rise/rear
with jaws open and speed lines, the victim shot of the braced bear, the sky beat (rigid
bear turning slowly against the sun), the watch over the shark's back with the smoke column.

### T TAIL LASH (back flip → rush combo → pose ending) — film 15.5 s

| What | Film ms / shot | Still | Sev | Likely cause | Fix |
|---|---|---|---|---|---|
| The flip itself is mostly off screen: the rising, belly-up shark is cropped at the top; at contact only the tail fin is in frame, hanging ~0.45 m above the bear's back (live tail→flank gap 0.85–0.91 m, along 0.44–0.50); the spark floats in the air over the back | 8940–9520 lunge/victim/contact | `shark-v-bear-T-x1-8940-extra.png`, `-T-x2-8990-extra.png`, `-T-x4-9505-extra.png`, `-T-16-9520-contactHit.png` | high | Tail Lash bypasses contact targets (`tailLash` in applyBlocking: pivot = victim x + .5·sd, no ctApplyContact, `getContactSolve()` has no main solve); spark = victim RigSpine2 + .35·sd; the hover lifts the tail too | solve height for the flip (drop the swim hover through the flip or aim the tail tip at the back surface); frame the flip with the whole body in a wider shot |
| Rush blows whiff: shark held at the old front mark (x −0.33) while the bear has drifted to x 2.97 / 3.29; jaws gap 1.61 m (hit2) and 1.39 m (final), `step 0` | 10705 hit2, 11885 final | `-T-20-10440-comboHit2-in.png`, `-T-21-10705-hit-hit2.png`, `-T-24-11540-comboFinal-in.png`, `-T-25-11885-hit-final.png` | high | `sequence.contactX = frontX` after a Tail Lash; `ctComboBlow` gets no tip for the shark (`ctProbeTip`) so no step-in; the victim's drift in `comboView` is not followed | place the shark from the victim's current x (minus its reach) for each rush blow |
| Look beat is almost all sky, bear cropped in the bottom-right corner | 11190–11480 comboLook | `-T-22-11190-comboLook-in.png` | med | 'look' camera aimed from the victim's mark; the bear has drifted ~1.3 m | aim from the victim's live position |
| Claw-slash streaks drawn on a tail hit | 9520–9715 contact | `-T-16`, `-T-17` | low | Technique's slash is per move type, not per animal | swap for a swipe-trail/water arc for the shark |
| hit2 and final are washed white for the whole hit (flash + dust), the shark barely readable | 10705, 11885 | `-T-21`, `-T-25` | low | engulf dust + flash on the same frames | shorten the white on rush blows |

Reads well: the pose ending (shark close to the lens, jaws open, 1200 over it), the burst
wide with the bear thrown far off, the return wide.

### P BREACH STRIKE (single + barrage → far crash) — film 17.6 s

| What | Film ms / shot | Still | Sev | Likely cause | Fix |
|---|---|---|---|---|---|
| Barrage band: the steel sharks sit on the frame edges (one cropped at the left, then a school bottom-left and one cropped top-right); the band reads mostly empty; damage chip "380" pops over the band with no victim in shot | 10590–11750 barrage | `-P-20-10590-barrage-in.png`, `-P-21-11180-barrage-mid.png`, `-P-22-11750-barrage-out.png` | med | `art-stage` volley paths / `.ark-barrage` timing; tally chip window overlaps the barrage | keep the school crossing the frame centre; hold chips until the launch |
| Launch opens violet: sky mean RGB (152,89,149) at launch+120 ms, (211,20,59) at mid | 11950 launch | `-P-23-11950-launch+120.png` | med | red wash ramps in over 250 ms (Iteration 5) from deep blue → passes magenta (same on S and on the Bear/Moose → Shark launches); the full wash is reached by mid-flight, so it is the RAMP, not the wash strength | ramp in ≤ 80 ms or lerp through orange/luminance |
| Crash: bear barely visible entering the rock shot | 12690 crash-in | `-P-25-12690-crash-in.png` | med | as G | as G |
| Tally chips stack on one spot during the flight (four 380s overlapping) | 12230 launch-mid | `-P-24-12230-launch-mid.png` | low | chips anchored to the victim, ≤ 95 ms apart | spread offsets per chip |
| Contact solve clamped (1.15 → 0.81 m) but visually the jaws meet the bear's back | 10220–10365 | `-P-19-10365-contact-mid.png` | — | — | — |

Reads well: the head-on gape + fire void, the top-down POV on the bear, the dive onto its back.

### S DEEP-SEA FRENZY (passes → boom) — film 21.9 s

| What | Film ms / shot | Still | Sev | Likely cause | Fix |
|---|---|---|---|---|---|
| Carry: the shark's body passes straight THROUGH the belly-up bear (nose out one side, tail out the other) for the whole 1.5 s beat | 14720–16200 comboCarry | `shark-v-bear-S-29-15450-comboCarry-mid.png`, `-S-x2-14720-extra.png`, `-S-28`, `-S-30` | high | `comboView` passes:carry: attacker `aY = 6.5e × SOLO_SCALE` + the 0.9 m swim hover vs victim `1.6 + 6.5e` with the belly-up body hanging BELOW its pivot; tuned for Bear/Moose attackers | for a swimmer subtract the hover and add ~1.2 m clearance (victim y = attacker back + body half-height) |
| Slam 2 lands in the air: jaws 1.12 m (along) from the falling bear at the hit; ctLog slam2 gap 1.96 m | 14345 slam2 | `-S-x1-14345-extra.png`, `-S-27-14250-comboSlam2-mid.png` | high | attacker held at contactX (−0.86) while the tossed bear is at x 2.77; no step for the shark | place the shark under/at the victim's live position for slam2 |
| Slam 1 is a ground-level side bite, not a dive onto the victim; the bear is lifted upright and washed pale by flash + dust | 12575–12700 slam1 | `-S-22-12575-hit-slam1.png`, `-S-23-12700-comboSlam1-mid.png` | med | passes slam1 places the attacker at aY 0 at contactX | bring the shark down from above (aY ramp) through the hit |
| Boom ending: the bear is never seen — it flies to z −15.6 behind the frame; the shot is an empty field, then an orange blob far off | 17060–17670 boom | `-S-33-17060-boom-in.png`, `-S-34-17670-land+150.png` | med | 'boom' crash kind throws the victim deep (z) out of the shot | keep the victim in the boom shot until impact |
| Stand: shark faces the lens with its teeth in a flat "grin" | 19780–21340 stand | `-S-37-20570-stand-mid.png` | low | jaw closed on the idle while facing the lens | small gape/thrash in the stand |

Reads well: the rise into the sky with speed lines, the top-down dive on the bear, the brace
(bear alone), the toss/sky beats.

## Bear attacking the Shark

| What | Film | Still | Sev | Likely cause | Fix |
|---|---|---|---|---|---|
| Victim shot + contact on a SHARK victim are framed far too low: the shark fills the top half with its head out of frame, the Bear's paw/shoulder a blurred piece in the top-left corner, the spark on the frame edge (contact solve itself is fine: G 0.69 → 0.19 m) | G 9785/10047, T 9315/9577 | `bear-v-shark-G-07-9785-victim-mid.png`, `bear-v-shark-G-08-10047-contactHit.png`, `bear-v-shark-T-07-9577-contactHit.png` | high | victim-shot camera aims at head height `{moose:1.45, shark:.85}[defenderId]` × H (combat-cinematics-core ~l.1397/1498/1537/1605); the shark's head is at ~0.9 m hover + body, so ~1.7 m | aim the shark victim shot at hover + .85 (or the live head bone) |
| Thrown shark lying in the quake crater with its tail/caudal fin sticking up ~60°, belly to the lens — not on its flank on the dirt | T 18670 watch | `bear-v-shark-T-17-18670-watch-in.png`, `-T-16-17860-quake-mid.png` | med | KO roll in the swim group + the quake 'down' pose; tail not grounded | lay the shark flat (`KO_ROLL` about its length, `lieHeight`) in the quake crater too |
| Shark victim drops out of its hover to the dirt (pivot y −0.9) in stagger/knock-up beats: fins in the grass | S 10875 | `bear-v-shark-S-10-10875-comboStagger-mid.png` | low | hover removed while the victim pose is 'stagger'/'hit' | keep the hover until it's thrown |
| Combo blows: G knock-up 0.58 m, smash 0.78 m; S rush hit2 0.67, final 1.20 m (step capped at .45) | — | `bear-v-shark-S-14-13250-comboFinal-mid.png` | low | `LIMITS.combo` .45 | — |
| Launch opens violet (see P above) | P 11210 | `bear-v-shark-P-11-11210-launch+120.png` | med | red ramp | as above |

Reads well: the thrown shark is rigid and turns slowly (sky beats, red-sky flight),
small against the sun — the "straight and stiff" reference; the quake eruption; the Bear's
watch over the shoulder; P contact (0.25 → 0.18 m) and the POV on the shark.

## Moose attacking the Shark

| What | Film | Still | Sev | Likely cause | Fix |
|---|---|---|---|---|---|
| Same low victim/contact framing: shark cropped at the top, antlers in the corner | G 9200/9650, T 9235/9500 | `moose-v-shark-G-06-9200-victim-in.png`, `moose-v-shark-G-07-9650-contactHit.png`, `moose-v-shark-T-08-9500-contactHit.png` | high | victim head height for a shark (as above) | as above |
| Carry: the shark rides UPRIGHT on the Moose's back and the right antler passes through its body | S 15390 | `moose-v-shark-S-13-15390-comboCarry-in.png` | med | carry assumes a belly-up flip, which a swimmer doesn't get (roll lives in the swim group); antler clearance | flip the swimmer in the swim group; add rack clearance |
| Rush final whiffs: hooves 3.1 m from the shark (ctLog), shark sunk to the ground | T 11520 | `moose-v-shark-T-12-11520-comboFinal-in.png` | med | no step for P blow (`step 0`) + victim drift | follow the victim's live x |
| Look beat: empty sky, a fin in the corner | T 11170 | `moose-v-shark-T-11-11170-comboLook-in.png` | med | look camera vs hovering victim | aim at the live victim |
| Contact solves: G 0.83 → 0.72 (clamped), T 0.39 → 0.07, P 2.18 → 1.15 (hooves meet the SNOUT, which reads fine), S 2.10 → 1.48 (guarded); slams 1.74/1.69 m | — | `moose-v-shark-P-10-10890-contactHit.png` | low | targets aim at back/chest of a hovering body | — |

Reads well: the Moose's titles/showcase, the dive from above, the passes slam1 dust burst,
the rigid shark in the red-sky flight.

## Across all Shark films

- The review toolbar always says "BEAR · GUTS · FERAL CHARGE" etc. whoever attacks
  (`LABELS` in bear-review-core) — dev tool only, low.
- clashIntro (attacker alone) crops the shark's dorsal/head at the top edge — low.

## Top issues by severity

1. Shark victim shot/contact framed too low (Bear and Moose attackers): `bear-v-shark-G-08-10047-contactHit.png`.
2. S carry: shark through the bear's body: `shark-v-bear-S-29-15450-comboCarry-mid.png`.
3. T Tail Lash: flip off screen, tail ~0.45 m above the back at contact, floating spark: `shark-v-bear-T-x4-9505-extra.png`.
4. Shark combo blows whiff (G smash 1.65 m, T rush 1.4–1.6 m, S slam2 1.1 m): `shark-v-bear-G-x1-14455-extra.png`, `shark-v-bear-T-25-11885-hit-final.png`, `shark-v-bear-S-x1-14345-extra.png` — `ctProbeTip` has no shark branch.
5. Launch opens violet; far-crash/boom victim never seen hitting: `shark-v-bear-P-23-11950-launch+120.png`, `shark-v-bear-S-33-17060-boom-in.png`.
