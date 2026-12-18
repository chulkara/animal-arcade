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
