# Online play: design note (draft, 2026-12-18)

Status: design + a pure prototype module (`src/netplay-core.js`, tests in
`tests/netplay.test.mjs`). Nothing here is wired into the game yet.

Goal: two players on two browsers play a DUEL (first to two bouts) over the
internet, with private rooms joined by a code. Later: accounts, a synced
binder and trading.

## The short version

Our fight is turn-based and the rules engine is a pure function of
(seed, decks, stops). So the right model is **deterministic lockstep**:

1. Both browsers build the same match from the same seed and the same two decks.
2. Each round, each player sends only *which slot their reel stopped on*
   (an index), committed hidden first and revealed after both have committed.
3. Each browser feeds both stops into its own copy of `combat-engine.js` and
   plays its own film. Films are display only; they never feed back into the rules.
4. After every step both sides exchange a short hash of the rules state; a
   mismatch is a desync and the match stops.
5. A tiny relay server holds rooms (code, two seats) and forwards messages. It
   does not run the game.

This differs from a real-time game such as Shopify's BFCM skate game, which
streams player positions through a relay over WebTransport. We have no
positions to stream: one small message per player per reel stop is the whole
traffic, and latency only delays the reveal.

## 1. What must be identical on both browsers

| Input | Where it lives today | Needed online |
|---|---|---|
| RNG | `combat-engine.js:178` defaults `rng=Math.random`; `match-session.js:23` too; `combat-ui.js:86` calls `createMatch` **without** an rng | A seeded rng shared by both (`netplay-core` `makeRng`, sfc32), seed agreed by commit-reveal (`seedFrom`) |
| Rules code | `combat-engine.js`, `match-session.js`, `cards-core.js`, `roster-core.js` | Same version. `RULES_VERSION` string checked in `hello`; bump it with any rule or number change |
| Animals | `NoahsRoster.ids` | Each seat's pick, validated against `roster.ids` |
| Decks / card modifiers | `cards-ui.js:571` `getModifiers` reads the **local** binder (localStorage) | Each seat sends its deck as **card ids**; the receiver rebuilds modifiers with its own catalogue (`deckModifiers` → `cards-core` `modifiersFor`) |
| Mark chance | `MARK_CHANCE` .22, passed by `createMatch` | Part of the rules version |
| Finishes (Doodle/Porcelain/Chrome) | `arena3d-runtime.js:266` reads the local store | Cosmetic. Sent in `deck.finish` so the opponent sees it; no effect on rules |

Where the rng is actually consumed in a DUEL: only `rollChance()`
(`combat-engine.js:196-198`), once per player at the start of each bout
(`reset`) and each new round (`nextRound`, line 441); not on a tie reroll.
`cpuPick`/`selectFrom` (lines 269-285) run only in SOLO. So a duel draws at
most two rng values per round, in a fixed order, and both sides stay in step
as long as they apply the same stops.

The engine's arithmetic is plain `+ - * /`, `Math.round/min/max/floor` on
small numbers: identical in every standards-compliant JS engine (no
`Math.pow`, trig or locale formatting in the rules path).

### Grep: `Math.random` and wall-clock use

Rules path (`combat-engine.js`, `match-session.js`, `engine/match-state-machine.js`,
`cards-core.js` battle parts, `roster-core.js`, `combat-cinematics-core.js`):

- `combat-engine.js:178`, `match-session.js:23`: `Math.random` only as the
  **default** rng. Online passes a seeded one; nothing else in these files
  calls it.
- `engine/match-state-machine.js`: no `Math.random`, no clock. Time comes in
  only as `tick(state, ms)`; reel position is
  `(seed + OFFSETS[p] + floor(t / stepMs)) % count` (line 59).
- `combat-cinematics-core.js`: none.

Outside the rules path (display or local only; fine as long as they stay
there):

- `combat-ui.js:313`: reel `dt` from `requestAnimationFrame` time (capped
  100 ms per frame). This decides *which index the local player stops on*,
  which is exactly the input we send. It never needs to match the other side.
- `combat-ui.js:279-301` (`scheduleAdvance`): the next round starts when the
  local film reports done (`performance.now()`, `ADVANCE_MIN_MS` 1300,
  `ADVANCE_MAX_MS` 10500). Online this becomes a two-sided `ready` barrier (below).
- `combat-cinematics.js:104-106, 121`: the film reads the **loaded clip's
  length** (`NoahsArena3D.getClipDuration`) and `arena3d-runtime.js:352-376`
  measures contact times from the rig (`setMeasuredContact`). Both feed
  `combat-cinematics-core.js:502` `duration()`. So film length depends on
  which model is loaded.
- `arena3d-runtime.js:2873`: `Math.random()` start time for the brace clip (visual).
- `cards-core.js:294, 307`: `grantFinish` / `grantReward` default to
  `Math.random` (post-match rewards, local binder).

### Assets differ between players: the fight must not depend on them

The paid WildMesh assets (premium Bear) can never be redistributed. This repo
is public and they live in git-ignored `private-assets/`. The free packed
Bear/Moose, the bundled Shark, `?no3d` 2D mode and the premium Bear all have
different clip lengths and measured contacts. **So two players will often see
films of different lengths for the same hit.** This is acceptable only because:

