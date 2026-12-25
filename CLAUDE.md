# Noah's Arkade — working notes for Claude

Browser arcade animal-combat game inspired by the *feel* of Animal Kaiser
(giant animals, reel/slot drama, cinematic strikes, collectible cards).
All art, audio, code and rules here are original. Use the arcade only as a
mechanical/cinematic reference; never copy its sprites, models, audio, logos
or text.

## Stack (do not change without asking)
- Plain browser HTML/CSS/JavaScript. No framework, no build step.
- Modules use the repo's UMD pattern: `(function(root,factory){…})` exporting
  to `module.exports` (Node tests) and a `window.*` global (browser).
- 3D: Three.js 0.180 + FBXLoader from the jsDelivr CDN via the import map in
  `index.html`. Bear/Moose FBX rigs and textures: the owner allows use for
  anything, including redistribution (confirmed by the user 2026-11-23), so
  they may be committed and published. The game is non-commercial for now.
- Tests: Node's built-in runner — `node --test tests/*.test.mjs`.
  Browser smoke: `tests/browser.smoke.mjs` (Playwright/Chromium).
- Local dev: `python3 -m http.server 4173`.
- Desktop browser only for now; online play later.

## Hard constraints
- The approved main-menu painting (`assets/approved-menu-png/`) must stay
  pixel-identical (SHA-256 90fffe36…f9fc4, verified by `scripts/build-approved-art.mjs`).
- Do not touch `main` or merge PRs without explicit permission. GitHub Pages
  publishes from `main`.
- Keep keyboard support, mute/volume, reduced-motion, saved card ownership.
- Real-rig visual changes must be checked against rendered frames from the
  user's private models; passing tests is necessary, not sufficient.
- Look target: PS2 / 2000s, warm retro arcade. No generic "AI" look,
  no clutter added to hide weak animation.

## Ruleset decision (user, 2026-11-25): KEEP G/T/P + 10–50/✦
The live game's Guts/Technique/Power reel + power reel (`src/combat-engine.js`)
is THE ruleset. New rules layer on top of it, not on rules v2.
Comeback layers in `combat-engine.js` `resolve()` (tests: `tests/comeback.test.mjs`):
- **Focus Guard**: the first HEAVY hit (Power, ✦, or raw ≥ 60) an animal
  takes at or below half health is cut by 35%. Once per bout per animal.
- **Resurrection**: once per bout per animal, a hit that would KO leaves it
  on 25% health instead (`hpBefore` on the event; the HUD uses it).
- **Hits**: a strike's damage shown as Guts 1 / Technique 2 / Power & ✦ 3
  blows (`hits`, shares sum exactly; display only).
- **Gold Change**: every ✦ hit; the attacker turns gold (tint + gold rim via
  `uAuraColor`) with a GOLD CHANGE! cut-in over the title.
  **Super Miracle**: a ✦ hit that wins the bout; the launch sky is cosmic
  (`setStage(level,'cosmic')`) instead of red.
- Cut-ins (`.ark-callin-*`, film-time driven): FOCUS!! comic panel just before
  the blow, FOCUS GUARD! −N at the landing, RESURRECTION! as it gets up.

## Combat rules v2 — Charge / Shield / Attack + Slots (NOT used)
Status: built and tested in `src/engine/turn-resolver.js` but the user chose
to keep G/T/P (above). Kept for reference; do not wire it in without asking.

Each turn both players secretly pick one action; both resolve simultaneously.

