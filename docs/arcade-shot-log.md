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