- the rules never read anything from the films, clips, rigs or `duration()`;
  `combat-engine.js` takes no timing input at all;
- the round barrier waits for both players' `ready`, so a shorter film just
  waits a little.

Rule for future work: nothing in `combat-engine.js` / `match-session.js` may
ever read a clip length, a film timing, a measured contact or an asset flag.
If a rule ever depends on animation (e.g. "hits during the clash"), it must be
a constant in the rules files, not measured from a loaded model.

## 2. What each player sends per round

**Send the stop index, not a timestamp and not the face.**

- The face (e.g. `50`) is unsafe: `stop()` (`combat-engine.js:298-301`) only
  checks that a power value is one of 0-50/✦ and that ✦ is on the reel. It
  does not check that the number is on that player's strip (a `0` without the
  Zero Reversal card would be accepted). The receiver must map the index onto
  the sender's strip itself (`netplay-core` `valueAt`, which refuses
  out-of-range indices).
- A timestamp would make the result depend on both clocks and on latency. The
  index is what `NoahsMatchFlow.lock` already produces locally
  (`reelIndex` at the moment of the press).

Each stop step has a key `bout:round:phase:tieCharge` (`stepKey`, the same
fields as `combat-ui.js` `flowStateKey`). Per step:

1. Local player presses: the client computes the index, picks a random salt,
   sends `commit {key, hash=sha256("stop|key|seat|index|salt")}` and shows
   its own reel LOCKED.
2. When it has both commits, each client sends `reveal {key, index, salt}`.
3. Each client checks the other's reveal against its commit (`verifyReveal`),
   maps both indices to faces, and calls `match.stop(p1)`, `match.stop(p2)` in
   that order (what `NoahsMatchFlow.commits` already does).

This keeps today's LOCKED shutter honest: no one can see (or wait for) the
other's stop before committing their own. The opponent's reel keeps spinning
on screen until the reveal, as in the local duel.

**The 5 s auto-lock across latency.** Each client runs its own player's
5 s timer from when *it* saw the step start, and auto-locks as today. The
timed-out index is deterministic: `reelIndex` at `LIMIT_MS`
(`netplay-core` `autoIndex`, tested against `NoahsMatchFlow.tick`). So:

- A client whose timer runs out commits that index like a normal stop.
- If a player sends nothing by 5 s + grace (say 3 s, measured by the relay
  from when it forwarded the step start), the relay sends `timeout {key,
  seat}` and both clients apply that seat's `autoIndex` with no reveal. Both
  compute the same value from the rules state, so no input is needed from the
  silent player.
- The stakes beat (700 ms, locks refused while `inStakes`) and the tie lead
  stay local presentation; the lock window starts when each client's own reel
  goes live.

Round advance: after the hit, each client sends `ready {key}` when its film
(and the trait-awakening beat) is done. The next step starts when both are
ready, or after a cap (e.g. 20 s, then the relay forces it). Same for the bout
wipe.

## 3. Transport and rooms

**Relay** (one small Node process, or a hosted equivalent):

- `create` → a 5-character room code (no 0/O/1/I), seat 0.
- `join CODE` → seat 1; a third join is refused.
- Every message from one seat is forwarded to the other, stamped with a
  server sequence number, and appended to the room's log.
- The relay reads only `t`, `room`, `seat`; it does not run the game. Rooms
  expire after ~30 min idle.

**WebSocket is enough.** Traffic is a handful of small messages per round;
ordering and reliability matter, not raw latency. WebSocket gives ordered,
reliable delivery, works everywhere, and runs on any cheap host. WebTransport
(QUIC, unreliable datagrams, several streams) pays off for real-time state
streaming; we have none, and its browser and hosting support is narrower.
WebRTC peer-to-peer would also work but needs a signalling server anyway and
adds NAT trouble.

**Reconnect / resume.** The room log is the source of truth: seeds, decks and
every revealed stop. A reconnecting client sends `resume {from: n}`, receives
the log from `n`, and rebuilds the fight with `replay(setup, log)` in
milliseconds (no films), then jumps to the live step. The same log lets a
spectator or a later "watch replay" feature exist for free.

**Desync detection.** After every step each client sends `hash {key, h}`,
the first 16 hex chars of `sha256(canonical(state))` (HP, max HP, phase,
round, tie charge, once-a-bout flags, chance flags, jam/All Big, last event's
damage). On mismatch: stop input, show "Connection out of sync", both clients
replay the log from the start once (catches a bad local state); if the hashes
still differ, end the match as "no contest" and log both canonical states for
debugging. A real mismatch means a rules-version or code bug, which the
`hello` version check should already prevent.

## 4. Cheating surface

Lockstep with a dumb relay trusts each client for its own input.

