# Phase 4 — Digital cards and battle binder

## Scope and reference

The original arcade accepts up to one Animal Card, one Strong Card, and one Miracle Card per loadout. The Animal card selects the fighter; Strong improves fighting skills; Miracle adds a special effect. We preserve that three-part concept while inventing our **own** cards, names, balance, art treatments, and frontend.

Reference material:
- [Bandai Namco Animal Kaiser+ — How to Play](https://bandainamco-am.co.jp/am/vg/akplus/howto/)
- [Bandai Namco Animal Kaiser+ — Deckbuilding](https://bandainamco-am.co.jp/am/vg/akplus/recommendeddecks/)
- [Bandai Namco Plus operations manual, 2024, section 5-2-1](https://www.bandainamco-am.com/Ecommerce/Site/Content/PDFs/AK_PLUS_MANUAL_09.25.24.pdf)

## What ships in Phase 4

- **MY CARDS:** a 12-card collection with Owned/Locked states, counts, Animal/Strong/Miracle filters, and unlock progress.
- **BINDER:** edit a legal three-card battle loadout (Animal + optional Strong + optional Miracle) for Player 1 or Player 2. Each local player has an independent equipped deck but shares the same browser collection.
- **Starter set:** Blue Tiger, Golden Lion, Fang Standard, Oaken Guard, Falling Star, Dawn Chorus. Six additional Strong/Miracle cards are hidden until earned.
- **Rewards:** one random previously unowned card when a complete match ends, with duplicates after the catalog is unlocked. A reward is granted **once per finished match**, even if the victory screen rerenders. Rematches can earn new rewards.
- **Battle use:** select Tiger/Lion in Play, and that Animal card is automatically equipped for the active player. Strong boosts the damage of its matching attack feature (G/T/P); Miracle adds damage if the successful power result is ✦. Forest/sun Miracle affinities are a prototype-only matching bonus. Solo CPU currently does not draw card bonuses from your local binder.
- **Persistence:** localStorage saves ownership, player loadouts, and total completed duels. Browser reload preserves state on the same device/browser. Valid JSON export/import backs up or transfers the collection manually; imported IDs, inventory sizes, card types, and deck references are checked. An unavailable storage API falls back to session-only memory.
- **Accessibility:** cards have labels, equipped states, explicit Locked status, keyboard-operable controls, and a responsive two-column mobile grid.

## Honest limitations

This is **not a cloud-synced online binder yet**. There are no accounts, server, login, payments, real-world scanning, trading, online matches, or in-app purchases. A browser wipe can erase local saves if no backup was exported.

The twelve Noah's Arkade card designs and all effect coefficients are **original provisional values**, not reconstructed official Animal Kaiser card datasets. Additional historical effects will be researched and tested before any fidelity claim. Card art for the two animals reuses Noah's Arkade's existing original portraits, not proprietary card imagery. Strong and Miracle use CSS ornamental card fronts.

## Relevant implementation

- `src/cards-core.js` — catalog, safe local save schema, player decks, reward distribution, import/export, normalized combat modifiers
- `src/cards-ui.js` and `src/cards.css` — collection, deck management, responsive cards
- `src/prototype.js` — selected animal sync to a player's deck
- `src/combat-engine.js` — Strong/Miracle effect application with strict caps and result event details
- `src/combat-ui.js` — real effects and post-KO card reward
- `tests/cards.test.mjs` — catalog, saves, equip/validation, rewards, effects, anti-overflow behavior
- `tests/browser.smoke.mjs` — desktop and phone collection, save persistence, binder edits, completed battle reward and navigation

## Next milestone

1. Retune Strong and Miracle effects from additional verified gameplay and card references; introduce real activation/move sequences.
2. Finish card-front artwork/rarity material families (Doodle, Porcelain, Chrome) in Phase 5 **without modifying the approved main-menu painting**.
3. Introduce opt-in accounts, server-side inventory, cloud sync, and access controls in a future networked release. Do not claim local browser saves are synced across devices.

## Card effects v2 (2026-11-28, user chose "card effects + binder")

Every card now does something of its own, through rule hooks in
`combat-engine.js` (`cleanEffects`; each number clamped) fed by data in
`cards-core.js` (`effects`, `rules`, Miracle `fits`). Original values.

| Card | Effect |
|---|---|
| Animal cards | G/T/P levels 1-5 (total 12), the move-level multiplier on that attack (×0.75 / 0.90 / 1.05 / 1.20 / 1.40). Bear G4 T3 P5 · Moose G5 T3 P4 · Shark G3 T5 P4 |
| FANG STANDARD | Power +8 |
| OAKEN GUARD | Guts +7; Guts hits taken −8 |
| WIND DANCER | Technique +9; wins any power tie when you chose Technique |
| EMBER CLAW | Power +11; an extra P on your attack reel |
| IRON HEART | Guts +10; Resurrection returns on 40% (not 25%) |
| FALLING STAR (fits Bear) | ✦ +10; a second ✦ on your power reel |
| DAWN CHORUS (fits Moose) | ✦ +9; each new round heal 8 while at half health or less |
| STORM BELL (fits all) | ✦ +14; your ✦ breaks through Focus Guard |
| TIDAL WISH (fits Shark) | ✦ +12; Technique hits taken cut by 40% |
| ECLIPSE OATH (fits all) | ✦ +15; at ≤ 1/3 health your power reel is only 40 / 50 / ✦ |
| STATIC FIN | Guts +7; SLOT JAMMER: after you land a Guts hit the opponent's next number reel runs at 95 ms with static |
| TWIN HORN | Power +5; ALL DOUBLING: once a bout, your first Power attack doubles its number (30 → 60) |
| STILL WATER | Technique +6; ZERO REVERSAL: one 10 on your number reel is a 0; landing it beats any number but ✦ and hits with their number |
| SUMMIT ROAR (fits Moose, Bear) | ✦ +11; ALL BIG on every tiebreak reroll: your 10 / 20 become 40 / 50 |

- A Miracle on an animal it does not fit still adds its ✦ damage, but no
  special effect and no +4 compatibility bonus.
- Reel cards change that player's own strip (`battle.reel(player, phase)`);
  the arcade flow takes one strip per player; the CPU draws from its own.
- Solo CPU fighters bring a fitting deck (`CPU_DECKS`): Bear Fang + Falling
  Star, Moose Oaken Guard + Dawn Chorus, Shark Static Fin + Tidal Wish.
- Tidal Wish joins the starter set so every animal has a fitting Miracle.
- In fights: a card plate calls out a tie won, Focus Guard pierced or a hit
  cut by a guard card, on its owner's side; Iron Heart shows under
  RESURRECTION!; a mend shows under the health bar at the round start.
- Binder: G/T/P level pips, each card's rules, Miracle fit for the equipped
  animal, and an IN BATTLE summary of the loadout.
- Tests: `tests/card-effects.test.mjs`.

## Reel strips, slot modifiers, passives, damage (2026-11-28)
User chose to build all four parts of a forwarded combat spec, with 8-slot
strips at 155 ms and ✦ kept as Gold Change. Rules in `combat-engine.js`;
timing in `engine/match-state-machine.js`. Tests: `tests/slot-modifiers.test.mjs`.

- **Strips.** Fixed 8-slot circles stepped in order, so a stop can be timed.
  Number strip `10 30 50 20 40 10 ✦ 30` (✦ sits between a 10 and a 30).
  Type strips: Bear `P G T P G T P G`, Moose `G T P G P G T G`,
  Shark `T G T P T G P T`. Cards still add faces.
- **Cadence.** 155 ms a symbol; 115 ms on a tiebreak reroll; 95 ms under
  SLOT JAMMER (per player).
- **Stakes beat.** After both G/T/P locks, 700 ms before the numbers spin:
  each side's `LV.n MOVE NAME` punches in under its health bar and its
  G/T/P pip lights. Nothing can be locked in the beat (scripts calling
  `NoahsCombat.stopSlot()` skip it).
- **Damage** (internal units; shown ×50, so on multiples of 50):
  `base × level × slotPower × tiebreak × gold × passive`, base G 42 / T 40 /
  P 44 plus Strong/Miracle damage. slotPower = 0.85 + win×0.45/100 +
  max(0, win−lose)×0.25/100 (✦ counts 60, a doubled number up to 100;
  a Zero Reversal uses the loser's number). Tiebreak +25% a tie (cap 2×).
  Gold Change ×1.25 on every ✦; Super Miracle ×1.35 when the ✦ ends the bout.
  Focus Guard, guard cards and Resurrection apply after; the blows always
  sum to the damage.
- **Passives** (one per animal, shown beside the name, lit when active):
  Bear DESPERATION +20% at ≤ 30% health; Shark BLOODTHIRSTY +15% while the
  opponent is below half; Moose ALL BIG SURGE: once a bout, dropping below
  40% makes its next number reel All Big.
- **Pills** over a side's reels: SLOT JAMMER, ALL BIG, ALL DOUBLING ×2,
  ZERO REVERSAL. Clash: a doubled number shows ×2!; ZERO REVERSAL! call-out.
  The attack film calls out reversal / doubling / passive over the title and
  jammer / surge after the landing.
- **Solo CPU** aims: it lands its highest number (never ✦) 30% of the time
  (+10% a bout, less when jammed), otherwise wherever its reel is.
- **Balance sim (2026-11-29, 3,000 solo runs each, Bear starter deck):**
  clears the 3-bout run: button-masher 2%, decent timing 67%, expert 94%
  (yesterday's build: 12% / 71% / 89%). ~5.5 exchanges a bout. ✦ lands on
  55–65% of a skilled player's hits.
- Fixed on the way: the film's event copy (`arena3d-core battleEvent`) never
  carried the card fields, so tie-broken / guard / pierce / Iron Heart
  call-outs could not show in a real match. It carries them now.

## Rare finishes (2026-11-28)
Cosmetic only: a finish never changes a rule or a number.

| Finish | Odds per won match | Card face | 3D coat |
|---|---|---|---|
| DOODLE | 16 % | ruled paper, ink border, crayon hatch | flat crayon tones + ink outline (inverted hull on the skin) |
| PORCELAIN | 7 % | white glaze, cobalt art | blue-and-white glaze, soft gloss |
| CHROME | 2.5 % | polished steel, sweeping glint | mirror steel reflecting a studio sky / dark floor |

- `rollFinish(value)` checks the rarest band first; `grantFinish(animalId, rng)`
  never grants a duplicate. A won match rolls for the winning side's animal
  (Solo: only on a cleared run). The result screen names a find.
- Each side wears at most one finish, on its equipped Animal
  (`setFinish(side, finish)`; `getFinish(side, animalId)` is `standard`
  unless that animal is the one fighting). The Solo CPU always fights
  standard.
- Binder: FINISHES n/3 chips on each Animal card (unfound ones read ???);
  pressing a found one wears it. DEV · UNLOCK ALL FINISHES (in the backup
  section) adds all of them for testing.
- 3D: `applyFinish(actor, finish)` in `arena3d-runtime.js` swaps each mesh
  to finish materials built from its own (textures repainted on a canvas,
  normalised to that coat's light/dark range), cached per slot + material,
  so a mirror match never shares a coat. The source material is kept in
  `userData.arkBaseMaterial`. Gold Change and the aura rim still apply.
- Tests: `tests/finishes.test.mjs`, smoke `binder-finishes-1440x900`.

## Cards v3 (2026-12-15): types, MATCH, special skill + ULTIMATE, MIRACLE face
Source: Bandai Namco's Recommended Decks / How to Play pages and the operation
manual §5-2 (the Miracle card is "registered in 'Super' in the set slot machine").

| Animal | Type | Special (yellow frame) | Ultimate (with that Strong) |
|---|---|---|---|
| Brown Bear | HEAVY | P | RAGING REAR |
| Mountain Moose | MULTI | G | LEAPING ANTLER DRIVE |
| Great White Shark | SPEED | T | DEEP-SEA FRENZY |

- Strong card on the special skill → ULTIMATE ×1.2 and the signature film.
  EVEN KEEL (`technique:'ALL'`) boosts G/T/P; STARLIT MANE (`aura`) boosts Miracles.
- Miracle cards carry `matchType`. One blue `M` face on the attack reel; M + a
  won power reel = Miracle attack (base 44 + bonus, level 5), ×1.3 on a MATCH,
  and the card's special effect only works on a MATCH. ✦ is the Gold Change mark.
