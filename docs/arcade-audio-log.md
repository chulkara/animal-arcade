# Arcade audio timing log: Brown Bear y36Y_Ue2Pr0 (2026-12-18)

This is an analysis only. No audio from the reference was saved, copied, re-encoded or
committed. The sounds are described in our own words. Announcer lines and music are not
transcribed. Use it to tune `src/audio.js` and the places where cues fire. Every sound we
ship stays our own synthesis.

## Source and method
- Reference: the user's capture `ak-ref-3-brown-bear__284106131.bin`, a Chrome WebM.
  Audio is Opus at 48 kHz, stereo. Video is VP9 1080p at a nominal 1 kHz timebase (the
  cabinet renders 20 fps). The audio stream starts at 0.000 s and the video at 0.033 s.
  The audio runs to 547.38 s. The clock matches the YouTube times used in
  `docs/arcade-shot-log.md`.
- Decoding: `ffmpeg … -ac 1 -ar 24000 -f s16le - | python3 feat.py` streams PCM through a
  pipe into numpy. The only thing kept is per-hop numbers (`/home/claude/h7work/feat.npz`,
  numbers only, cannot be played back). Hops are 10 ms with a 1024-sample (43 ms) Hann
  window. Features per hop:
  - RMS dBFS and sample peak
  - spectral centroid
  - spectral flux
  - energy in 5 bands: <150 Hz, 150-500, 500-2k, 2-6k, 6-12k
- Onsets: a band's level (low = <500 Hz, high = >2 kHz, or all) rising against the minimum
  of the previous 150 ms. The search runs ±0.3 s around each visual event, then backs up
  to where the rise starts.
- Duration: the time until the level falls back near the bed, or 12 dB below the peak.
- Visual times come from `arcade-shot-log.md`. Some were re-checked at 30 fps with a
  luma/frame-difference scan: the white flash frames, the crash flash at 95.5 s, the quake
  flash at 417.33 s and the victory dark dip at 508.77 s.
- Offsets are given as **sound − picture**: + means the sound comes after the picture.

### Caveats (read before tuning to the millisecond)
- **A/V sync of the capture is not verified.** For a tab capture it is typically within
  ~±50 ms. The plates-meet boom lands within ~0-40 ms of the plates meeting at 184.5 s,
  which suggests no large global offset. Repeated events still spread by ±100-150 ms (the
  Batting Bear flashes at 27.7 / 191.8 / 451.2 s). So either the cabinet triggers audio
  loosely against the 20 fps picture, or the capture jitters. Treat single offsets as
  ±100 ms; the averages are more reliable.
- **The capture is heavily compressed and limited.** Peaks reach −0.1 dBFS and the whole
  run sits at −18 dBFS RMS. This may be the cabinet's own mix, a YouTube master, or both.
  Absolute levels are relative to this capture; ratios such as hit vs bed are what matter.
- A loud, continuous music score plays under everything. Quiet effects (reel ticks, number
  chips) can't be separated from it. "Not detected" below means "not ≥ ~6 dB above the bed".
- The audio is a stereo-to-mono downmix, so panning was not analysed.

## The mix in one paragraph
The arcade never goes quiet during play. The score runs at a median of **−18.6 dBFS**
(p10 −22.7, p90 −15.1, p99 −12.8 over 10-505 s, 50 ms windows). Big hits are only
**~5-8 dB above that bed** (event RMS −13 to −17, peaks −1.3 to −5.5 dBFS). Loudness is
shaped by section rather than by single hits:
- reel/countdown phases: median ≈ −22
- title: ≈ −18
- head-on hold before the strike: ≈ −20 to −23 (a 3-5 dB hush)
- fire void: ≈ −20
- red-sky throw: ≈ −17 (the loudest sustained section)
- landing hold: −17 to −23, decaying
- far crash: ≈ −17

Real silence happens only in four places:
- a 0.5 s breath after the first clash's tail (21.4-22.0 s, down to −39 dB) before the
  title swoop
- 0.25 s just before the victory (music cut at 508.5 s, −36 dB)
- between bouts (242.7-244.3 s and 246.3-249.8 s, around the bout wipe)
- after the run's end (512.9 s: a 1.7 s fade, then 3.2 s of digital silence)

## Event log (arcade)
Format: visual time → sound onset (offset), level / peak, character, duration. Band
split = % of energy <150 / 150-500 / 500-2k / 2-6k / 6-12k Hz.