| Cheat | Stopped? |
|---|---|
| See the opponent's stop, then choose yours | Yes: commit-reveal |
| Send a face not on your strip (a 50 or ✦ you don't have) | Yes: you send an index; the other client maps it on your strip |
| Change your HP or damage locally | Yes: state hash mismatch ends the match |
| Claim cards you don't own (edited localStorage) | No (no accounts). The deck is checked against the catalogue (real card ids, right types, Animal card matches the animal), not against ownership |
| A modified client that always sends the best index (e.g. the ✦ slot when a chance spin shows it) | No. The index is the player's own claim; there is no way to prove when the button was pressed |
| Stall / disconnect when losing | Partly: relay timeouts auto-lock, a long disconnect forfeits |

For a non-commercial hobby game played with friends via room codes, this is
acceptable: the worst cheat is "perfect timing", which needs a modified
client. Before any ranked mode, rewards from online wins, or trading:

- the server must own the reel clock: it sends "step live at server time T",
  the client sends only "pressed", and the server computes the index from its
  own elapsed time minus a latency allowance (per-player RTT, capped);
- the server runs `combat-engine.js` itself (the same UMD file runs in Node)
  and is authoritative for the result and the seed;
- decks come from a server-side binder (accounts).

The rules module needs no change for that: it already runs in Node and takes
an injected rng.

## 5. Cards and binder

Today: everything is local (`noahs-arkade.cards.v1` in localStorage,
`cards-core.js` `createStore`, export/import JSON). Online play needs only:

- At room join each seat sends `deck {animal, cards:{animal,strong,miracle}, finish}`.
- The receiver validates it (`deckModifiers`: known ids, correct types, the
  Animal card matches the animal) and builds modifiers from its own catalogue.
  Never send modifier numbers.
- Rewards after an online win stay local (as today) until there are accounts.

Later path, briefly: accounts (email magic link or OAuth) → a server copy of
the binder (same schema as `exportSave`) with the server granting rewards →
online decks come from the server, not the client → trading as a server-side
swap of inventory counts. Each step needs a backend and a privacy note; none is
needed for friend rooms.

## 6. Phased plan

| Phase | What | Effort | Files / functions |
|---|---|---|---|
| 0 (done here) | Pure pieces + determinism proof | - | `src/netplay-core.js`, `tests/netplay.test.mjs` |
| 1 Friend room, same rules | Relay with room codes; ONLINE DUEL in the mode menu; seeded match; commit-reveal stops; ready barrier; hash check; leave = forfeit | 3-5 days | new `server/relay.mjs` (~150 lines, `ws`), new `src/netplay.js` (WebSocket client). `combat-ui.js`: `start()` takes `rng`/`modifiers` from the session; `lockPlayer` sends a commit instead of locking the remote seat; `commitFlow` waits for both reveals; `playerForKey` maps keys to the local seat only; `scheduleAdvance` sends `ready` and waits. `match-session.js` unchanged (already takes `rng`). `prototype.js`: room screen (create/join, code) |
| 2 Robustness | Reconnect/resume from the log, relay timeouts, version mismatch screen, opponent's finish shown | 2-3 days | `src/netplay.js`, relay; `arena3d-runtime.js:266` `finishFor` reads the remote seat's finish from the session instead of the local store |
| 3 Server-authoritative | Server reel clock + server-side resolve (Node runs `combat-engine.js`) | 1-2 weeks | relay becomes a game server; client sends presses, not indices |
| 4 Accounts, synced binder, trading | Auth, hosted DB, server rewards | weeks | `cards-core.js` store gets a remote backend |

Hosting for phases 1-2: any small Node host with WebSockets (a free tier is
fine); GitHub Pages keeps serving the static game, and the relay URL is a
setting.

## Open questions for Karan

1. Phase 1 scope: friends with room codes only (no matchmaking), DUEL rules
   as they are now (first to two bouts, full health each bout)?
2. Hosting: OK to run a small relay on a free/cheap Node host? Which (or
   should I pick)? It would be the first piece of the project that is not a
   static file.
3. Should online wins grant cards/finishes now (client-trusted), or only
   after accounts exist?
4. Is "a modified client can time its stops perfectly" acceptable for friend
   play until phase 3?
5. A player without the premium Bear sees the free Bear's films (different
   length): fine, or should online matches force the free models on both
   sides so they look the same?
6. Disconnect rule: how long to wait before a forfeit (suggest 60 s)?

## Prototype module: what it covers

`src/netplay-core.js` (UMD, `window.NoahsNetplay`; not loaded by
`index.html`): `sha256`, `makeRng`, `seedFrom`, `commitHash`/`verifyReveal`,
`stepKey`, `valueAt`, `autoIndex`, `deckModifiers`, `canonical`/`stateHash`,
`createDuel` (a DUEL driven only by stop indices, auto-advancing rounds and
bouts), `replay(setup, log)`, `validateMessage` (room message schema).

`tests/netplay.test.mjs` proves, with the real engine in Node: two replays of
one input log give identical steps, events, HP and hashes, also in a separate
Node process; a changed stop shows up in that step's hash; different seeds
roll different chance spins; `autoIndex` equals what `NoahsMatchFlow`
auto-locks at 5 s; off-strip indices, foreign cards and malformed messages are
refused; `sha256` matches `node:crypto`.

No non-determinism was found in the rules path once a seeded rng is passed.