| Action | Cost | Effect |
|---|---|---|
| CHARGE | 0 | +1 Point. Safe vs Charge/Shield. Hit by any Attack: takes full damage and gains 0 Points. |
| SHIELD | 0 | Fully blocks Tier 1 and Tier 2 Attacks (attacker's Points are still spent). Gains 0 Points. |
| ATTACK T1 | 1 | Light, 20 damage |
| ATTACK T2 | 2 | Medium, 45 damage |
| ATTACK T3 | 3 | Heavy Signature, 80 damage |

- Attack beats Charge. In Attack vs Attack the higher Tier wins and lands;
  the losing attack does nothing (its Points are still spent).
- **Shield Fatigue:** max 2 consecutive Shields. After two in a row, Shield is
  disabled until the player Charges or Attacks.
- **Tier 3 Shield Breaker:** T3 vs Shield deals 50% chip damage (40) and
  Shatters the Shield: the defender cannot Shield on their next turn.
- **Slot Clash:** Attack vs Attack with the same Tier → 50/50 slot wheel;
  the winner's attack lands.
- **Miracle Attempt:** optional on an Attack when spending 3 Points or when
  the attacker is in Desperation (HP ≤ 40% of max). Slow slot wheel, 1-in-3
  success. Success = 100 damage, ignores Shields (no chip/shatter rules apply,
  it simply lands) and wins any clash against a non-Miracle attack. Two
  successful Miracles → 50/50 slot clash. A failed Miracle **fizzles**: its
  Points are spent and nothing lands (event `ANIM_MIRACLE_FIZZLE`), so the
  opponent's Charge/attack proceeds as if the Miracle player did nothing.

### Decisions made where the brief was silent (change here + tests if wrong)
- Max HP 180 (same as the current prototype); Desperation = HP ≤ 72.
- Point cap 5 (`maxPoints`); Charging at the cap still "charges" but stays at 5.
- A successful Miracle also beats a *higher*-tier normal attack.
- Shield Fatigue counts consecutive Shield turns, including a Shield that was
  Shattered. A Shatter lock is a separate one-turn lock.
- Only one attack can land per turn, so a double KO is impossible.
- All randomness comes from an injected `rng()`; the resolver never calls
  `Math.random` itself unless no rng is supplied.

## Architecture (separation of concerns)
- `src/engine/turn-resolver.js` — pure state machine, no DOM/3D/audio.
  `resolveTurn(p1, p2, move1, move2, {rng})` → `{p1, p2, events, winner}`.
  Event queue (ordered, consumed by UI/3D/audio): `SLOT_MIRACLE`,
  `SLOT_CLASH`, `ANIM_CHARGE`, `ANIM_SHIELD_BLOCK`, `ANIM_SHIELD_SHATTER`,
  `ANIM_ATTACK_HIT`, `ANIM_MIRACLE_HIT`.
- `src/engine/ai-opponent.js` — pure CPU: predicts the human's move from
  visible state (Points, fatigue, locks, HP), simulates every pairing with the
  real resolver (wheel outcomes enumerated at true odds) and picks by expected
  value; difficulty easy/normal/hard = softmax temperature. Tests in
  `tests/ai-opponent.test.mjs`.
- Scene: keep the existing `arena3d-*` Three.js runtime and the PS2 forest.
  Standard clip names for any new animal: `Idle, Charge, Shield, Attack_1,
  Attack_2, Attack_3, Hit, Victory, Defeat` (GLB or FBX), mapped in
  `arena3d-core.js`. Bear/Moose keep their mapped FBX clips.
- UI: HUD (HP, Point pips, move buttons respecting fatigue/locks/Miracle
  eligibility) and a slot-wheel overlay that plays `SLOT_*` events in order.

## Arcade turn flow + HUD (2026-11-25)
- `src/engine/match-state-machine.js` (`NoahsMatchFlow`, pure, tested in
  `tests/match-flow.test.mjs`): both reels spin at once, each player locks
  with their own button (P1: Left Shift / Space / F (+G/Y); P2: Right Shift /
  Enter / J), a LOCKED shutter masks a pick until both lock, 5 s flame timer
  auto-locks. Commits go to the existing `combat-engine.js` in P1→P2 order. Space/Shift never skip a playing film.
- `src/arcade-hud.css` (loaded last): lime health bars that drain when the
  HUD returns, metal octagon reels with G/T/P/✦ emblems, flame countdown,
  glossy cabinet button, "SET YOUR ATTACK!" / "ATTACK!" banners.
- Dev tools (film review, 3D setup, Forestfall, BACK TO ARENA) sit in a DEV
  drawer, closed on load and after each use (in-memory, not persisted).
- Ruleset settled: G/T/P + 10–50/✦ (see "Ruleset decision").

- **Power clash beat (2026-11-25, from the 2:41 PM real-match recording).**
  `.fight-clash` (combat-ui.js markup, arcade-hud.css): two octagon plates
  slide in from the edges, hold, the winner swells to 1.8× and slams onto
  the loser, whose plate breaks into 8 `.fight-shard`s. 1.1 s, covered by
  `SOLO_MS.titleIn` 1100 so it plays before the film title. fight-deck.css
  still paints the winner *span* yellow; arcade-hud.css resets it - keep the
  colour on the `i`. Every keyframe that touches opacity must state it at
  each stop, or the winner fades across the whole animation.
- The 2D `.battlefield-damage` number is hidden: it spoiled the film's own
  damage pop. Tail after a film is short: `SOLO_MS.ret` 300, total
  `finish+150`, `RESULT_HOLD_MS` 350.
- Moose optional `walk: Loco_Walk.FBX` so its victory approach walks.

- **Iteration 4 (2026-11-25, 3:14 PM recording + forwarded review).**
  - *Deferred HP drain.* combat-ui `hud()` renders the struck side's pre-hit
    number (`.hp-before`) and `--from` width; the section carries
    `data-hp-hold="1"` until combat-cinematics `draw()` reaches
    `timing.landAt`, then removes it (restarting `ark-hp-drain`) and records
    `window.__arkHpReleased=event.key` so re-renders don't hold again.
  - *Filmed-hit chrome.* `data-hit-film` (RESULT/FINISHED HIT) hides THE
    STRIKE LANDS/NEXT/instructions, the expedition pill and heading; from
    the title (`data-film-past`) the bottom slot deck stays hidden until the
    next turn. `.combat-message` is visually hidden but kept for screen readers.
  - *Tie clash.* Values are wrapped in `<i>` octagons (raw text in the span
    was the "pixel debris" over the Bear's head); slide in, butt heads, bounce apart.
  - *DEV drawer.* In-memory only (not localStorage), closes itself after a
    tool is used; BACK TO ARENA moved inside it (Esc still works).
  - *Ground dot.* The title roar's mouth light was never positioned (sat at
    the world origin on the dirt); it now follows the jaw.
  - *Contact two-shot.* `shot()` CONTACT → `'contact'`; `soloView.contact`;
    victim visible from contactAt; runtime places the attacker against the
    victim (`bodyHalf`) and `applyContact` frames both from live bounds, 15°
    Dutch tilt, 40 ms flash, hit-stop freezes the rigs. Fire void ends at
    contact so the blow lands in the forest.
  - *Launch/landing.* Technique lifts off from the ground; Power still enters
    high and upside-down (reference) but capped at 2.05 so it is in frame on
    frame one. `redSky` is graded: holds through the flight, fades over
    `SOLO_MS.redFade` 400 ms on the landing (`setStage(level)` cross-fades a
    second red sky dome + material/fog lerp). Get-up 700 ms. Title white-out
    110 ms. Lunge stops 2.7 units from the face (no cropped cheek).
  - *Moose.* Title: antler toss + forehoof rake (`roarClock`). Special leap:
    forelegs fold (new `leftFrontKnee/rightFrontKnee` fields → RigL/RFLeg2).
    Strike shots pulled back ×1.16 for the antlers. Victory: bugle on the
    howl beat, then plants and rears about its hind feet (`victoryRear`,
    applied in applyBlocking; the Power pose's own pitch is a roll on this
    rig) with a second bellow; `mooseBellow` audio cue (same synth, lower).
  - *Spin cameras.* During POWER (ATTACK!) `spinCamera()` holds wide 0.7 s
    then cuts 1.5 s close-ups of each animal, which growls (`roarLevel`).
  - *Reel drums.* `.is-rolling` restarts per step (symbol drops in with a
    smear); lock springs past centre under a starburst.

- **Iteration 5 (2026-11-25, 8:53 PM recording + forwarded review).**
  - *Contact shot reads now.* `SOLO_MS.launchDelay` 330 (two-shot ≥ 300 ms).
    Attacker placed from LIVE BONE extents (`extent`/`leadPoint`, plus
    snout/antler margins `REACH`/`REACH_D`) so heads/antlers don't sink in;
    the victim snaps into a flinch (`soloView.flinch`: pivot nose-up about its
    hind feet + shove back; `flinchLevel` → head back, forelegs up). Spark
    star + additive shockwave ring at `sequence.contactPoint`
    (`soloView.impact/ring`), Technique's slash on the contact frame too.
    `applyContact` frames from bone positions (bind-pose mesh boxes were wrong)
    and keeps the shake.
  - *Moose glint* sits above its head on the antlers (was between the hooves).
  - *Embers removed* (read as white teardrops over the backs); rim only.
    `window.__arkEmbers` re-enables them for experiments.
  - *Warm-up.* `prewarm()` builds glint/impact/ring/shadow/fire-void/red+cosmic
    sky up front and `renderer.compile`s with everything visible: first-use
    shader compiles held the title white flash on screen 300+ ms.
  - *Multi-hit pops* (`.ark-hitpops`, 3 slots): each blow's number pops AT its
    blow on the victim (contact freeze / mid-flight / ground slam), offset,
    float 32 px. The old centre pop is hidden in films.
  - *Resurrection flow.* `timing.reviveAt` = landAt + downHold + `reviveHold`
    600; the landing beat grows by 600. HUD: hold → `data-hp-ko` (drain to 0
    over 500 ms, shows 0) → release at reviveAt (refill 0 → final via
    `--from:0`; `--held` is the pre-hit width). FOCUS GUARD! clears first.
  - *Super Miracle* (`superMiracle`): `fireKind:'cosmic'` (procedural violet
    vortex backdrop), a falling golden-cyan star (`.ark-falling-star`,
    `soloView.star`), cyan X-slash on the blow (`.ark-xslash`), 1.8× shake ×3
    vertical slam. Title = 2 lines: gold eyebrow (SUPER MIRACLE!/GOLD CHANGE!)
    replaces the rank line; no separate banner. Gold coat now has gold
    specular + shininess (Phong) and a faint gold emissive.
  - *FOCUS!!* is a comic strip sliding in from the DEFENDER's edge with a
    live face portrait (`snapPortrait` at warm-up → `getPortrait(id)`).
  - *Reels:* drum step settles in 45 ms (the 85 ms step left symbols mostly
    off-centre = "blank grey"). Tie plates clear in 0.75 s.
  - *Red light* ramps in over 250 ms at the launch (and out over 400 ms).
  - *Sky seam:* the cloud wrap reused the original gradient centre (drew
    nothing), cutting clouds at u=0/1; each wrapped copy gets its own gradient.
  - *Post-match:* REMATCH + MODE SELECT · 1P / 2P (→ MODE_MENU, where 2 PLAYERS lives).

- **Iteration 6 (2026-11-26, 9:59/10:01 PM recordings + forwarded review).**
  - *One clock.* `applyCamera` uses `sequence.elapsed` when the overlay is on
    the same event; the overlay clock ran a frame behind, so every cut showed
    one frame of the old shot with the new pose (Moose "sliding off screen"
    after the get-up, belly frame before the lying pose).
  - Knockout pose at landing is instant (`native('knockout',0)`).
  - *Launch arcs.* Guts = ballistic hop `y=4·0.7·u(1−u)`, 440 ms, steady drift,
    small skid bounce. Technique = one-way quarter roll onto its flank + 2.4 rad
    flat yaw spin. Power = upside-down → side, one way (+ yaw). No roll passes
    back through upright (test). Title white-out 60 ms.
  - *Launch light.* Ordinary launches use a half-strength red wash (runtime
    scales `redSky` ×0.5). Super Miracle stays cosmic from the blow through
    the flight (core `redSky`=1 from contactAt), 18° contact tilt.
  - Hit pops 2+ carry "N HITS!" so equal numbers read as separate blows.
  - Our-roar jaw cap 0.34 rad (was 0.5; the gold coat made the mouth a dark box).
  - Victory: user chose winner-faces-camera (see Victory grammar).

## Great White Shark (third fighter, 2026-11-27, user-approved plan)
- Model: `assets/models/shark/great_white_shark.glb`, CC BY 4.0 by Mateus
  Schwaab (credited in THIRD_PARTY_ASSETS.md, OPTIONS credits line, animal
  select note). Bundled: `NoahsArena3DLoader.loadBundled('shark')` (GLTFLoader),
  auto-loaded once a 3D arena exists or when every fighter is bundled.
  Materials swapped to Phong (gold-change path, no black PBR metal).
- Roster: moves G RAMMING BITE / T TAIL LASH / P BREACH STRIKE / S DEEP-SEA
  FRENZY; starter card `animal:shark` for both players; solo rival = Bear.
  Engine validates picks against `NoahsRoster.ids` (rules unchanged).
- Motion: `src/shark-action-core.js` (pure, tests in `tests/shark.test.mjs`)
  keyframes each move and SCRUBS the model's own clip (Bite1/Bite2/SwimFast)
  so the jaws snap on the authored contact. Lengths/contacts are mirrored in
  `combat-cinematics-core` (`AUTHORED_LENGTH`, `SHARK_CONTACT`) and
  `arena3d-core` (`AUTHORED`); a test keeps all three in step.
- Runtime: a `swim` group between orientation and the model carries the
  0.9 m hover + bob and pitch/roll about the BODY CENTRE. Bone aliases map
  RigHead/RigNeck/RigChest/RigJaw/RigPelvis to the Rigify ORG/DEF bones; the
  body S-bend rotates DEF and ORG spine chains alike (fins follow ORG).
  Knockout = an empty 1 s clip whose clock drives a belly-up roll + sink (the
  get-up plays it backwards like the others). Fit length 3.7 m. Launches
  tumble about `spinCentre`. Contact extents use DEF bones only. Tail Lash's
  lunge dollies at the tail (`strikeBone`). Victory: faces the lens, bob,
  gape + head thrash on the howl beat; `sharkThrash` audio (no voice).
- A cloned glTF skin measures its box from stale bone matrices and caches
  it: `makeActor` refreshes bundled models before fitting (it was scaled to
  a speck).
- Nov 27 review fixes (from the user's two shark match recordings):
  - Launch roll: Euler order 'YXZ' (yaw outermost) so the roll stays about
    the body length while it yaws. With the default order the Technique/Power
    yaw carried the roll axis across the body: Bear launches ended sitting on
    the rump or on its neck. Swimmers roll in the swim group instead.
  - Shark KO on its flank (`KO_ROLL` 1.75 rad) at `lieHeight` on the dirt;
    belly-up, its dorsal fin propped it above the ground. Faint tail twitch.
  - Idle: a travelling S-wave through the body on top of the Swim clip.
  - Victory: jaws snap through the roar, tail sweeps, pectoral fins swept
    back (no stiff airplane). Still faces the lens (user decision).
  - Roar starts 360 ms into every victory (was 700; inhale→cue 720).
  - Cosmic void hides the forest from its first frame (ground strip showed).
  - Hit pops: each is gone before the next one pops (they overlapped).
  - Shark FOCUS!! portrait framed on its face.

## Card effects v2 (2026-11-28; user chose "card effects + binder")
Data in `cards-core.js` (`effects`, `rules`, Miracle `fits`, Animal `stats`,
`CPU_DECKS`, `modifiersFor`, `cpuModifiers`); hooks in `combat-engine.js`
(`cleanEffects`: stat, guard, tieWin, reel, revive, regen, pierce,
desperate; `battle.reel(player, phase)` = that player's strip). The match flow
takes per-player strips (`stripOf`). Full table: docs/phase4-cards.md.
Event fields: statBonus, cardGuard, tieBreak, pierced, reviveCard; state.regen.
Film call-out `.ark-callin-card` (owner's side). Tests: tests/card-effects.test.mjs.

## Cards v3: types, MATCH, special skill + ULTIMATE, the MIRACLE face (2026-12-15)
User: "do 1 and 2" (smarter cards; the special on the attack reel). From the
official Recommended Decks page and the operation manual (5-2-1: the Miracle
card "is registered in 'Super' in the set slot machine"):
- Every Animal card has a TYPE (`animalType`: Bear HEAVY, Moose MULTI, Shark
  SPEED), a SPECIAL skill = one of its G/T/P in a yellow frame (`special`:
  Bear P, Moose G, Shark T) and an ULTIMATE (`ultimate` = its S film's name).
- ULTIMATE: attacking with the special skill while the Strong card's technique
  is that same skill → ×`ULTIMATE_MULT` 1.2, the S (signature) film plays
  (Raging Rear / Leaping Antler Drive / Deep-Sea Frenzy), title "LV.n ULTIMATE",
  ULTIMATE call-out. Strong `technique:'ALL'` (EVEN KEEL) boosts all three but
  is no special skill's card; `aura` effect (STARLIT MANE, MIRACLE AURA) adds
  to Miracle attacks.
- MIRACLE face: a fighter with a Miracle card has one `M` on its attack reel
  (`combat-engine` `MIRACLE`, spliced mid-strip; marks 'miracle' / 'special').
  M + won power reel = the Miracle attack: base `MIRACLE_BASE` 44 + the card's
  bonus (+ aura) at level 5, ×`MATCH_MULT` 1.3 on a MATCH; the phenomenon film
  plays EVERY time (`miracleFresh` = miracle). ✦ on the power reel is now only
  the top mark: a Gold Change on any attack (a ✦ with G/T/P = the Gold art).
- Miracle cards: `matchType` (replaces `fits`); `fits(card,id)` = type match →
  MATCH: ×1.3 and the card's special effect works; no match: damage only.
- Event fields: `miracle`, `match`, `ultimate`, `ultimateName` (copied in
  `arena3d-core.battleEvent`; `motionKey` takes M → S). UI: blue M orb on the
  reels, yellow frame on the special's reel faces and HUD strength row, stakes
  line MIRACLE <card> / ULTIMATE <name>, binder: type tag, framed special bar,
  MATCH line, deck summary "ULTIMATE ON …". Tests: cards.test.mjs,
  card-effects.test.mjs, miracle-film.test.mjs.

## Rare finishes (2026-11-28; user's agreed next step after card effects)
DOODLE 16% / PORCELAIN 7% / CHROME 2.5% per won match, cosmetic only.
Save: `finishes`, `deck.finish`, `lastFinish` (cards-core). 3D coats built in
`arena3d-runtime.js` `applyFinish` (Phong + canvas equirect env for chrome
and porcelain, Toon + ink hull for doodle), applied in `syncScene` from
`NoahsCards.getFinish(slot,id)`; Solo CPU stays standard. Any traversal
that tints/collects coat materials must skip `ArkInk` (the outline hull)
and `MouthBag`. Full table: docs/phase4-cards.md.

## Reel strips, slot modifiers, passives, damage (2026-11-28, user chose all)
Forwarded spec, built on G/T/P (not rules v2); ✦ stays the Gold Change.
- 8-slot strips (`NUMBER_STRIP`, `TYPE_STRIPS` in combat-engine), 155 ms a
  symbol, 115 tiebreak, 95 jammed, per player (`flow.stepMs`,
  `NoahsMatchFlow.stepFor`). Stakes beat: the number flow starts at
  `elapsed=-STAKES_MS` (700); locks are refused while `inStakes`.
- Damage formula replaced (`BASE_ATTACK`, `LEVEL_MULT`, `slotPowerMult`,
  `tieMult`, `GOLD_MULT`/`SUPER_MULT`, `PASSIVES`); `event.mult` reports it.
- Effects `jam`, `double`, `zero`, `bigOnTie` (cards Static Fin, Twin Horn,
  Still Water, Summit Roar); state `jammed`, `allBig`, `doubleUsed`,
  `surgeUsed`; `battle.reelInfo(p, phase)` = strip + marks + flags.
- New event fields must also be copied in `arena3d-core.battleEvent`, or
  the film never sees them (card call-outs were silently missing).
- Pills hang from a zero-size `.fight-pill-anchor`: the P2 side box is
  `position:static` on purpose (its ::after draws the deck rail).
- Playtest fixes (2026-11-29, full solo match on the rigs + 3,000-run sim):
  the CPU aims for its highest NUMBER, never ✦ (an aimed ✦ cut a decent
  player's solo clear rate from 71% to 8%); the film title shows the real
  move level (`rankLine`, event `level`); a trait that a hit switches on
  lights only after the drain (`is-on-after` under `data-hp-hold`).
  Smoke tests wait for `.is-spinning-live` after the stakes beat, never a
  fixed delay (the game clock runs slower than wall time under load).
Full notes: docs/phase4-cards.md.

## REFERENCE RULE (user, 2026-11-30): only real arcade footage counts
`Downloads/BearandMooseinAnimalKaiser.mp4` is a Google-AI-generated video,
NOT the arcade; treat any `*_1080p.mp4` the same way. Real references: the
user's YouTube links (Brown Bear y36Y_Ue2Pr0, Asiatic Black Bear jCCX1kw2xrg,
Panda hbj9LptJRKo, Shark 5S3E5EYvZt4, Great White Shark RRJtkrGi_8I, Miracle
attacks SXLAdHMvdww) and `Downloads/TiedAKanimation.mp4` (a real arcade
recording, Bengal Tiger vs African Elephant, final round, 30 s — confirmed
by the user). Verify a feature against them before building it.
Removed as AI-only (2026-11-30): the animals charging into the middle and
shoving head to head during the number clash (`pushLevel`, run/push clips,
gap/gain), the green/blue concentric roar rings in the spin close-ups
(`roarRings`), and the tiebreak glow on both animals (`tieGlow`): in the
real tie both animals already glow from the first frame of the round
(elephant yellow, tiger a faint white) and nothing changes at the tie.

### Streak aura (user decision 2026-11-30)
The arcade's between-strikes glow is OURS for a hit streak: an animal that has
landed 2+ consecutive hits this bout (`ArkadeCombatEngine.hitStreak(history,p)`,
`STREAK_GLOW` 2; a tie neither adds nor breaks it; a hit by the other side
does) glows while no film is playing: a soft gold halo of three nested
additive back-face shells (`setHalo`, `haloHull`/`haloMaterial`, meshes named
`ArkGlow`, widths ×.35/.7/1.15 of 0.2 m) plus the gold Fresnel rim (`setAura`
4th arg `rim` = rim hue only, no gold coat). Brighter from 3 hits; off under
reduced motion. Any traversal that tints/collects coat materials must skip
`ArkGlow` as well as `ArkInk`/`MouthBag`. Dev: `__arkHaloW`, `__arkHaloK`.

### The real tie (TiedAKanimation 5–14.5 s)
Spin close-ups (tiger roaring, then the elephant) → wide side shot, both on
their marks → the two 50 plates fly in from the edges (7.0), meet in a gold
burst (7.7), bounce straight back out past the edges (8.1), no text → the
coin returns with "Tiebreaker Charge ×1" under it (9.5) and only the number
reels reroll (types stay) → 40 vs 20: the 40 smashes the 20 into shards →
the attack film. Ours: `.fight-clash.is-tie` (arcade-hud.css: fly in, gold
`::before` burst at `CLASH_MS.tieBump`, fly out), no TIEBREAKER banner,
coin + line hidden while `data-tie-lead`, coin line `TIEBREAKER CHARGE ×N`
(`data-tie` on the deck). Its attack film (15–30 s) also confirms: "Lv. 1"
+ move-name title with a white-out, a contact shot with both animals in
frame (23.5–24 s), and cumulative hit numbers (720, then 1440).

## Arcade fidelity pass 1 (2026-11-29; USER PRIORITY: look & feel of the
## animations and fights identical to the arcade first, numbers second)
- Number clash, as in the REAL footage (Brown Bear 18.8–22.1 s, Great White
  Shark 105.6–109 and 118.8–121.6 s): both animals stay on their marks in a
  wide side shot (`clash` / `tieclash` camera, y 2.3 z 12.4) while the two
  number plates fly in from the edges and smash together over them; on a
  tie they bump and bounce apart, then the reroll. `CLASH_MS`
  (hit 1500, tie 1300, plates 400, slam 1150, tieBump 760) and
  `powerClash(u,{tie})` → only the camera jolt (`impact`) as the plates
  meet. A hit film opens with it (`SOLO_MS.titleIn` = 1500); a tie plays it
  on its own (`applyTieClash`) and the reroll waits `TIE_LEAD_MS` 1300.
- Spin close-ups (real: each animal in close-up during the power spin; the
  Bear roars in its close-up, Brown Bear 15.4–18.5 s): aimed at the live
  head bone (Moose further back for its antlers); `spinRoar` opens the
  Bear's jaw to ~31° (cap .55; past ~40° the lip mesh tears), darker
  throat/gum materials. 'RigJaw' in addRot falls back to the rig's own jaw
  bone: the Moose's is `RigJaw1`. The Moose muzzle is weighted to its jaw
  with no mouth interior, so its jaw is capped at .12 (~7°). Dev hooks for
  stills: `window.__arkSpinHold={k,age}`, `__arkJawCap`, `__arkJawRoar`.
- A Miracle card's splash plays AFTER the clash (real: Great White Shark
  139–141.6 s; solo timing `miracleAt` = CLASH_MS.hit); the Gold Change coat
  waits for the title.

## Miracle films (2026-11-29; from the user's YouTube references)
References (watched in the built-in browser; downloads from it stopped
landing, so contact sheets are drawn in-page and screenshotted):
miracle compilation SXLAdHMvdww ("Aligned Planets" ≈ 4.5–24 s), Great
White Shark RRJtkrGi_8I ("Giant Meteor" 141.6–160 s), Brown Bear y36Y_Ue2Pr0.
- A ✦ hit carrying a Miracle card's bonus (`event.special && miracleName`)
  is a phenomenon film, not the animal's strike (`miracleFilm(event)`).
  Beats from the end of the power clash (`MIRACLE_FILM`, ms): burst 1000
  (attacker blazes, gold, roaring, radiant CSS glow) → title 1600 (full-screen
  MIRACLE! + card name over a spinning swirl, punches in, slides off) →
  pillar 1200 (3D column of light from the attacker, camera tilts up, the
  arena sky turns to the phenomenon's sky) → flash 1100 (star flares at the
  top, splits in five, white-out) → sky 3000 + strike 1500 (the phenomenon's
  own scene, `src/miracle-stage.js`, rendered instead of the arena) with the
  victim beat 1200 between them (alone, under that sky, looking up:
  `lookUpLevel`; the phenomenon looms in the arena sky) → launch: blast 1200
  (`MIRACLE_BLAST_MS`; explosion behind the flying victim, MIRACLE!! cut-in
  with the attacker's portrait) + aftermath 900 (the struck scene from far
  away, the flash swelling to white) → landing (last pop "MIRACLE DAMAGE!").
  No separate 850 ms card banner for these.
- One phenomenon per Miracle card, all procedural and our own:
  FALLING STAR = comet onto our world from space; STORM BELL = bronze bell
  out of thunderheads, rings + lightning; TIDAL WISH = mountain wave;
  DAWN CHORUS = the sun leaps over the rim of the world, beam down;
  ECLIPSE OATH = moon swallows the sun, corona breaks loose, violet beam;
  SUMMIT ROAR = the highest peak bellows (rings), avalanche.
  `NoahsMiracleStage.LOOK[type]` = pillar colour, arena tint/fog, blast colour.
- `setStage(level, kind)` now takes any sky kind: 'red', 'cosmic' or a
  phenomenon type (`stageSkyTex`, `stageTint`); `soloView().skyKind` names it.
- Preview harness for the six scenes: `_mirtest.html` (not committed) +
  `/home/claude/rig/mirgrid.py`. Audio cues: miracleRise/Star/Rumble/Boom.
- When: the card's phenomenon plays on an animal's FIRST Miracle ✦ of the
  bout (`event.miracleFresh`, combat-engine; display only, damage unchanged);
  every later ✦ is its Gold Change art (below). Every starter deck carries a
  Miracle card, so without this the Gold Change art would never be seen.

## Gold Change art (2026-11-30; Brown Bear y36Y_Ue2Pr0 44–70 s, Asiatic
## Black Bear jCCX1kw2xrg 46–71 s, Panda hbj9LptJRKo, Shark 5S3E5EYvZt4)
Arcade grammar of a ✦ Gold Change: brush-ink splash card → the animal turns
gold in its arena under GOLD CHANGE + "Lv.5 attack" + the art's name →
low gold close-up as it rears / gathers energy → the art (boulders /
crescent) crosses a speed-streak band → hits the victim → huge golden
head-on roar (+ FOCUS!!) → a bigger finishing blow (X-slashes / more
boulders) → the victim in the sky, falling → back to the arena.
- `goldFilm(event)` (✦, not a fresh Miracle) → `GOLD_FILM` (ms): splash 800
  → gold 2200 → power 2200 → wave 1400 → hit 1000 → roar 1100 → cross 1000,
  then the launch (`LAUNCH_MS.gold` 1100, red; cosmic on a Super Miracle).
  `GOLD_ARTS` (our own): bear AVALANCHE MAUL (golden boulders), moose
  THUNDER CROWN (thunder crescents), shark GOLDEN SHOAL (a school of golden
  sharks). beat 'GOLDART', shots goldSplash…goldCross, `goldView()`.
- DOM `.ark-gc` (combat-cinematics.js/css, `--gc-*` vars): ink splash card
  ("FINAL ART", SVG turbulence brush), GOLD CHANGE!/LV.5 ATTACK/name title,
  speed-streak band with the art's SVG projectiles, X of light blades.
  The gold coat starts after the splash. Runtime `goldOrbs` (miracle-stage
  `makeOrbs`) gather at the attacker's leading bone in the power beat; the
  victim jolts (`flinchLevel`) under the hit and the cross. Last pop
  "GOLD DAMAGE!".

## Damage tally (2026-11-30; Shark 5S3E5EYvZt4 46.4–47.6 s)
The arcade shows a strike as a burst of small EQUAL hit numbers on the
victim (6 × 210), then their sum (1260) big, with the bonus that lifted the
red total under the health bar (2100) named underneath ("… Damage").
- `tally(event,timing)` (cinematics core, pure, tested): chip count by move
  (`TALLY_CHIPS` G3 T5 P6 ✦8 gold-art 9 miracle 10), chip value = damage ÷
  the named bonus multipliers (`tallyBonus`: tie → TIEBREAK DAMAGE!, ✦ →
  GOLD / SUPER MIRACLE / MIRACLE DAMAGE!, passive → "<NAME> BONUS!",
  doubled → DOUBLE DAMAGE!) ÷ count, floored to 10 on screen; with no named
  bonus the big number is the damage itself. Chips burst ≤ 95 ms apart only
  while the victim is on screen (contact→flight; Gold art hit beat + cross/
  launch; Miracle blast); the total pops at landAt+60 with a white bloom.
- With no bonus MULTIPLIER (none, or only DOUBLE) the big number is the
  damage itself; otherwise it is the chips' sum (smaller than the red total).
- DOM: 12 `.ark-chip` + one `.ark-total` in `.ark-hitpops` (the old three
  per-blow pops are gone; `event.hits` stays for the HUD/tests). Audio
  `tallyTick` per chip, `tallyTotal`.

## Shark Breach Strike barrage (2026-11-30; Shark 5S3E5EYvZt4 43.1–45.4 s)
`SOLO.shark.P.barrage` 1300 ms: after the contact two-shot a full-screen
speed-streak band carries a school of steel sharks (`.ark-barrage`, SVG
`#ark-bar-fish`, mirrored for player one) toward the victim, then the launch.
timing `barrageAt`/`barrage`, beat 'BARRAGE', `soloView().barrage`; tally
chips skip it. Gold Change arts of all three animals rendered on the rigs
(Bear, Moose, Shark): read fine. Dev hook `window.__arkNoMiracle` forces the
Gold art (stills). The arcade's blue-sky outro after "You win!" stays out
(see Victory grammar: the user dropped it).

## Fire coin countdown (2026-11-30; Brown Bear y36Y_Ue2Pr0 12–16 s)
The arcade's countdown is a burning coin hanging in the arena between the
animals with "Set your attack!" under it. Ours (arcade-hud.css, our own
drawing): `.fight-countdown` is absolutely placed above the deck
(`bottom:calc(100% + 33vh)`, centred) — black face, gold rim, a ring of fire
burning down with `--left`, a comet flame circling (`::after`), the digit
pops each second (`.is-tick`, set in combat-ui `updateCountdown`). The reel
label is lifted under it with a TRANSFORM only (`translateY(-31vh)`): taking
it out of flow re-flowed the deck grid and moved player one's reels.

## Arcade skin (2026-11-30, user: "match the real arcade" for background,
## font, timer, health bar, select/card screens and the painting's buttons)
Checked against Brown Bear y36Y_Ue2Pr0 (HUD 19 s, VS screen 7 s) and
TiedAKanimation. `src/arcade-skin.css` loads LAST and carries the look:
- Lettering (USER CHOICE 2026-11-30): BBH Bartle PRIMARY (`--ark-round`:
  titles, names, ROUND, big callouts, numbers, film titles), Play SECONDARY
  (`--ark-alt`, 400/700: labels, eyebrows, notes, pips, body text) and Press
  Start 2P for EVERY pixel-lettered spot (it replaced Tiny5 and Pixelify Sans
  everywhere; @font-face in painted-menu.css with `size-adjust:62%` so labels
  keep the widths they were laid out for). All OFL in assets/fonts, converted
  to WOFF2 without subsetting (OFL reserved names: no modified glyph sets).
  Bartle is very wide, so big words are set small. Fill with a fat dark
  `-webkit-text-stroke` + `paint-order:stroke fill`. ✦/arrows missing from
  some faces fall back per glyph.
- Battle HUD (combat-ui `hud()`): translucent teal shoulders (`.ark-arena-hud`
  ::before/::after), green "Health" flame tab (`.ark-hud-badge`), "Your
  animal"/"Opponent animal" (solo) or "Player N" over the title-cased name, a
  long flat lime bar that drains toward the OUTER edge (P1 fill right-aligned,
  P2 left), the health number on an orange flame plate (`.ark-hud-plate`;
  " / max" kept in the DOM as `.hp-max`, hidden), blue G/T/P pips, "ROUND n"
  (= exchange) + "BOUT n" in the centre. `.combat-heading` is kept for tests
  and readers but not drawn.
- Reels: attack reel in a green octagon frame, power reel in a gold one.
- Arena: `NoahsForestArena.build` now builds the arcade GRASSLAND
  (`buildPlainsArena`: deep-blue cumulus sky, ranges + mesas ring at r 52,
  gold-green turf with worn earth at the marks, flat-topped trees ≥ 32 m and
  bushes ≥ 18 m off, dry tufts outside the ring, fog 24–78). Root/sky names
  are the forest's (`forest-arena`/`forest-sky`) so stage tints still work.
  The old forest: `?stage=forest` or `window.__arkStage='forest'`.
- Menus: panels are dark red/black diagonal stripes in a chrome bevel ring;
  titles white outlined; eyebrows lime. BUTTONS KEEP THEIR EARLIER LOOK
  (user, 2026-11-30): painted pills, pixel/Russo labels, the green stop
  button as before — the skin does not restyle buttons or their fonts. Animal select + battle stage (VS screen) show rendered
  PORTRAITS (`assets/portraits/*.webp`, from our own rigs in the plains via
  the spin close-up hook; roster/cards field `portrait`, `art` stays the
  silhouette for the 2D fallback) with an orange "Best attack" plate.
- The painting's buttons: unchanged (a chrome-plate overlay was tried and
  dropped at the user's request).
- Bout-recording fixes (2026-11-30): names size from their column
  (`.ark-hud-who` container, `7.2cqi`) so "BROWN BEAR" is never clipped; tally
  chips use Play bold (Bartle digits overlapped); P2's plate sits on the OUTER
  edge (its column is rtl: `align-self:flex-start`); the red total sits under
  the bar beside the plate; the post-match panel keeps Press Start; the main
  menu's overlay pill labels are larger Press Start to match the painted ones.
- Reference pass 2 (2026-12-01, user: "looks worse, look at the references";
  side by side with TiedAKanimation 0–28 s): the savanna is DARK olive-brown
  dry grass with earth patches (not pale gold), saturated deep-blue sky with
  white cumulus, little haze (fog 40–120), big dark boulders (0x4e4640, r .9–
  2.8); no translucent teal panels over the sky — only small dark-teal corner
  pieces behind the Health tabs; reels are big (11vw, ≤168 px).
- Reference pass 3 (2026-12-01, USER GOAL: "as identical as possible" to the
  arcade first, then our own twist; layout/flow/timing replicated, every
  graphic, name, sound and text still our own): HUD strength rows
  (`statRows`, `.ark-hud-stats`: G ember / T star / P bolt emblems + 5 blue
  segments from the Animal card's stats; reel phases only); reels are drum
  columns (`col()` → `.fight-col` with `.fight-nb-up/down` tiles showing the
  strip's previous/next symbol, live ones updated in the reel tick); the
  attack reel sits on a green wing to the screen edge; no ATTACK/POWER
  captions, no vertical PLAYER labels (kept for screen readers); DEV toggle
  bottom-left.
- Reference pass 4 (2026-12-01, user said yes to: rounded lettering for the
  replica phase, Total Strength, closer wide shot): `--ark-round`/`--ark-alt`
  both point at M PLUS Rounded 1c 800/900 ("Arka Round") for now; BBH Bartle
  + Play stay declared and come back in the redesign (swap the two vars).
  The orange plate shows TOTAL STRENGTH (`totalStrength`: card G+T+P, 15 =
  10 000, display only); the health number stays in the DOM (tests, drain)
  but is visually hidden — health is the bar. Centre reads FINAL ROUND on the
  deciding bout (`finalBout`: solo bout ≥ goal, duel at one win each), else
  "ROUND n". Default wide camera y 2.35 z 10.6 (was 3 / 12).
- Solo run ladder (2026-12-01, from the playlist the user sent,
  PLnInMVF-TyN0oZkqbsOnInFmBROn-QBWR; Brown Bear y36Y_Ue2Pr0 6 s): the solo
  BATTLE_STAGE is THE RUN screen (`ladderStage`/`ladderScreen` in prototype.js,
  `.ark-ladder-*` in arcade-skin.css): your animal's big card (portrait on
  speed lines, TOTAL STRENGTH flame plate, Best attack emblem + move) and the
  three challengers, the last one hidden (??? / "Final"). Each bout brings the
  next rung: `NoahsRoster.ladderOf(id)` → [{id,tier}] rookie/rival/boss
  (`LADDER`; the first rung is always `opponentOf(id)`), `tierStats` (rookie −1
  on its best stat, boss +1 each, max 5), `strengthOf`, `bestType`.
  match-session `createMatch({opponents, modifiersFor(id,bout)})` swaps the CPU
  per bout; `session.boss` is true on the last solo bout and the runtime gives
  the boss the CHROME finish. DUEL keeps the VS screen.
- Reels pass (2026-12-01): an idle reel is a closed riveted shutter (blue-grey
  face, two rows of studs, wavy seam; TiedAKanimation 0.2 s; SVG data URI in
  arcade-skin.css — `#` must be `%23` there); a spinning attack reel and its
  neighbour tiles are orange with black letters (Brown Bear 13–15 s). The
  EXPEDITION WINS pill is visually hidden (kept for readers/tests); HUD names
  size from `--chars` so long names fit.
- Per-bout arenas (2026-12-03, Brown Bear y36Y_Ue2Pr0: bout 2 a city street
  120–200 s, the final bout ancient ruins under a sepia sky 252–300 s):
  `NoahsForestArena.stageFor(bout)` → plains / city / ruins (`?stage=` or
  `__arkStage` forces one for every bout); `buildCityArena` (asphalt, crosswalk
  behind the marks, lane dashes, pavements, facade-textured towers, skyline
  ring, street trees) and `buildRuinsArena` (flagstones, a temple colonnade with
  a broken pediment, a broken colonnade, low walls, stumps and fallen drums,
  sepia dusk sky). Each root carries `userData.light` (hemi/sun/fill); the
  runtime's `setArena(stage)` (called from syncScene when the bout's stage
  differs) disposes the old root, resets the stage-tint caches
  (`stageMats`, `redSkyMesh`…) and applies the light. Same layout rule: nothing
  in front of the fighters.
- Between bouts a white wipe under our gold "A" crest (`boutWipe()` in
  combat-ui, `.ark-bout-wipe`, 1.4 s; arcade 247 s). A cleared solo run ends
  with `.ark-champion` (Brown Bear 512–540 s flow): "Great job!" / "Champion of
  the Ark!" over the held winner, then our globe among the stars with RUN
  CLEAR!; the finish panel waits 5.6 s (`.is-after-champion`).
- 3D pass (2026-12-04, user: "replace the 2D cartoon bits with 3D models"):
  `src/art-stage.js` (`NoahsArtStage`). The VOLLEY stage renders instead of
  the arena in a Gold art's `wave` beat and the Shark barrage (runtime
  `volleyOf`/`artStage`): a shader speed-streak band (`BAND` colours per
  volley) with sculpted golden boulders (`rockGeometry`: noise-displaced,
  split-faced, vertex-darkened hollows), bevelled thunder crescents with live
  lightning ribbons, or schools of CLONES OF OUR SHARK MODEL in a gold / steel
  coat over its own skin texture, each swimming its Swim clip. `makeStrike()`
  flies the same art into the victim in the ARENA during the `hit` and
  `cross` beats (boulders shatter into chips, flash on impact). The flat DOM
  bands stay as the no-3D fallback (hidden under `[data-3d-visible]`).
  OUR EARTH: `assets/earth-day.webp` + `earth-clouds.webp`, baked by
  `scripts/build-earth.py` from our own `globe-map.webp` (land shapes) with
  generated biomes, relief shading, shallows, ice and clouds; `makeEarth`
  (planet + cloud shell + Fresnel atmosphere) is the Falling Star miracle's
  world, and `makeEarthShow` renders the champion ending's world in 3D
  (runtime `championK`, timed off the DOM ending; a black dip covers the cuts;
  the CSS globe is the fallback). Arena boulders and ruins rubble are
  `boulder()` in forest-arena.js (art-stage rocks with a grit texture and
  scree). Volley pools and strike meshes are compiled in `prewarm`.
  `makeBlades()` = the X of light in 3D (Gold art cross beat, gold; Super
  Miracle X-slash, cyan): two tapered additive blades sweep along their own
  axes through the victim's chest, burst + sparks; `makeComet()` = the Super
  Miracle's falling star (head, aura, tail). Their DOM versions
  (`.ark-gc-cross`, `.ark-xslash`, `.ark-falling-star`) are the no-3D fallback.
- Binder redesign (2026-12-04, user: "more organized, nicer look and feel,
  addictive to scroll, navigate and play around with"): `src/binder.css`
  (loads after arcade-skin.css) + cards-ui.js. MY CARDS is a ring-binder BOOK:
  spreads of two 3×3 pages of plastic sleeves, every card numbered (`No.NN`,
  rarity stars from what it does), undiscovered ones as "?"; the ALL view adds
  a RARE FINISHES gallery page (3 animals × 3 finishes, odds on the locked
  ones) and a FIELD JOURNAL page (progress bars, next card to find). Pages turn
  in place (`turn()`, no re-render) with a 3D leaf, by ‹ ›, dots, wheel, swipe
  or ← →. Clicking a card holds it up (`.ark-insp`, a sibling of the panel,
  position fixed): pointer tilt + holo glare, click / F flips it to our card
  back, ‹ › / ← → browse without closing, EQUIP · P1 / P2, Esc puts it back
  (a capture keydown stops the app's own Esc). Every card face tilts and
  glares under the pointer (`.ark-holo`, `--rx/--ry/--mx/--my`; miracles and
  finishes get a foil). BATTLE BINDER = a sticky deck column (mini faces,
  IN BATTLE summary, TOTAL STRENGTH) + horizontal SHELVES per type (wheel /
  drag / ‹ › scroll, snap); EQUIP flies the card face into its slot (`flyTo`,
  slot pops). `refresh()` keeps the panel's and each shelf's scroll. Audio
  cues `pageFlip`, `cardHover`, `cardPick`, `cardSlot`. Test-facing classes
  (`.ark-card-tile`, `.ark-deck-slot`, `[data-card-*]`) are unchanged.
- Binder reorganised (2026-12-04, user: deck on top, sort by health / power /
  A–Z, card layout after an arcade card template + a clean travel card; refs:
  the arcade's online card list for set codes and type tabs, a Figma travel
  card, chulkara.com/projects for the SORT BY pill and outlined sections).
  NEW CARD FACE (`cardFace`, `.ark-card-face.ark-cf` > `.ark-cf-in`, binder.css):
  type-coloured shell, round seal + "TYPE CARD" + set code (`core.code`:
  A01/S01/M01), picture window with a rarity pill and name over a scrim,
  STRENGTH / HEALTH tabs, G/T/P bars (Animal) or the card's rules + fits row.
  Sized in container units (the face is the container, so its OWN box uses %
  and the inner `.ark-cf-in` carries the cqi sizes); compact under 150 px.
  `core.cardStats(card)` (display only, x50): Animal strength = (G+T+P)/15
  like the HUD, health = BASE_HP 180 (every animal shares it — real
  per-animal health would be a rules change, ask first); support strength =
  bonus damage, health = guard / regen / extra Resurrection in one use.
  `core.SORTS` + `sortCards(list,by)` (no, power, health, az; ties by code).
  BATTLE BINDER = `.ark-dk` current deck (P1/P2, three big faces, totals,
  IN BATTLE summary) then `.ark-col`: a sticky bar (type tabs with counts,
  SORT BY menu, and `.ark-dk-chips` — the deck in miniature once the panel
  `.is-stuck`), then `.ark-acc` type sections (fold with `data-acc-toggle`),
  found cards first. Clicking a face holds it up (inspect works in both
  screens). MY CARDS book uses the same tabs, sort and faces.
  The painted panel button plate skips `[data-card]`: our own buttons carry
  `data-card=""` to opt out. A global `li::before` ◆ lands in the card's
  corner unless `.ark-cf .ark-card-rules li::before{content:none}`.
- Render harness: game3d.py forces the DEV drawer open for `load3d` but now
  makes its buttons invisible (opacity 0), so screenshots show the real HUD.

## Trait awakening + FIGHT! every round (2026-12-05; Brown Bear y36Y_Ue2Pr0 142-150 s, 196-199 s)
Real arcade: after a hit, when the struck animal powers up, a burning badge
and a title slam in over its side, a white flash, and it stands in a fire aura
from then on; every round opens with FIGHT! before "Set your attack!".
Ours (own badge, own words): `ArkadeCombatEngine.traitOn(state,p,hp)` /
`traitAwakens(state)` (traits a RESULT hit switched on; tests in
comeback.test.mjs). combat-ui books the beat when the film reports done
(`awaken`, `AWAKEN_MS` 1900 per animal, flash at `AWAKEN_FLASH` 1200; the next
round waits for it): `.ark-awaken` (arcade-skin.css) = dim, the animal's
portrait in a spinning ring of fire, TRAIT AWAKENS + the trait's name with a
ghost trail, white flash, a ring burst. `NoahsCombat.awakeLevel(p)` (0 until
the flash, then ramps to 1) drives the runtime's FIRE AURA: the streak halo
shells with `uFire` (licking tongues, red edge / yellow core) between strikes
while the trait is on. Dev: `window.__arkAwakenDemo(p)`. FIGHT! now opens
every round (BOUT n tag on round 1 only).

## Far crash: the Lv.2 move (2026-12-05; Brown Bear y36Y_Ue2Pr0 87.6-99.5 s, 485 s)
Real arcade: the Lv.2 victim flies off, then streaks into a distant rock
outcrop that blows apart with a smoke column; an over-the-shoulder shot of
the attacker watches the smoke while the health drains. Ours:
`SOLO_STYLE.P.crash` (not on a Resurrection, which must be seen getting up).
Timeline: launch → `crashAt` (fly `CRASH_MS.fly` 460) → `landAt` = the
impact (boom 1000) → `watchAt` (watch 1500) → `returnAt`; a KO goes from
the watch straight to the win. Shots `crash` (long lens on the outcrop at
`CRASH_AT` far 24 / side −5 past the victim's mark) and `watch`. The red sky
ends at the cut (daylight at the rocks). Runtime `makeCrashFx`/`paintCrash`:
grit-stone stack that slumps into rubble, thrown chips, orange fireball
sprites, a rising grey-brown smoke column; the damage pop is anchored over
the rocks (`getPopAnchor`); no dirt spray (`sequence.noDirt`). The victim is
hidden from the impact until the return.
Watch shot (fixed from the user's 10:39 AM recording): the attacker is put
back on its own mark (`baseX`) for the watch, and the camera sits behind and
above it (−4.6H, y 2.1H, z 1.5H) so its head and shoulders frame the rubble
and the smoke. Smoke puffs are reborn at the rubble (1.9 s life) so the
column stays rooted instead of drifting off as a blob.

## Bear + Moose packed with the game (2026-12-05, user: "yes let's do that")
They no longer need DEV → 3D ARENA SETUP: `NoahsArena3DCore.PACKED`/`packedFiles(id)`
list `assets/models/{bear,moose}/` (base FBX with its embedded PNGs blanked,
the three textures, `clips/*.FBX`) and `NoahsArena3DLoader.loadPacked` fetches
them as Files and runs the same `load()`. The runtime auto-loads them like the
shark (`autoLoads`); `?no3d` or `window.__arkNoPacked` keeps the 2D arena (the
smoke tests set it; `options.packed` opts a test back in). The setup panel
still accepts a folder and replaces the packed model.
Audit of the full pack (90 bear / 73 moose clips): no roar and no moose attack
anywhere. New OPTIONAL clips used: `tumble` (CanonBall with its RigPelvis/
RigRoot tracks dropped = a tuck; the launch still spins the body), `groundHit`
(Hit_Lying_R01 / L01: a survivor lands into it instead of the death pose) and
`getup` (Trans_Lying_to_Stand, its first `GETUP_CLIP` 2.9 s over
`SOLO_MS.getUp`, now 1000 ms) instead of the knockout played backwards.
Unused but available in the source zip: Death_StandHind_F01, Hit_StandHind_F01,
Death_Lying, sitting/lying idles, turns, sneak/trot cycles.

## Claude-played bout review (2026-12-10; user: "you can record and play it")
`/home/claude/rig/record.py` plays a real solo bout on the packed rigs on a
virtual 24 fps clock and saves frames (≈1.6 fps of render under SwiftShader,
a 110 s bout ≈ 45 min); `rsheet.py` makes contact sheets, ffmpeg the mp4.
Fixes from the first one:
- Plains light toned down (hemi 2.0→1.6, sun 3.4→2.6, fill 1.4→1.1,
  exposure 1.17→1.06; forest unchanged): fur tops were washing to cream/white.
- Moose coat back to the pack's own dark-brown `Moose Body.png`/`Moose Head.png`
  (`warm` coat keeps the old orange grade): it read peach/orange.
- Tumble = `TUCK` (.6, `__arkTuck`) of the tuck laid over the clamped hit pose
  (`actor.tumbleMate`); full weight read as a ball, blending with the bind
  pose stretched the legs into stilts.
Dev hook: `NoahsArena3D._dev()` → {THREE, renderer, hemi, sun, fill, actors}.
Second bout (2026-12-11): the trait fire aura blew the moose out to a white
blob and banded its body in the spin close-up. Fire halo level .72→.4 of the
fire (a third of that on the animal in the spin close-up), tongues shorter
(lick .4+1.6 → .25+.75), flame noise coarser. Dev: `window.__arkFireAura=[p1,p2]`.

## Arcade shot timing pass (2026-12-15; docs/arcade-shot-log.md)
Measured at 30 fps from the user's capture of Brown Bear y36Y_Ue2Pr0
(`Downloads/ak-ref-3-brown-bear__284106131.bin`, a WebM whose clock matches
the YouTube times; decoded with ffmpeg in the workspace, cuts = frame
differences). Batting Bear 184.4-198 s is the cleanest single strike.
Retimed: clash `CLASH_MS.hit` 2200; title 2900 (`SOLO_MS.lead` = hit+2900)
ending in a slow 600 ms white fade (`whiteOut`, was 60); a head-on hold before
the move starts (`SOLO_MS.coil` 1300; `timing.titleEnd` = where the white is
full, `actionLead` = titleEnd + coil); a fire strike's void starts 700 ms
before the lunge (`fireStart` = lungeAt-700, ≥ 400); launch blast/roll 800
(skid stays 440); landing `SOLO_MS.land` 2000; crash fly 560 / boom 2200 /
watch 1800. In the arcade a combo move (Nadare Breaker) shows contact
two-shots, a sky shot of the victim flying up (1.9 s) and a second strike.

## Combo film: the Bear's Guts (2026-12-15; arcade Nadare Breaker 87.5-99 s)
`SOLO.bear.G` = `{combo:true,crash:true}` (rank LV.1 GUTS · COMBO); `SOLO.bear.P`
`crash:false` (its single strike lands in the arena, as the arcade Bear's Batting
Bear). `COMBO_MS` up 700 (hit 240) / sky 1800 / gather 1300 / smash 900 (strike
560) between the contact two-shot and the far crash (`timing.comboAt`, `combo`;
launch length 0, `crashAt = launchAt`). `comboPhase(t,timing)`, beat 'COMBO',
shots comboUp/comboSky/comboGather/comboSmash, `comboView()` (the victim rides
the `launch` record; `view.combo.phase`). Runtime: the Bear plays T (from
contact−240 ms) on the knock-up and P (wind-up slowed over the gather, then the
strike) for the second blow; the victim tucks into `tumble` at the first hit;
the attacker strikes from `sequence.contactX` (saved in the contact shot).
`event.combo===false` turns it off (the launch tests use it); a Resurrection
keeps a normal launch + landing. A combo's crash belongs to its combo. Tally:
7 chips over three windows. Arcade Lv.1 films (TiedAKanimation) are combos too,
with victim-alone shots between the blows (docs/arcade-shot-log.md).

## Victim shot + combos for every animal (2026-12-16; user: "yes do so")
- VICTIM SHOT (arcade Nadare Breaker 89.0-89.47 s, Bengal Tiger Lv.1
  TiedAKanimation 22.1-22.6 s): `SOLO_STYLE.G/T.victim` 450 ms. At `pauseAt`
  (= clip contact − 40, ms after actionLead) the film cuts to the victim alone,
  low and close from the attacker's side, aimed at its head (Moose higher and
  further back); the ATTACKER'S CLIP HOLDS STILL off screen (runtime ticks it
  with dt 0 while `held`), so `timing.contact` = clip contact + `victim` and
  every beat after it moves later. Shot 'victim', `soloView().victimShot`.
  `event.victimShot===false` turns it off. Fire strikes (P/S) have none
  (Batting Bear goes lunge → sky).
- COMBOS: `combo:{up,blow}` names the animal's own moves for the knock-up and
  the second blow (`timing.comboMoves`): Bear G {T,P}, Bear T {G,S}, Moose G
  {T,P}, Shark G {T,P}; all end in the far crash. Runtime: bear clips via the
  mixer (`native`, time, timeScale); Moose/Shark via their procedural clocks
  (`move()`, `procElapsed`, new `actor.procRate`). Gather = the blow's wind-up
  (0.62 of its contact) slowed over 1300 ms; smash = the rest of the swing onto
  the strike beat, then ×.45.

## Combo grammars for every move (2026-12-16; user: "start on 1 ... as accurate as possible")
`COMBO_KINDS` (cinematics core), each from real footage (docs/arcade-shot-log.md):
- `launcher` (Nadare Breaker): up / sky / gather / smash → far crash.
- `rush` (Bengal Tiger Lv.1, TiedAKanimation 22.1-26.1): stagger 450 (victim
  alone, low, wide round its side) / hit2 750 (reverse-angle two-shot, hit 300,
  victim recoils) / look 350 (low behind the victim looking up) / final 900
  (hit 380, white flash, dust plume, thrown up and away) / burst 700 (wide) →
  far crash.
- `passes` (Dunkleosteus Lv.3 Great, Brown Bear 266.7-279.5): rise 1300 (the
  attacker goes up out of the arena, `combo.aY`) / dive 550 (top-down on the
  victim, speed lines) / brace 320 / slam1 900 (comes down onto it, hit 300,
  tossed) / toss 650 / slam2 900 (its blow on the falling victim, hit 520) /
  carry 1500 (wide, the attacker rises again under it, `aAt:'under'`) → the
  red-sky fall + landing (no crash).
Per move: Bear G/T launcher, P single (Batting Bear), S rush {T,P}; Moose G
launcher, T rush {G,P}, P single + crash, S passes {pass S, blow P}; Shark G
launcher, T rush {G,P}, P single + barrage, S passes. A beat's `act` drives
the attacker's own clips in the runtime (up / windup / swing / blowHit / pass /
passHit), `react` the victim's (recoil / tumble); `combo.aY`/`aAt` place the
attacker (contact spot, own mark, under the victim). Rush/passes blows throw
the dirt plume (`sequence.thumpAt`). Shot names: 'combo'+Beat. Rendered on the
rigs: Bear T/S, Moose G/T/S; the Shark's combos are untested on the rig (the
review harness only stages Bear vs Moose).

## Endings per move (2026-12-16; Brown Bear y36Y_Ue2Pr0, see docs/arcade-shot-log.md)
The arcade ends its combos differently; ours, per move (`SOLO.*.ending`):
- FAR CRASH into rocks (`crash`): Bear G, Moose T (and Moose P single), Shark G.
- QUAKE (`ending:'quake'`, arcade 408-422 s / 474-485 s): the second blow drives
  the victim straight down (`comboView` 'down'), it hits the ground at its own
  spot after `QUAKE_MS.drop` 220 and the ground erupts there (`makeCrashFx` with
  `rocks:false`: fireball + smoke, no outcrop) for `boom` 1500, then the
  over-the-shoulder watch (`watch` 1700) while a survivor climbs out. Bear T,
  Moose G. Shots 'quake' then 'watch'.
- POSE (`ending:'pose'`, Archaeopteryx 136-139 s): after the last blow the
  attacker drops onto its mark close to the lens (`POSE_MS` land 300) and
  roars while the damage pops over it (`getPopAnchor`); the victim stays off
  screen; `hold` 2000. Bear S, Shark T. Shot 'pose'. The runtime drops any
  procedural strike state at the pose start (Moose/Shark) and plays `roar`
  (or idle).
- Passes and single strikes keep the red-sky fall + landing. A Resurrection
  keeps its move's ending (since 2026-12-16: see "Resurrection, as the arcade"). A KO goes from the
  ending's last shot to the win (`victoryStart = returnAt-300`).
- The runtime's landing gate is `sequence.landed` (combo slams set `thumpAt`
  too, which used to skip the KO/ground-hit at the landing).

## Victim reactions (2026-12-16; user: "use the framework we used for the attacks for the reactions")
Studied shot by shot (docs/arcade-shot-log.md "Victim reactions"). `victimReaction(event,t,len)`
(cinematics core, pure, tested) → `{pose, burn}`; `victimBlows(timing)` lists the blows.
- Poses: 'brace' (victim shot, passes dive/brace) → `Brace.FBX` loop; 'stagger' (rush stagger
  beat) → `Stagger.FBX`; 'splay' (every launch, combo knock-ups/slams/carry) → `Splay.FBX` loop
  via `actor.fly()` (falls back to the pack's tuck when absent); 'down' = the landing.
  Clips: `tools/blender/reactions.py`, both animals (OPTIONAL brace/stagger/splay). The Shark
  has none (keeps its procedural reactions). The runtime switches on pose changes
  (`sequence.vpose`); the additive flinch stands down under recoil/stagger/brace/splay.
- Burn: each blow sets the victim burning (fire halo shells + orange rim, `exp(-a/REACT_MS.burn)`
  340 ms), smouldering at .3 while flung. Dev: `__arkBurnK`.
- Landing: survivors LIE through the landing shot (arcade Hornbill 194.3-196.4 s) and are back
  on their mark at the return cut (`idle(0)`, no crossfade); only a Resurrection gets up on screen
  (and a quake survivor stays in its crater too).
- Pass 2 (2026-12-16, user's 1:45/1:46 PM recordings: "the skeleton, landing and reactions are
  poor"): the Splay was a stiff plank (legs straight out, read as bare bones) → limp: every joint
  bent, legs out to the SIDES (belly-up it reads like the arcade bear), each limb its own flail.
  Burn = fire shells only (the orange RIM on the Moose's pale legs read as pink bones); no
  smoulder in flight. A high flight now ends with the victim DROPPING INTO the landing shot from
  the top of the frame (`timing.fallAt`, `SOLO_MS.fall` 420, from 2.5·H; arcade 193.5-194.1 s;
  not after a Guts skid, crash or ending), then lands ON ITS SIDE into our `Down.FBX` (the
  knockout's last frame + the slam settling, breaths, a kick, the head lifting once) instead of
  the pack's belly-down Hit_Lying (read as lying down to rest). A Resurrection rises from Down by
  the knockout played backwards. The launch camera is pulled back (6.4 behind, was 4.4: the first
  frames were one huge upside-down head). The Gold art's victim braces, then staggers under each
  volley; the Miracle's victim braces under the sky; the launcher's knock-up opens on a stagger;
  the passes' carry holds the victim belly-up (upright, a splayed body reads as standing).
- PER SPECIES (2026-12-16, user: "the moose should have its own distinct skeleton and movement
  ... every animal should feel like its real life counterpart"). The Bear and Moose rigs are
  their own (same pack, same Rig* names; the Moose has 3-bone legs, a 3-bone neck, RigJaw1),
  but the reactions had been ONE script with one set of numbers. `tools/blender/reactions.py`
  now keys Brace / Recoil / Stagger / Splay / Down / Rise per species (the old recoil.py is
  gone; Recoil.FBX comes from reactions.py):
  MOOSE (deer): brace = head down, rack aimed at the threat, ears pinned, weight back, a
  forehoof stamping; recoil = rears off its forehooves, rack thrown up; stagger = the front
  knees BUCKLE (down onto its knees, as a moose kneels to graze), up again, the rack swinging,
  a hind leg stepping out; splay = long legs scissor-kicking, hind legs lashing back; down =
  on its side, legs paddling stiffly, the rack lifting; rise = onto its chest, HIND END FIRST
  (kneeling on its front knees), then one foreleg, then the other (as deer and cattle rise).
  BEAR: brace = low crouch, head swinging, jaw huffing, a forepaw raised to swat; recoil =
  onto its haunches, forepaws up guarding its face; stagger = sits back, shakes its head like
  a wet dog, swats, drops to all fours; splay = balled, paws paddling; down = sprawled, heavy
  breaths, a paw twitch, head lift with a huff; rise = onto its chest, FRONT END FIRST
  (sitting up like a dog), then the hind legs. A Resurrection plays `Rise.FBX` (OPTIONAL
  `rise`) over `SOLO_MS.getUp` (now 1300); the knockout played backwards is the fallback.
- The film's focus light (a point light by the ATTACKER, coloured per move; Technique mint)
  is off while the attacker is off screen and in CONTACT/COMBO beats: it washed the victim
  standing next to it a pale mint-white.
- Chrome finish (the solo boss) reads as solid steel now: darker coat, reflectivity .38 (at .66
  the studio sky made the boss Moose look translucent).

- PASS 3, MEASURED (2026-12-16, user: "analyze frame by frame ... every single detail"; every
  hit in Brown Bear y36Y_Ue2Pr0 cut-detected and measured at 30 fps, table in
  docs/arcade-shot-log.md "Victim reactions, measured"):
  - ONE SHOT from the victim alone to the throw (arcade 89.10-91.13 s): for moves with a victim
    shot, the contact and the launcher's knock-up keep the victim camera (camera() returns
    shot 'victim', so the runtime never cuts), 26% closer than before (the victim fills most
    of the frame), easing back as the attacker comes in. The attacker ENTERS that shot over
    its last `SOLO_MS.enter` 140 ms (soloView `enter`; runtime slides it in from the lens
    side), rakes for `SOLO_MS.pressure` 430 ms, and drives the victim back `PUSH_BACK` 0.55
    × its scale, eased (soloView `push`; the attacker keeps on it; the combo starts there).
  - Hit-stop 45-50 ms (the arcade never holds two still frames at a blow); shake decay
    no longer tied to it. No white flash on the first touch after a victim shot.
  - No burn on a hit (`REACT_MS.burn` 0): the fire on struck arcade animals is their trait aura.
  - Bear `Brace.FBX` = the arcade's turtle crouch (belly down, feet wide, head tucked, quick
    breaths, head darting, a look up); it no longer swats.
  - LIGHT: the cool fill (x+5, z-4) lands on the FRONT of the right-hand animal and bleached
    the Moose grey ("translucent"). The Dec 10 plains toning never ran (it was in the
    no-forest branch). Each arena root now carries its own `userData.light` with a warm, low
    fill (plains .45, city/ruins .5).

- PASS 4 (2026-12-16, user said yes to the three gaps left by the measured pass):
  - DUST EXPLOSION: the heaviest combo blows (rush final, passes slam1/slam2;
    `ENGULF_BLOWS`) bury the victim in a dense tan cloud for `ENGULF_MS` 650 (comboView
    `engulf` = ms since the blow; runtime `applyEngulf`: 34 puffs round its chest, biased
    toward the lens so it hides the body) while the tally chips burst on it (arcade
    335.27-335.73 s, the storm 132.4-133.5 s).
  - QUAKE DREAD: the quake ending = drive down (`QUAKE_MS.drop` 220) → `dread` 2200: the
    victim ALONE on its feet in its brace (turtle crouch, darting looks), head-on and low,
    slow pull-back (shot 'dread'); fissures open under it in the second half (`dread.crack`,
    runtime `paintCracks`, a rumble cue) → the eruption throws it up (`throw` 750) → it lies
    in the crater; boom + watch as before. `timing.dreadAt`; landAt = the eruption (the
    damage). Arcade 412.67-416.0 s.
  - RESURRECTION, AS THE ARCADE (388.6-393.8 s): the victim is never seen getting up.
    `revivePlan()`: after the hit's last shot, `poseAt` cuts to the attacker roaring at the
    lens (shot 'pose', `REVIVE_MS.pose` 2400; a pose ending just holds `poseExtra` 900 more);
    RESURRECTION! lands `banner` 700 in (`timing.bannerAt`) and fades on the cut back; the
    victim is on its mark at the return and its bar refills there (`reviveAt` = returnAt).
    Every ending (crash/quake/pose) is kept. The runtime's on-screen get-up only runs if a
    timing ever sets `reviveRise`. Dev: `window.__arkReviewRevive=true` makes every
    non-final review film a Resurrection.

- PASS 5 (2026-12-16, user: "continue analyzing and applying"): THE THROW IS ONE SHOT.
  Measured on Batting Bear (193.43-196.4 s, 452.8-456.1 s): no cut between the throw and
  the landing. The victim comes in over the lens at the top of the frame, falls away and
  lands far off in ~0.65 s; the red turns to day IN PLACE (~0.2 s) and it lies ~2.3 s.
  Ours had launch | cut | drop-in landing. Now `timing.through` (every non-crash,
  non-ending, non-skid launch; `event.through===false` keeps the old cut): `THROUGH_MS`
  fly 650 / land 2300 / redFade 200 / start −2.2 / far 7.5 / skid .6 / high 1.6;
  `fallAt` null; shot 'launch' until returnAt (no IMPACT beat). Red ramps in over 100 ms.
  RED: arcade throw frames measure mean RGB ~(170,57,35), R/G 2.7-3.2, the animal red
  too; our half wash measured (94,64,58), a pink-violet sky. A through throw now takes the
  FULL wash and `stageLights()` reddens hemi/sun/fill with it (measured after: ~(129,36,30)).
  Other launches keep the half wash (Iteration 6).

- PASS 6 (2026-12-17, user: "go ahead and measure"):
  - CLASH, measured on four rounds (Brown Bear 18.93, 39.93, 80.90, 118.07 s) + TiedAK:
    spin close-ups start with the power reels, no wide first, 1.70-1.77 s each (runtime
    `spinCamera` SPIN 1720, was 700 wide + 1500). The wide holds ~1.3 s on the stopped
    reels, plates meet ~1.75 s in (1.60-1.96), the winner's plate carries on OFF the
    loser's edge (`ark-win-l/r` end at ±(slam+50vw)), the wide holds ~1.8 s more while
    the LOSER SHIES (victimReaction 'brace' in `CLASH_MS.shy` [1900,3500], every film,
    gold and miracle too) and the winner growls (soloView `roar` .7), then ~0.6 s of the
    attacker ALONE (shot 'clashIntro', low 3/4 front, defender hidden) and the title.
    `CLASH_MS` hit 4150 (was 2200), plates 1000 (= the DOM `--clash-delay`, read from
    `NoahsCinematicCore.CLASH_MS`), slam 1750, intro 600. Tie timing unchanged.
  - GOLD ART victim (Brown Bear 62.77-63.70 s): before the art strikes, the victim alone,
    low and close, cowering (0.53 s), then from high above, alone (~0.4 s): GOLD_FILM beat
    `cower` 930 (shot 'goldCower', pose 'brace'). The arcade bear's boulder art then CRUSHES
    the victim in place (5 s of stomps on a boulder, numbers stacking) and leaves it on its
    back in a crater (69.45-70.7 s) instead of throwing it into the sky: BUILT for the Bear's
    art (user "yes", 2026-12-17), see the CRUSH bullet below.
  - RUSH (TiedAK 22.07-28.2 s) matches ours beat for beat; the second pass also goes through
    the victim in a dust cloud (24.2-24.4 s): `ENGULF_BLOWS` adds 'rush:hit2'.
  - Dev: `window.__arkReviewGold=true` makes non-final review films ✦ Gold Change arts;
    filmq `GOLD=1`, `ABS=1` (DENSE marks from the film's start).

- CRUSH (2026-12-17, the Bear's Gold art AVALANCHE MAUL, `GOLD_ARTS.bear.ending:'crush'`):
  `GOLD_CRUSH` beats = splash/gold/power/wave/cower/hit as before, then `pound` 4200 (a dark
  boulder pins the victim, which lies under it in 'down'; the golden bear stands on top and
  rears + slams on each of `STOMP` 6 stomps, first 450 then every 680 ms, a dust burst
  (`engulf`) + a tally chip + a blow each) and `burst` 900 (the boulder blows apart: crash fx
  rocks:false + cracks, a white frame), then NO flight: launchAt = landAt, no red sky, shot
  'crater' (same high 3/4 camera) while it lies in the cracked ground and the smoke rises,
  then the return. timing `goldBeats`/`goldEnding`; `goldPhase(ms,beats)`. Runtime
  `paintPound` (called in applyBlocking's pre-action branch, where every Gold art lives):
  `ArkPoundRock` from `NoahsArtStage.rockGeometry`, attacker pivot on top with a z-rear; the
  pivot rotation resets when the pound ends. The Moose's and Shark's arts keep the sky ending.

## Pacing rules (2026-12-18; user said yes after the bout-pacing measurement, docs/arcade-shot-log.md "Bout pacing")
The arcade run was 3 / 4 / 8 rounds per bout, Gold arts only by the player (~13% of hits),
only the boss resurrected. Ours was 5.4 / 4.7 / 4.2 with Gold arts on 29% of hits, both sides.
- Resurrection: `createBattle({resurrect})` (default [true,true]); the session passes SOLO
  [false, bout===3] (the boss only), DUEL [false,false]; a 'revive' card still grants it.
- Solo CPU never has ✦ on its power reel (`cpuMark:false`; every ✦ there becomes 20).
- ✦ CHANCE spins: `state.chance[p]` rolled from the battle rng each new round (not on a tie
  reroll), `MARK_CHANCE` .22; without it the strip's ✦ slot (`MARK_SLOT`) is 20 (8 slots kept)
  and FALLING STAR's extra ✦ is a 20 too. `reelInfo().chance`, mark 'chance' on the slot.
  UI: `.is-chance` gold rim, gold ✦ face (`data-face="chance"`), "✦ CHANCE!" stamp 900 ms on the
  first live frame of a fresh number spin (`chanceFlash`), audio 'chance'. ECLIPSE OATH's
  desperation strip keeps its ✦.
- CPU max health by tier `TIER_HP` rookie 135 / rival 180 / boss 225; CPU aim ramp
  `cpuAim×AIM_RAMP` [0, 1/6, 1/3]. `stop('MARK')` throws when ✦ isn't on that reel.
- `scripts/pace-sim.cjs [aim50|skilled|all] [runs] [seed]`: 3.0 / 3.5 / 5.0 rounds per bout;
  Gold arts ~15% of a skilled player's hits, 0 by the CPU; skilled clear ~48%, aim50 ~60%.

## Impact ripple: secondary motion (2026-12-18; idea from Shopify's 2026 BFCM skate game)
Cheap vertex-shader weight, restrained. Pure parts in `src/impact-ripple-core.js`
(`NoahsImpactRipple`, tests `tests/impact-ripple.test.mjs`): the impact queue (`createQueue`,
`add` merges a twin thud within .8 m / 90 ms, MAX 4 live, full → replaces the one with least
energy left, `expire` after `WAVE.life` 3 s, `pack` → vec4 (x,z,start s,strength)), `STRENGTH`
by kind (blow .55, landing .85, stomp .7, quake 1.25, crash 1.4), and `wave`/`lean`/`shiver` in JS
mirroring the GLSL strings (`FOLIAGE_PARS`/`FOLIAGE_PROJECT`, `SHIVER_PARS`/`SHIVER_VERTEX`).
- GRASS: `forest-arena.js` `sway(mat,base)` patches the tuft/bush/street-crown materials
  (forest tufts, plains tufts + bushes, city crowns at base 1.3; the ruins have no foliage, so
  nothing moves there): `<project_vertex>` is replaced by a world-space bend weighted by uv.y²
  and height above `base`: a tiny per-tuft wind (phase from its world position) + a ring at
  11 m/s that bends tufts away (falloff 1/(1+(r/7)²)), springs back with a damped ~2 Hz wobble.
  One shared uniform set (`foliageUniforms()`, `customProgramCacheKey` 'ark-sway').
- COAT SHIVER: rides the aura's ONE onBeforeCompile (inside its `uniform float uAura;` guard):
  after `<skinning_vertex>`, a radial ripple from the world contact point along the skinned
  normal (1.6 cm × size, 6.5 m/s, wavelength .42 m, gone in ~300 ms) + a matching normal tilt
  (the shading ripple is what reads). Uniforms `m.userData.arkShiv` (xyz, age) / `arkShivK`
  (size, object units per metre, on), made with the aura's. MouthBag/teeth/ArkInk/ArkGlow/lip
  materials are never in `tintMats`, so they never shiver. Checked on standard, gold, chrome,
  porcelain, doodle (Bear) and the Shark. A mirror match shares one coat: the shiver is local
  to the contact point, so the attacker only ripples where it touches.
- FIRED in the runtime's `rippleTick()` (block `// ── impact ripple ──` before `frame()`, one
  call after `applyCamera`): `victimBlows(timing)` crossings (blow / stomp in the crush's pound
  beat / landAt = landing or quake), every new `sequence.thumpAt` (landings, slams, the pose
  drop), the far crash at `crashFx.group` at landAt. Ripple clock = wall time (not the film
  clock), so damage, rules and timings are untouched.
- Off under reduced motion and `window.__arkNoRipple` (wind 0, queue cleared, no shiver).
  Dev: `window.__arkRippleTest(x,z,strength)` (also shivers an animal within 3 m),
  `window.__arkRippleTime` (s) pins the ripple clock for stills. Shaders compile with the
  arena / the aura in `prewarm` (no new first-use compile). Rig check harness:
  `/home/claude/rig/ripple/*.mjs` (manual rAF clock for film frames), stills in
  `/home/claude/rig/out/ripple/`.

## Procedural post-animation layer: grounding IK, look-at, jaw caps (2026-12-18)
Idea from Shopify's BFCM skate game (IK + procedural lean on authored clips). Pure math in
`src/procedural-pose-core.js` (`NoahsProceduralPose`, tests `tests/procedural-pose.test.mjs`);
runtime in the `// ── procedural layer (grounding IK) ──` blocks of `arena3d-runtime.js`:
`setupProcedural` (per actor, at the end of `makeActor`), `captureClipFeet` (in `tick()`, right
after the mixer + root anchors, before the strike/react/roar/flinch accents), `proceduralLayer(dt)`
(in `frame()`, after applyBlocking / applyTieClash / groundHindFeet, before applyCamera).
Bear + Moose only; the Shark is untouched.
- FEET. Chains `LEGS[id]` = [upper, mid, end, tip]: Bear Leg1/Leg2/Ankle/Digit11, Moose
  Leg1/Leg2/Leg3/Ankle (the end bone keeps its world angle; the tip is the contact). Rest tip
  heights are sampled from the idle clip at load. Stance = tip within `IK.hOn` of its rest height
  AND the CLIP's own foot (model frame, before accents) slower than `vOn` (hysteresis hOff/vOff),
  then a world latch; release ramps out (`blendOut` 130 ms). Body motion (pivot, orientation lean,
  spine/chest accents) is undone; the clip's own LIFT is followed (vertical only: its horizontal
  creep in stance is foot-skate and stays locked). A latch further than `replant` (.16 L) from the
  clip's foot re-plants with a 150 ms arcing step. Solve: analytic two-bone (`twoBone`), bend plane
  of the current pose (knees never flip), ≤ 98.5% reach. Floor: a foot never goes below its rest
  height while the gate is on (the Bull Rush gallop sank its paws ~30 cm into the dirt).
  Hands off (gate 0): airborne / lying clips (`IK_OFF_KEYS` splay, tumble, knockout, down,
  groundHit, getup, rise, jump), a body tilted > ~18°, lifted > .12 L, the Moose's victory rear,
  a body moving > `fast` 2.5 L/s (the attacker's slide-in); per foot: an accent posing that leg
  (`posed`: final tip vs clip tip in the girdle frame > .05 L: flinch forelegs, swat, rake),
  a clip snap (`snap` .2 L in one frame) and a cut (`teleport` .3 L body jump) re-latch in place.
- LOOK-AT: `NECKS[id]` (Bear Neck1/Neck2/Head, Moose Neck1-3/Head, shares), additive yaw/pitch
  from the body's facing toward a target, clamped (`LOOK_LIMITS`), critically damped (`lookStep`).
  Targets (`lookPlan`): between rounds each other's head (weight .35), in a film the other
  fighter (.6, ×.4 under a strike clip / Moose strike), the winner the lens until its howl
  starts, then the authored roar owns the head. Off under roar/recoil/stagger/splay/KO/… clips,
  roarLevel / flinch / lookUp / hit react. Snaps on a cut.
- JAW: `jawCap(species,ctx)` replaces the inline cap in tick() (same values: Bear roar .55,
  howl .34, clip .21; Moose .12; Shark none) and `proceduralLayer` clamps EVERY driver at the
  species' hard cap (`jawHardCap`: Bear .55, Moose .12) after the victory gestures. Visible
  change: the Moose's victory bugle opened RigJaw1 .32 rad past its .12 cap; now .12.
- Measured on the packed rigs (review GTP, virtual 30 fps; planted-foot world path with the layer
  off → on): Moose victim pushed back by the Bear G 64.8 → 0.2 cm, T 35.1 → 0.2 cm; Bear victim
  pushed by the Moose G 49.3 → 1.8 cm, T 81.4 → 0.8 cm; Bear victory hold 198.6 → 1.0 cm (its
  front paws skated ±15 cm under the howl's chest lean); Moose victory 113.6 → 5.8 cm. Stills:
  `/home/claude/rig/out/ik/` (contact sheet), drivers `/home/claude/ikwork/run.mjs`, `same.mjs`,
  `slide.py`.
- Dev: `window.__arkNoIK`, `window.__arkNoLook` (both off = the old look), `window.__arkIKDebug`
  (red markers on latched feet, yellow while stepping), `window.__arkIKTrace=[]` (per-frame foot
  samples: clip vs output world positions, contact, weight, step).
- MERGE FIX (2026-12-18): look-at is OFF from the strike's approach (contact − victim shot − 250 ms)
  to `returnAt`: a victim turned toward its attacker put its head in the contact guard's zone and
  stopped the Bear's Technique short (paw gap .65 → 1.05 m). It runs in the clash/title/coil and
  between rounds only.
- Caveats: CI has no rigs, so the layer only runs on the packed models; look-at weights are
  small on purpose (the two fighters face each other, so the offsets are a few degrees); feet
  are planted on the flat arena floor (y = layout), not on rubble or the crush boulder.

## Authored contact targets (2026-12-18; idea from Shopify's BFCM skate game: predict the landing, snap it to a good spot)
Every strike lands on an AUTHORED SPOT of the victim instead of wherever the clip's leading
bone happened to be. `src/contact-targets-core.js` (`NoahsContactTargets`, pure, tests in
`tests/contact-targets.test.mjs`), runtime hooks in blocks marked `// ── authored contact targets ──`.
- TABLE per animal × G/T/P/S: strike part(s) → victim part, `sink` (press-in), optional `fwd`
  cap. Bear G jaws/paws → neck, T right paw → shoulder, P leading paw → HEAD (the neck sits behind
  the antlers: reaching it buried the heads; `fwd` .15), S right hook → head; Moose G antlers/brow →
  chest, T antlers → shoulder, P forehooves → back, S antlers → back; Shark G jaws → flank, T tail →
  flank, P jaws → back, S jaws → neck. `COMBO_BLOWS` maps every combo beat with a hit to the combo
  move that lands it (`comboSpec`); falling/tossed victims are `aerial` (spark only).
- PARTS are mesh SURFACES, not bones: vertices whose dominant skin weight is one of the part's
  bones (≤300 per part, sampled once per actor in bone space by `ctParts`); the Moose's antlers
  are the rigid mesh `Chifre_Moose` hung on RigHead (no antler bones on the rig). Per species
  (Moose neck = its 3-bone neck, high; Shark = DEF-* bones).
- Solve (`place`): strike tip = the part point leading along the attack; landing spot = the first
  victim-part point met in line with it; offset = spot − tip (+ sink), ALONG THE APPROACH ONLY
  (±0.9 m × scale; sideways slides let one head pass behind the other, which read as buried from
  the 3/4 lens; never vertical); > 2.2 m = measuring error → fallback (old placement).
- Guard (`guard`/`backOff`): head/neck/chest SURFACES (`GUARD_PARTS`; a bite drops the head)
  may not pass the victim's in line (`BAND` .4 m × scale) deeper than `SEPARATION` .05 m. If the
  old placement was already deeper, the attacker backs off. During the pressure beat `backOff`
  runs every frame (absolute, from the solved pivot). Bone-to-bone distances missed the muzzles
  (~0.6 m past the head bones) and closest-distance reads 0 for a touch and a burial alike.
- Runtime: `ctApplyContact` (applyBlocking contact branch) solves each frame while the attacker
  enters, freezes at the contact frame into an ABSOLUTE pivot that follows the victim's own
  travel (replaces the blind `PUSH_BACK` push for the attacker), and puts `sequence.contactPoint`
  (spark/ring) on the landing spot. Combos (`ctComboBlow`): the blow's contact pose is PREDICTED
  at the beat start by sampling its clip at the contact time on a throw-away mixer (Bear clips,
  Moose authored clips; bones restored), the attacker steps in ≤ `LIMITS.combo` .45 m over the
  wind-up; the spark goes on the spot measured at the hit. Damage, rules and film timings unchanged.
- Fixes found on the way: (1) the old extent placement measured bones with LAST frame's pivot
  matrices (model.updateMatrixWorld doesn't refresh parents) and trailed itself; fixed when
  targets are on. (2) Attached SkinnedMesh.bindMatrixInverse only refreshes in updateMatrixWorld,
  so `pivot.updateWorldMatrix(true,true)` + mesh×bindInverse×bone gave stale skin points: use
  bone.matrixWorld × (boneInverse×bindMatrix×v) for attached skins. (3) Noted, NOT changed: the
  victim's pivot flinch/shove in the contact branch is undone later in applyBlocking (the
  defender reset), so only its bone-level flinch renders.
- When the guard/limits leave the strike > .35 m short, the spark goes on the victim skin point
  nearest the strike instead (Shark G: on the bear's neck where the jaws meet it, not its far flank).
- Dev: `window.__arkNoTargets` = the old placement exactly; `__arkTargetDebug` = red marker on the
  strike tip, green on the spot; `__arkTargetMeasure` measures with targets off;
  `NoahsArena3D.getContactSolve()` / `measureContact()` give the numbers. Rig check stills:
  `/home/claude/rig/out/contact/` (sheet-*.png); harness scripts in `/home/claude/ct-tools/`.
- Rig result (contact frame, strike tip → spot along the approach, m, before → after; ±0.1 run to
  run): Bear G 0.81 → 0.14, T 1.48 → 0.46, P 0.42 → 0.27, S 0.39 → −0.04; Moose G 0.73 → 0.39,
  T 0.72 → 0.82 (guarded by the heads; the antlers now reach over the bear's head instead of the
  air by its nose), P 1.42 → 0.36, S 1.42 → 0.91; Shark (vs Bear) G 1.75 → 1.54, T 1.57 → 0.74,
  P 0.95 → 0.58, S 0.78 → 0.34. Remaining distance is mostly height (a paw high above a neck can't
  be fixed by sliding on the ground). Combo knock-ups still show air (the victim jumps 0.9 m back at
  the combo start: `comboView`'s base drift assumes the contact push moved it, the defender reset
  undid that). FIXED 2026-12-19, see "Swarm fixes" below.

- RIGID VICTIMS (2026-12-18; user: "the flailing and discombobulation is abysmal"; refs
  b3bxmwXJmkw, OOwmlvMGHi4, pbzFslAMQBY, docs/arcade-shot-log.md "victims never flail"):
  the arcade never animates a victim's limbs. Clips rekeyed (tools/blender/reactions.py, same
  names): Brace = held low cower looking up; Recoil = squash low under the blow, held; Stagger =
  held flinch-cower (no film uses 'stagger' any more); Splay = ONE rigid pose (Bear belly-up,
  paws raised and bent, head back; Moose legs folded to the belly, neck arched); Down = lying
  still. Film: `LAUNCH_TURN`/`rigidTurn` - every flight turns as one body at <= ~115 deg/s,
  no yaw spins, no tuck blend (`tumble` -> `splay`); `HELD_POSES` stand the flinch/twitch/
  look-up layers down; `FLIGHT_CAM` frames the airborne victim small from below with a 3D sun
  disc (`paintFlightSun`) and DOM `.ark-flight` speed lines + lens ring. Shark: T TAIL LASH is
  a back flip that lands its tail on the victim (body centre placed past the victim), P/S
  open on a held surge-and-gape showcase; a thrown shark's swim clip and body wave freeze.
  The loader fetches packed clips with cache:'no-cache' (rekeyed clips keep their names).

## Paid WildMesh pack (2026-12-18) - PRIVATE ONLY
The user bought WildMesh 3D's Standard License (Downloads/Noah's Arkade/, LICENSE-STANDARD.txt):
NO redistribution of the assets or derivatives, incl. open repositories - this repo is PUBLIC.
Everything made from the pack lives ONLY in `private-assets/` (git-ignored; also on the Mac at
~/Desktop/animal-arcade/private-assets/, copied with device_commit_files, never pushed).
- PREMIUM BEAR: `tools/blender/premium_bear.py` builds private-assets/wildmesh/bear/
  (SK_Bear_Ark.fbx = the paid 38,925-vert mesh re-skinned onto our free bear's armature - same
  35 Rig* bones, identical rest pose - one skinned mesh, body + fur-card material groups, our own
  fur strand mask; T_Bear_Body.png; clips/WM_*.FBX: roarQuad, roarStand, swingClaws, knockDown,
  knockDownBite, melee4, meleeLeft, swingForward, biteForward, jumpDown, getupR02, hitSitting,
  jumpStart/Loop/End, retreat; manifest.json with clipInfo ms). `NoahsArena3DCore.premiumPlan`
  validates it (premium clips only ADD keys); the loader tries the manifest and falls back to the
  free packed bear on any error (`window.__arkNoPremium=true` forces the free one). The paid mesh
  has a real mouth: `asset.mouth==='native'` skips the mouth bag/teeth/lip curtain and lifts the
  jaw cap to .75. Tests: tests/premium-bear.test.mjs.
- PAID MOOSE: evaluated (tools/blender/premium_moose_probe.py, private-assets/premium-moose/):
  clearly better looking (4K coat, real face, working jaw) but a different 105-bone rig with a
  head-high rest pose: every keyed moose clip must be re-keyed - deferred. No paid shark.

## Attack showcase / POV / distant explosion (2026-12-18; arcade Lv.3 grammar)
`SOLO.*.showcase` 2000 ms replaces the coil (shot 'showcase', low 3/4 push-in; Bear plays its
roar slowed + bearHowl, Moose its antler sweep + mooseBellow). `POV_MS` 600: P/S styles get a
'pov' beat before the blow (shot 'pov', high ~50 deg, victim small in .ark-flight speed lines;
rush gets 'comboPov' before 'final', timing.comboBeats; passes' dive counts). `BOOM_MS`
{fly 520, boom 2200, stand 1700} / `BOOM_AT`: `crashKind:'boom'` = a big held fireball at the
victim's far landing spot, then 'stand' (attacker faces the lens before the smoke). Bear P,
Moose P: showcase+POV+boom; Bear S: showcase+rush POV; Moose S: showcase+boom; Shark P: POV;
Shark S: boom. `event.pov/boom/showcase===false` opt out. Every red launch now takes the FULL
red wash (the half wash read pink-violet).

## Paid Bear films (2026-12-18; user: "I want the attacks to look like these")
When the paid WildMesh Bear is loaded (asset.premium), its moves play its own takes
(cinematics `PREMIUM_FILMS` / `PREMIUM_CLIP_MS`, contacts measured on the rig at 24 fps);
the runtime registers the loaded clip keys with `setPremium('bear',keys)` in makeActor
(null for the free Bear or `__arkNoPremium`), a move switches only if all its clips are
there, `event.premium===false` opts out. Without it every free timing is unchanged.
- G: showcase roarQuad 1500 → biteForward (from 300) → victim shot → launcher: up
  swingClaws, gather/smash knockDown (rears tall, slams) → far crash.
- T: showcase roarQuad 1500 → meleeLeft (rear + left paw down, from 200) → launcher: up
  knockDownBite, blow swingForward (two-paw overhead slam) → quake.
- P: showcase roarStand 2600 (camera ×1.3 back, aimed higher) → THE LEAP (`LEAP_MS`,
  strike 'leap'): coil + spring (jumpStart, shot leapCoil) → up into the sky 13 m (shot
  leapUp, lens tilts up after it) → POV of the victim → dive out of the sky in jumpDown's
  pounce (2660→2917 ms over 420 ms, shot leapDive, victim on screen) → contact → boom.
  soloView `leap` {phase,k,y,reach}; applyBlocking lifts the pivot; the POV hold ends at
  `leap.diveAt`; lunge is 0 in a leap.
- S: showcase roarStand 2600 → melee4 (from 900; first swipe = contact) → rush: hit2 =
  melee4's 2nd+3rd swipes (`upContact` 2583), final = knockDown → pose: roarQuad (×.62).
- timing.premium / showcaseClip / leap / comboContacts (combo contacts in clip ms; the
  runtime's contactOf(move,role) reads them). Contact targets: the takes have their own
  rows in contact-targets-core (keyed by clip). Victory roar and spin close-ups: roarQuad
  (real mouth). Tests: tests/premium-films.test.mjs.

## Victim looks up in the POV (2026-12-18)
`BraceUp.FBX` (OPTIONAL `braceUp`, both animals, `tools/blender/reactions.py`
`braceup_pose`): the held cower with the head turned UP at the lens. victimReaction gives
'braceUp' in every POV window (P/S pov, rush pov, passes dive/brace/slam1 before the hit);
the runtime falls back to 'brace' without the clip. POV key light: during the pov the focus
light moves to the victim (lens side, 2.6 up, warm white, 22 cd, no range limit) so the
face and antlers read from above; the Moose's back stays its own dark coat.

## Swarm fixes (2026-12-19): framing, quake dread, contact gap
- FRAMING (cinematics `camera()`): 'stand' `STAND_CAM` (attacker at its frame edge ~1/6 wide,
  the blast's smoke centre-right), 'watch' `WATCH_CAM` (behind the attacker on its line to the
  crash, head .62 of the half-width off centre, both slots), leap `LEAP_CAM.up` (low crane-back +
  zoom .58: the Bear shrinks to ~13% of the frame in the sky) and `LEAP_CAM.dive` (push-in from the
  blow's spot, grows ~2x onto the victim); `leapSpotX()`. Tests: tests/framing.test.mjs.
- QUAKE DREAD: the dread sits inside the launch window and the launch block re-played Splay every
  frame (the "upright" Moose was its rigid flight pose standing on the ground). The launch-splay
  block skips the dread; the lie-down pose waits until `landAt+QUAKE_MS.throw` on a quake;
  victimReaction gives 'splay' through the throw. Tests: tests/quake-dread.test.mjs.
- CONTACT GAP: the defender reset overwrote the contact push every frame and the combo started from
  `.22+PUSH_BACK`: a 0.9 m jump. `soloView().driven` = `SHOVE`·ease over `SHOVE_MS` + PUSH_BACK·push;
  the contact branch places the victim absolutely from it, the reset skips x during the contact.
  `ctComboBlow` guards with the PREDICTED contact pose, `CT.comboStep` falls back to the first body
  surface the strike meets. Victim x across the contact→combo cut: 0–4 mm. Paid Bear G knock-up
  (`swingClaws`) still lands ~0.7 m off (paw low and to the side): retime its combo contact or the
  take to close it. Tests: tests/contact-gap.test.mjs.

## Reaction pass (2026-12-19; user: "the current reactions are trash"; docs/arcade-shot-log.md "Reaction pass 2026-12-19")
Ten hits logged from lDg1uRG3rrM (Asiatic Black Bear), pyfDUI6MCqE (Don Bison), RRJtkrGi_8I.
A struck arcade quadruped is its STANDING shape: popped up front-end first at the blow (never
ducking its face to the dirt), thrown as one stiff stride pose (legs under it, never folded into
the belly, never a dead-bug), small and dark against the sky, landing far off in dust.
- `Splay.FBX` (both) = the HANG pose (feet by IK, `HANG` goals in tools/blender/reactions.py).
- `Recoil.FBX` (both) = the JOLT: frame 1 front end thrown up, head up and aside; forefeet down
  by frame 12; held leaning away.
- Bear `Brace.FBX` = braced wide stand (arcade black bear 161.5-165.2 s), not the half squat.
- `flightDim` (arena3d-runtime, by `paintFlightSun`): the three arena lights dim by half with
  `soloView().flight` so the thrown victim is a dark shape on the sky (the Moose washed to cream);
  `window.__arkFlightDim` 0..1.
- Clip preview: `cd /home/claude/rig && Q="tex=moose&cam=5.2,1.3,1.6,0,1.1,0" NF=2 TW=480 python3
  clipsheet.py out.png "game/moose/Moose%20Animated.fbx" game/moose/clips Splay` (server on 4180
  in /home/claude/cliplab). The built-in browser's REPL context is SHARED between agents: name
  your tab variable uniquely.
- Not done: landing dust plume / far landing behind the attacker, a landing number, the Shark.

## Attack pass (2026-12-19): the swimmer's rush, the Shark's films on its own model
First renders of the Shark attacking (harness `/home/claude/rig/filmq_s.py`: `WHO=shark` picks
it in the session, its solo rival the Bear is the victim; one move per run, G+T with DENSE times
out). Reference: docs/arcade-shot-log.md "Attack pass 2026-12-19" (sharks RRJtkrGi_8I,
5S3E5EYvZt4; Don Bison pyfDUI6MCqE; Asiatic Black Bear lDg1uRG3rrM).
- `rush` (SOLO flag; Shark G/T, Moose G): the coil (`coil` 900 ms) is the attacker coming
  head-on AT the lens: camera `RUSH_CAM` dead ahead, soloView `lunge` = rushK^1.35 over the coil,
  runtime `applyLunge` rush branch dollies to `RUSH_CAM.end` (×scale; `ends` per animal) in front
  of its jaw/head, the cut is on the mouth; streaks on the last half. The Moose gallops its `run`
  clip through it (`sequence.rushed`). Then the GROUND RUSH (`GROUND_CAM`: behind its flank, low,
  zoom .5→.4, aimed at the victim, which is on screen from actionLead) up to `cutAt` (sp.cutAt;
  9999 = until the victim shot). No lunge dolly, no glint in a rush film.
- `flip` (Shark T): from `cutAt` 800 to the contact one low wide two-shot from the victim's far
  side (`FLIP_CAM`), the shark arcing up and over it; `victim:0` (no victim-alone shot).
- Shark T TAIL LASH = the arcade tail move: rekeyed (shark-action-core: 860 ms low charge with
  three tail beats, travel to 4.45 m so the flip happens OVER the victim, contact 1300, length
  2200; mirrors in cinematics `SHARK_CONTACT`/`AUTHORED_LENGTH`, arena3d-core `AUTHORED`), launcher
  `{up:'G',blow:'T'}` + `ending:'boom'`; a launcher into a boom has no second flight
  (`crashAt = launchAt`). Shark G RAMMING BITE = rush combo `{up:'T',blow:'P'}` + pose.
  Shark P: `crash:false` (barrage, then the red-sky throw). S unchanged.
- Shark look: aura rim cool white-blue (`setAura`, `swim`), focus light cool white, lit in the
  stand shot; head-on shots nearer (soloRise 3.9, soloRear 3.5, soloFire/lunge 6.3, gather 6.4);
  stand `STAND_CAM.swim` .5 (the shark ends large in the foreground); pose nearer.
- Tests: tests/attack-pass.test.mjs.

## Blender-keyed clips (2026-12-11; user: "yes do it" to Claude animating in Blender)
Blender runs here as a Python module (`pip install bpy`, 5.3). FBX round-trip
on the pack rigs is exact for rotations (import with
`automatic_bone_orientation=False`, export armature-only, primary Y /
secondary X, `armature_nodetype='NULL'`, frame range = the clip).
`tools/blender/lib.py` (setup, sample a pack clip as the base pose, rotate a
bone about an ARMATURE-space axis through its head, key, export) and one
script per clip that writes straight into `assets/models/*/clips/`:
- `roar.py` → bear `Roar_Quad.FBX` (OPTIONAL `roar`): four-paw roar, 2.5 s —
  gather (head down), thrust (neck/head up), jaw ~30° with flutter, head
  shake + chest heave, close, settle. The victory plays it at the howl cue
  (victoryGesture drops to .32 and leaves the jaw alone); jaw cap .55 while it
  plays. Bear armature space: muzzle −Y, up +Z; head UP = −X, jaw OPEN = +X.
- `charge.py` → moose `Charge_Antler.FBX` (OPTIONAL `charge`): the pack's
  Loco_Run blended in (pelvis kept in place), head/neck down with antlers
  levelled, hook up at frame 26 (= MOOSE_CONTACT G 830 ms), recover; 45 f.
  The moose G move plays it scrubbed by the procedural clock (`procClip`);
  the score still carries travel/lift/pitch, its bone layers are dropped.
- `moose_moves.py` → the Moose's other strikes (same lengths/contacts as
  `MOOSE_CONTACT`; frame = 1 + ms·0.03): T `Antler_Sweep.FBX` (wind left,
  low sweep through to the right, rack tilted, legs IK-planted), P
  `Rear_Stomp.FBX` (sinks, rears about the HIPS — not the hooves, which threw
  the body backwards — forelegs fold and reach, two-hoof slam on contact,
  hind hooves held by CCD IK), S `Leap_Drive.FBX` (the pack's JumpStand
  retimed onto the score, its forward root motion stripped, its own flight
  kept, antlers driven down at contact). Runtime `MOOSE_AUTHORED` maps each
  move to its clip and says how much of the procedural score's body staging
  stays on top (P and S carry their own pitch/lift: scale 0).
- (superseded by reactions.py, per species) `recoil.py` → `Recoil.FBX` for both animals (OPTIONAL `recoil`): the
  contact reaction in a film. Frame 1 is the full recoil (the hit-stop holds
  it): head snapped back and to one side, chest up, forelegs off the ground,
  hind hooves braced by IK; the victim cuts straight into it at contact
  (`native('recoil',0)`) and the additive flinch bones stand down while it
  plays (the pivot's nose-up flinch stays).
- `bear_moves.py` → the Bear's T `Claw_Swipe.FBX` (on all fours: weight
  onto the left, right paw cocks out wide and rakes across at muzzle height,
  other paws IK-planted; 1.6 s) and S `Twin_Maul.FBX` (the pack's rear-up
  retimed, then a left hook and a bigger right hook while standing — the
  right hook reaches furthest, so the measured contact lands on it — then
  down; 2.7 s). `NoahsArena3DCore.AUTHORED_MOVES` swaps them in for the
  pack's T/S clips when packed; the runtime still measures each contact
  from the clip and STAGING retimes it (T recover 1.5×). The pack's three
  stand attacks all reared and slammed; P keeps the pack's High Paw Strike.
- Bear G `Bull_Rush.FBX` (2026-12-14): the pack's Loco_Run in place, a
  gather, then a pounce (forepaws high, jaws open) as the contact; the film
  plays it as the move (the run-clip stand-in only when it's absent).
- BEAR MOUTH (2026-12-14, user: "its just a bunch of red lines"): the lip
  curtain (faces joining the lips) is found at load by opening the jaw 32°
  and taking every muzzle face that stretches > 2.2× (`lipCurtain`); the old
  dark-texel test missed the red-textured ones. Front-facing ones near the
  middle are not drawn (teeth + bag show through), the rest are a flat unlit
  throat colour (no facet stripes). Our own teeth (canines + incisors, head-
  and jaw-weighted), tongue and a dark throat plug (`buildTeeth`, sized from
  the curtain's box) show with the bag only while the jaw is open. Clones copy
  the material ARRAY but share the geometry groups: the two lip materials are
  re-appended on every clone (`lipMats`), or their groups draw nothing (that
  was the hole through the head). `?lipdebug` paints them magenta / green.
- PAPER-THIN FIX (2026-12-14, user: "paper thin effect after being hit"):
  the rigs' `RigRoot` binds at scale (−1,1,1); the pack clips AND our Blender
  clips carry scale tracks (+1). When two blended clips didn't both carry a
  bone's scale (the tuck has no root tracks), the mixer filled the rest from
  the binding's original (−1) and the root scale passed through ~0: the
  launched body went flat as card. The loader drops EVERY `.scale` track
  (no bone ever scales); the root now stays at its bind −1 (renders right).
- Roar head shake is a YAW (was a roll about the muzzle axis: "the jaw looks
  tilted").
- Moose Special softened (2026-12-12): the source leap dives 50° nose-down;
  the pelvis is levelled to ≤ 20° through the contact, the arc is lowered
  (×.55–.62 of the source's lift) and the contact maps to the source's
  landing, so it comes down antlers-first onto the victim.
- ROOT MOTION: the pack's JumpStand and Loco_Run walk `RigRoot` metres
  forward, and the runtime's root anchor doesn't catch it, so the contact
  placement (`extent` over every bone) measured the root as the leading tip
  and parked the attacker metres short. Every keyed clip pins `RigRoot` to
  the idle pose; `/tmp/rootm.py`-style check: root max must be 0.
- `lib.py` also has `rot_about` (rotate about any armature point), planar
  CCD IK `ccd(arm,chain,effector,target)` and `env` (eased key curves).
Dev: `window.__arkReviewMoves='S'` (any of G/T/P/S) picks the review films.
Previews: `/home/claude/cliplab/view.html` (three.js, one clip on a model,
`tex=bear`, `cam=x,y,z,tx,ty,tz`) + `/home/claude/rig/clipsheet.py`. Dev:
`window.__arkReviewAs='moose'` runs the cinematic review with the Moose
attacking. A proper bear mouth interior was tried (procedural palate/teeth/
tongue) and dropped: the head mesh's lip faces form a curtain over it; the
jaw stays capped near 30° with the existing MouthBag + inner-lip paint.

## Delivering work to the user
- The user runs the game on his Mac from `~/Desktop/animal-arcade`. When that
  folder is connected to the session, apply commits there directly
  (fetch a bundle + `git merge --ff-only`); he starts the server himself.
- Otherwise deliver a git bundle whose ref is the branch name
  (`git bundle create x.bundle <base>..<branch>`; never `..HEAD`).
- Active branch: `menu-feel-integration-20261122`, pushed to GitHub as
  draft PR #13 (stacked on #12). Keep it a draft; never merge without asking.

## Attack film grammar (from the 2026-11-24 reference footage)
Timed from Brown Bear vs Great Hornbill (video_5 13.8–22.8 s). The original
never leaves its arena: the stage is the battle stage; only the fire void and
the launch's red sky are effects. Deliberate departure (user-forwarded
reviews, 2026-11-25): the blow lands in a two-fighter CONTACT shot (step 4b).
1. Title: white ray burst, low profile push-in on the attacker in the arena
   (aura on, roar), rank + move name; fades to white.
2. Head-on low shot of the attacker coiled → one-frame flash cut as it rears
   (Guts: it runs at the lens through speed streaks instead).
3. Strike: signature moves ('fire') burn in front of a fire void; a 4-point
   claw glint flares on the highest front paw at the top of the swing.
4. Lunge: the camera dollies toward the live head bone (stops 2.7 units
   short, no cropped cheek).
4b. Contact: hard cut to a 3/4 two-shot from live bounds, attacker placed
   against the victim, rigs frozen for the hit-stop, 15° tilt, 40 ms flash.
5. Launch: victim alone under a red sky (forest re-lit red), blown AWAY from
   the lens (reference 19.9–20.5). The blow lands ON the victim: a star burst on its body (and
   Technique's claw slash, projected onto it) in the first 240 ms. Every
   launch is a roll about the body's length that ENDS ON ITS SIDE (never an
   end-over-end flip balanced on its antlers). Guts 'skid' (≤0.6 m, bounce,
   skid; 100 ms hit-stop), Technique 'roll' (1.4 m, 1¼ turns + yaw; 110 ms,
   12° tilt), Power 'blast' (starts upside-down, 1½ turns; 135 ms, 18° tilt,
   slam + bounce). Blob shadow below. Flashes are crisp (≤ ~100 ms).
   The Bear's Guts film plays its RUN clip (its attack clip rears upright).
6. Landing: cut to the arena wide, the red light fading back to day (400 ms); body-first into the knockout clip's
   lying end pose; dirt spray; a survivor holds 450 ms then gets up (700 ms) by playing
   the knockout fall BACKWARDS (a crossfade squashed the body flat);
   ONE damage number pops on the victim (projected from 3D, 950 ms); red total
   under its health clears before the return cut. Numbers display ×50
   (`DISPLAY_SCALE`, display only — rules unchanged).
7. Return to the two-shot.
All Bear and Moose moves are films (`SOLO` in `combat-cinematics-core.js`,
strike style 'fire' | 'charge' | 'slash'). `event.film===false` forces the
older shared-frame grammar (fallback for animals with no film entry; the
tests use it to keep covering that path). The DOM overlay follows the 3D
film clock (`NoahsArena3D.getSequence()`), so text never drifts off shots.

## Victory grammar (USER DECISION 2026-11-26: winner faces the camera)
Dark dip → PERFECT! (only if the winner is unhurt, `event.perfect`) → You win!
(SOLO human) / You lose… (CPU won) / P1|P2 wins! (DUEL) within ~0.3 s.
The winner is planted at centre stage (`victoryApproach`: travel 2.02 → x=0,
depth .6, turn π/2) squarely facing the lens from frame one, on all fours in
its idle (no walk-in, no turn), and roars. ONE low-angle front shot
(`VICTORY_SHOTS=[['vicHold',0]]`) eases in slowly over the whole victory —
no cuts, no wide pull-back. It is aimed above the head (ty 1.55, Moose 1.85
and further back) so the thrown-back head / rear-up stays clear of the banner.
REMATCH / MODE SELECT (`.combat-finish`) fade in 1.2 s after the banner over
the held winner (`data-vic-controls`). The earlier reference grammar (profile
walk-in, vicSide → vicFront → vicRoar → vicWide) was replaced at the user's
request after two reviews. Never zero one Euler axis of the winner's
orientation: its leaned 90°-yaw quaternion is gimbal-locked (rolled the Bear).
Aura = Fresnel rim injected ONCE per material (materials are cached and
outlive actors; a second injection redefines `uAura`, the shader fails to
compile silently and the body vanishes) + small embers on the upper body.
A T-pose guard pulls any foreleg flung past the body's side back in. Sign
convention: +θ about the body's forward axis pulls a RIGHT-side paw in, so
key-pose armOutR is −θ and armOutL is +θ. Jaw cap: ~29° when our roar drives
it, ~12° for source clips (wider stretches the lip mesh into a striped panel).

## Retro skin + arcade flow (2026-12-18, helper/ui-restyle; user approved the style board)
Board: claude.ai artifact BYihT5Qq8HtF1BkFa1ewfo (Design canvas; Main, Settings, Battle,
Flow1–Flow9). Project doc `claude/ui-style-board-20261218.md`.
- `src/retro-skin.css` loads LAST: Michroma for every word and number (user: "no more 8 bit
  font"; it overrides Press Start 2P / Bartle / Play / Arka Round), Japanese subtitles in
  Dela Gothic One (kana subset, `.ark-jp`), ink / cream / sunset gradient, clipped corners.
  Menu panels sit in a right-hand column over the untouched painting; the battle HUD gets
  sunset slanted bars and clipped strength plates (CSS only; combat files untouched).
- After PLAY: `src/arcade-flow-core.js` (pure, tests/arcade-flow.test.mjs) +
  `src/arcade-flow.js` (screen 'FLOW'): [PLAYERS] → STRENGTH (solo) → ANIMAL / STRONG /
  MIRACLE from the binder (per player in versus; G picks, Y = keep / no card) → READY (OK!)
  → ROUTE (solo) → OPPONENT → TUTORIAL → `NoahsCombat.start({mode,picks,cpuAim})`.
  Enemy strength only sets `cpuAim` (.3 / .45); rules unchanged. The mode menu's 1P/2P skip
  PLAYERS; post-match MODE SELECT opens the flow with PLAYERS.
- Backdrop: one of `assets/stages/{city,jungle,beach}.mp4` (our own loops from the user's
  stages folder, 1280×720, 8 s, no audio) per game, never the same twice in a row, held for
  the whole flow (`#akf-backdrop`, outside #ui so it never restarts); poster under reduced
  motion. The battle keeps the live 3D arena.
- `window.__arkClassicFlow=true` restores the old animal-select path (the older smoke
  journeys set it; `arcade-flow-1440x810` covers the new one).
- Desktop layout only: the flow is a 16:9 stage scaled to fit, so phones get it letterboxed.
- LIVE 3D ANIMALS in the flow (user: "the actual 3d model animal ... like the actual game"):
  `src/flow-models.js` (`NoahsFlowModels`) draws the real model into every `[data-akf-model]`
  box (card steps' big hero, OK!, route and opponent cards, opponent rows): one transparent
  canvas `#akf-3d` (z 15, above the UI, scissored per box), idle clip, slow sway, own lights;
  the paid Bear roars on OK! (`data-akf-roar`, only with a native mouth). Loads through
  `NoahsArena3DLoader.loadPacked/loadBundled` (its own copy, disposed when the battle
  starts; preloaded from `begin()`). Off under ?no3d / `__arkNoPacked` / `__arkFlowNo3d` /
  no WebGL: the portrait <img> stays. Pose 'hero' faces right, 'opp' left (turn ±.85 rad).
- ARCADE CARD-SCREEN ANIMAL (2026-12-18, from the user's 2:38 PM recording 12-25 s, Bengal
  Tiger; user: "analyze ... why their animal looks better on the menu"): the arcade shows
  the animal BIG, floating, seen from HIGH ABOVE (~26-32 deg down), mostly side-on with the
  head toward the lens, PROWLING (a slow walk in place, not an idle), lit flat and bright
  from the front with no dark side or coloured rim. It arrives under a white scan flash,
  red rings and sparks while Health/Strength count up from 0; while Strong/Miracle cards
  are scanned it stands in a white glow that hugs its body. Ours: `ELEV` 26, `TURN` ±.85,
  `GAIT` {bear: walk ×.55} (the Moose's pack walk rolls its body: idle), camera distance
  solved from the turned model's box corners (96%), hemi 1.45 + white key 1.9 + top .8,
  exposure 1.04; `data-akf-arrive` (scale .55→1 over 420 ms + `.akf-arrive` flare/rings/
  sparks, ANIMAL step), `namePlate(id,true)` count-up (900 ms), `.has-aura` + a
  drop-shadow glow on the `#akf-3d` canvas on STRONG/MIRACLE steps. Reduced motion: no
  burst, no glow, no count-up, no sway.

## Round flow (2026-12-22; user: "LOOKS NOTHING LIKE THE ORIGINAL"; docs/arcade-shot-log.md "Round flow 2026-12-22")
Everything in a round OUTSIDE the attack film, against Brown Bear y36Y_Ue2Pr0 round 1 (9.4-33.6 s)
and its bout-1 knockout (92-113.6 s). Code in blocks marked `// ── round flow ──`.
- THE WIDE: `WIDE_CAM` {y 2.9, z 9.0, targetY .45} (cinematics core, `wideCam()`, dev
  `window.__arkWide`): the lens above the animals' backs looking ~15° down, so the plain fills the
  frame and the horizon is a strip under the HUD; each animal ~a third of the frame wide, out at
  its own edge. ONE camera for the reels (runtime default), the clash, the tie clash and the cut
  back ('returnWide'). Slow drift ±.3 m / 11 s between films (off: reduced motion, `__arkNoDrift`).
- Plains ground `GROUND_LIFT` [2.7,3.5,6] (forest-arena.js; arcade khaki ~(122,109,60), ours was
  (55,42,10)); dev `__arkGroundLift`.
- `wideKey` (runtime): warm directional light from the lens, `WIDE_KEY` 1.2, on only in the wide,
  the spin close-ups, 'clashIntro' and 'watch'; film shots keep their own light. Dev `__arkWideKey`.
- Spin close-ups: one each (`SPIN_MS` 1720), then the wide until the reels stop. A quick power
  lock is HELD (combat-ui `commitSoon`, `NoahsArena3D.spinLeft()`) until the second close-up has
  played; not on a tie reroll, under reduced motion or in 2D. Rules/result unchanged.
- FIGHT! first; the coin + label fade in .95 s later (arcade-skin.css, display only).
- `SOLO_MS.ret` 1000: the cut back holds on the wide ~1.5 s before FIGHT! (arcade 1.4 s).
- Victory: lens 5.2 m in front of the Bear (Moose 6.4), easing in 1 m; the loser is hidden
  (winner-faces-camera stays: user decision). The old dashed deck rail across the arena is gone.
- Harness IN THE REPO: `tools/rig/serve.sh` (:4176), `tools/rig/flow.py OUT [s]` (solo bout on the
  3D models, virtual 12 fps clock, stills + events.jsonl; jsDelivr is routed to a local
  `npm i three@0.180.0` at /home/claude/three-local: the CDN is blocked in the cloud workspace),
  `sheet.py`, `beats.py` (beat sheet with the arcade beat described under each frame). Always
  inside `flock /tmp/render.lock`. Tests: tests/round-flow.test.mjs.
- Not done: the arcade's big ROUND n banner at a bout's start, its profile → head-on → low-close
  victory cuts and blue-sky outro (user decision keeps ours), a slide-in for the reels, the
  always-on fire aura (ours is the streak/trait aura), animal spacing on the marks (±2.02 kept:
  the films measure from it; the closer lens does the spreading).

## Bear rebuild (2026-12-19, redone 2026-12-22; user: "LOOKS NOTHING LIKE THE ORIGINAL ... SHOULD BE NEAR IDENTICAL")
Each Bear film replicates ONE arcade bear attack shot for shot (shot lists and what still
differs: docs/arcade-shot-log.md "Bear rebuild"; `SOLO.bear.*.film`, camera() and the runtime
key the Bear framings on `timing.film`; code in `// ── bear rebuild ──` blocks).
- G `nadare` = Brown Bear Nadare Breaker (y36Y 84.5-99.8): head-on on all fours (ONE camera,
  `coil` 600, no flash cut, `lunge` 240) → victim alone 500 → ram (`pressure` 700) → `NADARE_BEATS`
  (`combo.beats` overrides a kind's beats): up 250 / sky 670 / gather 1500 / NEW `fall` 1370
  (the falling victim's view straight down at the Bear, act 'hold') / smash 960 → rocks
  (`crashMs` fly 280, boom 2450, watch 2070; own crash zoom and `NADARE_WATCH`).
- P `batting` = Brown Bear Batting Bear (186.9-196.4): head-on rise 1.83 s (free: `coil` 520 +
  STAGING.P wind-up ×.42; paid: showcase = roarStand `showcaseFrom` 500 at `showcaseRate` .7) →
  white → same shot (`rearMs` 470) → white → fire void → face into the lens → NO contact two-shot
  (`launchDelay` 70, shot stays 'lunge', flash) → ONE fixed side-on wide (camera 'launch' for
  batting): red arena, the victim drops in from the top, lands right of centre, total only.
- T `leap` = Giant Panda leap (pbzFslAMQBY 16.5-29.5) and S `boulder` = Asiatic Black Bear
  boulder drop (lDg1uRG3rrM 128.4-146): SCRIPT films (`sp.script` = beats; `timing.script`,
  comboKind 'script'): no opening strike, no contact, no hit-stop, neutral `blocking`.
  `scriptView` stages each beat (attacker place `combo.aX/aY/aYaw`, `script.rock`, `script.lines`),
  `scriptCamera` frames it; a beat's `clip` = [paid take, free clip] ({key, from|lead, rate, loop});
  `hit` + `chips:false` = not a blow on the victim; `dust`. Both end in the explosion where the
  victim stood (`SCRIPT_AT`, `boomMs`) and the attacker big in front of the smoke. Runtime:
  script clip picker, placement, `paintScriptRock` (`ArkScriptRock`), hit anchor for the lines.
- `event.rebuild===false` plays the Bear's pre-rebuild rows (`SOLO_LEGACY`): the fixture the
  shared-grammar tests (launcher+quake, showcase+POV+boom, rush+pose) run on. The paid leap
  (`LEAP_MS`, shots leapCoil/leapUp/leapDive) is no longer used by any film.
- The paid Bear's takes (PREMIUM_FILMS G/P, the first clip of each script beat) were set on the
  paid rig on 2026-12-19 but NOT re-verified after the redo (the pack was not in the workspace).
- Harness (in the repo): `tools/rig/serve.sh` (:4174), `tools/rig/film.py tag MOVE [W]` (classic
  flow, virtual clock, three.js from a local npm copy when the CDN is blocked: `npm pack
  three@0.180.0` → /home/claude/three-local; `STEP`/`FROM`/`TO`, `T=ms,..`, `SBS=1`, `NOPREM=1`),
  `sheet.py`, `bearshots.py` (arcade shot tables), `sbs.py` (our frame per arcade shot, labelled).
  Sheets: docs/sheets/bear-*.jpg. Tests: tests/bear-rebuild.test.mjs.

## Moose rebuild: four replicated arcade films (2026-12-19/22; user: "looks nothing like the original, should be near identical")
ONE arcade attack per Moose move, rebuilt shot for shot (docs/arcade-shot-log.md "Moose rebuild
2026-12-19": shot tables with arcade times). The playlist has no deer/buffalo/rhino; sources are
Don Bison pyfDUI6MCqE and African Elephant ERS-rOofV3E (same uploader).
- G ANTLER CHARGE = bison Lv.1 18.5-30.4 s: gallops at the lens, passes it, the blow, sky, lands in
  dust, head-on with the light on its rack, its HERD comes from the horizon, a face flash, the herd
  tramples the victim (4 bounces), dust fills the frame + total.
- T ANTLER SWEEP = elephant lifter 23.4-34.0 s: head down, scoop before a wall of fire, the victim
  up on the rack, held and shaken 2.7 s, flung, sky, fall, far dust blast + total, the stand.
- P REAR STOMP = bison Lv.3 Great 150-162.4 s: showcase burning to white, the ground bursting into
  light under the victim, a pillar, red sky with rock chips, our Earth: ring of light, fire wraps it.
- S LEAPING ANTLER DRIVE = bison ram-and-carry 208.75-223.5 s: paws, rams (tight travelling
  two-shot), gallops with the victim on its rack, runs off, a streak round our Earth, arrives,
  passes the lens, push-in on rocks, hits them, burst + total, rubble, trots back to the lens.
- `src/moose-films-core.js` (`NoahsMooseFilms`, pure): `FILMS[move]` = shots {n, ms, beat, cam(k,ms),
  a(k,ms), v(k,ms), fx(k,ms), hits, chips, land}; ATTACK FRAME: X from the attacker's mark (-2.02) to
  the victim's (+2.02), Z toward the lens, yaw 0 = facing the opponent, pi/2 = the lens; clips are
  scrubbed by time (`clip`, `t` s, `loop`); `v.attach` hangs the victim from the attacker's RigHead.
  `plan(move)` / `PLANS`, `view(move,ms)`, `SOURCE`.
- Cinematics core (blocks marked `// ── moose rebuild ──`): `mooseFilm(event)` (Moose attacker, not
  Miracle/Gold; `event.mfilm===false`, `rebuild===false`, `film===false` opt out to the old
  SOLO.moose grammar, which also serves reduced motion), timing `{mfilm, shots, blows,
  tallyWindows}` with actionLead = the title's white (no coil), landAt = the arcade's total; shot
  names `mf<Name>`; soloView `.mfilm` = the view; camera mirrored by slot, always `snap`. A KO goes
  from the last shot to the win; a Resurrection holds it for the banner.
- Runtime: `src/moose-film-runtime.js` (`NoahsMooseFilmRuntime.create(ctx)`, made by `mfilms()` in
  arena3d-runtime): `advance` (clips, cues, hand-back at returnAt/victoryStart), `stage` (placing,
  herd = 6 `makeActor` clones, dust pool, rack glow, light beams + chips, anchors), `planet`
  (own scene: art-stage `makeEarth`, ring, fire shell shader, orbiting streak; rendered instead of
  the arena while `fx.planet`), `frame` (clean-up). The procedural IK/look-at layer is off in a film.
- Clips (tools/blender/moose_films.py, `pip install bpy --break-system-packages`): `Antler_Lift.FBX`
  (OPTIONAL `lift`; seconds = `LIFT` in the films core), `Ram_Run.FBX` (`ram`, one gallop cycle,
  rack levelled). Stand-ins if missing.
- Harness IN the repo: `python3 -m http.server 4175` from the repo root, then
  `flock /tmp/render.lock python3 tools/rig/mfq.py TAG MOVES 640` (`PAIR=1` = frames at the
  arcade-paired moments of `tools/rig/pair.py`; three.js served from a local npm copy in
  /home/claude/three180 because the cloud workspace cannot reach jsDelivr); `pair.py MOVE TAG`
  builds /home/claude/sheets/moose-<MOVE>.jpg (arcade cell above ours when
  /home/claude/sheets/ref/<MOVE>.jpg exists, never committed) and docs/sheets/moose-<MOVE>.jpg
  (our frames + the arcade shot in words). Tests: tests/moose-films.test.mjs.

## Identical pass (2026-12-25; user: "make it identical", which settles the reel-speed question)
- Reels at the arcade's cadence: `STEP_MS` 67 (was 155), tiebreak 50, jammed 42 (match-state-machine).
  Stopping on a chosen face is now close to luck, as in the arcade. Balance was tuned at 155:
  re-run `scripts/pace-sim.cjs` before changing rules around it.
- A bout opens on a big ROUND n banner (n = the bout; FINAL ROUND on the decider), then the reels
  come up from the bottom and FIGHT! lands: `ROUND_LEAD_MS` 1200 (a flow lead on round 1's attack
  spin: nothing can be locked in it), `.ark-round-banner`, `.is-bout-start` (arcade-skin.css, end).
  The HUD centre reads ROUND <bout> (the arcade's "round" is our bout); the BOUT tag is gone.
- Bear move names: T SKY POUNCE (the leap), S BOULDER CRASH (the boulder drop). Provisional: the
  user may rename them.
- Batting Bear head-on rise: camera back (9.4 H) so the standing head is in frame; the lens light
  (`wideKey`) is also on in soloRise / soloRear / showcase (the front was in shadow).
- Later the same day (items 1-3): paid Bear re-verified on rendered frames in the rebuilt T (leap) and
  S (boulder) films: its takes play (private-assets staged from the Mac into the workspace, never
  committed). `sculptedRock()` (arena3d-runtime): the Special's boulder and the Gold art's pound rock
  are a fine mesh with averaged (smooth) normals, vertex-dark hollows and a grit texture. Script
  'stand' camera back (7.2 H, x1.28 paid) so the standing head is in frame. Moose: `HERD` 12 in two
  ranks (was 6); the lifted victim hangs level on the rack (Splay, roll -1.15); `redSkyCanvas` is
  brick red to the top (was crimson-violet above the horizon). Paid G and P films not re-rendered.
