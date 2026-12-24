# Brown Bear y36Y_Ue2Pr0
Times are the video's own. First pass: 1/15 s scan in the browser. Second pass:
30 fps from the user's local capture of the same video (ffmpeg, frame differences).

## Batting Bear, second instance (30 fps, the reference single strike)
- 184.4 plates fly in; 184.6-184.9 hold apart with sparks; 185.05-185.3 the 30 smashes the 10; 185.4 shards gone
- 185.4-186.73 wide holds (victim flaps) 1.3 s; 186.73-186.9 swoop onto the attacker
- TITLE 186.9-190.0: profile; light burst 187.2-187.8; name 187.8; hold to 189.0; slow fade to full white 189.0-189.9 (3.1 s)
- HEAD-ON 190.0-191.87: crouched, rises, cocks the arm (1.87 s)
- white 191.87-191.97, same shot 192.0-192.27, white 192.3-192.37, grey fade into fire 192.4
- FIRE VOID 192.4-193.3: arm extends slowly, glint 192.8-193.1, lunge face fills 193.1-193.3 (0.9 s)
- RED SKY 193.5-194.25: the victim falls INTO frame from the top and lands, shadow under it (0.75 s)
- LANDING WIDE 194.3-196.37: HUD back, 1400 pops 194.3-194.9 (2.1 s)
- 196.37 return two-shot; HUD reels slide in ~197.5; FIGHT! 198.0
- The Bear's own moves in this video: only Batting Bear (Lv.2 single strike), Nadare Breaker
  (Lv.2 combo) and the Gold Change art; they replay identically each time.
- Opponent films (Archaeopteryx, Dunkleosteus) use the same title (~3 s) and head-on (~1.4 s);
  the victim is held in its own close shot for up to 2.2 s while the effect hits it.

## Film A: Bear Lv.2 Super (arm-swing "batting" move) vs Great Hornbill, round 1, 18.9-33.8
- ~20.4-22.5 number clash, wide side shot w/ HUD: plates fly in 20.5, slam+flash 20.67-20.87 (3 frames white), shards 21.4, hold to 22.5 (clash ~2.1 s)
- 22.53-22.73 fast camera move from wide to bear (4 frames), HUD disappears
- 22.73-25.87 TITLE: profile mid-shot bear in arena, aura, white ray burst 23.27-23.5, name slides in 23.6, "Lv.2 Super" + name hold 24.2-25.2, fade to white 25.3, full white 25.8 (title ~3.1 s)
- 25.87-27.67 HEAD-ON low shot: crouched, rises upright, cocks arm (1.8 s)
- 27.67 1-frame white flash, 27.8-28.13 same pose, 28.13 white, 28.27 grey fade-in
- 28.33-29.0 FIRE VOID, medium-close upright bear, arm out, 4-point glint on paw 28.6-28.87 (~0.7 s)
- 29.0-29.2 lunge: face fills frame, then fur (0.2 s)
- 29.2 1 black frame, 29.27 white-pink flash
- 29.33-~30.35 LAUNCH red sky, victim small far away tumbling (~1.0 s)
- ~30.4-32.2 LANDING arena wide, HUD back, "1400" pops at landing (1.8 s)
- 32.2 return two-shot on marks; 33.8 FIGHT! next round
## Spin + clash (round 2, before the Gold art)
- 36.4-38.1 bear close-up (power spin), 38.7-39.8 victim close-up, 39.87 cut to wide side shot (reels finish)
- plates fly in ~40.9 (1.0 s after the cut), slam 41.47-41.6 (2 bright frames), shards 41.7-43.3, 43.47-44.1 camera swoops to the attacker, HUD fades 44.0-44.8
## Film B: Gold Change (Ultimate), 44.8-~72.9: brush "究極奥義" splash 44.8-45.6; gold reveal 45.67 low 3/4 + light burst 46.4;
  fast cutting 46.6-48.8 (shots 0.13-0.5 s) under GOLD CHANGE / LEVEL 5 ATTACK; name 48.2-50.6; boulders 56-64 etc.
## Film C: Bear Lv.2 Super "Nadare Breaker" (G, 30 vs 10), 80.8-~99
- 77.3-79.6 bear spin close-up, 79.67-80.2 victim close-up, 80.8 cut to wide
- plates 82.07, slam 82.13-82.4, shards to 84.2, swoop 84.27-85.13 (HUD gone 84.33)
- TITLE 85.13-87.53: profile, rays 85.3-85.9, name 85.27-86.9, white 87.0-87.5 (2.4 s)
- 87.53-88.73 HEAD-ON low wide, bear on all fours, aura flares (1.2 s)
- 88.73-88.93 leaps at the lens, body fills frame (0.2 s)
- 89.00-89.47 VICTIM ALONE low close (0.45 s); 89.47-89.6 bear enters and rams it (contact two-shot)
- 90.13-90.33 wider: bear rears, uppercut, victim knocked up, hit number; flash 90.27
- 90.33 low angle up at sky; 90.47-92.4 SKY shot, victim tumbling up, speed lines, hit numbers (1.9 s)
- 92.53-93.87 FIRE VOID, bear upright, gathers (1.3 s)
- 93.87-94.8 arena low wide, bear upright waiting, victim falls in 94.47, bear punches it 94.53 (flash, 900)
- 94.87-97.7 CRASH: distant outcrop, victim streaks in, rocks blow apart, smoke, 540 (2.8 s)
- 97.73- WATCH over-shoulder of the bear, HUD back

## What changed in our films (2026-12-15)
| Beat | Arcade (measured) | Ours before | Ours now |
|---|---|---|---|
| Number clash, wide | ~2.1 s after the plates fly in (+ ~1 s reels settling) | 1.5 s | 2.2 s (`CLASH_MS.hit`) |
| Title, profile + rays + name, slow fade to white | 3.1 s (0.9 s fade) | 1.78 s (60 ms white) | 2.9 s, 600 ms fade |
| Head-on, attacker gathering before it moves | 1.87 s (with the wind-up) | ~0.3 s (wind-up only) | ~1.5-1.7 s (`SOLO_MS.coil` 1300) |
| Fire void + glint | ~0.9 s | ~0.26 s | ~0.5-0.7 s (starts 700 ms before the lunge) |
| Lunge into the lens | 0.2 s | 0.17 s | unchanged |
| Launch, red sky | 0.75-1.0 s | 0.72 s (T 0.7) | P/S/T 0.8 s, G 0.44 s kept (reviewer: Guts never hangs) |
| Landing, arena wide + number | 1.8-2.1 s | 1.5 s | 2.0 s |
| Far crash (Lv.2) | 2.8 s, watch ~1.9 s | 1.46 s, 1.5 s | fly .56 + boom 2.2 s, watch 1.8 s |

Still to measure: Lv.1 G/T films (this Bear never uses one), Shark 5S3E5EYvZt4.

## Level 1 reference: Bengal Tiger "Home Run Axel" (TiedAKanimation.mp4, 30 fps)
Clash after the tie reroll: plates in 12.4, meet 13.0, 40 smashes 20 13.1, wide holds to 14.7 (1.6 s), swoop 14.8.
- TITLE 14.8-18.1: profile, light burst 15.3-15.8, "Lv.1" + name 15.9, slow fade 17.2-18.0, full white 18.0 (3.3 s)
- HEAD-ON 18.1-18.7 crouched (0.6 s); 18.7-19.0 it leaps past the lens
- 19.0-22.0 the tiger alone in the arena spinning into a whirlwind, dust (3 s)
- 22.1-22.6 VICTIM ALONE, low close, glowing (0.5 s); 22.7 wide on the victim
- 22.9-25.5 the whirlwind strikes it again and again: flash + 720 at 24.5, victim alone 24.7,
  hit 24.9, flash 25.0, low shot from behind the victim looking up 25.2, last blow 25.4
- 25.5-26.1 dust explosion with the 720s
- 26.2-28.0 FAR CRASH: the outcrop, victim streaks in 27.0, rocks blow apart 27.2, 1440
- 28.5-29.7 the attacker walks up to the rubble (low shot), HUD back 29.7
So even a Lv.1 film runs ~11.7 s from the white to the HUD, with victim-alone shots between blows.

## The Bear's Guts combo (ours, 2026-12-15)
From Nadare Breaker: charge at the lens → contact two-shot → `comboUp` 700 (wider two-shot,
second swipe at 240 throws the victim up) → `comboSky` 1800 (from the ground under it, tumbling
up under speed lines, hit numbers) → `comboGather` 1300 (fire void, the attacker rears up, glint)
→ `comboSmash` 900 (arena, the victim drops in onto the second blow at 560) → far crash → watch.
The Bear plays its own Claw_Swipe (T) for the knock-up and High Paw Strike (P) for the gather and
the second blow. Its Power is now the single strike that lands in the arena (Batting Bear).