| Event | Instances (visual s) | Sound onset & offset | Level (RMS / peak dBFS) | Character | Duration |
|---|---|---|---|---|---|
| Reel spin + countdown (5 s) | 10-15, 32.5-36.3, 196.5-201 | no separable ticks or per-second beeps | bed −22 (median), the quietest gameplay section | (only the score) | — |
| FIGHT! | 33.8, 198.0 | −200 ms (198.0) to −550 ms (33.8, a pickup in the score) | −18…−20 / −6.5 | bright vocal-band shout: 50-57% of energy at 2-6 kHz, centroid ~2.1 kHz | 0.3-0.5 s |
| Spin close-up cut (power reel) | 15.53, 36.47, 77.43, 114.63 | −110…+160 ms (−9 at 114.6) | −15…−22 / −3…−9 | a growl/roar under the close-up, low-mid, peaks 0.2-0.75 s after the cut | 0.5-0.75 s |
| Victim close-up cut | 38.7, 79.67 | −50…0 ms | −15…−17 / −3…−5 | brighter (36-58% at 2-6 kHz): the victim's cry | 0.2-0.5 s |
| Number plates fly in → meet | 20.4, 41.4, 82.1, 184.5 | a whoosh starts as the plates move (184.38 ≈ 0 ms); the main hit is at the meet (184.52-184.59; 20.39; 41.40; 82.15) ±50 ms | −15…−17 / −3.3…−5.5; rises 15-37 dB above the pre-bed | the biggest transient in a round: a deep low boom (≈50% <150 Hz) with a bright crackle on top (≈20% at 2-6 kHz). It **sustains as a grinding hold** while the plates push (184.6-185.3, −15…−18 dB). The smash at 185.03 adds no new onset. | 0.55-1.0 s, then decays ~0.3 s |
| Clash tail → swoop to the attacker | 22.53, 84.27, 186.73 | the next sound starts at the swoop cut (+10, +80 ms), once after a 0.5 s near-silence (round 1) | −17 / −4…−5 | a deep roar/whoosh, low-mid (44-49% at 150-500 Hz, centroid 600-940 Hz) | runs into the title |
| Title light burst (rays) | 23.27, 85.3, 187.2 | already sounding from the swoop: the roar swells **0.4-0.65 s before** the rays, peak at rays −110…+80 ms | −16…−17.5 / −4.2…−5.4 | the attacker's roar + whoosh, low-mid heavy | 1.1-1.4 s |
| Move name slides in | 187.8 | +110 ms | −16 / −5.4 | a short mid thump | 0.15 s |
| Slow white fade (0.9 s) | 25.3-25.9, 87.0-87.5, 189.0-189.9 | no new hit | steady at −18 (no dip, no swell) | the score alone | — |
| Head-on hold (strike gathers) | 25.93, 87.53, 190.0, 449.33 | small low sounds only (+230…+260 ms) | section median −20…−23.5: **3-5 dB under the title** | a hush, a low growl | 1.2-1.9 s |
| Flash A (rears, 1-frame white) | 27.73, 191.83, 451.17 | **−140…−270 ms** (rise starts before the white), peak −60…−190 ms | −15.6…−16.6 / −2.4…−3.7 | a rising low whoosh-roar into the flash (40% <150 Hz, 30% 150-500) | 0.85-0.93 s |
| Flash B (into the fire void) | 28.23, 192.30, 451.63 | −100…−220 ms | −16…−17 / −3.5…−4.9 | a bright crack + low body (≈50% <150 Hz, ~19% 2-6 kHz, 7-8% >6 kHz: the most air of any hit) | 0.26-0.34 s |
| Lunge → blow (white into the red throw) | 29.23, 193.33, 452.67 | rise −220…−420 ms (the lunge whoosh), peak −200…+30 ms | **−13…−14.7 / −1.8…−2.3** (the loudest strike hit) | a whoosh into a heavy hit, full-band (centroid 1.1-1.7 kHz) | 0.26-0.6 s |
| Red-sky throw | 29.3-30.3, 193.4-194.1, 452.7-453.4 | (continues from the blow) | section median −17 | dense, sustained | 0.7 s |
| Landing (far off, same shot) | ~29.9, 194.08, ~453.4 | −40…−170 ms | −15.6…−16.5 / −4.6…−6.4 | a short low thud (33-51% <150 Hz) | 0.05-0.13 s (+ a tail ≤0.5 s) |
| Total pops big | ~194.8 | ±0 (194.77-194.89) | −16…−17 / −6.9…−7.6 | a small bright tick/stamp, barely above the bed | 0.05-0.09 s |
| Number chips | 90.5-92.4 (Nadare sky), landing holds | **no per-chip ticks detected** | — | — | — |
| Return two-shot | 196.37, 32.2, 455.7 | −40…−130 ms | −18…−24 / −4…−13 | a soft whoosh | 0.05-0.6 s |
| Nadare: leap at the lens | 88.73 | −200 ms | −19 / −6 | low whoosh | 0.6 s |
| Nadare: victim alone | 89.00 | 0 | −16.5 / −6 | a low cry/grunt (86% <500 Hz) | 0.2 s |
| Nadare: attacker enters + rakes | 89.47-90.1 | +150 | −15.7 / **−2.5** (peak 0.68 s in, the rake) | low and heavy (59% <150 Hz) | 0.7 s |
| Nadare: uppercut (starburst) | 90.27; 305.6 (3rd instance) | −140…−190 ms | −14…−14.5 / −2.5…−4.5 | heavy hit, low with some bright | 0.16-0.2 s |
| Nadare: second blow (punch, flash) | 94.53 | −190 ms, peak +180 | **−13.7 / −1.3** | the loudest single hit in the run, low + crackle | 0.55 s |
| Far crash: rocks blow apart | 95.5 (flash 95.5-95.7) | −160 ms, peak −60 | −16.5 / −6.4, section median −16.7 | a deep rumble/explosion (83% <500 Hz, centroid 440 Hz) | ~2 s rumbling bed |
| Watch (over the shoulder) | 97.73 | −130 | −19.5 / −10 | a low tail; the score comes forward | — |
| Gold art: brush splash card | 44.8 | −210 ms, peak +370 | −16.6 / −4.9 | a mid/bright swish-stamp (centroid 1.4 kHz) | 0.8 s |
| Gold reveal (out of white) / light burst | 45.73 / 46.7 | +120 / +80 ms | −16.4…−18.7 / −3.9…−6.6 | a roar (61% at 150-500 Hz), then a bright-mid shimmer | 0.6-0.66 s each |
| Quake dread (bear alone, braced) | 411.5-416.9 | continuous | −15…−18.9, **55-69% <150 Hz** throughout | a sustained deep rumble under the score, never silent | ~5.5 s |
| Quake eruption (flash 417.33) | 417.33 | −260 ms, peak +170 | −14.4…−15 / **−2.5** | explosion, low + bright crack (32% at 2-6 kHz at the onset) | ~1 s, then a **dip to −26.6** at 418.5 |
| Resurrection (attacker roars, banner ~389.35) | 388.6-393.8 | no distinct banner hit (≥10 dB); a roar at 390.66 | −18…−21 | low-mid roar | ~1 s |
| KO landing (last blow 505.7) | 506.4 | −120 | −16 / −4.7 | a thud like any landing | 0.24 s |
| After the KO, before the victory | 506.8-508.5 | — | **the music winds down −18 → −28 dB over 1.7 s, then cuts to −36 dB at 508.5** | the arcade lets the score drain away | 1.9 s |
| Victory (dark dip 508.77) | 508.77 | **−9 ms** (on the cut) | −16.7 / −3.7; a +42 dB rise from the pre-cut silence | a big fanfare + roar sting, low-mid heavy (53% at 150-500 Hz) | 2.8-3.0 s, then a 1.7 s fade (511.75-513.5) and 3.2 s of digital silence |
| Bout wipe | 247 | silence on both sides of it (242.7-244.3, 246.3-249.8) | < −45 | — | — |