## Victim shots and more combos (ours, 2026-12-16)
- G and T films cut to the victim alone (450 ms, low, from the attacker's side) just before
  the blow; the attacker's clip waits off screen. P and S (fire strikes) go straight on.
- Combos: Bear Guts (swipe up, High Paw Strike down), Bear Technique (pounce up, Twin Maul
  down), Moose Guts (antler sweep up, rear stomp down), Shark Guts (tail lash up, breach down).

## Opponent films studied (2026-12-16, 30 fps)
- Dunkleosteus Lv.3 Great (266.7-279.5 and 331.1-344.4, identical): swims at the lens 0.7 s,
  dives into the ground, rises small into a dark sky 1.4 s, the dive seen from above onto the
  victim 0.5 s, the victim alone 0.25 s, slam (dust, 440), the victim thrown up close, slam,
  thrown, slam (4-5 passes, 220/440 chips), a wide on the empty ruins with its shadow, a dust
  pillar (660), the victim falls onto it, carried up into the sky; the HUD returns while it rises.
- Nadare Breaker 3rd instance (302.8-315.6): the same as before, plus a FOCUS!! comic panel
  over the fire-void gather and a high shot looking down at the victim falling (1.1 s).
- Grammars we now use: launcher (Nadare), rush (Tiger Lv.1), passes (Dunkleosteus Lv.3);
  single strikes stay single (Batting Bear).

## Endings, as built (2026-12-16)
| Ending | Arcade reference | Ours |
|---|---|---|
| Far crash into rocks | Nadare Breaker 96-99.5 s | Bear G, Moose T/P, Shark G |
| Ground quake + over-the-shoulder watch | 408-422 s, 474-485 s | Bear T, Moose G |
| Attacker lands near the lens and poses, damage over it | Archaeopteryx 136-139 s | Bear S, Shark T |
| Red-sky fall + landing | Dunkleosteus 279.5 s on | passes (Moose S, Shark S), singles |
| Carried into the sky, HUD returns | 371 s | not built |

## Victim reactions (studied 2026-12-16, full-resolution frames)
- Archaeopteryx Lv.3 on the Bear (118-140 s): the Bear alone in a close side shot for 2 s
  (130.67-132.67), crouched low, head tucked, back hunched, burning orange over its whole body,
  speed lines behind it; the blast engulfs it; seen from above it is flung across the ground,
  tiny, still burning (133.7-134.7); it lies far off while the attacker poses.
- Dunkleosteus Lv.3 on the Bear (270-280 s): every slam sets it burning; thrown flat on its
  back with its legs in the air (270.75), belly up with the limbs splayed wide (272.0-272.25,
  273.25), carried up belly-up, head hanging back, mouth open (279.75). Never a tucked ball.
- Dunkleosteus third film (412.7-416): the Bear alone in the empty arena for 3.3 s, crouched,
  burning, head low, turning to look for what is coming; FOCUS!! when it guards.
- Tiger Lv.1 on the Elephant (TiedAK 22.1-25.3): before the first blow it is braced low, head
  and trunk down, forelegs bent (22.1-22.5); the blow drives it back leaning away, head turned
  aside (23.4-24.1); dazed, head low (24.6-24.8); seen from behind it rears back, head up, at
  what is coming (25.1-25.3).
- Batting Bear on the Hornbill (193.5-196.4 s): it falls into the frame from the top under the
  red sky, its shadow growing under it, slams down and LIES there through the whole 2.1 s
  landing shot; the next shot has it back on its mark. It never gets up on screen.

## Victim reactions, as built (2026-12-16)
| Beat | Reaction | Clip |
|---|---|---|
| Victim alone before the blow (victim shot, passes dive/brace) | braced: crouched, head tucked away, trembling | Brace.FBX |
| Contact two-shot / a combo blow it stays up for | recoil (head snapped back, forelegs up) | Recoil.FBX |
| Rush stagger beat (after the first blow) | shoved back two steps, head whipped aside, dazed | Stagger.FBX |
| Every blow | orange flare over the body, dying back in ~1/3 s; smoulders while flung | fire halo + rim |
| Flung (launches, combo knock-ups and slams) | splayed rag doll: back arched, head back, limbs wide | Splay.FBX |
| Landing | lies through the landing shot; back on its mark at the return cut | pack Hit_Lying |
| Resurrection | gets up on screen (unchanged) | pack Trans_Lying_to_Stand |

## Reactions pass 2 (2026-12-16, from the user's 1:45 / 1:46 PM recordings)
- Batting Bear's red-sky shot is a DROP: the victim enters from the top of the frame near the
  camera, its shadow growing, and lands (193.575-194.075); ours: `fallAt` → `landAt`.
- Flung victims are limp, limbs bent and out to the sides (270.75, 272.0, 279.75); ours were
  straight-legged planks. Carried victims are belly-up.
- Landed victims lie on their side, not on their belly.

## Victim reactions, measured (2026-12-16, pass 3: every hit in the Brown Bear video)
Method: the whole video decoded at 30 fps, 192x108 (`/home/claude/study`): cuts from
16-bin RGB histogram jumps (`shots.py`), per-shot metrics (`metrics.py`): median
frame difference of the real frames (the cabinet renders 20 fps, so every third
decoded frame is a duplicate and is dropped), the longest FREEZE (consecutive real
frames with difference < 1.5), camera pan and jitter (phase correlation), white
and black frames. Then every victim shot read by eye at 10-15 fps.
Same metrics on ours: `ourshots.mjs` walks our own shot/victimReaction timeline.

| Hit (s) | move → victim | before the blow | the blow | after |
|---|---|---|---|---|
| 28.3 / 451.2 | Batting Bear → Hornbill / Dunk | no victim shot | fire void → 1 white frame → red sky | flies OVER the lens, recedes, lands far in the same shot; red fades to day in place; lies still 2.2-2.6 s |
| 89.10 | Nadare → Hornbill | 0.47 s alone, low 3/4 front, close (fills ~3/4 of the frame); crouched, WINGS SPREAD up and out, head turned to the threat | attacker enters THE SAME SHOT from the lens side; rakes it 0.67 s, victim DRIVEN BACK ~1 body length, wings thrash; uppercut = white starburst + number on it; lens tilts up after it out of the top | one 2.03 s shot; dark frame; sky shot |
| 160.97 | Nadare → Archaeopteryx | 0.37 s alone, low side, crouched, looking at the threat | as above | as above |
| 304.47 / 475.7 | Nadare → Dunkleosteus | 0.47 s alone, it fills the frame | as above, dust between them | as above |
| 130.63 | Archaeopteryx Lv3 → Bear | 3.0 s from BEHIND, low 3/4 rear: TURTLE CROUCH, head tucked, feet wide, barely moving while the storm closes in | storm envelops it 0.6 s, numbers stack on the cloud | top-down: thrown balled, bounces with a white burst, slides |
| 334.47-334.97 | Dunkleosteus (passes) → Bear | top-down dive 0.5 s: small, turns, LOOKS UP; ground rear 3/4 0.33 s: turtle crouch | dust explosion hides it 0.5 s, number inside | belly up, limbs bent and splayed; head hangs back, mouth open |
| 412.67 | Dunkleosteus quake → Bear | 3.3 s head-on low wide: crouched, HEAD SCANNING left and right, weight shifting; slow pull-back | ground cracks, slab erupts under it | thrown |
| 368.5 | Dunkleosteus → Bear (Resurrection) | | | lies on its side between passes; the get-up is NOT shown (banner over the attacker) |

Measured across all of them:
- FREEZE at the blow: no contact shot holds 2 real frames still (max freeze 0-1).
  Ours had 100-135 ms of frozen rigs -> now 45-50 ms (under one arcade frame).
- WHITE at the first touch: 0 white frames in the Nadare shots; the white is a local
  starburst at the finishing blow. Ours flashed the screen at contact -> removed
  after a victim shot.
- BURN on a hit: never. Animals that burn in a film burned before it (their trait
  aura; the Hornbill, with none, never does). Ours flared every blow -> off.
- Victim alone before the blow: 0.37-0.47 s (ours 0.49 s, kept); Lv3/quake
  build-ups 3.0-3.3 s.
- Entry → throw: 0.67 s (89.57→90.23, 304.93→305.60). Ours 0.57 s -> 0.67 s
  (`SOLO_MS.pressure` 430 + the knock-up's 240).
- Cuts from the victim shot to the throw: 0 (one 2.03 s shot). Ours had 2 (victim |
  contact two-shot | knock-up) -> 0: the contact and the launcher's knock-up keep
  the victim camera (shot key 'victim'), easing back ~25% as the attacker comes in
  (max 5.6 cm per 10 ms: a dolly, never a jump; test).
- Push-back: about a body length, steady. Ours: a 0.22 snap -> 0.22 + `PUSH_BACK` 0.55
  eased over the beat; the attacker keeps on it; the knock-up starts from there.
- Framing: the victim fills ~2/3-3/4 of the width (ours ~40%) -> the victim shot
  is 26% closer.
- Bear brace: the arcade bear never swats when braced; it turtles. `Brace.FBX`
  (bear) re-keyed: belly down, feet wide, head tucked, quick breaths, head darting,
  a look up.
- Colour: the Bear's coat in our contact shot measures RGB ~(92-106, 56-65, 18-21),
  the arcade's (111, 62, 24): within ~10%. The Moose in its victim shot measured
  grey: the cool fill light (1.4, from x+5 z-4) falls on the FRONT of the
  right-hand animal (probe: fill off = its own dark brown; front/back faces and
  normals are fine). That was the "translucent moose". The plains "toned down"
  light of Dec 10 never ran (it sat in the no-forest branch); every arena now
  carries its own light with a warm, low fill (plains .45, city/ruins .5).

### Built from the remaining gaps (2026-12-16, pass 4)
- Dust explosion over the victim on the heaviest combo blows (650 ms, the chips burst on it).
- The quake's dread beat: 2.2 s alone, braced and looking about, head-on and low with a slow
  pull-back, fissures opening under it, then the eruption throws it (arcade 3.3 s; ours is
  shorter so the film does not drag).
- Resurrection: no on-screen get-up. A cut to the attacker roaring at the lens with
  RESURRECTION! over it (arcade: banner 0.75 s into a 2.9 s shot, ~1.5 s on screen), then the
  two-shot with the victim back on its mark and its bar refilling (arcade 393.0-393.8 s).

### The throw and the landing (2026-12-16, pass 5)
Batting Bear 191.83-196.4 s and 449.6-456.1 s, by shot: fire void close-up 1.5 s → ONE
white frame → the red throw: the victim enters at the top of the frame just over the lens,
upside down, falls away from the camera and lands far off (0.6-0.7 s) → in the same
camera the red turns to day (~0.2 s; the cut detector logs it as two 0.1 s "shots") and
the total pops big in the middle → it lies still ~2.3 s while the number goes up into the
HUD → cut to the two-shot. Colour of the throw: mean RGB (133-199, 45-62, 32-37); ours
was (94, 64, 58) with a pink-violet sky. Ours now: one shot, full red with red lights
(~(129, 36, 30)), landing in place.

## Pass 6 (2026-12-17): the number clash, the Gold art's victim, the rush
Number clash, four rounds of Brown Bear y36Y_Ue2Pr0 (cut-detected at 30 fps):
| round | close-up A | close-up B | wide to meet | meet to end | attacker alone |
|---|---|---|---|---|---|
| 1 (15.53 s) | 1.70 | 1.70 | 1.80 | 1.90 | 0.73 |
| 2 (36.47 s) | 1.73 | 1.73 | 1.64 | 1.76 | 0.57 |
| 3 (77.43 s) | 1.73 | 1.73 | 1.60 | 1.83 | 0.57 |
| 4 (114.63 s) | 1.70 | 1.73 | 1.96 | 1.87 | 0.60 |
TiedAKanimation: close-ups 1.77 / 1.70 s. The plates fly in ~1.37 s into the wide; the
winner's plate smashes the loser's and carries on off the screen; in the hold after it the
loser shies (Hornbill crouched, wings out, 22.05 s / 42.7-43.3 s) and the winner growls.
Gold art victim (62.77-70.7 s): cowers alone, low and close, 0.53 s; seen alone from high
above as the art closes in; crushed between boulders (1400), then pinned under a boulder
the golden bear rides and pounds for ~5 s (200 ×N); the rock bursts (400) and it lies on its
back in a crater as the HUD returns.
Rush, TiedAKanimation 18.13-28.2 s: attacker alone building its whirl 3.9 s → victim close,
braced 0.53 s → wide: pass 1 through it in a dust cloud (23.0-23.4), it staggers alone,
pass 2 (cloud + white burst, 720) → low behind it looking up (0.27 s) → thrown up in a white
cloud (0.77 s) → far crash into a rock outcrop (1440) → the attacker lands on its mark.

### Built: the Bear's Gold art crush (2026-12-17)
Ours, after the hit: high 3/4 wide, a boulder on the victim, the golden bear on top rearing
and slamming 6 times (dust + a number each) for 4.2 s; the boulder bursts (0.9 s); it lies
in a crater of cracks with the smoke rising; return. No sky flight, no red.

## Bout pacing (2026-12-17): whole run vs one of ours
Arcade (Brown Bear y36Y_Ue2Pr0, 1 s contact sheets): run 10-515 s, 15 rounds.
| bout | opponent | rounds | FIGHT of round 1 → next bout | round lengths (FIGHT → FIGHT), s |
|---|---|---|---|---|
| 1 | Great Hornbill | 3 | 11 → 111 s = 100 s | 21, 41 (Gold art), 24 + victory 11 |
| 2 | Archaeopteryx | 4 | 111 → 251 s = 140 s | 34, 29, 22, 39 (Gold art) |
| 3 | Dunkleosteus (boss) | 8 | 252 → 515 s = 263 s | 37, 27, 43, 35 (its Resurrection), 34, 32 (tie), 28, 20 |
Film end → next clash: 6.6-8.4 s. Hit films (clash start → return): Batting Bear 13.3 s,
Nadare Breaker 21-22 s, the Gold art 33.6-34 s (splash 1.2, gold + titles 4.2, gathering 3,
the golden bear RIDING a giant rolling boulder ~9, cower 1, hit 1, FOCUS 1, pound ~5, crater 2.3).
Only the player made Gold arts (2 of 15 hits); opponents used their Lv.3 moves. Only the boss
resurrected. The bear was unhurt in bouts 1-2 (PERFECT both).

Ours (packed rigs, solo bout 1 vs the rookie Moose, bot player, `rig/pace.py`): 6 rounds, 153 s;
rounds 21, 32, 34, 20, 24, 24 s; film end → next clash 6.8-10.3 s (longest after a
Resurrection + trait awakening). Hit films: Bear P 13.2, Bear G 19.8, Bear Gold crush 20.2 s.
4 of the 6 hits were Gold arts (3 the Moose's THUNDER CROWN); both animals resurrected.
Engine sim, 3,000 solo runs (`/tmp/sim.cjs`, player aiming 50): 5.5 / 4.6 / 4.2 rounds per
bout (arcade 3 / 4 / 8); Gold art 28% + Miracle 11% of hits; CPU lands 27-34% of hits.
Verdict: a round is not slower than the arcade's; a bout is, because every animal resurrects
every bout, ✦ comes up ~3x as often, and the difficulty runs backwards (bout 1 longest).

### After the pacing rules (2026-12-18, full 3-bout solo run on the packed rigs, bot locks perfectly)
Rookie 2 rounds / 46 s, rival 3 rounds / 60 s, boss 6 rounds / ~160 s (one boss Resurrection);
rounds 19-32 s. ✦ was on the player's reel on 3 of 11 rounds; the CPU's reel never showed one.
Arcade: 3 / 4 / 8 rounds, 100 / 140 / 263 s. Shape now matches (boss bout longest); the whole
run is shorter (265 s vs 505 s) because the bot never lost a clash: the bear took no damage.
Sim (scripts/pace-sim.cjs, imperfect players): 3.0 / 3.5 / 5.0 rounds per bout.

## Reference pass: victims never flail (2026-12-18; user's three videos)
Watched frame by frame in the built-in browser (in-page contact sheets at 4-15 fps):
Animal Kaiser+ official Lion vs Shark b3bxmwXJmkw (Lion Lv.2 Super TECK 52.6-63.6 s, montage
78.6-93 s); Great White Shark all attacks OOwmlvMGHi4 (Assault-burn 16-30 s, Tail Slug 36-50 s,
Grand Mole 62-90 s, its Gold Change 104-136 s); Giant Panda all attacks pbzFslAMQBY
(leap 15.5-29.5 s, boulder throw 34-50.8 s, boulder ride 56-78 s).
VICTIM, in every attack:
- Before the blow: a HELD cower - low, head down or looking UP at what is coming, ears back
  (snow leopard 22.75-23.25 / 68.8-69.2, lion in the sand 72-73.5). No head shaking, no stepping.
- The blow: no limb reaction. The flash/explosion covers it, and the camera is usually on the
  ATTACKER in a flash close-up (lion's face 54.6-54.67 and 56.17-56.3), or the victim is engulfed
  (dust/explosion) and seen only as a dark curled silhouette (shark Grand Mole 76-78, 119-120.8).
  At a tail slam the lion just squashes low under it (41.65).
- Thrown: ONE rigid held pose, turning slowly as a whole: the lion belly-up, paws raised and bent,
  head back (42.55-44.85); the shark straight and stiff (54.8-55.2, 56.43-57.03); the panda's
  victim curled. Shown SMALL - a silhouette against the sky or the sun, radial speed lines,
  a lens ring (82.1-82.6, 91.1-92.35, 43.6-44.2) - for 0.5-1.5 s. Never limbs moving.
- Landing: far away inside a big explosion that holds 2-3 s (46.5-49.75, 23.75-27.5, 85-88),
  or lying still on its back, limbs out, in a crater (76.8-78).
ATTACK grammar (Lv.3): title over the attacker in a white ray burst ~2 s → white → a HELD showcase
shot of the attacker doing one big readable thing (summons a school 19-24 s, lifts a boulder
overhead 36.1-40 s, face close-up then rides a boulder 56.8-62 s, coils) → travel (leaps into the
sky, dives through its own mouth 39.0, rides) → POV of the tiny victim looking up in radial speed
lines + FOCUS!! cut-in → impact flash + numbers → victim small in flight, or a distant explosion
2-3 s → the attacker stands in front of the smoke while the HUD comes back.

## Attack pass 2026-12-19 (attacker, cameras, effects; in-page contact sheets at 0.25-0.4 s)
Videos: Don Bison pyfDUI6MCqE (new), Asiatic Black Bear lDg1uRG3rrM (new), Great White Shark
RRJtkrGi_8I, Shark (blue shark) 5S3E5EYvZt4. Times are YouTube seconds.

### Shark tail move (Lv.2 Super): the same film on both sharks, three takes
Great White 46.1-59.6 and 178.8-194.4, blue shark 62.6-76.6.
| shot | time (GW take 2) | length | what |
|---|---|---|---|
| title | 179.1-181.8 | 2.7 s | low 3/4 front, white rays, the shark rearing nose-up; slow white fade |
| rush at the lens | 182.1-182.7 | 0.6-0.75 s | HEAD-ON, low; the shark comes straight at the lens from ~25% of the frame until its open MOUTH FILLS THE FRAME (radial speed lines on the last frames); cut on the mouth |
| ground rush | 183.0-183.9 | 0.85-1.0 s | the lens rides low over the ground beside/behind the shark's dark flank toward the victim (tiny, far), streaks, its shadow on the ground |
| flip | 184.2-184.8 | 0.6-0.75 s | low wide two-shot from beside the victim (victim small, centre-low); the shark arcs UP AND OVER it nose first, whole body in frame against the sky |
| tail slam | 185.1-185.4 | 0.3-0.5 s | close low side shot, the tail comes down on the victim; orange burst + number on it |
| thrown | 185.7 | 0.3 s | close under the victim as it leaves the ground |
| sky | 186.0-186.3 | 0.5 s | victim tiny in the empty sky |
| fall | 186.6-187.2 | 0.75-1.1 s | victim close in the foreground, belly-up, VERTICAL speed lines (it falls), FOCUS!! cut-in |
| second blow | 187.5-188.1 | 0.6 s | same shot: the shark rises behind/below it, jaws open, flips, tail hits it in the air |
| burst | 188.4-188.7 | 0.5 s | radial white burst, the total number, the shark's silhouette in it |
| far | 189.0-189.3 | 0.5 s | empty far landscape (victim a speck coming down) |
| explosion | 189.6-192.0 | 2.5 s | wide, fireball swells and holds |
| stand | 192.3-194.4 | 2.1 s+ | the shark swims in from the blast toward the lens and ends BIG in the foreground (≈40% of the frame wide), 3/4 front, smoke behind; HUD back, drain |
Title end → explosion end: 10.5 s. The attacker is on screen in 7 of 12 shots and is never small
except in the flip (deliberately: the arc reads).

### Shark school move (Lv.3 Great "assault"): Great White 22.6-35, 73-90, 305.5-318.7
| shot | time (take 1) | length | what |
|---|---|---|---|
| title | -24.35 | ~2.7 s | as above |
| close | 24.6-25.6 | 1.0 s | 3/4 front CLOSE-UP, the head fills two thirds of the frame, slow drift |
| showcase | 25.85-28.1 | 2.3 s | head-on, the shark centre frame ≈35% wide, HELD still while small sharks (its school) gather low on both sides |
| gape | 28.35-28.6 | 0.5 s | it snaps its jaws open at the lens (white glint), turns and goes |
| band | 29.1-31.1 | 2.0 s | red-brown horizontal speed-streak band, the school crossing in three lanes; FOCUS!! cut-in from 29.6 |
| POV | 31.35-32.35 | 1.0 s | from behind and above the school flying at the victim in the arena, radial lines, victim tiny at the vanishing point |
| blast | 32.6-34.35 | 1.75 s | flash on the victim, then a WHITE screen with the hit numbers stacking and the bonus line |
| return | 34.6 | | arena two-shot, HUD |
No flight, no far explosion: the white blast is the ending. 11 s after the title.

### Don Bison Lv.1 (15.5-30.5): a charger's two passes
title 15.5-18.25 (front 3/4 low, rays, white fade) → head-on far, it gallops AT the lens and fills
the frame in 0.5 s (18.5-19.0) → side/rear 3/4 CLOSE, body filling the frame, dust (19.25-19.5) →
contact flash (19.75) → victim small in the sky, radial lines, number (20.0-21.0) → victim lands
close with dust (21.25-21.5) → head-on again INTO the lens (21.75-22.25) → it stands head-on,
centre, held 1 s (22.5-23.5) → a HERD appears on the horizon behind it and comes (23.75-25.25) →
0.25 s extreme face close-up, speed lines (25.5) → side TRACKING shot, the herd tramples the victim,
numbers + flashes, FOCUS!! cut-in (25.75-28.5) → a dust cloud fills the frame, the total pops and
holds 1.5 s (28.75-30.25) → HUD. Ending = the dust cloud; the attacker fills the frame in every
shot it is in.

### Don Bison Lv.3 Great (205.65-222.5; again 326-346)
title 2.8 s → head-on, pawing (208.8-209.15) → the ram: a TIGHT two-shot tracking with it, its head
driven into the victim, yellow impact glow, 1.4 s (209.5-210.9) → profile tracking, galloping with
the victim on its horns (211.25-211.95) → from behind/above as it runs off into the distance,
speed lines (212.3-212.65) → 5 s globe gag (213-217.9) → empty plain, it arrives from far (218.25-
218.95) → fast push-in on a rock outcrop (219.3-220.0) → impact, white + total (220.35-221.05) →
collapsed rocks + smoke (221.4-221.75) → it trots in, small, foreground (222.1-) = stand.

### Eagle Lv.2 (opponent, Don Bison 119.2-131): the projectile grammar
title → showcase 0.9 s (spreads its wings low front, then flies up at the lens) → VICTIM ALONE
standing, low 3/4, slow push, 1.2 s (123.4-124.6) → attacker against the streak band flapping,
feathers fly 1.8 s → victim in the arena, wide, darts rain on it with small numbers 1.5 s →
white-out with the total 0.6 s → stand 1.2 s+ (attacker big, profile, lens side, smoke behind).

### Asiatic Black Bear boulder drop (128.4-146)
title → 1.4 s EXTREME close-up head-on, head and shoulder fill the frame, heaving (131.48-132.88) →
1.4 s low shot looking up at the boulder it holds overhead (133.16-134.56) → throws it, wide side
(134.84-135.68) → stands upright in profile 1.4 s, cut-in (135.96-137.36) → boulder at the lens
(137.64-137.92) → victim under it, dust, numbers (138.2-138.76) → victim small against the sun,
radial lines 0.75 s → boulder cracks, explosion close with the total (140.16-140.72) → explosion
wide held 1.5 s → STAND 2.8 s: it walks in from the left foreground, turns to the lens and ends
CENTRE frame, mid-size, the blast behind (142.68-145.48).

### What every attack shares (new in this pass)
1. After the title the first shot of the attacker is CLOSE: its head or whole body fills at least
   half the frame (shark 24.6, bison 19.0/19.25, black bear 131.5). Never a small figure in a wide.
2. A charger/swimmer comes AT the lens until its face (the shark: its open mouth) fills the frame,
   and the cut is on that frame.
3. Travel is shown from the attacker's side: a low ground rush toward the tiny victim.
4. The stand shot ends with the attacker large and facing the lens (shark ≈40% of the width,
   black bear centre), not a head at the frame edge.
5. The shark's aura is white-blue light, never fire-orange.

## Slots pass 2026-12-19
References: Don Bison `pyfDUI6MCqE` (60 fps capture, the main source: rounds at 7-13 s, 100-112 s) and
Asiatic Black Bear `lDg1uRG3rrM` (round 1 at 9.5-22.5 s); Shark `5S3E5EYvZt4` / Great White `RRJtkrGi_8I`
were logged in earlier passes. Read from seek-based contact sheets in the built-in browser (full frames
plus enlarged crops of the reel strip, down to 1/30 s steps). Video only, no audio. Both captures are a
4:3 cabinet picture stretched to 16:9, so widths below are fractions of the stretched frame.

**Layout** (both videos, every round)
- One strip along the bottom, reel centres at y ~0.83 of the height; the lower neighbour tiles run off the
  bottom edge. Left to right: player's attack reel (x ~0.11), player's power reel (~0.31), the button
  (0.5), opponent's power reel (~0.69), opponent's attack reel (~0.89). Each frame is ~0.16-0.17 of the
  width: the reels are large, about a sixth of the screen each.
- Attack reel: green octagon frame standing on a green angular wing that runs out to the screen edge.
  Power reel: gold/orange octagon frame, no wing.
- Centre: a puck-shaped button seen at an angle with a fat arrow bobbing over it, green during the attack
  spin, yellow during the power spin. No words on it.
- Tiles: attack = orange octagon tile, heavy black letter; the special skill's tile is gold (8.10 s), the
  Miracle tile blue. Power = chrome octagon tile, black digits. The tile above and the tile below the
  window are always visible, nearly as wide as the window, cut by the frame and fading away from it.
- Idle reel = a closed blue-grey riveted shutter with a wavy seam.

**Round timeline** (Don Bison round 1; t = video seconds)
- 6.6 ROUND 1 banner. 7.13 the power reels (shutters closed) slide in from the screen edges; 7.26 the
  attack reels follow; 7.53 FIGHT! (big, orange, upper middle) + the green button.
- 7.55-7.62 the attack reel's shutter splits open on its seam (top leaf up, bottom leaf down, ~2 frames)
  and the drum is already turning. Tiles travel DOWNWARD continuously (the tile above is the next one),
  ~65-70 ms a symbol = ~15 symbols a second (opponent reel 7.60-8.37: P T P M T P T G P T M).
- A stop is instant and aligned: no bounce, no overshoot (player 7.78; opponent 8.37).
- "Set your attack!" (small lime text, mid screen) 8.46-8.9; the countdown coin sits above it. Asiatic
  Black Bear: coin 5 at 13.0, 4 at 14.0 (1 s a digit, 5 s total).
- 8.28-8.55 the locked tile turns into a big emblem (~0.27 s): a bolt-shaped P / star-shaped T / ringed G,
  with a black outline, about 1.4x the frame and breaking out of it; the wing flashes pale for one or
  two frames (8.55). The Miracle lock is a blue ringed disc with a ring pulse (8.99-9.13).
- 9.2-10.13 (~0.95 s) the power drums turn behind CLOSED shutters: only the tiles above and below move.
  10.20 "Attack!" + yellow button: the shutters split open (~0.13 s) and the numbers show.
- Power spin speed = the attack reel's (~67 ms a symbol). Player stops 10.66, opponent ~11.0, again with
  no bounce. 11.20-11.40 both plates flare white and take a heavy black ring. Asiatic Black Bear: the
  coin counts 5 (16.5), 4 (17.5), 3 (18.5) during the power spin.
- 13.0 the big chrome plates over the animals (Pass 6 timing: both stopped -> plates meet ~1.75 s).
- Opponent: its reels are drawn exactly like the player's (same tiles, same roll, same emblems), mirrored.

**Tie** (Don Bison 107.5-112): gold burst between the plates, both plates leave, coin + "Tiebreaker
Charge x1" (109.75) with the yellow button; only the power reels reroll, the attack emblems stay.
Their shutters are closed again until the reroll opens them (109.0).

**Ours before -> after**
| | arcade | ours before | ours now |
|---|---|---|---|
| reel size | ~1/6 of the width | 11vw (≤168 px) | 13vw (≤196 px), `--reel` |
| neighbour tiles | whole tiles, ~as wide as the window | small tabs (0.66 x 0.3) | 0.74 x 0.4 tiles tucked under the frame, fading out |
| drum direction | down, next tile above | next tile below | down (`fight-nb-up` = next) |
| roll | continuous | symbol dropped in over 45 ms per step | continuous (`--roll` per frame, eased to dwell mid-window); frame ring drawn over the tiles |
| shutter | splits on the seam when the spin goes live | face swap | two leaves part in 140 ms (`.fight-shutter` leaves) |
| locked attack | emblem bigger than the frame | same tile, white letter | `.fight-emblem`: G ember / T star / P bolt / M orb (our shapes), 1.26x the frame, pop 0.3 s |
| locked number | flare, black ring | pop | flare 0.34 s + black/white ring |
| button | angled puck + bobbing arrow, no words | round button with small words | puck + arrow; the words stay for screen readers |
| opponent reel (solo) | same drum as the player's | blurred strip | same drum (`.fight-drum`, painted from the flow clock) |

**Still different (deliberate or open)**
- Spin speed: arcade ~67 ms a symbol; ours 155 ms (115 tiebreak, 95 jammed), kept: the cadence is part
  of the agreed skill/odds design (2026-11-28). Matching it is a balance decision for the user.
- The arcade's power drum turns for ~1 s behind closed shutters before "Attack!"; ours holds still
  during the 700 ms stakes beat with the shutters closed.
- The reels sliding in from the edges before FIGHT! (7.13-7.5) and the wing's pale flash on a lock are
  not built. The arcade wing is a stepped angular shape; ours is a straight band.
- No audio was studied (seek-based sheets), so reel sound cues are unchanged.

## Reaction pass 2026-12-19
Watched in the built-in browser (in-page seek sheets, 8-20 fps round each hit): Asiatic Black Bear
lDg1uRG3rrM (4:13), Don Bison pyfDUI6MCqE (8:00), Great White Shark RRJtkrGi_8I (6:37). Times in s.
V = victim, A = attacker.

| # | Video, time | Attack | Before the blow | At the blow | In the air | Landing / after |
|---|---|---|---|---|---|---|
| 1 | Bison 15.2-21.6 | Bison Lv.1 charge on the ray | V idle on its mark in a wide side shot (19.8) | no reaction pose: A's rump crosses the lens, white star, "300" pops on V (19.8-19.9, 2-3 frames) | cut to the sky: V small (~8% of frame height), one stiff shape spinning, radial speed lines, 0.7 s (19.9-20.5) | cut to a far static wide: V drops in from the top (20.6-21.0), hits at 21.05, a tan dust plume 0.5 s, one small bounce, lies; a second number ("150") at the landing; dust hangs to the HUD |
| 2 | Bison 23.4-30.5 | Bison Lv.2 stampede on the ray | herd shot, V not on screen 2.2 s; V alone hovering 0.6 s (25.65-26.1) | each bison's pass BOUNCES V up off the herd (26.4, 27.0, 27.3, 27.9: white star, V popped ~1 body up, stiff, turning); numbers stack 450 / 300 | never leaves the two-shot | the herd's dust swallows the frame for 1.6 s with the total (28.9-30.5); V not seen again before the HUD |
| 3 | Bison 52-69 | Eagle grab + drop on the bison | V small on the ground under A's shadow, from above, standing (52.4-54.0) | grabbed (54.2): carried in its STANDING shape, legs hanging (54.8-55.6, sky, V 10% of frame) | dropped: falls on its back, legs stiff in the air, vertical speed lines, FOCUS (62.4-63.2); far and small again (63.3-64.1) | lands FAR away in a dust cloud ~1/4 of the frame wide (64.2), number over the dust, cloud holds 1.3 s; A lands in the foreground (65.6), V a small lying shape behind it till the HUD; hard cut to both on their marks (69.1) |
| 4 | Bison 145-161 | Bison Lv.3 on the eagle | V not shown (showcase of A 150-151.8) | white-out (151.9) | red sky, V small, tumbling with rock chips, numbers stacking, 1.7 s (154.5-156.2) | white-out, planet-scale explosion 3.6 s; V not seen |
| 5 | Bison 424-437 | Miracle on the bison | - | white (430.0) | lilac sky: V enters big at the frame edge and recedes to a dot in 1.4 s, STIFF stride pose (legs under it, slightly bent), tumbling end over end ~3 turns/s (430.8-432.2), "344" chips trailing off it | white-out; a star far off (1290) |
| 6 | Black Bear 37-47 | Gold art crescent on the scorpion | V tiny on its mark in a far wide (37.1-37.5) | crescent lands: white star + two expanding rings, "300" x3 stacked (37.6-38.3) | thrown into the sky, small, stiff (38.5-38.6); after the finisher: from below against the sky, V ~25% of frame, stiff, turning slowly (~90 deg/s), "2000" under it, 1.6 s (44.6-46.2) | A lands in the foreground, V drops far behind it and lies, small dust (46.3-47.0); KO |
| 7 | Black Bear 80-104 | Miracle on a quadruped | V alone from HIGH above, crouched small, 0.5 s (94.0-94.5); from low behind it looking up, 0.4 s (94.6-94.9) | far wide: the object lands on its spot, flash (96.6) | - | dust ring 1 s, then the object sits where V was; V never shown again |
| 8 | Black Bear 130-145 | Bear Lv.3 boulder on the leopard | V small under the falling boulder, standing (138.0-138.1) | dust cloud hides it completely 0.6 s, "450" over the dust (138.25-138.75) | not shown (A flies 138.9-139.9) | second slam: V a small crouched shape at the rock's foot for 2 frames (140.0-140.13), then rock burst + fireball 2.2 s with "1050"; A walks in front of the smoke (142.5); V not seen |
| 9 | Black Bear 157-172 | Leopard Lv.3 "Big Bang" on the BEAR | 3.8 s on its mark while A circles it (161.5-165.3): a braced WIDE stand - legs spread and fairly straight, body a little low, head low and level, turning its head a little to follow A. Not a belly-down crouch, no steps | the pillar pops it off the ground IN THAT STANDING SHAPE: legs gather a little under it, front end up (165.35-165.5), "270" | rises as one stiff body, pitching nose-up ~120 deg/s, legs hanging (165.5-166.05); then hidden in the fire column 1.7 s; explosion in the sky (168.0) | A lands in the foreground; V drops FAR behind it, upside down, one bounce (170.1-170.5), "216" at the landing, lies on its side as a dark shape till the HUD (172) |
| 10 | Shark 122-129 | Hippo Lv.3 slam on the shark | V on its mark, idle, in a wide (125.2-126.0) | A lands on it in a yellow dust cloud (126.3); V flat under it | - | V lies flat under A till the HUD (128.9) |

What every hit shares:
- BEFORE: the victim holds a stand or a cower. It follows the attacker with its head at most.
- AT THE BLOW: no squash-and-duck. Either it is hidden (flash, dust, the attacker's body) or it is
  POPPED UP in its standing shape, front end first. The numbers pop on it at that frame.
- IN THE AIR: one stiff shape = the standing/stride pose picked up (legs under the body, slightly
  bent, one pair ahead of the other), never limbs folded into the belly, never a dead-bug. It
  turns as a whole: usually slowly (90-120 deg/s), fast only in the Miracle (#5). Small in frame
  (8-25%), dark against the sky.
- LANDING: far from the lens, in a dust plume or an explosion, one small bounce at most, lies
  still as a small dark shape; a hard cut puts it back on its mark. It is never seen getting up.

### Compared with ours (rendered 2026-12-19, Bear G on the Moose, `rxa`), biggest first
1. Flight pose: the Moose flew with its legs folded tight into its belly and the Bear as a
   belly-up dead-bug; from below both read as a lump of limbs. Arcade = the stiff standing shape.
2. The thrown Moose washed out to cream in the sky shot (lit from below); arcade victims are
   dark against the sky.
3. Hit reaction (`Recoil`): ours ducked the face into the dirt (the Moose looked like it was
   grazing). Arcade victims are jolted UP and back.
4. The Bear's `Brace` was a half squat on bent legs; the arcade bear waits in a braced wide stand.

### Built (2026-12-19)
- `Splay.FBX` (both) = the HANG pose: the standing shape picked up, feet placed by IK (`HANG`
  goals in tools/blender/reactions.py), head up and back, jaw open.
- `Recoil.FBX` (both) = the JOLT: frame 1 front end thrown up off the forefeet, head up and
  aside; forefeet back down by frame 12; held leaning away.
- Bear `Brace.FBX` = braced wide stand (pelvis -13, feet 45% wider, head low and level).
- Flight shot: the arena's three lights dim by half with the flight level (`flightDim` in
  arena3d-runtime.js, `window.__arkFlightDim`), so the victim is a dark shape on the sky.

### Built from this pass (2026-12-19; rendered on the Shark's own model for the first time)
Before: every Shark film opened on a small orange shark hovering head-on for 1.3 s; the Tail Lash's
flip left the frame; the watch shot cropped its head; its aura made the pale belly goldfish orange.
- `rush` opening (Shark G/T, Moose G): 0.9 s head-on at the lens, the dolly closing to the
  open mouth / the face, cut on it → ground rush from behind its flank (wide lens, victim ahead).
- Shark T = the arcade tail move shot for shot: rush → ground rush → flip two-shot → tail slam →
  tossed up → sky → second tail blow → far explosion 2.2 s → stand (the shark large, facing the lens).
  Ours keeps a bite between the slam and the sky, and gathers in the fire void where the arcade
  shows the victim falling close under vertical lines.
- Shark G: rush combo + pose; Shark P: closer held showcase, school band, red-sky throw (no rocks).
- Cool white-blue aura and key light on the shark.
Still different: no school gathering round the shark in P's showcase, P's band comes after the
bite (arcade: band → POV → white blast, no bite), no vertical-line falling shot, Gold Change
arts not compared in this pass.

## Round flow 2026-12-22 (everything in a round outside the attack film)
Reference: Brown Bear y36Y_Ue2Pr0, round 1 (9.4-33.6 s, an ordinary hit: Batting Bear, 20 vs 10)
and the bout-1 knockout + victory (92-113.6 s), sampled at 5 fps from the user's capture of the
video (clock = the video's); cut times to 1/30 s are the earlier passes' (top of this file, Pass 6).
Sizes are of the frame (16:9): w = width, h = height.

### The arcade round, beat by beat
| beat | s | camera | animals in frame | HUD / effects |
|---|---|---|---|---|
| arena fades in from white | 9.4-10.2 | THE WIDE: side on, from above the animals' backs looking DOWN ~12-16 deg: the plain fills the frame behind them, the horizon is a strip at 5-8% from the top | bear x 6-42% w (36% w, 28% h), feet at 65% h; opponent x 62-92%; ~20% w of open ground between them | none; bear in its fire aura; ground a light khaki, RGB ~(122,109,60); bear flank ~(93,53,22) |
| HUD in, round banner | 10.2-11.4 | same, drifting slowly along the line of the animals (the bear slides to the left edge, cropped) | idle, breathing, on their marks | names/health/strength plates, stat rows; big ROUND 1 across the middle 10.6-11.3 |
| reels slide up, FIGHT! | 11.8-12.9 | same | same | reels up from the bottom 11.8; FIGHT! 12.0-12.9 (0.9 s) over spinning attack reels |
| set your attack | 13.0-15.4 | same (still drifting) | bear x -5..30%, opponent 60-92% | fire coin 5..3 + "Set your attack!" only AFTER FIGHT!; the player locks at 15.4 |
| spin close-up, attacker | 15.53-17.23 (1.70) | low 3/4 front, head and shoulders, sky behind | bear fills ~80% h, roars | power reels spinning; "Attack!" coin from ~16.9 |
| spin close-up, opponent | 17.23-18.93 (1.70) | same on the other animal | fills the frame | coin 5..3 |
| wide, reels stopped | 18.93-20.2 | THE WIDE again (a little lower and nearer: bear ~40% h at the left edge) | on marks | stopped numbers 20 / 10, no coin |
| plates | 20.2-20.9 | same, a jolt as they meet | same | two number plates fly in from the edges, meet 20.67-20.87, the winner's goes on through |
| hold | 20.9-22.5 | same | the loser shies (wings out), the winner growls | shards gone by 21.4 |
| swoop, attacker alone | 22.53-22.73 | fast move onto the attacker | attacker alone | HUD leaves |
| (film: title 22.73-25.87, head-on 25.87-27.67, fire void 28.33-29.2) | | | | |
| throw | 29.33-30.0 | victim falls into frame under the red sky, lands far off | victim ~12% h, shadow under it | red wash |
| landing | 30.0-32.2 (2.2) | same far shot, day light | victim tiny, lying, a dirt burst at 30.2-30.5 | HUD back at 30.2 WITHOUT stat rows or reels; the damage (1400) big and low-centre 30.2-30.9; red total under the victim's plate 30.6-32.0; bar drained by 30.6 |
| cut back | 32.2-33.1 | THE WIDE, both on their marks (the victim on its feet at the cut) | bear 8-42% w, opponent 62-90% | stat rows back at 32.4 |
| reels slide in | 33.1-33.4 | same | same | reels |
| FIGHT! (next round) | 33.6-34.5 | same | same | coin + "Set your attack!" at 34.6 |
Round length FIGHT -> FIGHT 21.6 s; cut back -> FIGHT 1.4 s; film (plates -> cut back) ~12 s.

### The arcade knockout + victory (bout 1, Nadare Breaker ends it)
| beat | s | what |
|---|---|---|
| last film shot | 97.7-99.3 | over the attacker's shoulder (it is LIT, big at the right edge), smoke far off; HUD back 98.0, red total 1800, the bar drains to nothing |
| dark dip | 99.3-99.9 | screen to near black, PERFECT! slides across |
| winner, profile | 99.9-101.3 | medium side shot, low; the winner 50-60% h, head up, roaring; PERFECT! + You win! (100.3) |
| winner, head-on | 101.4-102.0 | it comes at the lens, ~35% h, growing |
| winner, low close | 102.0-102.6 | under the jaw, fills the frame |
| sky | 102.7-105.5 | blue sky, You win! held |
| crest on white | 105.6-109.4 | wipe to the next arena |
| next arena | 109.6-113.5 | wide fades in; ROUND 2 110.6-111.4; reels 111.8; FIGHT! 112.2-113.2; coin 113.5 |
The loser is never in the victory shots.

### Ours before this pass (packed rigs, 12 fps game clock, stills at 4 fps)
Biggest differences first:
1. THE WIDE: lens at y 2.35 z 10.6 looking almost level (6 deg): horizon at 40% h with trees,
   boulders and mountains right behind the animals; animals 25% w each, nose to nose in the
   middle (centres at 31% / 68% w; arcade 23% / 77%).
2. Dark: ground RGB (55,42,10) (arcade 122,109,60); bear flank (31,24,17), Moose (24,11,4)
   (arcade bear 93,53,22): two dark shapes on a dark brown field.
3. A dashed rail (old deck CSS) drawn straight across the arena at the animals' knees.
4. Spin close-ups: cut off the moment the player locked (a quick lock showed only the bear),
   and a third close-up if the player waited; the animals unlit in them.
5. FIGHT! and the coin + SET YOUR ATTACK! on screen together.
6. Cut back -> FIGHT! 0.4-0.5 s (arcade 1.4 s): the reels were back on the cut.
7. Victory: winner a third of the frame tall, 7 m off; the loser lying beside it, its legs a
   dark shape at the frame edge.
8. The watch shot after a far crash: the attacker's back an unlit black slab.

### Built (blocks marked `// ── round flow ──`)
- `WIDE_CAM` {y 2.9, z 9.0, targetY .45} (cinematics core; `wideCam()`, dev `window.__arkWide`):
  one wide for the reels (runtime default), the film's clash, the tie clash and the cut back
  ('returnWide'). 15 deg down; marks project to +-0.48 of the half-width. A slow drift along the
  animals' line between films (+-0.3 m over 11 s; off under reduced motion, `__arkNoDrift`).
- Plains ground lifted to khaki (`GROUND_LIFT`, forest-arena.js; dev `__arkGroundLift`).
- `wideKey`: a warm light from the lens (1.6), on only in the wide, the spin close-ups, the
  attacker-alone clash shot and the watch shot; the film's own shots keep their light.
- Spin close-ups: one each (1.72 s), then the wide until the reels stop; a quick power lock is
  held (reels stopped, nothing else changes) until the second close-up has played
  (`NoahsArena3D.spinLeft()`, combat-ui `commitSoon`; not on a tie reroll / reduced motion / 2D).
- FIGHT! first, the coin and label fade in 0.95 s later (CSS only; the timer is unchanged).
- `SOLO_MS.ret` 300 -> 1000: the cut back holds on the wide ~1.5 s before FIGHT!.
- Victory: lens 5.2 m in front of the Bear (6.4 the Moose), easing in 1 m; the loser is hidden.
- The dashed rail is gone.
- Harness (in the repo): `tools/rig/serve.sh` (this worktree on :4176), `tools/rig/flow.py`
  (plays a solo bout on the 3D models on a virtual clock, stills + events), `tools/rig/sheet.py`.

### After (free Bear vs Moose, `tools/rig/flow.py`, SEED 11; beat sheets docs/sheets/flow-round.jpg, flow-ko.jpg)
Ours, game seconds from FIGHT!: FIGHT! 0.1-1.4 (arcade 0.9 s long); coin 1.0; attack lock 2.25 (bot);
close-up A 2.33-4.05, B 4.05-5.77 (1.72 each; arcade 1.70); wide 5.8; lock 6.0; plates meet 7.83
(1.75 s into the clash; arcade 1.74); hold to 9.58; attacker alone 9.58-10.2 (arcade 0.2-0.7); title.
Cut back 22.5; film ends 24.1; FIGHT! follows ~1.6-2 s after the cut (arcade 1.4) unless a trait
awakens first (ours +1.9 s). Wide: bear x 3-40% w, Moose 58-98%; ground RGB ~(110-125, 100-115, 60-75);
free Bear flank ~(105,75,45) (arcade 93,53,22); the Moose's coat stays near black-brown (its texture).
Victory: winner ~45% h (was 30%), alone.
Still different: no ROUND n banner / reel slide-in at a bout's start; FIGHT! is 1.3 s; the victory is
one head-on shot with no sky outro (user decision) and the solo BOUT COMPLETE panel covers the
winner's legs from 1.3 s; our animals stand taller for their length than the arcade's bear (model
proportions), so at the same width they are ~45% h against its 28-40%; no always-on fire aura.

## Bear rebuild (2026-12-19 / redone 2026-12-22)
One arcade bear attack per move, replicated shot for shot (`SOLO.bear.*.film`). Measured on:
Brown Bear y36Y_Ue2Pr0 from the 30 fps local capture (cuts = frame differences); Giant Panda
pbzFslAMQBY and Asiatic Black Bear lDg1uRG3rrM from in-page contact sheets (0.25 s / 0.28 s a
cell). Size = the subject's height as a share of the frame height. Times are the video's.
The same tables drive the harness: `tools/rig/bearshots.py`.

### G = Nadare Breaker (Brown Bear, 84.53-99.77 s)
| # | start-end | len | camera | size | attacker | victim | effects |
|---|---|---|---|---|---|---|---|
| 1 | 84.53-87.67 | 3.1 | profile, low, slow push | 45% | stands, aura, roars | - | ray burst 85.2-85.5, name, white fade 87.0-87.6 |
| 2 | 87.67-88.87 | 1.2 | head-on 3/4, low, close | 62% | crouched on all fours, aura flares | - | - |
| 3 | 88.87-89.07 | 0.2 | same | fills | bounds at the lens | - | dust |
| 4 | 89.07-89.57 | 0.5 | low, close, from the attacker's side | 85% wide | - | alone, braced | - |
| 5 | 89.57-90.27 | 0.7 | same shot, easing back | both | comes in from the lens side, rams it across the ground, rears at 90.2 | driven back | dust |
| 6 | 90.27-90.47 | 0.2 | same, wider | 75% | upright, uppercut | thrown up | light streak, burst, hit number |
| 7 | 90.47-91.13 | 0.67 | low, looking up | 8% | - | small in the sky, rigid | radial lines, the number rides along |
| 8 | 91.13-92.63 | 1.5 | low 3/4 front, close, slow push | 110% (knees up) | upright, arm cocked, gathers | - | fire void |
| 9 | 92.63-94.0 | 1.37 | straight down from high above, falling | 6% to 22% | upright, waiting, looking up | (its own view) | bare ground |
| 10 | 94.0-94.53 | 0.53 | low, close, attacker at the frame edge | 130% | upright, looks up | - | - |
| 11 | 94.53-94.97 | 0.43 | same | - | punches | drops in from the top, hit at 94.6 | white burst, number |
| 12 | 94.97-97.7 | 2.73 | wide, low, on a rock outcrop (30% wide) | - | - | streaks in at 95.1-95.25 | speed lines, number 95.5, flash 95.57, rocks slump, smoke |
| 13 | 97.7-99.77 | 2.07 | over the attacker's shoulder, close | 38% wide | head and back at the frame edge | - | smoke centre, HUD back |

### P = Batting Bear (Brown Bear, 186.9-196.37 s)
| # | start-end | len | camera | size | attacker | victim | effects |
|---|---|---|---|---|---|---|---|
| 1 | 186.9-190.0 | 3.1 | profile, low | 45% | stands, roars | - | rays 187.5-187.8, name, white fade 189.0-189.9 |
| 2 | 190.0-191.83 | 1.83 | head-on, low | 55% to 85% | rises off all fours by 190.6, cocks the right arm out by 191.5 | - | aura |
| - | 191.83-191.93 | 0.1 | white | | | | |
| 3 | 191.97-192.27 | 0.3 | same shot | 85% | arm cocked high | - | - |
| - | 192.3-192.5 | 0.2 | white, then grey fading up into the fire | | | | |
| 4 | 192.5-193.13 | 0.63 | medium close, waist up | 160% | the arm comes round toward the lens | - | fire void, 4-point glint on the paw 192.8-193.0 |
| 5 | 193.13-193.33 | 0.2 | same, dolly into the face | fills | face, then fur | - | - |
| - | 193.37-193.47 | 0.1 | one black frame, one red-white frame | | | | |
| 6 | 193.47-196.37 | 2.9 | ONE fixed wide from the side, low | 14% | - | drops in from the top left (193.6), lands right of centre (194.0), lies | arena washed red until 194.1, day by 194.3, total at the landing spot 194.3-195.0, HUD back |

### T = the leap (Giant Panda, 16.5-29.5 s)
| # | start-end | len | camera | size | attacker | victim | effects |
|---|---|---|---|---|---|---|---|
| 1 | 16.5-19.4 | 2.9 | profile, low | 50% | stands | - | rays, name, white |
| 2 | 19.5-20.4 | 1.0 | head-on 3/4, low, close | 78% | on all fours, coils lower | - | - |
| 3 | 20.4-20.9 | 0.4 | same | out of frame by 20.6 | springs straight up | - | dust column |
| 4 | 20.9-21.6 | 0.65 | from the ground, looking up | 35% to 8% | rising, small | cut-in portrait | blue sky |
| 5 | 21.7-22.6 | 0.9 | from the ground, looking up | 10% to full | falls AT the lens | cut-ins | radial lines from 22.25 |
| 6 | 22.7-23.3 | 0.6 | straight down from high above | 5% | - | tiny on the ground, looking up | radial lines |
| 7 | 23.4-23.7 | 0.25 | above and in front, close | fills | - | close | lines, white |
| 8 | 23.75-26.0 | 2.25 | wide | - | - | - | white-out, fireball 60% of the frame, total 23.75-24.6 |
| 9 | 26.1-29.5 | 3.3 | medium, the attacker in front of the smoke | 50% | walks in, ends centre-right, faces the lens | - | smoke, HUD back 27.75 |

### S = the boulder drop (Asiatic Black Bear, 128.4-146 s)
| # | start-end | len | camera | size | attacker | victim | effects |
|---|---|---|---|---|---|---|---|
| 1 | 128.4-131.3 | 2.9 | profile, low | 50% | stands | - | rays, name, white |
| 2 | 131.48-133.0 | 1.5 | extreme close-up, low, 3/4 front | head and shoulder fill it | heaving | - | - |
| 3 | 133.16-134.7 | 1.5 | low, looking up | boulder 60% | upright under the boulder it holds overhead | - | dust |
| 4 | 134.84-135.7 | 0.85 | wide, side | boulder 45% | hurls it, drops to all fours | - | sparks |
| 5 | 135.96-137.4 | 1.4 | medium, 3/4 | 85% | upright, watching it go | cut-in | - |
| 6 | 137.64-137.92 | 0.3 | from under it | fills | - | - | the boulder comes down at the lens |
| 7 | 138.2-138.8 | 0.6 | wide | boulder 25% | - | under it | dust, small numbers |
| 8 | 139.04-139.7 | 0.7 | low, far | 8% | - | small against the sun, rigid | dark sky, radial lines |
| 9 | 139.88-140.72 | 0.6+ | close on the boulder | 75% | - | comes down on it | it cracks, explosion, total 140.44 |
| 10 | 141.0-142.4 | 1.5 | wide | - | - | - | fireball, rubble |
| 11 | 142.68-145.5 | 2.8 | medium, the attacker in front of the blast | 40% | walks in from the left, ends centre | - | HUD back 143.5 |

### As built (free Bear, rendered 2026-12-23) and what still differs
Sheets (our frame per arcade shot, the arcade shot described in words): `docs/sheets/bear-G.jpg`,
`bear-T.jpg`, `bear-P.jpg`, `bear-S.jpg`; made with `tools/rig/film.py` (SBS=1) + `tools/rig/sbs.py`.
Shot counts and order match the four tables; our lengths are within 15% of the arcade's, except:
G head-on 1.59 vs 1.20 s, G uppercut 0.25 vs 0.20 s, T spring 0.40 vs 0.50 s, T victim close
0.25 vs 0.30 s, S crack + blast 0.60 vs 0.84 s.
- All four: the title shot is our existing title (same camera, our lettering). Stand / watch shots
  are static: the arcade attacker walks into them. No cut-in portraits of the victim or attacker.
  Totals are our damage x50, so the numbers are bigger than the arcade's. Our fireball is the
  existing soft orange sprite blast, not the arcade's sharp-edged one.
- G (Nadare Breaker): the fire-void wait and the over-the-shoulder watch are mirrored when the
  Bear is player one (it stands on the left). The falling view is straight down on the ground with
  the victim small; the arcade shows the bear as the growing dot. The free Bear's knock-up is its
  Claw Swipe and the punch its High Paw Strike.
- P (Batting Bear): no black frame between the lens hit and the red arena (white flash only). The
  free clip rears late, so the head-on shot shows the rise in its last third.
- T (panda leap): the free Bear has no jump clips; it holds its Brace for the coil and the Bull
  Rush pounce pose in the air.
- S (boulder drop): the free Bear lifts with its hind-leg idle and throws with High Paw Strike;
  the boulder is a flat-shaded rock, not textured; the close-up is from slightly lower.
- Paid Bear: the take mapping (`PREMIUM_FILMS.bear`, script beats' first clip) was rebuilt from
  notes without the paid files. UNVERIFIED on the rig.

## Moose rebuild 2026-12-19
User verdict on the Moose's films: "looks nothing like the original game, it should be near
identical". Earlier passes mixed ideas from different arcade moves. This pass takes ONE arcade
attack per Moose move and rebuilds its shot list (lengths, camera, staging, effects, number
moments); models, clips, effects and words are ours. The playlist has no moose, deer, buffalo
or rhino (38 videos: cats, bears, canids, snakes, birds, sharks, rays, elephant, crocodilians),
so the sources are the two big horned/tusked chargers: Don Bison (pyfDUI6MCqE) and the African
Elephant (ERS-rOofV3E, same uploader). Sampled in-page at 4 fps (0.25 s cells), so cut times are
±0.12 s. "Size" = the subject's height as a share of the frame. Tables: `src/moose-films-core.js`
(`FILMS`, one entry per shot, in film order); staging: `src/moose-film-runtime.js`. Every film
starts after the usual clash + title (title: low 3/4 front, rays, 2.75 s, white fade; ours 2.9 s).

### G ANTLER CHARGE = Don Bison Lv.1, 18.5-30.4 s (11.9 s; ours 11.6 s)
| # | arcade | len | camera | size | attacker | victim | effects | ours (shot, ms) |
|---|---|---|---|---|---|---|---|---|
| 1 | 18.5-19.1 | 0.6 | head-on, low, static | 15 → 45% | gallops straight at the lens from far | off screen | lines on the last frames | rushLens 600 |
| 2 | 19.25-19.6 | 0.35 | close, low, lens side, pans with it | body fills the frame | passes the lens at full gallop | at the frame edge | dust behind it | passLens 350 |
| 3 | 19.75 | 0.25 | wide side shot | both ~30% | head into the victim | struck, pops back | white star, first number | hit 250 |
| 4 | 20.0-21.1 | 1.25 | from below, sky only | victim ~8% | - | one stiff shape, turning | radial lines, number | sky 1250 |
| 5 | 21.25-21.6 | 0.45 | low, close | victim ~40% wide | - | drops in, lands, one bounce | tan dust plume, second number | land 450 |
| 6 | 21.75-22.35 | 0.7 | head-on, close, slow push | 80% | stands, glow on its head swells to a flash | - | ring of light, flash | faceLens 700 |
| 7 | 22.5-25.35 | 3.0 | head-on, further back, static | 50% | stands, held 1.25 s; then its herd shows on the horizon and comes | - | cut-in from 24.5 (theirs; none in ours) | herd 3000 (herd from 1250) |
| 8 | 25.5 | 0.25 | extreme close-up of the face | fills | - | - | radial lines | face 250 |
| 9 | 25.75-28.6 | 3.0 | side on, static, victim centre | runners 45%, victim 15% | herd gallops through left to right, front and back of the victim | bounced up at 26.4, 27.0, 27.3, 27.9, stiff, turning | white stars, numbers stacking, dust building | trample 3000 (hits 650/1250/1550/2150) |
| 10 | 28.75-30.4 | 1.75 | same | - | - | hidden | dust fills the frame; the total pops at ~29.0 and holds | dust 1750 (total at 250) |

### T ANTLER SWEEP = African Elephant lifter, 23.4-34.0 s (10.6 s; ours 9.95 s)
| # | arcade | len | camera | size | attacker | victim | effects | ours |
|---|---|---|---|---|---|---|---|---|
| 1 | 23.4-23.9 | 0.5 | close side 3/4 from the front | body fills the frame | lowers its head | - | - | ready 500 |
| 2 | 24.0-25.1 | 1.1 | profile close-up of head and tusks | head fills | scoops low and forward | - | wall of fire behind | scoop 1100 |
| 3 | 25.25-25.6 | 0.35 | from behind its rump | rump 60%, victim 15% top right | head comes up under the victim | lifted on the tusks | radial lines, flash, cut-in (theirs) | lift 350 |
| 4 | 25.75-28.4 | 2.7 | close, from its flank, slow drift | body fills the left 2/3 | holds the victim up, shaking it | wriggles on the tusks, small | - | hold 2700 |
| 5 | 28.5-28.7 | 0.25 | low, wide | - | flings upward | goes straight up | dust streak | fling 250 |
| 6 | 28.75-29.6 | 0.9 | sky | victim 25% → 12% | - | turning, receding | plain sky | sky 900 |
| 7 | 29.75 | 0.25 | from above, looking down at the land | victim 20% | - | falling toward the ground | - | fall 250 |
| 8 | 30.0-31.1 | 1.2 | far wide of the land | - | - | - | dust burst where it lands; total pops at 30.0 | farBlast 1200 (total at 150) |
| 9 | 31.25-33.9 | 2.7 | same direction, the blast behind | 70-80% | walks in from the left edge, turns to the lens | - | dust hangs; HUD back at 31.75 | stand 2700 |

### P REAR STOMP = Don Bison Lv.3 Great, 150.0-162.4 s (12.4 s; ours 11.6 s)
| # | arcade | len | camera | size | attacker | victim | effects | ours |
|---|---|---|---|---|---|---|---|---|
| 1 | 150.0-151.75 | 1.75 | close 3/4 front, slight push | fills 80% of the width | stands, power gathering | - | ring of light at its head swells, ground glow, burns to white | showcase 1750 (ours rears and stomps into the white) |
| 2 | 152.0 | 0.25 | white | | | | | white1 250 |
| 3 | 152.25-153.5 | 1.4 | victim, low front | victim 45% | - | stands in it, shaking | the ground bursts into white light, dark rock chips fly up; cut-in (theirs) | erupt 1400 |
| 4 | 153.75 | 0.25 | whole arena, far | victim 12% | - | in the light | a pillar of light on it | pillar 250 |
| 5 | 154.0-154.25 | 0.4 | white | | | | | white2 400 |
| 6 | 154.5-156.25 | 1.75 | red sky | victim 12% | - | small, tumbling among chips | numbers stack; red bleaches to pink-white | redSky 1750 |
| 7 | 156.5 | 0.25 | white | | | | | white3 250 |
| 8 | 156.75-158.0 | 1.25 | the planet from space | planet 80% | - | - | a ring of light opens on its surface | world 1250 |
| 9 | 158.0-160.9 | 2.9 | same | | - | - | fire spreads until it wraps the planet; HUD back at ~160.3 | worldFire 2900 (damage at 300) |
| 10 | 161.0-162.4 | 1.4 | same | | | | fades to white | whiteOut 1400 |

### S LEAPING ANTLER DRIVE = Don Bison ram and carry, 208.75-223.5 s (14.75 s; ours 13.6 s)
| # | arcade | len | camera | size | attacker | victim | effects | ours |
|---|---|---|---|---|---|---|---|---|
| 1 | 208.75-209.25 | 0.6 | head-on from far down its line | 45% | head lowered, paws, starts | - | glow on its head | paw 600 |
| 2 | 209.5-210.9 | 1.5 | tight two-shot travelling with them | its head fills the left half | head driven into the victim, at full gallop | carried on its horns | hot glow where they meet, small numbers, ground streaking | ram 1500 |
| 3 | 211.0-211.9 | 1.0 | profile, further back, tracking | 55% | gallops, victim on its horns | carried | streaks | gallop 1000 |
| 4 | 212.0-212.75 | 0.9 | from behind and above, static | 20 → 3% | runs off into the distance | carried | converging lines, dust trail | runOff 900 |
| 5 | 213.0-218.0 | 5.0 | the planet from space | - | a streak runs round the planet | - | landmark postcards pop in (their gag; not copied) | world 4300 |
| 6 | 218.25-218.9 | 0.75 | empty plain, static | speck → 15% | arrives out of the distance | carried | - | arrive 750 |
| 7 | 219.0 | 0.25 | close, side | fills | tears past the lens | carried | glow | pass 250 |
| 8 | 219.25-219.9 | 0.75 | fast push-in on a rock outcrop | rocks 30 → 70% | - | - | converging lines | rockPush 750 |
| 9 | 220.0-220.25 | 0.4 | low at the foot of the rocks | 40% | arrives at the rocks | carried | - | rockHit 400 |
| 10 | 220.5-221.0 | 0.75 | close on the rocks | | - | - | white-gold burst, boulders fly, total | burst 750 (total at 60) |
| 11 | 221.25-222.0 | 0.9 | wide | | - | - | rubble, smoke column | rubble 900 |
| 12 | 222.25-223.5+ | 1.5 | same | 10 → 60% | trots out from behind the rubble to the lens | - | HUD back | trot 1500 |

### Built
- `mfilm` film family in the cinematics core (`mooseFilm`, `mooseAt`; timing `mfilm`, `shots`,
  `blows`, `tallyWindows`): after the title's white the shot table runs; `landAt` = the arcade's
  total; shots are named `mf<Name>`; `event.mfilm===false` gives the old grammar.
- Clips keyed for it (tools/blender/moose_films.py): `Antler_Lift.FBX` (lower, scoop, hook up,
  hold and shake, fling), `Ram_Run.FBX` (gallop with the rack levelled).
- Effects, all ours: a herd of six clones of our Moose, dust puffs (plume / trail / cloud),
  light on the rack, the ground bursting into beams and rock chips, a pillar of light, our Earth
  with a ring of light, a spreading fire shell and a streak running round it; the existing far
  crash rocks and dust burst.
- Side-by-side sheets (our frames; arcade shot described in words): docs/sheets/moose-*.jpg.

### Rendered on the rigs and compared (2026-12-23; sheets docs/sheets/moose-G/T/P/S.jpg)
All four films were rendered on the packed rigs at the 16 arcade-paired moments each and laid
under the arcade frames. Shot order, shot count and lengths match. What still differs:
- All: the review harness puts the Moose on the right (slot 1), so our frames are mirrored
  against the arcade's; in a real match the player's Moose stands on the left as the arcade does.
  The arcade's portrait cut-in ("Focus") is theirs and is not replicated. Our victim (the Bear)
  is as big as the attacker; the arcade's victims in these takes are small (ray, beetle, eagle).
- G: our herd is six animals in a loose line (the arcade's is a wall of ~20); in the first shot
  the Moose ends at ~35% of the frame (arcade ~45%); trample runners are Moose-coloured, the
  arcade's are dark silhouettes.
- T: the victim stands upright on the rack in the lift (the arcade's hangs level); the far blast
  is our fireball + rock chips + smoke (the arcade's is a low dust burst); no ruins backdrop.
- P: the showcase is a rear-and-stomp into the white (the arcade bison stands still while it
  glows); the red sky is a brighter pink-red than the arcade's brick red; our ring of light is
  smaller than theirs; no HUD overlay in the last world shot (ours returns after the white).
- S: the carried victim lies across the rack as big as the Moose, so the tight ram shot is
  mostly the victim's body; the world shot is 4.3 s (arcade 5.0) with no postcards; the rocks
  are our boulder stack, lower than the arcade's outcrop.