## Our game (`src/audio.js` + where cues fire)
Our levels below are computed from the gain constants, not measured. With the defaults
(master .65 × sfx .75 = .49), **hits peak around −12…−18 dBFS**. The music is a three-
oscillator drone (110 / 165 / 220 Hz) at master × music .28 × .095. It peaks near
**−41 dBFS** and never changes, so **our hit-to-bed gap is ~25-30 dB. The arcade's is
~5-8 dB.**

| Event | Arcade | Ours (cue, when it fires) | Difference | Suggested change |
|---|---|---|---|---|
| Music bed | a loud score always on (median −18.6); sections shape the loudness; it drains before the victory and stops at bout changes | `ensureMusic` drone at about −41 dBFS, no change, no ducking, no stops | ~22 dB quieter, flat, never moves | Write our own looping arcade cue (melody + drums) at roughly 6-8 dB under the hits. Give it section levels: reels −4 dB, title 0, head-on −4, throw 0. Fade it out over ~1.7 s after a KO and cut it 0.25 s before the victory sting. Silence during the bout wipe. |
| Reel spin / countdown | no separable ticks; the score carries it | `reelTick` (290 Hz square, 38 ms) every 3rd reel step and for the last 3 countdown seconds | ours is the only thing there, and quiet | Fine as an accent once there is a score; keep it quiet (≤ −24 dBFS) under the score. Add nothing per step. |
| FIGHT! | a bright 2-6 kHz shout/sting, 0.3-0.5 s, peak −6.5, ~0.1-0.2 s before the text | **nothing** (`.fight-callout-fight` is silent) | missing | Add our own bright stab: a short square/saw chord 1-3 kHz plus a noise crack, 0.35 s, starting ~100 ms before the callout pops. |
| Spin close-ups | a roar/growl under each close-up (attacker), a brighter cry (victim) | runtime `spinRoar` jaw only, no sound | missing | `bearHowl`/`mooseBellow` (short, 0.6-0.8 s, −3 dB) at each close-up cut; the victim's at a higher formant. |
| Plates meet | deep boom + bright crackle at the meet (±50 ms), then a grinding hold ~0.6 s while they push, 0.55-1.0 s total | `cinemaIntro` (0.2-0.38 s) at the **reel lock**, ~1.75 s before our plates meet (`CLASH_MS.slam` 1750 after `plates`); nothing at the meet or the smash | ~1.7 s early, too short, no low end, no sustain | Move the hit to `CLASH_MS.slam` (plates meet). Make it a low sine/triangle drop 60→40 Hz with a noise crackle (lowpass 4 kHz), plus a 600 ms filtered-noise "grind" bed. Keep a light whoosh from `CLASH_MS.plates` (fly-in). A tie gets the bump alone (shorter, no grind). |
| Clash tail → title | tail decays; once, 0.5 s of near-silence before the swoop | `cueForBeat` solo FOCUS returns silent | (we're silent the whole clash after the lock) | Let the clash tail ring out, then leave ~0.3-0.5 s of air before the title roar. |
| Title (swoop + rays) | a roar/whoosh from the swoop cut, swelling into the rays, 1.1-1.4 s, low-mid | `bearHowl` (1.65 s) at TITLE start for the Bear; `cinemaFocus` (0.44 s) for the Moose/Shark | close for the Bear; the others get a short sting, not a roar | Moose → `mooseBellow`, Shark → `sharkThrash` at TITLE. Add a rising noise whoosh into the rays. |
| White fade | the score continues, nothing new | silent drone | — | none (the score covers it) |
| Head-on hold / showcase | a 3-5 dB hush with a low growl | showcase: `bearHowl`/`mooseBellow` at its start (`arena3d-runtime` ~2793); coil: nothing | a howl where the arcade breathes | Keep the showcase roar for the paid takes, but duck the score ~4 dB through the hold so the next flash has room. |
| Flash A / flash B (1-frame whites) | a rising whoosh-roar that **starts 140-270 ms before** each white; B has a bright crack | **nothing** at the flash cuts (`soloRise`/`soloRear`/`soloFire` shots) | missing; the white flashes are silent | New `flashWhoosh` cue fired ~200 ms *before* `cutAt` and `fireStart` (the timeline knows both in advance): a 0.6-0.9 s rising noise sweep into a low hit at the white; B adds a 6-10 kHz crack. |
| Lunge → blow | the lunge whoosh starts 0.2-0.4 s early; a heavy full-band hit at or just before the white, the loudest strike hit (−1.8 dBFS peak) | `impact` (0.24-0.42 s) at the CONTACT beat; `cinemaRush` at LAUNCH | no lead-in whoosh; our hit is shorter and thinner (burst lowpassed at 1.6 kHz, no air) | Add a 250-350 ms whoosh ending on the contact frame. Make `impact` longer (0.5 s), with a 2-6 kHz crackle layer and a deeper sub drop. Keep it the loudest single cue. |
| Red-sky throw | sustained, dense | `cinemaRush` (0.3 s) at LAUNCH | brief | Hold a 0.6 s whoosh/roar across `THROUGH_MS.fly` 650. |
| Landing | a short low thud ±0.1 s of touchdown, quieter than the blow | `thud` at `landAt` (runtime) | matches | none (keep it ~3-4 dB under `impact`). |
| Number chips / total | no audible per-chip ticks; a small bright stamp when the total pops | `tallyTick` per chip (up to 12, ≤ 95 ms apart) + `tallyTotal` at `landAt+60` | ours is busier than the arcade | Drop `tallyTick` 6-8 dB (or tick every other chip); keep `tallyTotal` as a short bright stamp, not a low thump. |
| Combo blows (uppercut, rake, punch) | heavy hits −1.3…−4.5 peak, often 140-190 ms before the visual flash; the rake is a 0.7 s low grind | `impact` per combo hit (runtime ~2885), `cinemaRush` on sky/toss/rise | timing at the hit frame (the arcade leads); no grind for the rake | Lead combo hits by ~60-100 ms. Give the pressure/rake beat (`SOLO_MS.pressure` 430) a low grinding noise. |
| Far crash / boom | explosion at the flash (−60…−160 ms), then ~2 s of deep rumble (83% <500 Hz) | `miracleBoom` at `landAt` (1.3 s noise + 55/40 Hz tones) | close | Extend the rumble tail to ~2 s (`CRASH_MS.boom` 2200) and fade it under the watch. |
| Quake dread | continuous deep rumble (55-69% <150 Hz) through the whole dread, never silent; eruption −2.5 peak with a bright crack; then a ~0.5 s dip | `miracleRumble` once when the cracks start (`paintCracks`, second half of `QUAKE_MS.dread`); `miracleBoom` at `landAt` | our rumble starts late (half-way) | Start the rumble at `dreadAt`, rising to the eruption. Add a crack layer to the eruption boom and ~0.4 s of near-silence after it. |
| Gold art splash / reveal | swish-stamp on the splash; a roar on the gold reveal; a bright shimmer on the burst | `cinemaFocus` (splash), `goldChange` arpeggio at titleIn+900, `miracleRise` in power | roughly matches; no roar at the reveal | Add the animal's roar at the gold reveal. |
| Resurrection | no banner hit; the attacker's roar carries it | `resurrect` chord at `bannerAt` | an extra sting the arcade doesn't use | Optional: replace it with the attacker's roar at `poseAt` (the cut). |
| KO → victory | the score drains over ~1.7 s after the KO, cuts 0.25 s before the dark dip; a 3 s fanfare + roar **on the dark cut**; fade; silence | `cinemaVictory` at the VICTORY beat start (the `ko` cue exists but nothing fires it), `cinemaWin` at 280 ms, howl at 720 ms; the drone never stops | no drain, no silence, three stacked stings | Fade the music out from the KO landing, cut it 250 ms before the victory, and fire ONE big sting on the dip: fanfare + roar together (merge `cinemaVictory`+`cinemaWin`, keep the howl at 720 ms). Fade it all to silence by +4.5 s. |
| Bout wipe | silence on both sides | no cue; the drone continues | — | Mute the score through `boutWipe()`; a single soft whoosh at most. |

## The 5 biggest gaps in feel
1. **No score, and no dynamics.** The arcade's continuous loud music bed sits only 5-8 dB
   under its hits and is shaped by section: a hush on the head-on, full on the throw,
   drained before the win, stopped between bouts. Ours is a near-inaudible static drone
   (~−41 dBFS, 25-30 dB under the hits). Everything else sounds isolated because of it.
2. **The white flashes are silent.** The arcade's biggest sounds are rising whoosh-hits
   that *start 140-420 ms before* each 1-frame white (flash A, flash B, the blow). We fire
   nothing at the flashes and only a short `impact` at contact. A pre-rolled `flashWhoosh`
   scheduled from the known `cutAt` / `fireStart` / `contact` times would close most of
   this.
3. **The clash hit is in the wrong place.** The arcade's deepest boom, with a 0.6 s
   grinding sustain, lands on the *plates meeting*. Ours (`cinemaIntro`, 0.2-0.4 s, thin)
   fires at the reel lock ~1.75 s earlier, and nothing sounds at the meet or the smash.
4. **The victory doesn't breathe.** The arcade drains the music after the KO, cuts to
   silence 0.25 s before the dark dip, and hits one big 3 s fanfare + roar exactly on the
   cut. We stack three short stings over an unchanged drone.
5. **Missing beats and thin hits.** FIGHT! and the spin close-ups are silent (the arcade
   has a bright shout-stab and growls). Our `impact` is short and lowpassed: it lacks the
   arcade's 2-6 kHz crackle and its 0.5 s body, and it lacks the sustained rumble beds
   under the quake dread and the far crash.

Lesser: our per-chip `tallyTick`s are busier than the arcade, where no chip ticks can be
heard. The Moose/Shark title gets a short sting instead of a roar.

## Reproducing
`/home/claude/h7work/feat.py` (stdin PCM → `feat.npz` numbers), `an.py` (bed/onset/segment
helpers: `meas`, `top`, `env`, `fine`) and `vid.py` (30 fps luma/frame-difference scan).
They are not committed. Re-run the pipe; never write the decoded audio to disk.
