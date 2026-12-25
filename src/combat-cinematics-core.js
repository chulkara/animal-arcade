/* Cinematic combat grammar for Noah's Arkade.
 * Original shot directions, not any third-party game camera data or artwork.
 * Pure and deterministic, so the same animal/technique always gets the same
 * staged sequence regardless of its opponent. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NoahsCinematicCore=api;
})(typeof window!=='undefined'?window:null,function(){
'use strict';
const TYPES=Object.freeze(['G','T','P','S']);
const POSES=Object.freeze({
  wide:Object.freeze({x:0,y:3.1,z:12.2,targetY:1.18,zoom:1,angle:0}),
  hunter:Object.freeze({x:-1.65,y:2.0,z:8.2,targetY:1.25,zoom:1.23,angle:-.20}),
  ground:Object.freeze({x:-1.2,y:1.10,z:7.7,targetY:1.0,zoom:1.32,angle:-.33}),
  sweep:Object.freeze({x:0,y:3.05,z:8.5,targetY:1.45,zoom:1.27,angle:.19}),
  rush:Object.freeze({x:0,y:1.35,z:8.9,targetY:1.18,zoom:1.09,angle:0}),
  rising:Object.freeze({x:0,y:2.0,z:8.3,targetY:2.08,zoom:1.40,angle:.34}),
  impact:Object.freeze({x:.1,y:1.8,z:8.8,targetY:1.23,zoom:1.15,angle:.06}),
  recoil:Object.freeze({x:1.45,y:2.3,z:8.0,targetY:1.17,zoom:1.33,angle:.12}),
  lowHero:Object.freeze({x:-1.65,y:.95,z:7.3,targetY:1.42,zoom:1.40,angle:-.32}),
  sideHero:Object.freeze({x:-1.5,y:2.1,z:8.5,targetY:1.30,zoom:1.25,angle:.48}),
  highHero:Object.freeze({x:-1.5,y:4.4,z:9.3,targetY:1.30,zoom:1.26,angle:-.18}),
  finale:Object.freeze({x:-.7,y:2.0,z:10.6,targetY:1.3,zoom:1.09,angle:0})
});
const ATTACKS=Object.freeze({
  bear:Object.freeze({
    G:Object.freeze({name:'FERAL CHARGE',shots:['hunter','wide','impact','recoil'],accent:'earth'}),
    T:Object.freeze({name:'SKY POUNCE',shots:['ground','hunter','impact','recoil'],accent:'jade'}),
    P:Object.freeze({name:'HIGH PAW STRIKE',shots:['rising','hunter','impact','recoil'],accent:'ember'}),
    S:Object.freeze({name:'BOULDER CRASH',shots:['ground','rising','impact','recoil'],accent:'gold'})
  }),
  moose:Object.freeze({
    G:Object.freeze({name:'ANTLER CHARGE',shots:['hunter','wide','impact','recoil'],accent:'earth'}),
    T:Object.freeze({name:'CROSS-ANTLER SWEEP',shots:['sweep','hunter','impact','recoil'],accent:'jade'}),
    P:Object.freeze({name:'TWO-HOOF STOMP',shots:['ground','rising','impact','recoil'],accent:'ember'}),
    S:Object.freeze({name:'LEAPING ANTLER DRIVE',shots:['highHero','rising','impact','recoil'],accent:'gold'})
  }),
  shark:Object.freeze({
    G:Object.freeze({name:'RAMMING BITE',shots:['hunter','wide','impact','recoil'],accent:'earth'}),
    T:Object.freeze({name:'TAIL LASH',shots:['sweep','hunter','impact','recoil'],accent:'jade'}),
    P:Object.freeze({name:'BREACH STRIKE',shots:['ground','rising','impact','recoil'],accent:'ember'}),
    S:Object.freeze({name:'DEEP-SEA FRENZY',shots:['highHero','rising','impact','recoil'],accent:'gold'})
  })
});
const MIRACLES=Object.freeze({
  'FALLING STAR':Object.freeze({type:'starfall',label:'FALLING STAR',symbol:'✷',accent:'gold'}),
  'DAWN CHORUS':Object.freeze({type:'dawn',label:'DAWN CHORUS',symbol:'☼',accent:'gold'}),
  'STORM BELL':Object.freeze({type:'storm',label:'STORM BELL',symbol:'ϟ',accent:'electric'}),
  'TIDAL WISH':Object.freeze({type:'tide',label:'TIDAL WISH',symbol:'◈',accent:'sea'}),
  'ECLIPSE OATH':Object.freeze({type:'eclipse',label:'ECLIPSE OATH',symbol:'☾',accent:'violet'}),
  'SUMMIT ROAR':Object.freeze({type:'summit',label:'SUMMIT ROAR',symbol:'▲',accent:'ice'})
});
// Miracle film (2026-11-29, from the arcade's own Miracle attacks, e.g. its
// "Aligned Planets", 4.5–24 s of the user's miracle reference): a ✦ hit
// with a Miracle card is not the animal's own strike but a phenomenon.
// The attacker blazes in its arena → a full-screen MIRACLE title card →
// a pillar of light shoots from it into the sky → a star flares at the top
// and whites out → the phenomenon itself, far above the world → cut to the
// victim alone under the changed sky, looking up → the phenomenon strikes →
// the victim is blown away in the blast with a MIRACLE!! cut-in → landing.
// Our phenomena are our own (one per Miracle card), never the arcade's.
const MIRACLE_FILM=Object.freeze([['burst',1000],['title',1600],['pillar',1200],
  ['flash',1100],['sky',3000],['victim',1200],['strike',1500]]);
const MIRACLE_FILM_MS=MIRACLE_FILM.reduce((a,[,d])=>a+d,0);
// Gold Change film (2026-11-30, from the arcade's ✦ Gold Change in the user's
// Brown Bear / Asiatic Black Bear / Panda / Great White Shark references):
// a ✦ hit with no Miracle card is the animal's own golden signature art.
// Ink splash card → the attacker turns gold in its arena under the GOLD
// CHANGE title → a low close-up as it gathers its power against the sky →
// the art crosses a full-screen speed-streak band → it lands on the victim →
// a huge golden close-up roar → the finishing cross → the launch. Every art
// is our own (one per animal); only the beat structure follows the arcade.
// cower (2026-12-17, Brown Bear 62.77-63.70 s): before the art strikes, the
// victim alone, low and close, cowering (wings up, head down) 0.53 s, then
// seen from high above, alone, as the art closes in (~0.4 s): 930 ms
const GOLD_FILM=Object.freeze([['splash',800],['gold',2200],['power',2200],
  ['wave',1400],['cower',930],['hit',1000],['roar',1100],['cross',1000]]);
const GOLD_FILM_MS=GOLD_FILM.reduce((a,[,d])=>a+d,0);
// The CRUSH ending (user: "yes", 2026-12-17; Brown Bear 63.95-70.7 s): the art
// is never thrown into the sky. The boulders close on the victim (hit), then a
// boulder pins it while the golden attacker rides on top and pounds it (pound:
// ~6 stomps, a dust burst and a number at each), the boulder bursts in dark
// smoke (burst) and the victim lies on its back in a crater as the HUD returns.
const GOLD_CRUSH=Object.freeze([['splash',800],['gold',2200],['power',2200],
  ['wave',1400],['cower',930],['hit',1000],['pound',4200],['burst',900]]);
const GOLD_CRUSH_MS=GOLD_CRUSH.reduce((a,[,d])=>a+d,0);
// the stomps in the pound beat: first lands STOMP.first in, then every STOMP.every
const STOMP=Object.freeze({first:450,every:680,count:6});
const GOLD_ARTS=Object.freeze({
  bear:Object.freeze({name:'AVALANCHE MAUL',wave:'boulders',ending:'crush'}),
  moose:Object.freeze({name:'THUNDER CROWN',wave:'bolts'}),
  shark:Object.freeze({name:'GOLDEN SHOAL',wave:'shoal'})
});
function goldPhase(ms,beats=GOLD_FILM){
  let at=0;const t=Math.max(0,Number(ms)||0);
  for(const [name,d] of beats){
    if(t<at+d)return Object.freeze({name,local:t-at,k:(t-at)/d,start:at,length:d});
    at+=d;
  }
  return Object.freeze({name:'done',local:t-at,k:1,start:at,length:0});
}
function miraclePhase(ms){
  let at=0;const t=Math.max(0,Number(ms)||0);
  for(const [name,d] of MIRACLE_FILM){
    if(t<at+d)return Object.freeze({name,local:t-at,k:(t-at)/d,start:at,length:d});
    at+=d;
  }
  return Object.freeze({name:'done',local:t-at,k:1,start:at,length:0});
}
// Arcade-style "solo" attacks, from the 2026-11-24 reference footage
// (Brown Bear vs Great Hornbill, 13.8–22.8 s): the two animals never share
// the frame. Title card on the arena stage → white-out → attacker alone,
// crouched head-on → flash cut as it rears → strike (fire void for the
// signature moves) with a claw glint → it lunges into the lens → flash →
// victim already tumbling under a red sky → cut to the arena wide as it
// lands in a dirt plume with its damage number → back to the two-shot.
// strike: 'fire' (burning void), 'charge' (runs at the lens through speed
// streaks) or 'slash' (claw ribbon across the screen).
// launch: 'blast' (blown up and away from the lens, heavy slam + bounce),
// 'skid' (low hit, lands on its side and skids), 'roll' (barrel-rolls away).
// hitStop ms and Dutch tilt (rad) on the impact frame differ per move.
// hitStop: the rigs freeze at the blow for at most one arcade frame (the
// cabinet renders 20 fps; no contact shot in the Brown Bear reference holds two
// still frames: docs/arcade-shot-log.md "Victim reactions, measured")
// The arcade's Lv.3 attack grammar (2026-12-18 reference pass, b3bxmwXJmkw /
// OOwmlvMGHi4 / pbzFslAMQBY, docs/arcade-shot-log.md "victims never flail"):
// SHOWCASE: after the title's white, a held shot of the attacker doing one big
// readable thing (summons, lifts a boulder, coils: 2-3 s) instead of a still
// coil; `showcase` ms replaces SOLO_MS.coil for the moves that carry it.
// POV: right before the decisive blow, the lens high above the tiny victim on
// the ground, cowering and looking UP, radial speed lines converging on it,
// the FOCUS!! cut-in on it (panda 22.75-23.25 s, snow leopard 68.8-69.2 s).
// The attacker's clip holds still off screen through it (like the victim shot).
const POV_MS=600;
// BOOM: the distant explosion ending (46.5-49.75, 23.75-27.5, 85-88 s): the
// victim small in the sky, then far off where it comes down a big fireball
// swells and HOLDS in a wide shot, then the attacker stands in front of the
// drifting smoke while the HUD returns. fly = the drop onto the spot, boom =
// the held explosion, stand = the attacker before the smoke.
const BOOM_MS=Object.freeze({fly:520,boom:2200,stand:1700});
// where it blows up (m past the victim's mark, and back into the depth, so the
// smoke stands BEHIND the attacker in the stand shot); big = fireball scale,
// turn = the attacker's turn toward the lens in the stand shot (rad)
const BOOM_AT=Object.freeze({far:6,side:-22,big:1.7,turn:1.25});
// the 'stand' shot after the blast (2026-12-18 framing pass): camera `side`
// (×Hc, toward the blast) and `back` in front of the attacker's mark, `y` up,
// aimed `w` of the way from the attacker out to the blast at height `ty`
const STAND_CAM=Object.freeze({side:1.8,back:10.5,y:1.05,w:.30,ty:2.5,zoom:1.05,swim:.5});
const SOLO_STYLE=Object.freeze({
  // victim: ms of the victim alone in a low close shot, braced, just before
  // the blow lands (arcade: Nadare Breaker 89.0-89.47 s, Bengal Tiger Lv.1
  // TiedAKanimation 22.1-22.6 s); the attacker's own clip waits off screen
  G:Object.freeze({rank:'LV.1 GUTS',strike:'charge',launch:'skid',hitStop:45,tilt:0,distance:4.6,victim:450}),
  T:Object.freeze({rank:'LV.1 TECHNIQUE',strike:'slash',launch:'roll',hitStop:45,tilt:.21,distance:5.2,victim:450}),
  // crash: the Lv.2 move ends far away (arcade Brown Bear y36Y_Ue2Pr0
  // 90.6-99.5 s, 485 s): the victim, still tumbling, streaks into a distant
  // rock outcrop that blows apart, then an over-the-shoulder shot of the
  // attacker watching the smoke while its health drains
  P:Object.freeze({rank:'LV.2 SIGNATURE',strike:'fire',launch:'blast',hitStop:50,tilt:.31,distance:6.2,crash:true,pov:POV_MS}),
  S:Object.freeze({rank:'LV.3 SIGNATURE',strike:'fire',launch:'blast',hitStop:50,tilt:.31,distance:6.6,pov:POV_MS})
});
// The arcade's combo move (Brown Bear y36Y_Ue2Pr0 Nadare Breaker, 87.5-99 s
// and 159-171 s, docs/arcade-shot-log.md): after the first blow the attacker
// knocks the victim UP (a wider two-shot), the victim tumbles up into the sky
// under speed lines (low camera looking up), the attacker gathers itself
// upright in the fire void, then the victim falls back into the arena and
// takes a second, bigger blow that sends it into the far rocks (the crash).
// ms per beat; `hit` = when the knock-up blow lands inside `up`, `strike` =
// when the second blow lands inside `smash`.
const COMBO_MS=Object.freeze({up:700,sky:1800,gather:1300,smash:900,hit:240,strike:560});
const COMBO_BEATS=Object.freeze(['up','sky','gather','smash']);
// Three combo grammars, each measured on real arcade footage
// (docs/arcade-shot-log.md). A beat: ms long; `hit` = when its blow lands;
// `act` = what the attacker's own clips do (runtime): 'up' plays the knock-up
// move onto the hit, 'windup' slowly plays the blow's wind-up, 'swing' the
// rest of the blow onto the hit, 'blowHit' the whole blow onto the hit,
// 'pass' the pass move from its start, 'passHit' the pass move onto the hit;
// `react` = the victim's clip at the hit.
const COMBO_KINDS=Object.freeze({
  // Nadare Breaker (Brown Bear 87.5-99 s): knock-up, sky, gather, second blow
  launcher:Object.freeze([
    Object.freeze({name:'up',ms:700,hit:240,act:'up',react:'tumble'}),
    Object.freeze({name:'sky',ms:1800}),
    Object.freeze({name:'gather',ms:1300,act:'windup'}),
    Object.freeze({name:'smash',ms:900,hit:560,act:'swing',react:'tumble'})]),
  // Bengal Tiger Lv.1 (TiedAKanimation 22.1-26.1 s): blow after blow from
  // alternating angles with the victim alone between them, the last one
  // bursting white around it
  rush:Object.freeze([
    Object.freeze({name:'stagger',ms:450}),
    Object.freeze({name:'hit2',ms:750,hit:300,act:'up',react:'recoil'}),
    Object.freeze({name:'look',ms:350}),
    Object.freeze({name:'final',ms:900,hit:380,act:'blowHit',react:'tumble'}),
    Object.freeze({name:'burst',ms:700})]),
  // Dunkleosteus Lv.3 Great (Brown Bear 266.7-279.5 s): up into the sky, the
  // dive seen from above, slam, toss, slam again, then carried up
  passes:Object.freeze([
    Object.freeze({name:'rise',ms:1300,act:'pass'}),
    Object.freeze({name:'dive',ms:550}),
    Object.freeze({name:'brace',ms:320}),
    Object.freeze({name:'slam1',ms:900,hit:300,act:'passHit',react:'tumble'}),
    Object.freeze({name:'toss',ms:650}),
    Object.freeze({name:'slam2',ms:900,hit:520,act:'blowHit',react:'tumble'}),
    Object.freeze({name:'carry',ms:1500})])
});
// How a combo ends (Brown Bear y36Y_Ue2Pr0 opponent films, 2026-12-16):
// 'crash' = into the far rocks (Nadare Breaker, Tiger Lv.1); 'quake' = the
// last blow drives it into the ground where it stands and the arena erupts
// around it, watched over the attacker's shoulder (408-422 s, 474-485 s);
// 'pose' = cut to the attacker landing close to the lens and roaring while
// the damage pops over it (Archaeopteryx 136-139 s); none = the red-sky fall
// and the landing (Batting Bear, the passes).
// drop: the blow drives it down; dread: it is back on its feet ALONE, crouched,
// head darting left and right while the ground cracks under it (arcade
// 412.67-416.0 s: 3.3 s head-on, low, a slow pull-back); then the ground erupts
// and throws it (`throw`), the boom and the over-the-shoulder watch
const QUAKE_MS=Object.freeze({drop:220,dread:2200,throw:750,boom:1500,watch:1700});
const POSE_MS=Object.freeze({land:300,pop:420,hold:2000});
// ── bear rebuild ── (2026-12-19/22; docs/arcade-shot-log.md "Bear rebuild"): each of
// the Bear's films replicates ONE arcade bear attack shot for shot; `film`
// names it (camera() and the runtime key their Bear framings on timing.film).
// G 'nadare'  = Brown Bear "Nadare Breaker", y36Y_Ue2Pr0 84.5-99.8 s
// P 'batting' = Brown Bear "Batting Bear",   y36Y_Ue2Pr0 186.9-196.4 s
// T 'leap'    = Giant Panda leap,            pbzFslAMQBY 16.5-29.5 s
// S 'boulder' = Asiatic Black Bear boulder drop, lDg1uRG3rrM 128.4-146 s
// Nadare's beats after the ram: uppercut 0.25 s (hit 0.15) / the victim small in
// the sky 0.67 / the Bear upright in the fire void 1.5 / the falling victim's own
// view straight down at the Bear waiting, tiny on the ground 1.37 / the wait and
// the punch as it drops in 0.96 (hit 0.6)
const NADARE_BEATS=Object.freeze([
  Object.freeze({name:'up',ms:250,hit:150,act:'up',react:'tumble'}),
  Object.freeze({name:'sky',ms:670}),
  // (windFrom: the gather opens partway into the blow's wind-up, already rising)
  Object.freeze({name:'gather',ms:1500,act:'windup',windFrom:.4}),
  Object.freeze({name:'fall',ms:1370,act:'hold'}),
  Object.freeze({name:'smash',ms:960,hit:600,act:'swing',react:'tumble'})]);
// SCRIPT films (T, S): no opening strike and no contact two-shot - the beats
// below ARE the film from the title's white to the explosion. A beat: ms;
// `hit` = a blow on the victim (tally chip, ripple, flash; `chips:false` = not
// a blow on the victim); `clip` = what the attacker plays: [paid take, free
// clip], each {key, from (clip ms) | lead (its contact lands `lead` ms into the
// beat), rate (0 = a held frame), loop}; `dust` = a dirt plume at the
// attacker's / victim's feet at `hit`.
const scriptBeat=(o)=>Object.freeze({...o,script:true,clip:o.clip?Object.freeze(o.clip.map(c=>Object.freeze(c))):null});
// the leap (panda 19.5-23.75 s): head-on close, coiling 1.0 s / springs out of
// the top of the frame, dust column 0.4 / small in the sky from below, still
// rising 0.65 / falling AT the lens, growing until it fills it 0.9 / the POV:
// straight down at the tiny victim in radial lines 0.6 / the victim close 0.25
const LEAP_BEATS=Object.freeze([
  scriptBeat({name:'coil',ms:1000,clip:[{key:'jumpDown',from:300,rate:.45},{key:'brace',from:0,rate:1,loop:true}]}),
  scriptBeat({name:'spring',ms:400,hit:60,chips:false,dust:'attacker',clip:[{key:'jumpStart',from:560,rate:1},{key:'G',lead:250,rate:1}]}),
  scriptBeat({name:'up',ms:650,clip:[{key:'jumpLoop',from:0,rate:1},{key:'G',lead:0,rate:0}]}),
  scriptBeat({name:'drop',ms:900,clip:[{key:'jumpDown',from:2700,rate:.22},{key:'G',lead:0,rate:0}]}),
  scriptBeat({name:'pov',ms:600}),
  scriptBeat({name:'close',ms:250})]);
// the boulder drop (black bear 131.5-141 s): extreme close-up, heaving 1.5 s /
// from low, the boulder held overhead 1.5 / hurls it, wide side 0.85 / stands
// upright watching it go 1.4 / the boulder at the lens 0.3 / it lands on the
// victim, dust, numbers 0.6 / the victim small against the sun 0.7 / close on
// the boulder: the victim comes down on it, it cracks and blows 0.6
const BOULDER_BEATS=Object.freeze([
  scriptBeat({name:'close',ms:1500,clip:[{key:'roarQuad',from:150,rate:.55},{key:'roar',from:300,rate:.6}]}),
  scriptBeat({name:'lift',ms:1500,clip:[{key:'roarStand',from:1100,rate:.5},{key:'victory',from:0,rate:1,loop:true}]}),
  scriptBeat({name:'throw',ms:850,hit:520,chips:false,clip:[{key:'swingForward',from:330,rate:1},{key:'P',lead:520,rate:1.2}]}),
  scriptBeat({name:'stand',ms:1400,clip:[{key:'roarStand',from:1500,rate:.6},{key:'victory',from:0,rate:1,loop:true}]}),
  scriptBeat({name:'lens',ms:300}),
  scriptBeat({name:'land',ms:600,hit:120,dust:'victim'}),
  scriptBeat({name:'sky',ms:700}),
  scriptBeat({name:'crack',ms:600,hit:300})]);
// ── end bear rebuild ──
const SOLO=Object.freeze({
  bear:Object.freeze({
    // ── bear rebuild ──
    // Guts = Nadare Breaker: head-on on all fours 1.2 s, bounds at the lens 0.2,
    // the victim alone 0.5, the Bear comes into that shot and rams it across the
    // ground 0.7, then NADARE_BEATS, the far rocks (victim in at 0.28 s, the
    // outcrop blown apart, smoke: 2.73 s) and the over-the-shoulder watch 2.07 s
    G:Object.freeze({...SOLO_STYLE.G,film:'nadare',launchHeight:2.3,spin:.8,coil:600,lunge:240,victim:500,pressure:700,
      combo:Object.freeze({up:'T',blow:'P',beats:NADARE_BEATS}),crash:true,
      crashMs:Object.freeze({fly:280,boom:2450,watch:2070}),rank:'LV.1 GUTS · COMBO'}),
    // Technique = the leap (SCRIPT), the explosion held 2.25 s, the stand 3.3 s
    T:Object.freeze({...SOLO_STYLE.T,film:'leap',strike:'leap',launchHeight:2.4,spin:.9,victim:0,
      script:LEAP_BEATS,ending:'boom',boomMs:Object.freeze({fly:0,boom:2250,stand:3300})}),
    // Power = Batting Bear, a single strike: head-on, it rises off all fours and
    // cocks its arm 1.83 s; a white frame, the same shot 0.47 s, a white frame;
    // the fire void 0.83 s (the arm comes round, the glint on the paw, the face
    // into the lens over the last 0.17); no contact two-shot - a flash, then ONE
    // shot: the arena washed red, the victim drops in from the top and lands far
    // off, the red turns to day, the number, 2.9 s
    P:Object.freeze({...SOLO_STYLE.P,film:'batting',launchHeight:2.6,spin:1,crash:false,pov:0,coil:250,rearMs:470,launchDelay:70}),
    // Special = the boulder drop (SCRIPT), the explosion wide 1.5 s, the stand 2.8 s
    S:Object.freeze({...SOLO_STYLE.S,film:'boulder',strike:'boulder',launchHeight:2.9,spin:1.2,pov:0,
      script:BOULDER_BEATS,ending:'boom',boomMs:Object.freeze({fly:0,boom:1500,stand:2800})})
    // ── end bear rebuild ──
  }),
  moose:Object.freeze({
    // Guts: the antler charge, the sweep tosses it up, the rear stomp lands
    // (2026-12-19, arcade bison pyfDUI6MCqE 18.5-19.5 s: the charger gallops AT the
    // lens until its face fills the frame, then the lens rides low behind its
    // flank at the victim - the swimmer's `rush`, see SOLO.shark)
    G:Object.freeze({...SOLO_STYLE.G,launchHeight:2.2,spin:.8,combo:{up:'T',blow:'P'},ending:'quake',rank:'LV.1 GUTS · COMBO',rush:true,coil:900,cutAt:9999}),
    // Technique: the sweep, a charge from the other side, the rear stomp
    T:Object.freeze({...SOLO_STYLE.T,launchHeight:2.3,spin:.9,combo:{kind:'rush',up:'G',blow:'P'},crash:true,rank:'LV.1 TECHNIQUE · COMBO'}),
    P:Object.freeze({...SOLO_STYLE.P,launchHeight:2.5,spin:1,showcase:2000,ending:'boom'}),
    // Special: leaps into the sky, dives antlers-first, slams, tosses, stomps,
    // and carries it up (arcade Lv.3 passes grammar); it falls back in the red sky
    S:Object.freeze({...SOLO_STYLE.S,launchHeight:2.8,spin:1.2,combo:{kind:'passes',pass:'S',blow:'P'},crash:false,showcase:2000,ending:'boom'})
  }),
  // Ramming Bite charges the lens; Breach Strike / Frenzy burn in the fire void.
  shark:Object.freeze({
    // Guts: the ramming bite, the tail lash flips it up, the breach lands
    // (2026-12-19 attack pass, arcade sharks RRJtkrGi_8I 46.1-59.6 / 178.8-194.4,
    // 5S3E5EYvZt4 62.6-76.6, docs/arcade-shot-log.md "Attack pass"): `rush` =
    // the swimmer's opening - the coil is the shark coming head-on AT the lens
    // until its open mouth fills the frame (`coil` ms), then the lens rides low
    // behind its flank toward the victim (the ground rush) up to `cutAt` ms of
    // the move. `flip` = from there to the contact a low wide two-shot beside
    // the victim, the shark arcing up and over it (no victim-alone shot).
    // Guts: the ground rush, the ramming bite, then blow after blow (the tail
    // lash, the breach) and the shark posing at the lens
    G:Object.freeze({...SOLO_STYLE.G,launchHeight:2.3,spin:.8,combo:{kind:'rush',up:'T',blow:'P'},ending:'pose',rank:'LV.1 GUTS · COMBO',rush:true,coil:900,cutAt:9999}),
    // Technique = the arcade tail move: rush at the lens, ground rush, the flip
    // over the victim and the tail down on it; a bite tosses it up, it falls
    // through the sky onto a second tail blow, the distant explosion, the stand
    T:Object.freeze({...SOLO_STYLE.T,launchHeight:2.4,spin:.9,combo:{up:'G',blow:'T'},ending:'boom',rank:'LV.1 TECHNIQUE · COMBO',rush:true,flip:true,coil:900,cutAt:800,victim:0}),
    // Breach Strike: after the blow, a barrage of sharks streaks across a
    // speed-streak band (the arcade shark's school move, RRJtkrGi_8I 29.1-31.1 s),
    // then the victim is blown away through the red sky (no far rocks: the
    // arcade's school move ends on the blast itself)
    P:Object.freeze({...SOLO_STYLE.P,launchHeight:2.6,spin:1,barrage:1300,crash:false}),
    // Special: up out of the water into the sky, the dive, slam, toss, the
    // breach, carried up (the arcade Dunkleosteus' Lv.3 is this very grammar)
    S:Object.freeze({...SOLO_STYLE.S,launchHeight:2.9,spin:1.2,combo:{kind:'passes',pass:'S',blow:'P'},crash:false,ending:'boom'})
  })
});
// Shot lengths measured frame by frame (1/15 s) on the real arcade, Brown
// Bear y36Y_Ue2Pr0 (films at 18.9-33.8 s and 80.8-99 s, docs/arcade-shot-log.md):
// the victim falls through the red sky ~0.75-1.0 s, the landing wide holds ~2 s.
const LAUNCH_MS=Object.freeze({blast:800,skid:440,roll:800,miracle:2100,gold:1100});
// One shot from the throw to the landing (Batting Bear 193.43-196.4 s): fly =
// over the lens to the ground far off; land = it lies there; redFade = the red
// turning to day in place at the touchdown; start/far = where it enters (in
// front of the lens) and where it comes down, in world units from its mark.
const THROUGH_MS=Object.freeze({fly:650,land:2300,redFade:200,start:-2.2,far:7.5,skid:.6,high:1.6});
// The far crash (see SOLO_STYLE.P): fly = from the cut to the rocks until it
// hits them, boom = the blast and the debris, watch = the over-the-shoulder
// shot of the attacker with the smoke rising in the distance (the HUD's
// drain plays here). far/side: the outcrop past the victim's mark (m).
const CRASH_MS=Object.freeze({fly:560,boom:2200,watch:1800});
// A thrown victim is ONE rigid held pose turning slowly as a whole about its
// own length (2026-12-18 reference pass: the lion belly-up 42.55-44.85 s, the
// shark straight and stiff 54.8-57.03 s, b3bxmwXJmkw): never a multi-turn
// roll and never a yaw spin on top. rate = the most it ever turns (rad/s,
// ~115°/s); end = on its side as it comes down (the Down pose lies there).
const LAUNCH_TURN=Object.freeze({rate:2.0,end:-Math.PI/2});
// spin over a flight of `ms`: a constant slow drift ONTO its side, from more
// upright (from=+1) or from nearer belly-up (from=-1); at most a quarter turn
function rigidTurn(u,ms,from){
  const sweep=Math.min(Math.PI/2,LAUNCH_TURN.rate*Math.max(0,ms)/1000);
  return LAUNCH_TURN.end+from*sweep*(1-clamp(u,0,1));
}
// The flight seen from far below: the victim small (~12-15% of the frame)
// against the sky and the sun, radial speed lines round it (arcade 82.1-82.6,
// 91.1-92.35, 43.6-44.2 s). dist/low/back in victim heights.
const FLIGHT_CAM=Object.freeze({dist:13,low:.25,back:3,centre:.9});
const CRASH_AT=Object.freeze({far:24,side:-5});
// the over-the-shoulder 'watch' (far crash and quake; 2026-12-18 framing pass):
// camera `back` behind the attacker along its line to the spot and `side`
// toward the lens (×H), `y` up; aimed at the spot (`ty` for a far crash, `tyNear`
// ×Hd for a quake crater) and turned so the attacker's head sits `edge` of the
// half-width off centre: its head and shoulders at one edge (≤ a third of the
// width), the rubble and the smoke big in the rest
const WATCH_CAM=Object.freeze({back:4.2,side:2.6,y:1.9,ty:2.4,tyNear:1.2,edge:.62,zoom:1.05});
// (bear rebuild: Nadare's watch is close over the shoulder)
const NADARE_WATCH=Object.freeze({back:2.7,side:1.15,y:1.35,ty:1.9,tyNear:1.2,edge:.5,zoom:1.0});
// Inside a Miracle film's launch: the victim blown away in the blast, then
// the aftermath far above (the flash spreading over the world) → white.
const MIRACLE_BLAST_MS=1200;
// Fights run on small numbers (180 HP); the screen shows them at arcade
// scale. Display only: every rule and outcome is unchanged.
const DISPLAY_SCALE=50;
// Body height relative to the Bear, so framing fits each animal.
// The shark swims ~0.9 m up, so its body sits higher in the frame.
const SOLO_SCALE=Object.freeze({bear:1,moose:1.18,shark:1.12});
// A swimmer's opening (2026-12-19 attack pass, see SOLO.shark):
// RUSH_CAM: the head-on start of the rush at the lens (×Hc ahead of it, a
// touch to the lens side; `end` = how close to its head the runtime's dolly
// ends, ×scale: the open mouth fills the frame).
const RUSH_CAM=Object.freeze({far:7.2,side:.35,y:1.15,ty:1.45,end:1.0,reach:.84,ends:Object.freeze({moose:2.3,bear:1.9})});
// GROUND_CAM: the ground rush, behind its flank (×H back, closing by `gain`),
// low, on the lens side, aimed at the victim; the lens widens by `widen`.
const GROUND_CAM=Object.freeze({back:2.3,gain:.5,y:1.0,side:1.5,ty:1.15,zoom:.5,widen:.1});
// FLIP_CAM: the flip's two-shot: `past` the victim (×Hd, on its far side),
// low, `dist` out, aimed `lead` toward the shark and up at the arc.
const FLIP_CAM=Object.freeze({past:1.2,y:.4,dist:8.6,lead:1.3,ty:2.3});
// Power clash (2026-11-29, from the arcade's own Bear vs Moose footage):
// when both numbers lock, the two animals charge into the middle, meet head
// to head and shove while the number plates slam together over them. Hits
// play it in the first titleIn ms of the film; a tie plays it on its own,
// then both back off to their marks before the reroll spins.
// Number clash (corrected 2026-11-30 against the user's real arcade footage,
// Brown Bear y36Y_Ue2Pr0 18.8–22.1 s and Great White Shark RRJtkrGi_8I
// 105.6–109 / 118.8–121.6 s): both animals STAY ON THEIR MARKS in a wide
// shot while the two number plates fly in from the edges and smash together
// over them (the loser's plate breaks); on a tie the plates bump and bounce
// apart and the reroll starts. The earlier charge-and-shove came from an
// AI-generated clip, not the arcade, and is gone.
// slam/tieBump: when the plates meet (the DOM plates start at `plates`).
// Measured again (2026-12-17, four rounds of Brown Bear y36Y_Ue2Pr0: 18.93,
// 39.93, 80.90, 118.07 s): the wide holds ~1.3 s on the stopped reels, the
// plates fly in and meet ~1.75 s in (1.60-1.96), the winner's plate keeps going
// off toward the loser, and the wide holds ~1.8 s more while the LOSER shies
// (crouched, wings out: 22.05 s, 42.7-43.3 s) and the winner growls; then a
// ~0.6 s shot of the attacker alone (0.57-0.73 s) and the title.
// hit = titleIn; plates = when the DOM plates start (--clash-delay); slam = the
// meet; shy = the loser's alarm window; intro = the attacker's pre-title shot.
// ── round flow ── THE WIDE (2026-12-22; arcade Brown Bear 9.8 s, 19.0-22.5 s,
// 32.4 s): one side shot for the reels, the number clash and the return. The
// lens sits above the animals' backs and looks DOWN at them (~15 deg), so the
// open ground fills the frame behind them and the horizon is a thin strip
// under the HUD; each animal is about a third of the frame wide, out toward
// its own edge with the middle free for the coin and the plates.
// Dev: window.__arkWide={y,z,targetY}.
const WIDE_CAM=Object.freeze({y:2.9,z:9.0,targetY:.45});
function wideCam(){const o=typeof window!=='undefined'&&window.__arkWide;return o?{...WIDE_CAM,...o}:WIDE_CAM;}
// ── end round flow ──
const CLASH_MS=Object.freeze({hit:4150,tie:1300,plates:1000,slam:1750,shy:[1900,3500],intro:600,tieBump:760,impactLen:140});
function powerClash(u,{tie=false}={}){
  const total=tie?CLASH_MS.tie:CLASH_MS.hit;
  const t=clamp(Number(u)||0,0,total);
  const meet=tie?CLASH_MS.tieBump:CLASH_MS.slam;
  // a jolt through the arena as the plates meet (camera shake only)
  const impact=t>=meet&&t<meet+CLASH_MS.impactLen?1-(t-meet)/CLASH_MS.impactLen:0;
  return Object.freeze({impact,total,done:t>=total,onMarks:true});
}
// title: arcade 3.1 s from the swoop to full white, the last 0.6-0.9 s a slow
// fade to white (Batting Bear 186.9-190.0); coil: the head-on
// shot holds the attacker gathering itself (aura flaring) before its move
// starts (arcade 1.87 s head-on in all, with the clip's own wind-up). A fire
// strike burns ~0.7 s before the lunge (arcade 0.9 s with the glint).
const SOLO_MS=Object.freeze({titleIn:CLASH_MS.hit,lead:CLASH_MS.hit+2900,coil:1300,lunge:170,
  hitStop:45,launchDelay:330,pressure:430,enter:140,launch:800,fall:420,land:2000,ret:1000,pop:950,koHold:1250,downHold:450,getUp:1300,whiteOut:600,impact:240,redFade:400,
  // (reviveHold: the old on-screen get-up; no longer used, see REVIVE_MS)
  reviveHold:600});
// Resurrection, as the arcade plays it (Brown Bear y36Y_Ue2Pr0 388.6-393.8 s):
// the victim is NOT seen getting up. After the hit's last shot the film cuts to
// the attacker roaring at the lens (`pose` ms); RESURRECTION! lands over it
// `banner` ms in; then the cut back to the two-shot finds the victim on its
// mark and its bar refills there (reviveAt = returnAt). A pose ending already
// has the attacker at the lens: it just holds `poseExtra` longer for the banner.
const REVIVE_MS=Object.freeze({pose:2400,banner:700,poseExtra:900});
const reducedShake=v=>Number.isFinite(v)?v:0;
// event.film===false forces the older shared-frame grammar (the fallback for
// animals without a film entry; also how the tests keep covering it).
// THE PAID BEAR'S OWN FILMS (2026-12-18; user: "I want the attacks to look like these",
// b3bxmwXJmkw / OOwmlvMGHi4 / pbzFslAMQBY, docs/arcade-shot-log.md "victims never flail").
// The WildMesh Bear (private-assets only, arena3d-core PREMIUM) brings authored attacks
// of its own. When the runtime has loaded it (setPremium), its moves play those takes;
// without it (GitHub Pages, CI, __arkNoPremium) every number below is unused and the
// free Bear's films are exactly as before.
// Clip ms (len, and `contact` = the blow) measured on the rig at 24 fps from the
// forepaws'/head's reach (cliplab sample, 2026-12-18): biteForward lunges in at
// 750-1083 and holds the bite; meleeLeft rears 583-1083 and brings the left paw down
// at 1230; swingForward rears 417-583 and slams both paws down at 860; knockDown
// stands tall 900-1340 and slams at 1750; melee4 rears at 1000-1917 and swipes at
// 2083 / 2583 / 3000 / 3333, then drops onto both forepaws at 3833; jumpDown coils
// low 300-2500 and pounces at 2667-3000 (forepaws furthest at 2917); jumpStart
// springs at 417-917 and ends stretched out in the air; roarQuad's jaw is widest at
// 750; roarStand stands at 980-2440 with its widest roar at 2042.
const PREMIUM_CLIP_MS=Object.freeze({bear:Object.freeze({
  roarQuad:Object.freeze({len:1292,contact:750}),
  roarStand:Object.freeze({len:3417,contact:2042}),
  biteForward:Object.freeze({len:2542,contact:1080}),
  swingClaws:Object.freeze({len:1667,contact:917}),
  meleeLeft:Object.freeze({len:2375,contact:1230}),
  swingForward:Object.freeze({len:1875,contact:860}),
  knockDown:Object.freeze({len:3125,contact:1750}),
  knockDownBite:Object.freeze({len:3458,contact:420}),
  melee4:Object.freeze({len:4875,contact:2083,blows:Object.freeze([2083,2583,3000,3333])}),
  jumpDown:Object.freeze({len:4292,contact:2917}),
  jumpStart:Object.freeze({len:1292,contact:650}),
  jumpLoop:Object.freeze({len:4208,contact:0})
})});
// The leap (Power): coil + spring (jumpStart), up out of the top of the frame into
// the sky, the victim's POV (POV_MS), then it comes down out of the sky onto the
// victim in jumpDown's pounce (`dive`: clip ms `diveFrom` → its contact). height =
// how high it goes (× its scale) at the POV cut; the dive starts `diveY` above
// the victim and lands ON it (the contact two-shot).
const LEAP_MS=Object.freeze({coil:650,rise:900,dive:420,height:13,diveY:5.5,reach:.45,diveFrom:2660});
// Leap cameras (2026-12-18 framing pass; camera() 'leapUp' / 'leapDive').
// up: ground camera `back` (+`backUp` at the top) in front of the attacker's
// mark and `side` (+`sideUp`) toward the lens, aimed `ty` + `tilt`×height, lens
// widening by `widen` (zoom 1 → 1−widen) as it rises. dive: from `from` → `to`
// (×Hd) out along (dx,dy,dz) from the blow's spot behind the victim, aimed a
// fraction `w` from the falling attacker toward that spot, zoom0 → zoom1.
const LEAP_CAM=Object.freeze({
  up:Object.freeze({back:10,backUp:9,side:4,sideUp:3.5,y:.3,ty:1.1,tilt:.55,widen:.42}),
  dive:Object.freeze({from:13,to:8,dx:.72,dy:.12,dz:.69,w:.45,zoom0:.6,zoom1:.9})});
// where the leaping attacker comes down (runtime: the victim's x less both
// half body lengths, ~1.55 m a fitted animal)
function leapSpotX(ax,dx,H,Hd){return dx-Math.sign(dx-ax)*1.55*(H+Hd);}
// per move: the main strike's clip (played from `from` at `rate`), the showcase's
// clip, and the combo blows (contacts in each clip's own ms: `upContact` overrides
// the clip's contact, melee4's SECOND swipe lands the rush's hit2 and its third
// follows in the same beat)
const PREMIUM_FILMS=Object.freeze({bear:Object.freeze({
  // ── bear rebuild ── the takes play INSIDE the replicated films; the leap (T)
  // and the boulder drop (S) are script films whose beats name their own clips,
  // paid first.
  // Guts (Nadare Breaker): the lunging bite is the ram, a claw rake the uppercut,
  // it rears tall in the fire void and slams the victim away as it drops in
  G:Object.freeze({clip:'biteForward',from:300,rate:1,
    combo:Object.freeze({up:'swingClaws',blow:'knockDown'})}),
  // Power (Batting Bear): head-on it rears up roaring (roarStand from 500: on
  // its hind legs within ~0.7 s), then the left paw comes round slowly through
  // the two white frames and the fire void onto the blow
  P:Object.freeze({clip:'meleeLeft',from:800,rate:.303,showcase:1750,showcaseClip:'roarStand',showcaseFrom:500,showcaseRate:.7})
})});
// Which animals have their premium takes loaded (the runtime registers the loaded
// clip keys; a move only switches when every clip it needs is there).
const PREMIUM_ON={};
const PREMIUM_SPEC={};
function premiumClipsOf(f){
  return [f.clip,f.showcaseClip,f.combo?.up,f.combo?.blow,f.combo?.pass,...(f.leap?['jumpStart']:[])].filter(Boolean);
}
function setPremium(id,clipKeys){
  const films=PREMIUM_FILMS[id];
  delete PREMIUM_ON[id];delete PREMIUM_SPEC[id];
  if(!films||!clipKeys)return false;
  const have=new Set(clipKeys);
  const on={};
  for(const [move,f] of Object.entries(films)){
    if(!premiumClipsOf(f).every(k=>have.has(k)))continue;
    on[move]=f;
    const base=SOLO[id]?.[move];if(!base)continue;
    const combo=f.combo&&base.combo?Object.freeze({...base.combo,...f.combo}):base.combo;
    (PREMIUM_SPEC[id]||(PREMIUM_SPEC[id]={}))[move]=Object.freeze({...base,
      ...(f.strike?{strike:f.strike}:{}),...(f.leap?{leap:f.leap}:{}),
      showcase:f.showcase||base.showcase,combo,premium:f});
  }
  if(!Object.keys(on).length)return false;
  PREMIUM_ON[id]=Object.freeze(on);
  return true;
}
function premiumFilm(event){
  if(event?.film===false||event?.premium===false||event?.rebuild===false)return null;
  return PREMIUM_ON[event?.attackerId]?.[event?.move]||null;
}
// a premium clip's own contact ms (null when unknown)
function premiumContact(id,key){return PREMIUM_CLIP_MS[id]?.[key]?.contact??null;}
// ── bear rebuild ── The Bear's films before the rebuild, kept as the fixture for the
// shared grammars the other animals still use (launcher + quake, single strike +
// showcase + POV + boom, rush + pose): `event.rebuild===false` plays them (the
// tests' way to keep covering those paths on the Bear; never set by the game).
const SOLO_LEGACY=Object.freeze({bear:Object.freeze({
  G:Object.freeze({...SOLO_STYLE.G,launchHeight:2.3,spin:.8,combo:{up:'T',blow:'P'},crash:true,rank:'LV.1 GUTS · COMBO'}),
  T:Object.freeze({...SOLO_STYLE.T,launchHeight:2.4,spin:.9,combo:{up:'G',blow:'S'},ending:'quake',rank:'LV.1 TECHNIQUE · COMBO'}),
  P:Object.freeze({...SOLO_STYLE.P,launchHeight:2.6,spin:1,crash:false,showcase:2000,ending:'boom'}),
  S:Object.freeze({...SOLO_STYLE.S,launchHeight:2.9,spin:1.2,combo:{kind:'rush',up:'T',blow:'P'},ending:'pose',showcase:2000})
})});
// ── moose rebuild ── the Moose's replicated films (src/moose-films-core.js, 2026-12-19)
// Each Moose attack is one real arcade attack rebuilt shot for shot; the film
// is a table of shots there. `mooseFilm(event)` = that move's plan when the
// Moose attacks (not a Miracle / Gold art; `event.mfilm===false`,
// `event.rebuild===false` and `event.film===false` opt out to the older grammar).
const MFILMS=(typeof module==='object'&&module.exports&&typeof require==='function')?require('./moose-films-core.js'):
  (typeof window!=='undefined'?window.NoahsMooseFilms:null);
function mooseFilm(event){
  if(!MFILMS||event?.attackerId!=='moose'||event.mfilm===false||event.rebuild===false||event.film===false)return null;
  if(miracleFilm(event)||goldFilm(event))return null;
  return MFILMS.PLANS[event.move]||null;
}
// where a film time falls in a Moose film: null outside its shots
function mooseAt(event,t,timing){
  if(!timing?.mfilm||t<timing.actionLead||t>=Math.min(timing.returnAt,timing.victoryStart))return null;
  return MFILMS.view(event.move,t-timing.actionLead);
}
// ── end moose rebuild ──
function soloSpec(event){
  if(event?.film===false)return null;
  if(event?.rebuild===false){const l=SOLO_LEGACY[event?.attackerId]?.[event?.move];if(l)return l;}
  if(event?.premium!==false){const p=PREMIUM_SPEC[event?.attackerId]?.[event?.move];if(p)return p;}
  return SOLO[event?.attackerId]?.[event?.move]||null;
}
// A ✦ hit carrying a Miracle card's bonus plays that card's phenomenon film.
function miracleFilm(event){
  // the attack reel's MIRACLE face won (older events: a ✦ with a Miracle card)
  if(!soloSpec(event)||!(event?.miracle??event?.special)||event.miracleFresh===false)return null;
  // dev hook for stills: review a Gold Change art without spending a Miracle
  if(typeof window!=='undefined'&&window.__arkNoMiracle)return null;
  return miracle(event.miracleName);
}
// A ✦ hit with no Miracle card plays the attacker's Gold Change art.
function goldFilm(event){
  if(!soloSpec(event)||!event?.special||event?.miracle||miracleFilm(event))return null;
  return GOLD_ARTS[event.attackerId]||null;
}
// The title's rank line carries the attacker's real move level (Animal card
// G/T/P level) when the event has one: "LV.5 SIGNATURE", not a fixed LV.2.
function rankLine(event){
  const r=soloSpec(event)?.rank;if(!r)return r;
  const lv=event?.level;
  const rr=event?.ultimate?r.replace(/SIGNATURE|GUTS|TECHNIQUE|POWER/,'ULTIMATE'):r;
  return Number.isInteger(lv)&&lv>=1&&lv<=5?rr.replace(/^LV\.\d+/,'LV.'+lv):rr;
}
// Animals whose attacks are our own keyframes (no native attack clip):
// exact lengths and contact frames, mirrored from moose-action-core.js and
// shark-action-core.js (tests keep them in step).
const AUTHORED_LENGTH=Object.freeze({
  moose:Object.freeze({G:1450,T:1300,P:1840,S:2280}),
  shark:Object.freeze({G:1450,T:2200,P:1850,S:2300})
});
const length=(event,nativeMs)=>{
  if(AUTHORED_LENGTH[event.attackerId])return AUTHORED_LENGTH[event.attackerId][event.move];
  return Number.isFinite(nativeMs)&&nativeMs>100?nativeMs:1450;
};
function spec(id,move){
  const s=ATTACKS[id]?.[move];
  if(!s)throw new RangeError('Unknown cinematic attack: '+id+' '+move);
  return s;
}
function miracle(name){
  return MIRACLES[String(name||'').toUpperCase()]||null;
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*ease(t);
// Contact moments measured from the loaded native clips (the frame where
// the striking paw/head reaches furthest forward). When present they replace
// the ratio guess, so the defender reacts on the frame the blow lands.
const MEASURED={};
function setMeasuredContact(attackerId,move,ms){
  if(!ATTACKS[attackerId]?.[move])return false;
  if(!Number.isFinite(ms)||ms<=0){if(MEASURED[attackerId])delete MEASURED[attackerId][move];return false;}
  (MEASURED[attackerId]||(MEASURED[attackerId]={}))[move]=Math.round(ms);
  return true;
}
// Key poses layered on restaged native strikes: the silhouettes the eye
// should catch at the wind-up and the blow. Radians, added to the source
// clip's bones. Pitch: + = lean back / nose up. Yaw: + = turn toward the
// animal's own left. Shoulders: + = forearm swung forward/up.
// Times are clip ms relative to anchors: 0 (start), w (wind-up end),
// c (contact) and h (end of the impact linger).
const POSE_FIELDS=Object.freeze(['spine1','spine2','chest','neck','head','shoulderL','shoulderR','chestYaw','headYaw','armOutL','armOutR','elbowL','elbowR']);
const KEY_POSES=Object.freeze({
  bear:Object.freeze({
    // Feral Charge: coil low with the head down, then a full-length lunge.
    G:Object.freeze([
      {at:['0',0]},
      {at:['w',-.5],pose:{spine1:-.08,chest:-.08,neck:-.10,head:-.10,shoulderL:-.10,shoulderR:-.10}},
      {at:['w',0],pose:{spine1:-.13,spine2:-.06,chest:-.10,neck:-.16,head:-.16,shoulderL:-.16,shoulderR:-.16}},
      {at:['c',0],pose:{spine1:.05,spine2:.04,chest:.07,neck:.14,head:-.05,shoulderL:.30,shoulderR:.24}},
      {at:['h',0],pose:{spine1:.04,spine2:.03,chest:.05,neck:.10,head:-.03,shoulderL:.22,shoulderR:.18}},
      {at:['h',320]}
    ]),
    // Low Swipe: coil the chest away with the striking paw cocked, then rake across.
    T:Object.freeze([
      {at:['0',0]},
      {at:['w',0],pose:{chestYaw:.30,headYaw:.16,chest:-.05,spine2:-.04,shoulderR:-.12,elbowR:.55}},
      {at:['c',0],pose:{chestYaw:-.28,headYaw:-.20,chest:-.04,shoulderR:.30,elbowR:.30}},
      {at:['h',0],pose:{chestYaw:-.34,headYaw:-.24,chest:-.03,shoulderR:.22,elbowR:.35}},
      {at:['h',360]}
    ]),
    // High Paw Strike: rear taller with both forearms raised, then slam down.
    P:Object.freeze([
      {at:['0',0]},
      {at:['w',-.35],pose:{spine1:.07,spine2:.04,chest:.05,shoulderL:-.10,shoulderR:.16,armOutR:.30}},
      {at:['w',0],pose:{spine1:.14,spine2:.07,chest:.09,neck:.08,head:.06,shoulderL:-.22,shoulderR:.24,armOutR:.62,elbowR:-.25,elbowL:.30}},
      {at:['c',0],pose:{spine1:-.10,spine2:-.06,chest:-.13,neck:-.06,head:-.04,shoulderL:-.12,shoulderR:.10,armOutR:.60,armOutL:.45}},
      {at:['h',0],pose:{spine1:-.08,spine2:-.05,chest:-.10,neck:-.08,head:-.10,armOutR:.30,armOutL:.20}},
      {at:['h',360]}
    ])
  })
});
function keyPose(attackerId,move,clipMs,st){
  const keys=KEY_POSES[attackerId]?.[move];
  const out=Object.fromEntries(POSE_FIELDS.map(f=>[f,0]));
  if(!keys||!st||!Number.isFinite(clipMs))return out;
  const anchor={'0':0,w:st.windupEnd,c:st.contact,h:st.holdEnd};
  const at=k=>{const [a,off]=k.at;return anchor[a]+(Math.abs(off)<1&&off!==0?off*(a==='w'?st.windupEnd:st.contact):off);};
  const times=keys.map(at);
  if(clipMs<=times[0]||clipMs>=times.at(-1))return out;
  let i=0;while(i<times.length-2&&clipMs>=times[i+1])i++;
  const span=Math.max(1,times[i+1]-times[i]),u=Math.max(0,Math.min(1,(clipMs-times[i])/span)),e=u*u*(3-2*u);
  const a=keys[i].pose||{},b=keys[i+1].pose||{};
  for(const f of POSE_FIELDS)out[f]=(a[f]||0)+((b[f]||0)-(a[f]||0))*e;
  return out;
}
function measuredContact(attackerId,move){return MEASURED[attackerId]?.[move];}
// Restaging of native strikes (timing only; the source motion is kept).
// Arcade weight comes from a slow, readable wind-up, a snapped strike, a
// lingering impact and a brisk recovery. Segments are in CLIP time with a
// playback speed; real time follows from them. Only clips listed here change.
const STAGING=Object.freeze({
  bear:Object.freeze({
    G:Object.freeze({windup:.6,windupSpeed:.72,strikeSpeed:1.6,holdMs:140,holdSpeed:.4,recoverSpeed:1.45}),
    // T is our keyed Claw Swipe (1.6 s; the pack's Low Swipe spent 3 of its
    // 4 s recovering and played that at 2.6x)
    T:Object.freeze({windup:.55,windupSpeed:.75,strikeSpeed:1.5,holdMs:150,holdSpeed:.4,recoverSpeed:1.5}),
    // (bear rebuild: Batting Bear rises and cocks its arm over ~1.8 s of head-on shot)
    // (it is up on its hind legs within ~0.9 s, then `cock`: the raised arm comes round in slow
    // motion through the rest of the head-on shot, the white frames and the fire void, and snaps)
    P:Object.freeze({windup:.5,windupSpeed:.7,cock:.88,cockSpeed:.174,strikeSpeed:1.75,holdMs:170,holdSpeed:.35,recoverSpeed:1.7})
  }),
  // The Moose's attacks are our own keyframes; same arcade shape.
  moose:Object.freeze({
    G:Object.freeze({windup:.35,windupSpeed:.62,strikeSpeed:1.45,holdMs:140,holdSpeed:.4,recoverSpeed:1.5}),
    T:Object.freeze({windup:.6,windupSpeed:.65,strikeSpeed:1.6,holdMs:130,holdSpeed:.4,recoverSpeed:1.5}),
    P:Object.freeze({windup:.7,windupSpeed:.75,strikeSpeed:1.5,holdMs:160,holdSpeed:.35,recoverSpeed:1.5}),
    S:Object.freeze({windup:.4,windupSpeed:.7,strikeSpeed:1.35,holdMs:170,holdSpeed:.35,recoverSpeed:1.5})
  })
});
// Authored contact frames of the Moose's keyframed attacks (clip time).
const MOOSE_CONTACT=Object.freeze({G:830,T:680,P:1220,S:1330});
const SHARK_CONTACT=Object.freeze({G:840,T:1300,P:1250,S:1400});
const AUTHORED_CONTACT=Object.freeze({moose:MOOSE_CONTACT,shark:SHARK_CONTACT});
function staging(attackerId,move,clipContactMs,clipLengthMs){
  const st=STAGING[attackerId]?.[move];
  if(!st||!Number.isFinite(clipContactMs)||!Number.isFinite(clipLengthMs)||
    clipContactMs<=0||clipContactMs>=clipLengthMs)return null;
  const w=clipContactMs*st.windup,c=clipContactMs,h=Math.min(clipLengthMs,c+st.holdMs);
  // (bear rebuild: an optional slow `cock` segment between the wind-up and the snap)
  const k=st.cock?Math.max(w,c*st.cock):w;
  const segments=Object.freeze([
    Object.freeze({from:0,to:w,speed:st.windupSpeed}),
    ...(k>w?[Object.freeze({from:w,to:k,speed:st.cockSpeed})]:[]),
    Object.freeze({from:k,to:c,speed:st.strikeSpeed}),
    Object.freeze({from:c,to:h,speed:st.holdSpeed}),
    Object.freeze({from:h,to:clipLengthMs,speed:st.recoverSpeed})
  ]);
  const clipAt=realMs=>{let real=0;
    for(const seg of segments){const span=(seg.to-seg.from)/seg.speed;
      if(realMs<=real+span)return seg.from+(realMs-real)*seg.speed;real+=span;}
    return clipLengthMs;};
  const realAt=clipMs=>{let real=0;
    for(const seg of segments){const end=Math.min(seg.to,clipMs);
      if(end>seg.from)real+=(end-seg.from)/seg.speed;if(clipMs<=seg.to)break;}
    return real;};
  const speedAt=clipMs=>(segments.find(seg=>clipMs<seg.to)||segments.at(-1)).speed;
  return Object.freeze({segments,windupEnd:w,cockEnd:k,contact:c,holdEnd:h,
    realContact:Math.round(realAt(c)),realLength:Math.round(realAt(clipLengthMs)),realAt,clipAt,speedAt});
}
function clearMeasuredContacts(){for(const key of Object.keys(MEASURED))delete MEASURED[key];}
// The premium strike in film ms (after actionLead): a clip played from `from` at
// `rate` (no restaging: the paid takes are already timed), or the leap.
function premiumStrike(f){
  const c=PREMIUM_CLIP_MS.bear;
  if(f.leap){const L=f.leap,pre=L.coil+L.rise+L.dive;
    const after=Math.round((c.jumpDown.len-c.jumpDown.contact)/f.rate);
    return {attack:pre+after,contact:pre,windup:L.coil};}
  const clip=c[f.clip];
  const contact=Math.round((clip.contact-f.from)/f.rate),attack=Math.round((clip.len-f.from)/f.rate);
  return {attack,contact,windup:Math.round(contact*.6)};
}
function duration(event,nativeMs){
  if(!ATTACKS[event?.attackerId]?.[event?.move])throw new RangeError('Invalid battle event');
  // (bear rebuild: a script film has no opening strike - its beats are the film)
  if(soloSpec(event)?.script&&event.script!==false&&!miracleFilm(event)&&!goldFilm(event))return timeline(event,0,0,0);
  const pf=premiumFilm(event);
  if(pf){const ps=premiumStrike(pf);return timeline(event,ps.attack,ps.contact,ps.windup);}
  const measured=MEASURED[event.attackerId]?.[event.move]??
    AUTHORED_CONTACT[event.attackerId]?.[event.move];
  const staged=Number.isFinite(nativeMs)?staging(event.attackerId,event.move,measured,nativeMs):null;
  if(staged)return timeline(event,staged.realLength,staged.realContact,
    Math.round(staged.realAt(staged.windupEnd)));
  const attack=length(event,nativeMs);
  const contact=AUTHORED_CONTACT[event.attackerId]?AUTHORED_CONTACT[event.attackerId][event.move]:
    Number.isFinite(measured)&&Number.isFinite(nativeMs)?
      clamp(measured,180,Math.min(attack+180,2400)):
    clamp(Math.round(attack*{G:.58,T:.68,P:.74,S:.69}[event.move]),
      180,Math.min(attack+180,2400));
  return timeline(event,attack,contact,Math.round(contact*.6));
}
function revivePlan(event,baseReturn,poseEnding){
  if(!event.resurrected||event.knockout)return {returnAt:baseReturn,reviveAt:null,poseAt:poseEnding,bannerAt:null};
  if(poseEnding!=null){const returnAt=baseReturn+REVIVE_MS.poseExtra;
    return {returnAt,reviveAt:returnAt,poseAt:poseEnding,bannerAt:poseEnding+POSE_MS.land+REVIVE_MS.banner};}
  const returnAt=baseReturn+REVIVE_MS.pose;
  return {returnAt,reviveAt:returnAt,poseAt:baseReturn,bannerAt:baseReturn+REVIVE_MS.banner};
}
function timeline(event,attack,contact,windup){
  const mf=miracleFilm(event);
  // (a Miracle film is its own splash: no separate card banner)
  const miracleLead=event.miracleName&&!mf?850:0;
  if(mf){
    // The phenomenon replaces the strike: it plays from the end of the power
    // clash; the blast is the launch (contact at actionLead, no two-shot).
    const titleIn=SOLO_MS.titleIn,actionLead=titleIn+MIRACLE_FILM_MS;
    const launchAt=actionLead,landAt=launchAt+LAUNCH_MS.miracle;
    const R=revivePlan(event,landAt+SOLO_MS.land,null);
    const returnAt=R.returnAt,reviveAt=R.reviveAt,poseAt=R.poseAt,bannerAt=R.bannerAt,finish=returnAt+SOLO_MS.ret;
    const victoryStart=event.finished?landAt+SOLO_MS.koHold:Infinity;
    return Object.freeze({solo:true,miracle:true,miracleType:mf.type,strike:'miracle',launch:'blast',
      hitStop:120,attack,contact:0,windup:0,cutAt:0,fireStart:0,lungeAt:0,
      miracleLead:0,miracleAt:CLASH_MS.hit,focusLead:SOLO_MS.lead,actionLead,titleIn,
      launchAt,landAt,returnAt,finish,victoryStart,reviveAt,poseAt,bannerAt,
      total:event.finished?victoryStart+VICTORY_END_MS:finish+150});
  }
  const gf=goldFilm(event);
  if(gf){
    const crush=gf.ending==='crush',beats=crush?GOLD_CRUSH:GOLD_FILM;
    const titleIn=SOLO_MS.titleIn,actionLead=titleIn+(crush?GOLD_CRUSH_MS:GOLD_FILM_MS);
    // the landing shot opens with the victim dropping in from the top of the
    // frame (arcade Batting Bear 193.5-194.1 s): `fallAt` → landAt. A crush
    // has no flight: it lies where it was pinned (landAt = the burst's end).
    const launchAt=actionLead,fallAt=crush?null:launchAt+LAUNCH_MS.gold,landAt=crush?launchAt:fallAt+SOLO_MS.fall;
    const R=revivePlan(event,landAt+SOLO_MS.land,null);
    const returnAt=R.returnAt,reviveAt=R.reviveAt,poseAt=R.poseAt,bannerAt=R.bannerAt,finish=returnAt+SOLO_MS.ret;
    const victoryStart=event.finished?landAt+SOLO_MS.koHold:Infinity;
    return Object.freeze({solo:true,gold:true,goldWave:gf.wave,goldName:gf.name,goldBeats:beats,goldEnding:crush?'crush':null,strike:'gold',launch:'blast',
      hitStop:130,attack,contact:0,windup:0,cutAt:0,fireStart:0,lungeAt:0,
      miracleLead:0,miracleAt:CLASH_MS.hit,focusLead:SOLO_MS.lead,actionLead,titleIn,
      launchAt,fallAt,landAt,returnAt,finish,victoryStart,reviveAt,poseAt,bannerAt,
      total:event.finished?victoryStart+VICTORY_END_MS:finish+150});
  }
  // ── moose rebuild ── the clash and the title as ever, then the film's shot
  // list from the title's white (no coil); the damage lands where the arcade's
  // total pops; a Resurrection holds the last shot for the banner
  const mfp=mooseFilm(event);
  if(mfp&&soloSpec(event)){
    const sp=soloSpec(event);
    const titleIn=miracleLead+SOLO_MS.titleIn,actionLead=miracleLead+SOLO_MS.lead,titleEnd=actionLead;
    const landAt=actionLead+mfp.landAt,base=actionLead+mfp.length;
    const revive=Boolean(event.resurrected&&!event.knockout);
    const returnAt=base+(revive?REVIVE_MS.pose:0),finish=returnAt+SOLO_MS.ret;
    const victoryStart=event.finished?returnAt-300:Infinity;
    const first=mfp.blows[0]??mfp.landAt;
    return Object.freeze({solo:true,mfilm:true,mfilmMove:event.move,strike:sp.strike,launch:sp.launch,hitStop:0,
      attack:mfp.length,contact:first,windup:0,cutAt:0,fireStart:0,lungeAt:0,
      miracleLead,miracleAt:CLASH_MS.hit,focusLead:SOLO_MS.lead,actionLead,titleIn,titleEnd,
      shots:mfp.shots,blows:Object.freeze(mfp.blows.map(b=>actionLead+b)),
      tallyWindows:Object.freeze(mfp.chips.map(([a,b])=>Object.freeze([actionLead+a,actionLead+b]))),
      launchAt:landAt,landAt,returnAt,finish,victoryStart,
      reviveAt:revive?returnAt:null,poseAt:null,bannerAt:revive?base+REVIVE_MS.banner:null,
      total:event.finished?victoryStart+VICTORY_END_MS:finish+150});
  }
  // ── end moose rebuild ──
  if(soloSpec(event)){
    const sp=soloSpec(event);
    // the showcase (BOOM_MS note above) stands in for the still coil
    const showcase=sp.showcase&&event.showcase!==false?sp.showcase:0;
    // (bear rebuild, script films: the first beat follows the title's white directly)
    const script=sp.script&&event.script!==false?sp.script:null;
    const coil=script?0:showcase||sp.coil||SOLO_MS.coil;
    const actionLead=miracleLead+SOLO_MS.lead+coil;
    const titleIn=miracleLead+SOLO_MS.titleIn;
    const titleEnd=actionLead-coil;
    windup=clamp(windup,0,contact);
    // Beats inside the strike (ms after actionLead).
    const lungeAt=script?0:Math.max(120,contact-(sp.lunge||SOLO_MS.lunge));
    const fireStart=script?0:sp.strike==='fire'?
      clamp(lungeAt-700,400,lungeAt-80):lungeAt;
    const leap=sp.leap||null;
    // (the leap: the flash cut as it springs off the ground)
    // (a swimmer's rush: `cutAt` = where the ground rush ends, sp.cutAt)
    // (rearMs: the head-on shot holds until `rearMs` before the fire void - Batting Bear)
    const cutAt=script?0:sp.rearMs&&!leap?clamp(fireStart-sp.rearMs,80,lungeAt-60):leap?leap.coil:sp.cutAt?clamp(sp.cutAt,80,lungeAt-60):clamp(Math.min(windup*.6,fireStart-240),80,lungeAt-60);
    // The victim-alone shot: the film cuts to the victim just before the blow
    // while the attacker's clip holds still off screen (`pauseAt`, ms after
    // actionLead), so every beat from the contact on moves later by `victim`.
    const victim=!script&&sp.victim&&event.victimShot!==false?sp.victim:0;
    const pauseAt=victim?Math.max(lungeAt+20,contact-40):null;
    // a single fire strike's POV of the victim (POV_MS): the same hold of the
    // attacker's clip, the lens high above the victim instead
    const pov=!script&&!victim&&!sp.combo&&sp.pov&&event.pov!==false?sp.pov:0;
    // (the premium leap: the POV cuts in while it is up in the sky, before the dive)
    const povAt=pov?leap?leap.coil+leap.rise:Math.max(lungeAt+20,contact-40):null;
    contact+=victim+pov;
    // (pressure / launchDelay per film: Nadare's ram is 0.7 s; Batting Bear has no two-shot)
    const barrageAt=script?actionLead:actionLead+contact+Math.max(victim?(sp.pressure||SOLO_MS.pressure):(sp.launchDelay??SOLO_MS.launchDelay),sp.hitStop+40);
    const barrage=sp.barrage||0;
    // the combo (see COMBO_MS) plays where a barrage would; its second blow
    // knocks the victim straight into the crash (no red-sky flight)
    const combo=Boolean(script||sp.combo&&event.combo!==false);
    const comboKind=script?'script':combo?(COMBO_KINDS[sp.combo.kind]?sp.combo.kind:'launcher'):null;
    // a signature rush gets the POV beat before its final blow; the passes'
    // dive already is one (comboView marks it)
    const comboBeats=script?script:combo&&sp.combo.beats?sp.combo.beats:combo?Object.freeze(comboKind==='rush'&&sp.pov&&event.pov!==false?
      COMBO_KINDS.rush.flatMap(b=>b.name==='final'?[Object.freeze({name:'pov',ms:sp.pov}),b]:[b]):COMBO_KINDS[comboKind]):null;
    const comboLen=combo?comboBeats.reduce((a,b)=>a+b.ms,0):0;
    const launchAt=barrageAt+barrage+comboLen;
    // (a Resurrection is not seen getting up in the arcade, so it keeps every
    // ending; a combo move's crash belongs to its combo)
    const ending=combo&&!script&&(sp.ending==='quake'||sp.ending==='pose')?sp.ending:null;
    // the distant explosion rides the crash's beats (flight → impact → watch):
    // after its flight through the red sky (combo or not) it comes down far
    // off into a fireball that holds, then the attacker stands before the smoke
    const boom=!ending&&sp.ending==='boom'&&event.boom!==false;
    const crash=!ending&&(boom||Boolean((sp.crash||sp.ending==='crash')&&(combo||!sp.combo)));
    // (a launcher's second blow already throws it off: straight to the far
    // explosion, arcade tail move 188.4-189.6 s - no second flight from the ground)
    const crashAt=crash?launchAt+(combo&&(!boom||comboKind==='launcher'||script)?0:(LAUNCH_MS[sp.launch]||SOLO_MS.launch)):null;
    // (bear rebuild: per-film lengths of the far crash / the distant explosion)
    const CM=sp.crashMs||CRASH_MS,BM=sp.boomMs||BOOM_MS;
    // a high flight ends with the victim dropping into the landing shot from
    // the top of the frame (arcade 193.5-194.1 s); a Guts skid stays low
    // ...and, measured again (pass 5): that drop is the SAME shot as the flight.
    // The arcade never cuts between the throw and the landing (Batting Bear
    // 193.43-196.4 s, 452.8-456.1 s): the victim comes over the lens, falls
    // away from it, lands far off in ~0.65 s, the red turns to day in place
    // and it lies there ~2.3 s. `through` = that one shot; fallAt stays null.
    const through=!crash&&!ending&&(combo||sp.launch!=='skid')&&event.through!==false;
    const fallAt=!through&&!crash&&!ending&&(combo||sp.launch!=='skid')?launchAt+(LAUNCH_MS[sp.launch]||SOLO_MS.launch):null;
    const dreadAt=ending==='quake'?launchAt+QUAKE_MS.drop:null;
    const landAt=crash?crashAt+(boom?BM.fly:CM.fly):ending==='quake'?dreadAt+QUAKE_MS.dread:
      ending==='pose'?launchAt+POSE_MS.pop:through?launchAt+THROUGH_MS.fly:
      fallAt!=null?fallAt+SOLO_MS.fall:launchAt+(LAUNCH_MS[sp.launch]||SOLO_MS.launch);
    const watchAt=crash?landAt+(boom?BM.boom:CM.boom):ending==='quake'?landAt+QUAKE_MS.boom:null;
    const baseReturn=crash?watchAt+(boom?BM.stand:CM.watch):ending==='quake'?watchAt+QUAKE_MS.watch:
      ending==='pose'?launchAt+POSE_MS.hold:landAt+(through?THROUGH_MS.land:SOLO_MS.land);
    const R=revivePlan(event,baseReturn,ending==='pose'?launchAt:null);
    const returnAt=R.returnAt,reviveAt=R.reviveAt,poseAt=R.poseAt,bannerAt=R.bannerAt;
    const finish=returnAt+SOLO_MS.ret;
    // a knockout by crash, quake or pose: its last shot, then straight to the win
    const victoryStart=event.finished?(crash||ending?returnAt-300:landAt+SOLO_MS.koHold):Infinity;
    return Object.freeze({solo:true,strike:sp.strike,launch:sp.launch,hitStop:sp.hitStop,attack,contact,windup,
      // the arcade plays a Miracle card's splash AFTER the clash (miracleAt)
      cutAt,fireStart,lungeAt,miracleLead,miracleAt:CLASH_MS.hit,focusLead:SOLO_MS.lead,actionLead,titleIn,titleEnd,victim,pauseAt,
      showcase,pov,povAt,crashKind:boom?'boom':crash?'rocks':null,comboBeats,film:sp.film||null,script:Boolean(script),crashMs:crash?(boom?BM:CM):null,pressure:victim?(sp.pressure||SOLO_MS.pressure):0,rush:Boolean(sp.rush),flip:Boolean(sp.flip),coil,
      barrageAt:barrage?barrageAt:null,barrage,comboAt:combo?barrageAt:null,combo:comboLen,
      ending,dreadAt,comboKind,comboMoves:combo&&!script?Object.freeze({up:sp.combo.up||'T',blow:sp.combo.blow||'P',pass:sp.combo.pass||'S'}):null,crashAt,watchAt,
      // the paid Bear's takes (premium films only): which clip strikes and how,
      // the showcase's clip, each combo blow's contact in its clip's own ms
      ...(sp.premium?{premium:sp.premium,showcaseClip:sp.premium.showcaseClip||null,
        leap:leap?Object.freeze({...leap,upAt:leap.coil,povAt,diveAt:povAt+pov}):null,
        comboContacts:combo&&!script?Object.freeze({up:sp.combo.upContact??premiumContact(event.attackerId,sp.combo.up),
          blow:sp.combo.blowContact??premiumContact(event.attackerId,sp.combo.blow),
          pass:premiumContact(event.attackerId,sp.combo.pass)}):null}:{}),
      launchAt,fallAt,through,landAt,returnAt,finish,victoryStart,reviveAt,poseAt,bannerAt,
      total:event.finished?victoryStart+VICTORY_END_MS:finish+150});
  }
  // The reference takes time to prepare a signature move. Our previous
  // edit triggered the native FBX on frame one, so no strike had a buildup.
  const focusLead={G:340,T:380,P:780,S:880}[event.move];
  const actionLead=miracleLead+focusLead;
  const finish=actionLead+Math.max(attack+260,contact+580);
  const victoryStart=event.finished?finish+180:Infinity;
  return Object.freeze({attack,contact,miracleLead,miracleAt:0,focusLead,actionLead,finish,
    victoryStart,total:event.finished?victoryStart+VICTORY_END_MS:finish+480});
}
// Which combo beat (up / sky / gather / smash) a film time falls in.
function comboPhase(t,timing){
  if(!timing?.combo||timing.comboAt==null||t<timing.comboAt||t>=timing.comboAt+timing.combo)return null;
  let a=timing.comboAt;
  for(const b of timing.comboBeats||COMBO_KINDS[timing.comboKind||'launcher']){
    if(t<a+b.ms)return {name:b.name,kind:timing.comboKind||'launcher',local:t-a,k:(t-a)/b.ms,start:a,
      ms:b.ms,hit:b.hit??null,act:b.act||null,react:b.react||null,beat:b};
    a+=b.ms;}
  return null;
}
// How the victim reacts, shot by shot (2026-12-16; Brown Bear y36Y_Ue2Pr0
// 118-136 s, 266-280 s, 404-416 s, TiedAKanimation 21.8-29.6 s; see
// docs/arcade-shot-log.md "Victim reactions"):
// - before the blow, alone on screen, it BRACES: crouched low, head tucked
//   and turned away, trembling (the arcade bear under the Archaeopteryx,
//   the elephant before the tiger's first blow)
// - a blow it stays up for: it SQUASHES low under it and holds (the lion under
//   the tail slam, b3bxmwXJmkw 41.65 s); no head shaking, no stepping - the
//   2026-12-18 pass found no stagger in any reference, so no film asks for one
// - NO burn on a hit (measured pass, 2026-12-16): the orange fire seen on a
//   struck animal is its own trait aura from before the film (the Hornbill,
//   with no trait, never burns); REACT_MS.burn 0 keeps the hook switched off
// - flung through the air it is ONE rigid held pose (Splay), turning slowly
//   as a whole (LAUNCH_TURN), limbs still (the lion belly-up 42.55-44.85 s)
// - it lands and LIES there through the landing shot; the next shot has it
//   back on its mark (the Hornbill 194.3-196.4). Only a Resurrection gets up
//   on screen.
const REACT_MS=Object.freeze({burn:0,smoulder:0});
// the dust explosion over the victim on the heaviest combo blows (ms of cloud)
// (rush:hit2 too: the Tiger's second pass goes through the Elephant in a cloud, TiedAKanimation 24.2-24.4 s)
const ENGULF_MS=650,ENGULF_BLOWS=Object.freeze(['rush:hit2','rush:final','passes:slam1','passes:slam2']);
// how far (× the victim's scale) it is driven back across the contact beat
const PUSH_BACK=.55;
// the blow's own shove at the contact (× the victim's scale), eased in over
// SHOVE_MS so the one-shot victim camera never sees a jump. The victim stands
// at its mark + away·(SHOVE·shove + PUSH_BACK·push)·scale through the contact
// beat (soloView `driven`), exactly where a combo's first beat picks it up
// (comboView `base`): no jump into the knock-up (2026-12-18 contact-gap fix).
const SHOVE=.22,SHOVE_MS=120;
function victimBlows(timing){
  if(!timing?.solo)return [];
  if(timing.mfilm)return [...timing.blows,timing.landAt].sort((a,b)=>a-b); // ── moose rebuild ──
  const out=[];
  if(timing.gold){let a=timing.titleIn;for(const [nm,d] of timing.goldBeats||GOLD_FILM){
    if(nm==='hit'||nm==='cross')out.push(a+Math.round(d*.25));
    if(nm==='pound')for(let i=0;i<STOMP.count;i++)out.push(a+STOMP.first+i*STOMP.every);
    a+=d;}}
  else if(timing.miracle)out.push(timing.launchAt);
  else{
    if(!timing.script)out.push((timing.actionLead||0)+(timing.contact||0));
    if(timing.combo){let a=timing.comboAt;for(const b of timing.comboBeats||COMBO_KINDS[timing.comboKind||'launcher']){if(b.hit!=null&&b.chips!==false)out.push(a+b.hit);a+=b.ms;}}
  }
  if(timing.ending==='quake'||(!timing.crashAt&&!timing.ending))out.push(timing.landAt);
  return out.filter(Number.isFinite).sort((a,b)=>a-b);
}
function victimReaction(event,elapsed,nativeMs){
  const timing=duration(event,nativeMs);
  if(!timing.solo)return Object.freeze({pose:null,burn:0});
  const t=clamp(Number(elapsed)||0,0,timing.total);
  if(t>=Math.min(timing.returnAt??Infinity,timing.victoryStart??Infinity))return Object.freeze({pose:null,burn:0});
  // ── moose rebuild ── (a Moose film stages its victim itself, shot by shot)
  if(timing.mfilm&&t>=timing.actionLead)return Object.freeze({pose:null,burn:0});
  const contactAt=(timing.actionLead||0)+(timing.contact||0);
  let pose=null,air=false;
  const cph=comboPhase(t,timing);
  // the loser shies after the plates meet, in every film (arcade 22.05 s, 42.7-43.3 s)
  const shyEnd=Math.min(CLASH_MS.shy[1],(timing.miracleAt||timing.titleIn)-CLASH_MS.intro);
  if(t>=CLASH_MS.shy[0]&&t<shyEnd){pose='brace';}
  else if(cph){
    const hit=cph.hit!=null&&cph.local>=cph.hit;
    const P={
      // (2026-12-18: never a stagger - it squashes low under a blow and holds,
      // it cowers before the next one, it is ONE rigid pose in the air)
      'launcher:up':hit?'splay':'recoil','launcher:sky':'splay','launcher:fall':'splay','launcher:smash':'splay',
      // (bear rebuild, script films) the leap: it looks up at what is coming; the boulder: braced, then thrown up by it
      'script:pov':'braceUp','script:close':'braceUp','script:land':'braceUp','script:sky':'splay','script:crack':'splay',
      // (the POV beats - rush pov, passes dive - look down on it from high in front: it turns its
      // face UP at what is coming and holds that until the blow; arcade pbzFslAMQBY 22.75-23.25 s)
      'rush:stagger':'recoil','rush:hit2':hit?'recoil':'brace','rush:look':'brace','rush:pov':'braceUp',
      'rush:final':hit?'splay':(timing.comboBeats||[]).some(b=>b.name==='pov')?'braceUp':'brace','rush:burst':'splay',
      'passes:dive':'braceUp','passes:brace':'braceUp','passes:slam1':hit?'splay':'braceUp','passes:toss':'splay',
      'passes:slam2':'splay','passes:carry':'splay'}[cph.kind+':'+cph.name]??null;
    pose=P;air=P==='splay';
  }else if(timing.gold&&t<timing.launchAt){
    // the Gold art: braced as the art comes at it, reeling under each volley
    let a=timing.titleIn;
    for(const [nm,d] of timing.goldBeats||GOLD_FILM){
      if(t<a+d){if(nm==='cower')pose='brace';else if(nm==='hit'||nm==='cross')pose=t<a+d*.25?'brace':'recoil';
        else if(nm==='pound'||nm==='burst')pose='down';break;}
      a+=d;}
  }else if(timing.miracle&&t<timing.launchAt){
    // under the phenomenon's sky it braces, looking up at what is coming
    let a=timing.titleIn;
    for(const [nm,d] of MIRACLE_FILM){if(t<a+d){if(nm==='victim'||nm==='strike')pose='brace';break;}a+=d;}
  }
  else if(timing.victim&&t>=timing.actionLead+timing.pauseAt&&t<contactAt)pose='brace';
  else if(timing.pov&&t>=timing.actionLead+timing.povAt&&t<contactAt)pose='braceUp';
  else if(timing.ending==='quake'&&t>=timing.dreadAt&&t<timing.landAt)pose='brace';
  // the eruption throws it up as one rigid body (Splay); it lies in the crater
  // once it comes down (the runtime's crater landing at landAt + QUAKE_MS.throw)
  else if(timing.ending==='quake'&&t>=timing.landAt&&t<timing.landAt+QUAKE_MS.throw){pose='splay';air=true;}
  else if(t>=timing.launchAt&&t<timing.landAt){pose='splay';air=true;}
  else if(t>=timing.landAt&&!timing.ending&&!timing.crashAt)pose='down';
  // the flare: each blow sets it burning, dying back over REACT_MS.burn
  // (measured: the arcade never sets a victim alight on a hit; the fire seen
  // on struck animals is their own trait aura from before the film)
  let burn=0;
  if(REACT_MS.burn>0)for(const b of victimBlows(timing)){const a=t-b;if(a>=0&&a<REACT_MS.burn*4)burn=Math.max(burn,Math.exp(-a/REACT_MS.burn));}
  if(air)burn=Math.max(burn,REACT_MS.smoulder);
  return Object.freeze({pose,burn:clamp(burn,0,1)});
}
function shot(event,elapsed,nativeMs){
  const timing=duration(event,nativeMs);
  const t=clamp(Number(elapsed)||0,0,timing.total);
  const descriptor=spec(event.attackerId,event.move);
  const mAt=timing.miracleAt||0;
  if(t>=mAt&&t<mAt+timing.miracleLead)
    return Object.freeze({name:'miracle',beat:'MIRACLE',shot:'wide',pose:POSES.wide,
      local:t-mAt,progress:timing.miracleLead?(t-mAt)/timing.miracleLead:1,timing,
      accent:miracle(event.miracleName)?.accent||'gold'});
  if(timing.miracle&&t>=timing.launchAt+MIRACLE_BLAST_MS&&t<timing.landAt)
    return Object.freeze({name:'mirAfter',beat:'LAUNCH',shot:'mirAfter',pose:POSES.wide,phase:'after',
      local:t-timing.launchAt-MIRACLE_BLAST_MS,progress:0,timing,accent:miracle(event.miracleName)?.accent||'gold',solo:true});
  if(timing.gold&&t>=timing.titleIn&&t<timing.launchAt){
    const ph=goldPhase(t-timing.titleIn,timing.goldBeats);
    const name='gold'+ph.name[0].toUpperCase()+ph.name.slice(1);
    return Object.freeze({name,beat:'GOLDART',shot:name,pose:POSES.wide,phase:ph.name,
      local:ph.local,progress:ph.k,timing,accent:'gold',solo:true});
  }
  if(timing.miracle&&t>=timing.titleIn&&t<timing.launchAt){
    const ph=miraclePhase(t-timing.titleIn);
    const name='mir'+ph.name[0].toUpperCase()+ph.name.slice(1);
    return Object.freeze({name,beat:'PHENOMENON',shot:name,pose:POSES.wide,phase:ph.name,
      local:ph.local,progress:ph.k,timing,accent:miracle(event.miracleName)?.accent||'gold',solo:true});
  }
  if(timing.solo&&t<timing.victoryStart){
    const at=t-timing.actionLead;
    const pick=t<mAt-CLASH_MS.intro?['FOCUS','clash']:t<mAt?['FOCUS','clashIntro']:
      t<(timing.titleEnd??timing.actionLead)?['TITLE','soloTitle']:
      // ── moose rebuild ── the film's own shots (mf<Name>)
      timing.mfilm?(mv=>mv?[mv.beat,'mf'+mv.name[0].toUpperCase()+mv.name.slice(1)]:['REACTION','returnWide'])(mooseAt(event,t,timing)):
      timing.showcase&&t<timing.actionLead?['ATTACK','showcase']:
      // the premium leap: coiled, up into the sky, the victim's POV, the dive onto it
      timing.leap&&at<timing.contact?(at<timing.leap.upAt?['ATTACK','leapCoil']:at<timing.leap.povAt?['ATTACK','leapUp']:
        at<timing.leap.diveAt?['ATTACK','pov']:['ATTACK','leapDive']):
      at<timing.cutAt?['ATTACK','soloRise']:
      at<timing.fireStart?['ATTACK','soloRear']:
      at<timing.lungeAt?['ATTACK','soloFire']:
      at<(timing.pauseAt??timing.povAt??timing.contact)?['ATTACK','lunge']:
      at<timing.contact?['ATTACK',timing.pov?'pov':'victim']:
      timing.barrage&&t>=timing.barrageAt&&t<timing.launchAt?['BARRAGE','barrage']:
      comboPhase(t,timing)?['COMBO','combo'+comboPhase(t,timing).name[0].toUpperCase()+comboPhase(t,timing).name.slice(1)]:
      t<timing.launchAt?['CONTACT',timing.film==='batting'?'lunge':'contact']:
      timing.poseAt!=null&&t>=timing.poseAt&&t<timing.returnAt?['IMPACT','pose']:
      timing.goldEnding==='crush'&&t<timing.returnAt?['IMPACT','crater']:
      timing.ending==='quake'?(t<timing.dreadAt?['IMPACT','quake']:t<timing.landAt?['IMPACT','dread']:t<timing.watchAt?['IMPACT','quake']:t<timing.returnAt?['IMPACT','watch']:['REACTION','returnWide']):
      timing.ending==='pose'?(t<timing.returnAt?['IMPACT','pose']:['REACTION','returnWide']):
      timing.through&&t<timing.returnAt?['LAUNCH','launch']:
      t<(timing.crashAt??timing.fallAt??timing.landAt)?['LAUNCH','launch']:
      timing.crashAt!=null&&t<timing.watchAt?['IMPACT',timing.crashKind==='boom'?'boom':'crash']:
      timing.crashAt!=null&&t<timing.returnAt?['IMPACT',timing.crashKind==='boom'?'stand':'watch']:
      t<timing.returnAt?['IMPACT','landing']:['REACTION','returnWide'];
    return Object.freeze({name:pick[1],beat:pick[0],shot:pick[1],pose:POSES.wide,
      local:pick[0]==='FOCUS'?t:pick[0]==='TITLE'?t-timing.miracleLead:at,
      progress:clamp(at/timing.attack,0,1),timing,accent:descriptor.accent,solo:true});
  }
  if(t<timing.actionLead)
    return Object.freeze({name:'focus',beat:'FOCUS',shot:'focus',pose:POSES.hunter,
      local:t-timing.miracleLead,progress:(t-timing.miracleLead)/timing.focusLead,
      timing,accent:descriptor.accent});
  if(event.finished&&t>=timing.victoryStart){
    const v=t-timing.victoryStart;
    const name=victoryShot(v);
    return Object.freeze({name,beat:'VICTORY',shot:name,pose:POSES[name],local:v,
      progress:clamp(v/VICTORY_END_MS,0,1),timing,accent:descriptor.accent});
  }
  const attackTime=t-timing.actionLead,contact=timing.contact;
  let stage,beat;
  if(attackTime<Math.min(contact*.32,340)){stage=0;beat='INTRO';}
  else if(attackTime<contact){stage=1;beat='ATTACK';}
  else if(attackTime<contact+150){stage=2;beat='CONTACT';}
  else {stage=3;beat='REACTION';}
  // A very short fast-moving shot immediately before contact is why the
  // arcade's signature moves feel choreographed. Bear T uses a paw-level
  // sweep instead of the G/P charge tunnel.
  const fast=beat==='ATTACK'&&attackTime/contact>.70;
  const name=fast?(event.move==='T'?'sweep':'rush'):descriptor.shots[stage];
  return Object.freeze({name,beat,shot:name,pose:POSES[name]||POSES.sweep,local:attackTime,
    progress:clamp(attackTime/timing.attack,0,1),timing,accent:descriptor.accent});
}
// Per-frame staging for solo attacks: who is on screen, flashes, aura, fire
// void, claw glint, red sky and the victim's tumble. Pure; the 3D runtime and
// the DOM overlay both read it so they can never drift apart.
function soloView(event,elapsed,nativeMs){
  const timing=duration(event,nativeMs),sp=soloSpec(event);
  const none=Object.freeze({active:false,showAttacker:true,showDefender:true,
    flash:0,aura:0,fire:0,glint:0,burst:0,streak:0,slash:0,impact:0,redSky:0,lunge:0,
    shake:0,launch:null,pops:0,roar:0,stage:null,strike:null,contact:0,flinch:0,ring:0,flight:0});
  if(!timing.solo||!sp)return none;
  const t=clamp(Number(elapsed)||0,0,timing.total);
  if((t>=(timing.miracleAt||0)&&t<(timing.miracleAt||0)+timing.miracleLead)||t>=Math.min(timing.finish,timing.victoryStart))return none;
  // ── moose rebuild ── the runtime stages both animals and the effects from
  // `mfilm` (moose-films-core view); the fields the arena and the overlay
  // already understand are filled from it
  if(timing.mfilm&&t>=timing.actionLead){
    const mv=mooseAt(event,t,timing);
    if(!mv){
      // a Resurrection: the last shot holds under the banner
      const hold=MFILMS.view(event.move,t-timing.actionLead);
      return Object.freeze({...none,active:true,strike:sp.strike,mfilm:hold,showAttacker:!hold.a.hide,showDefender:false,
        crash:hold.fx.crash?Object.freeze({...hold.fx.crash}):undefined,aura:.5});
    }
    const fx=mv.fx,white=mv.white;
    return Object.freeze({...none,active:true,strike:sp.strike,mfilm:mv,
      showAttacker:!mv.a.hide&&!fx.planet,showDefender:!mv.v.hide&&!fx.planet,
      flash:clamp(fx.flash||0,0,1),streak:fx.streak||0,flight:fx.sun||0,pov:fx.sun?0:(fx.lines||0),lines:fx.lines||0,
      fire:fx.fire||0,impact:fx.impact||0,ring:fx.impact||0,shake:fx.shake||0,
      redSky:fx.red||0,stage:fx.red?'red':null,skyKind:'red',
      crash:fx.crash?Object.freeze({...fx.crash}):undefined,
      dread:fx.cracks?Object.freeze({k:1,crack:fx.cracks,rumble:0}):undefined,
      aura:white?0:.6});
  }
  // ── end moose rebuild ──
  if(timing.miracle&&t>=timing.titleIn&&t<timing.launchAt)return phenomenonView(event,t,timing);
  if(timing.gold&&t>=timing.titleIn&&t<timing.launchAt)return goldView(event,t,timing);
  if(timing.goldEnding==='crush'&&t>=timing.landAt&&t<timing.returnAt){
    // the crater: it lies on its back where it was pinned, smoke still rising
    // from the burst, the cracked ground round it (arcade 70.2-70.7 s and on)
    const bs=timing.landAt-GOLD_CRUSH[GOLD_CRUSH.length-1][1];
    return Object.freeze({...none,active:true,strike:'gold',showAttacker:false,showDefender:true,
      launch:Object.freeze({u:1,landed:true,y:0,drift:0,spin:0,axis:'x',yaw:0,down:1,rising:0}),
      crash:Object.freeze({age:t-bs,far:0,side:0,rocks:false}),dread:Object.freeze({k:1,crack:1,rumble:0}),
      skyKind:'red',redSky:0});
  }
  if(timing.barrage&&t>=timing.barrageAt&&t<timing.launchAt){
    // the band covers the screen; the fighters hold off screen behind it
    const L=t-timing.barrageAt;
    return Object.freeze({...none,active:true,showAttacker:false,showDefender:false,
      barrage:L/timing.barrage,flash:L<50?1-L/50:0,strike:timing.strike,skyKind:'red'});
  }
  const cph=comboPhase(t,timing);
  if(cph)return comboView(event,t,timing,sp,cph,none);
  if(timing.ending&&t>=timing.launchAt&&t<timing.returnAt)return endingView(event,t,timing,sp,none);
  if(timing.poseAt!=null&&t>=timing.poseAt&&t<timing.returnAt){
    // Resurrection: the attacker roars at the lens; the victim is off screen
    const L=t-timing.poseAt,len=timing.returnAt-timing.poseAt;
    const roar=ease((L-150)/240)*(1-ease((L-(len-420))/300));
    return Object.freeze({...none,active:true,strike:sp.strike,ending:'revive',
      pose:Object.freeze({k:L/len,aY:0,landed:true}),roar,showAttacker:true,showDefender:false,
      flash:L<40?.5*(1-L/40):0,aura:1,skyKind:'red',redSky:0});
  }
  if(timing.victim&&t>=timing.actionLead+timing.pauseAt&&t<timing.actionLead+timing.contact){
    // the victim alone, braced for what is coming; the attacker waits off screen
    // ...and over its last SOLO_MS.enter the attacker comes INTO this shot from
    // the lens side (arcade 89.50-89.57 s, 304.87-304.93 s: no cut to the blow)
    const L=t-timing.actionLead-timing.pauseAt,left=timing.actionLead+timing.contact-t;
    const enter=left<SOLO_MS.enter?1-left/SOLO_MS.enter:0;
    return Object.freeze({...none,active:true,showAttacker:enter>0,showDefender:true,strike:sp.strike,
      contact:enter>0?1:0,enter,victimShot:clamp(L/timing.victim,0,1),flash:L<40?.5*(1-L/40):0,skyKind:'red'});
  }
  const povEnd=timing.actionLead+(timing.leap?timing.leap.diveAt:timing.contact);
  if(timing.pov&&t>=timing.actionLead+timing.povAt&&t<povEnd){
    // the POV: the lens high above the small victim cowering on the ground and
    // looking up, speed lines converging on it; the attacker's clip waits
    const L=t-timing.actionLead-timing.povAt,left=povEnd-t;
    return Object.freeze({...none,active:true,showAttacker:false,showDefender:true,strike:sp.strike,
      pov:Math.min(1,L/50,left/40),povK:clamp(L/timing.pov,0,1),flash:L<40?.6*(1-L/40):0,aura:1,skyKind:'red',
      // (the leap: it hangs up in the sky, off screen, until the dive)
      leap:timing.leap?Object.freeze({phase:'pov',k:clamp(L/timing.pov,0,1),y:timing.leap.height*(SOLO_SCALE[event.attackerId]||1),reach:timing.leap.reach}):null});
  }
  if(timing.miracle&&t>=timing.launchAt+MIRACLE_BLAST_MS&&t<timing.landAt){
    // the aftermath, seen from far away: the flash spreads, then white
    const L=t-timing.launchAt-MIRACLE_BLAST_MS,len=timing.landAt-timing.launchAt-MIRACLE_BLAST_MS,k=L/len;
    return Object.freeze({...none,active:true,phenomenon:true,showAttacker:false,showDefender:false,
      mir:Object.freeze({type:timing.miracleType,phase:'after',k,local:L,t:t-timing.titleIn}),
      flash:Math.max(L<60?1-L/60:0,ease((k-.7)/.3)),stage:null,skyKind:timing.miracleType,strike:'miracle',blast:0});
  }
  const spike=(at,rise,fall)=>t<at?clamp(1-(at-t)/rise,0,1):clamp(1-(t-at)/fall,0,1);
  const A=timing.actionLead,contactAt=A+timing.contact;
  const lungeAt=A+timing.lungeAt,fireAt=A+timing.fireStart;
  // Title starts on a white burst; it fades out to white; a one-frame flash
  // cuts the crouch to the rear-up; the impact flash follows the lunge.
  // Crisp arcade flashes (a frame or two), not long milky fades.
  const E=timing.titleEnd??A;
  const whiteOut=t<E-SOLO_MS.whiteOut?0:t<E?ease((t-(E-SOLO_MS.whiteOut))/SOLO_MS.whiteOut):
    clamp(1-(t-E)/40,0,1);
  const crashing=timing.crashAt!=null;
  const flash=Math.max(spike(timing.titleIn,30,90),whiteOut,
    (timing.film==='nadare'?0:.9)*spike(A+timing.cutAt,16,50),timing.victim?0:spike(contactAt+10,10,30),
    // (Batting Bear: a second white frame, then the fire void fades up out of grey; white instead of a two-shot)
    timing.film==='batting'?Math.max(spike(A+timing.fireStart,16,120),t>=contactAt&&t<timing.launchAt?1:0):0,
    (crashing?.85:.3)*spike(timing.landAt,16,crashing?110:60));
  const aura=t<timing.titleIn||t>=timing.launchAt?0:ease((t-timing.titleIn)/260);
  // the fire void is the strike's backdrop; the blow itself lands in the forest
  const fire=sp.strike!=='fire'||t<fireAt||t>=contactAt?0:ease((t-fireAt)/220);
  const glint=sp.strike==='charge'||t>=contactAt?0:spike(lungeAt-50,240,90);
  // (a swimmer's rush: speed lines as its mouth closes on the lens, and all
  // through the ground rush; not in the flip's two-shot)
  const rushK=timing.rush?clamp((t-E)/Math.max(1,A-E),0,1):0;
  const streak=timing.rush&&t>=E&&t<A?ease((rushK-.45)/.4):
    timing.rush&&t>=A&&t<A+(timing.flip?timing.cutAt:timing.pauseAt??timing.contact)?1:
    timing.rush&&t<contactAt?0:
    sp.strike==='charge'&&t>=A+timing.cutAt&&t<timing.launchAt?
    ease((t-A-timing.cutAt)/200):
    timing.crashAt!=null&&t>=timing.crashAt&&t<timing.landAt+260?1-ease(clamp((t-timing.landAt)/260,0,1)):0;
  // The blow lands on the victim: a burst (and Technique's claw slash) on its
  // body in the first frames of the launch, never across the attacker's face.
  // ...and it is ON SCREEN at the blow: the contact two-shot carries a spark
  // burst + shockwave ring at the contact point (and the claw slash).
  const contactK=t>=contactAt&&t<timing.launchAt?1-(t-contactAt)/Math.max(1,timing.launchAt-contactAt):0;
  const launchK=t>=timing.launchAt&&t<timing.launchAt+SOLO_MS.impact?1-(t-timing.launchAt)/SOLO_MS.impact:0;
  const impact=Math.max(contactK,launchK);
  const slash=sp.strike==='slash'?impact:0;
  // the victim snaps into a flinch on the contact frame (head back, forequarters up)
  const flinch=t>=contactAt&&t<timing.launchAt?1:0;
  // driven back along the ground while the attacker rakes it (arcade 89.6-90.2 s:
  // about a body length over the beat, never a snap)
  const push=flinch&&timing.victim?ease(clamp((t-contactAt)/Math.max(1,(timing.comboAt??timing.barrageAt??timing.launchAt)-contactAt),0,1)):0;
  // where the victim stands through the contact beat (× its scale, away from the
  // attacker): the blow's shove, eased in, plus the rake's push (see SHOVE)
  const driven=flinch?SHOVE*ease(clamp((t-contactAt)/SHOVE_MS,0,1))+PUSH_BACK*push:0;
  // Super Miracle: a cosmic void replaces the fire backdrop, a golden star
  // falls through the strike onto the victim, and the blow is a cyan X-slash.
  const superM=Boolean(event.superMiracle)&&!timing.miracle;
  const star=superM&&t>=fireAt-200&&t<contactAt+60?clamp((t-(fireAt-200))/Math.max(1,contactAt-(fireAt-200)),0,1):0;
  const xslash=superM?contactK:0;
  // (a POV beat cuts in before the blow: the dolly completes at its cut)
  const lungeEnd=timing.pov?A+timing.povAt:contactAt;
  // (a swimmer's rush: the dolly into its mouth IS the coil - it comes at the
  // lens, accelerating, and the cut is on the mouth; no dolly before the blow)
  const lunge=timing.rush?(t>=E&&t<A?Math.pow(Math.min(1,rushK/RUSH_CAM.reach),1.3):0):
    timing.leap?0:t<lungeAt?0:t<contactAt?ease((t-lungeAt)/Math.max(1,lungeEnd-lungeAt)):
    t<timing.launchAt?1:0;
  // Hit-stop shake while the rigs are frozen, a smaller bump on landing.
  const hitAge=t-contactAt,landAge=t-timing.landAt;
  const shake=hitAge>=0&&hitAge<320?Math.sin(hitAge*.19)*Math.exp(-hitAge/110):
    landAge>=0&&landAge<160?.45*Math.sin(landAge*.24)*Math.exp(-landAge/60):0;
  const burst=0; // the title ray burst drew spokes across the animal; dropped
  // Red through the flight, then a 400 ms fade back to daylight in the
  // landing shot (one continuous light change, not a hard orange→green cut).
  // (a Super Miracle stays in its cosmic sky from the blow through the flight)
  // (a far crash cuts to daylight at the rocks: the red ends with the flight)
  const skyEnd=timing.crashAt??timing.landAt;
  const redSky=(superM||timing.miracle||timing.gold&&event.superMiracle)&&t>=contactAt&&t<skyEnd?1:
    t<timing.launchAt?0:t<skyEnd?ease(clamp((t-timing.launchAt)/(timing.through?100:250),0,1)):
    crashing||timing.goldEnding==='crush'?0:1-ease(clamp((t-timing.landAt)/(timing.through?THROUGH_MS.redFade:SOLO_MS.redFade),0,1));
  const away=event.attacker===0?1:-1;
  // The victim, as in the reference: blown AWAY from the lens, entering the
  // top of the frame already upside-down and dropping into the distance.
  let launch=null,crash=null;
  if(crashing&&t>=timing.crashAt&&t<timing.returnAt){
    // the far crash: the victim streaks in, still tumbling, and hits the rocks
    const L=sp.distance,boomAge=t-timing.landAt,boom=timing.crashKind==='boom';
    // (bear rebuild: script films blow up where the victim stood, SCRIPT_AT)
    const BA=timing.script?SCRIPT_AT:BOOM_AT;
    const far=boom?BA.far:CRASH_AT.far,zs=boom?BA.side:CRASH_AT.side;
    const KM=timing.crashMs||(boom?BOOM_MS:CRASH_MS);
    const watchLen=boom?KM.stand:KM.watch,flyLen=KM.fly;
    // (the distant explosion: no outcrop, a bigger fireball that holds through
    // its wide shot, smoke drifting on behind the attacker in the stand shot)
    crash=Object.freeze({age:boomAge,far,side:zs,watch:t>=timing.watchAt?(t-timing.watchAt)/watchLen:0,
      ...(boom?{kind:'boom',rocks:false,chips:Boolean(timing.film==='boulder'),big:BA.big,hold:KM.boom,
        smokeEnd:(KM.boom+KM.stand)/1000+.4,turn:t>=timing.watchAt?BA.turn:0}:{})});
    if(t<timing.landAt){
      const u=clamp((t-timing.crashAt)/flyLen,0,1);
      // (boom: already far off and high, dropping onto the spot)
      launch=boom?Object.freeze({u,landed:false,y:3.4*(1-u*u),drift:away*(L+(far-L)*u),z:zs*(.7+.3*u),
        spin:rigidTurn(u,flyLen,-1),axis:'x',yaw:0}):
        Object.freeze({u,landed:false,y:3.2-2.3*u,drift:away*(L+(CRASH_AT.far-L)*u),z:CRASH_AT.side*u,
        spin:rigidTurn(u,flyLen,-1),axis:'x',yaw:0});
    }
  }else if(t>=timing.launchAt&&t<timing.returnAt){
    const L=sp.distance;
    if(timing.fallAt!=null&&t>=timing.fallAt&&t<timing.landAt){
      // the drop into the landing shot: in from above the top of the frame,
      // on its side, accelerating onto the ground (arcade 193.575-194.075 s)
      const v=clamp((t-timing.fallAt)/Math.max(1,timing.landAt-timing.fallAt),0,1),Hd=SOLO_SCALE[event.defenderId]||1;
      launch=Object.freeze({u:1,landed:false,falling:v,y:2.5*Hd*(1-v*v),drift:(event.attacker===0?1:-1)*L,
        spin:-Math.PI/2,axis:'x',yaw:0});
    }else if(timing.through&&t<timing.landAt){
      // over the lens and away: in at the top of the frame just in front of the
      // camera, falling onto the ground far off, rolling onto its side
      const u=clamp((t-timing.launchAt)/THROUGH_MS.fly,0,1),Hd=SOLO_SCALE[event.defenderId]||1;
      // (one rigid held pose: from nearly belly-up, drifting slowly onto its side)
      // (Batting Bear 193.47-194.1 s: seen from the side, wide - it drops in from the
      // top of the frame and lands far off to the right)
      const bat=timing.film==='batting';
      launch=Object.freeze({u,landed:false,y:(bat?7:THROUGH_MS.high)*Hd*(1-Math.pow(u,1.7)),
        drift:away*((bat?3.4:THROUGH_MS.start)+(THROUGH_MS.far-(bat?3.4:THROUGH_MS.start))*Math.pow(u,.85)),
        spin:rigidTurn(u,THROUGH_MS.fly,-1),axis:'x',yaw:0});
    }else if(t<timing.landAt){
      const flyMs=(timing.crashAt??timing.fallAt??timing.landAt)-timing.launchAt;
      const u=clamp((t-timing.launchAt)/flyMs,0,1);
      // Every launch is a roll about the body's own length that ENDS lying on
      // its side (-90°), so the cut to the landing matches its pose; never an
      // end-over-end flip that balances it on its antlers.
      let y,drift,spin,yaw=0;const axis='x',side=-Math.PI/2;
      if(sp.launch==='skid'){
        // Guts: a fast, low ballistic hop (0.7 m peak, 440 ms, steady
        // horizontal speed), tipping onto its side; it never hangs in the air.
        y=4*.7*u*(1-u);
        drift=.2+(L-.2)*u;
        spin=rigidTurn(u,flyMs,1);
      }else if(sp.launch==='roll'){
        // Technique: mid-height arc from where it stood in the contact
        // two-shot, rolling ONE way onto its flank (never back through
        // upright) while it spins flat about the vertical for the tumble.
        y=1.5*Math.sin(Math.PI*u)*(1-.35*u);
        drift=.15+(L-.15)*Math.pow(u,.8);
        spin=rigidTurn(u,flyMs,1);
      }else{
        // Power: high; starts upside-down, turns 1.5 times and is on its side before it lands.
        // Power (reference 19.9): already high and upside-down on the first
        // frame, turning 1.5 times and on its side before it lands. Entry
        // height is capped so it is IN the frame from frame one (the 3:14 PM
        // recording opened on an empty tilted sky before it dropped in).
        y=Math.min(sp.launchHeight,2.05)*Math.pow(1-u,1.5);
        drift=.3+(L-.3)*Math.pow(u,.8);
        // upside-down → on its side in one direction only (the 1½-turn roll
        // passed back through upright mid-air and read as a reversal)
        // (2026-12-18: a rigid held pose drifting slowly from belly-up toward its side)
        spin=rigidTurn(u,flyMs,-1);
      }
      launch=Object.freeze({u,landed:false,y,drift:away*drift,spin,axis,yaw});
    }else{
      // Body-first landing (it lies on its side: the knockout pose), a heavy
      // slam and second bounce for a blast, then a get-up if it survived.
      const age=landAge;
      const bounce=sp.launch==='blast'?(age<200?.34*Math.sin(Math.PI*age/200):
        age<380?.12*Math.sin(Math.PI*(age-200)/180):0):
        sp.launch==='roll'&&age<220?.14*Math.sin(Math.PI*age/220):
        sp.launch==='skid'&&age<180?.12*Math.sin(Math.PI*age/180):0;
      const downFor=SOLO_MS.downHold+(event.resurrected?SOLO_MS.reviveHold:0),getUp=SOLO_MS.getUp;
      // (the arcade never shows the get-up: a Resurrection cuts away to the attacker)
      const rising=0;void downFor;void getUp;
      // (after the one-shot throw it lies where it came down, after a short skid)
      const far=timing.goldEnding==='crush'?0:timing.through?THROUGH_MS.far+THROUGH_MS.skid*ease(clamp(age/260,0,1)):L;
      launch=Object.freeze({u:1,landed:true,y:bounce,drift:away*far,spin:0,axis:'x',yaw:0,
        down:event.knockout?1:1-rising,rising});
    }
  }
  // The attacker roars at the lens under its title card.
  // (and growls at the loser after the plates meet: arcade 42.4-43.0 s)
  const growl=timing.solo&&!event.tie&&t<timing.titleIn-CLASH_MS.intro?
    ease((t-CLASH_MS.slam-250)/220)*(1-ease((t-(CLASH_MS.slam+1250))/300))*.7:0;
  const standRoar=timing.crashKind==='boom'&&t>=timing.watchAt&&t<timing.returnAt?
    .6*ease((t-timing.watchAt-250)/260)*(1-ease((t-(timing.returnAt-520))/300)):0;
  // (the shark comes at the lens with its jaws agape: the cut is on its mouth)
  const gape=timing.rush&&event.attackerId==='shark'&&t>=E&&t<A?ease((t-E)/260):0;
  const roar=t<timing.titleIn||t>=E?Math.max(growl,standRoar,gape):
    ease((t-timing.titleIn-120)/220)*(1-ease((t-(E-340))/240));
  const stage=fire>0?'fire':redSky>0?'red':null;
  // The blow lands in a two-fighter shot: both animals on screen, rigs
  // frozen for the hit-stop, crisp flash, Dutch tilt and shake.
  // (Batting Bear has no contact two-shot: a white frame, then the red arena)
  const contact=t>=contactAt&&t<timing.launchAt&&timing.film!=='batting'?1:0;
  // the victim alone in the air, small against the sky: the DOM draws radial
  // speed lines and a lens ring round it, the runtime a sun behind it
  const flyEnd=timing.crashAt??timing.fallAt??timing.landAt;
  const flight=timing.miracle||timing.film==='batting'?0:t>=timing.launchAt&&t<flyEnd?Math.min(1,(t-timing.launchAt)/60):
    timing.through&&t>=timing.landAt&&t<timing.landAt+250?1-(t-timing.landAt)/250:0;
  // the premium leap (LEAP_MS): where the attacker is (`y` world units above the
  // ground, `reach` = how far from its mark toward its contact spot)
  let leap=null;
  if(timing.leap&&t>=A&&t<contactAt){
    const L=t-A,lp=timing.leap,Hs=SOLO_SCALE[event.attackerId]||1;
    if(L<lp.upAt)leap={phase:'coil',k:L/lp.upAt,y:0,reach:0};
    else if(L<lp.povAt){const k=(L-lp.upAt)/(lp.povAt-lp.upAt);
      leap={phase:'up',k,y:lp.height*Hs*(1-(1-k)*(1-k)),reach:lp.reach*k};}
    else if(L<lp.diveAt)leap={phase:'pov',k:(L-lp.povAt)/Math.max(1,lp.diveAt-lp.povAt),y:lp.height*Hs,reach:lp.reach};
    else{const k=clamp((L-lp.diveAt)/Math.max(1,timing.contact-lp.diveAt),0,1);
      leap={phase:'dive',k,y:lp.diveY*Hs*(1-k*k),reach:lp.reach+(1-lp.reach)*k};}
    leap=Object.freeze(leap);
  }
  return Object.freeze({active:true,roar,stage,strike:sp.strike,through:Boolean(timing.through),flight,leap,
    showAttacker:!(t>=timing.launchAt&&t<(crashing?timing.watchAt:timing.returnAt)),
    // (the attacker's pre-title shot is the attacker alone: arcade 43.43 s)
    showDefender:!(t>=(timing.miracleAt||timing.titleIn)-CLASH_MS.intro&&t<(timing.miracleAt||timing.titleIn))&&!(t>=timing.titleIn&&t<(timing.rush?A:contactAt)&&leap?.phase!=='dive')&&!(crashing&&t>=timing.landAt&&t<timing.returnAt),contact,flinch,push,driven,ring:contactK,crash,
    fireKind:superM?'cosmic':'fire',star,xslash,slam:superM||timing.miracle?1:0,
    // the sky the launch flies under: the phenomenon's own, the cosmic
    // Super Miracle void, or the ordinary red wash
    skyKind:timing.miracle?timing.miracleType:(superM||timing.gold&&event.superMiracle)?'cosmic':'red',
    // the phenomenon's blast around the victim (Miracle films)
    blast:timing.miracle&&t>=timing.launchAt&&t<timing.launchAt+MIRACLE_BLAST_MS?(t-timing.launchAt)/MIRACLE_BLAST_MS:0,
    flash,aura,fire,glint:timing.rush?0:glint,burst,streak,slash,impact,redSky,lunge,shake,launch,tilt:lunge>0&&!timing.rush?sp.tilt:0,rushK,
    pops:t>=timing.landAt&&t<timing.landAt+SOLO_MS.pop?1:0});
}
// The quake and pose endings (see QUAKE_MS / POSE_MS).
function endingView(event,t,timing,sp,none){
  const away=event.attacker===0?1:-1,Hd=SOLO_SCALE[event.defenderId]||1,side=-Math.PI/2;
  const L=t-timing.launchAt,age=t-timing.landAt;
  if(timing.ending==='quake'){
    // driven straight down where it stood: the ground erupts around it (the
    // crash's fireball, flying clods and smoke column, without the outcrop),
    // watched over the attacker's shoulder; a survivor climbs out
    const spot=.6*Hd,watch=t>=timing.watchAt?(t-timing.watchAt)/QUAKE_MS.watch:0;
    const crash=Object.freeze({age,far:spot,side:0,rocks:false,watch});
    let launch,dread=null;
    if(t<timing.dreadAt){const u=clamp(L/QUAKE_MS.drop,0,1);
      launch=Object.freeze({u,landed:false,y:.9*Hd*(1-u*u),drift:away*spot,spin:side,axis:'x',yaw:0});}
    else if(t<timing.landAt){
      // on its feet where it was driven down, braced and looking about; the
      // ground cracks open under it in the second half
      const k=(t-timing.dreadAt)/QUAKE_MS.dread;
      dread=Object.freeze({k,crack:ease(clamp((k-.45)/.5,0,1)),rumble:ease(clamp((k-.55)/.45,0,1))});
      launch=Object.freeze({u:1,landed:true,y:0,drift:away*spot,spin:0,axis:'x',yaw:0,down:0,rising:0});}
    else if(age<QUAKE_MS.throw){
      // the ground erupts under it and throws it up, rolling onto its side
      const u=age/QUAKE_MS.throw;
      launch=Object.freeze({u,landed:false,y:2.3*Hd*Math.sin(Math.PI*u),drift:away*(spot+.5*Hd*u),spin:rigidTurn(u,QUAKE_MS.throw,1),axis:'x',yaw:0});}
    else{
      // it lies in the crater through the watch, like every landing (the
      // arcade never shows a survivor getting up)
      launch=Object.freeze({u:1,landed:true,y:0,drift:away*(spot+.5*Hd),spin:0,axis:'x',yaw:0,down:1,rising:0});}
    const a=age;
    return Object.freeze({...none,active:true,strike:sp.strike,ending:'quake',crash,launch,dread,
      showAttacker:t>=timing.watchAt,showDefender:true,
      flash:a>=0&&a<120?.9*(1-a/120):L<40?.5:0,
      shake:a>=0&&a<520?1.6*Math.sin(a*.17)*Math.exp(-a/190):dread?.25*dread.rumble*Math.sin(t*.9):0,impact:0,ring:0,
      aura:1,skyKind:'red',redSky:0,pops:age>=0&&age<SOLO_MS.pop?1:0});
  }
  // pose: the attacker drops onto its mark close to the lens and roars; the
  // damage pops over it (the victim is off in the distance)
  const hold=timing.returnAt-timing.launchAt;
  const land=clamp(L/POSE_MS.land,0,1),roar=L<POSE_MS.land+60?0:
    ease((L-POSE_MS.land-60)/220)*(1-ease((L-(hold-420))/300));
  return Object.freeze({...none,active:true,strike:sp.strike,ending:'pose',
    pose:Object.freeze({k:L/hold,aY:1.4*Math.pow(1-land,2),landed:land>=1}),roar,
    showAttacker:true,showDefender:false,
    flash:L<40?.6*(1-L/40):0,shake:L>=POSE_MS.land&&L<POSE_MS.land+300?.8*Math.sin((L-POSE_MS.land)*.2)*Math.exp(-(L-POSE_MS.land)/120):0,
    aura:1,skyKind:'red',redSky:0,pops:age>=0&&age<SOLO_MS.pop?1:0});
}
// ── bear rebuild ── SCRIPT films (the leap, the boulder drop): the per-frame
// staging of each beat. World units: x along the fighters (the attacker at
// sideX, `away` toward the victim), y up, z toward the lens. `combo` carries the
// attacker's place for the runtime (aX metres from its own mark toward the
// victim, aY up, aZ, aYaw toward the lens); `script.rock` the boulder (centre
// x,y,z, radius r, spin); `script.lines` = whose body the DOM's radial speed
// lines converge on.
const SCRIPT_AT=Object.freeze({far:.3,side:0,big:1.7,turn:2.75});
const ROCK_R=1.1;
function scriptView(event,t,timing,sp,ph,none){
  const away=event.attacker===0?1:-1,Hd=SOLO_SCALE[event.defenderId]||1;
  const ax=sideX(event.attacker),dx=sideX(event.defender),gap=Math.abs(dx-ax);
  const L=ph.local,k=ph.k,cut=L<40?1-L/40:0,name=ph.name,film=timing.film;
  const hitAge=ph.hit!=null?L-ph.hit:-1,after=ph.hit!=null?clamp((L-ph.hit)/Math.max(1,ph.ms-ph.hit),0,1):0;
  let showAttacker=true,showDefender=false,aX=0,aY=0,aZ=0,aYaw=0,launch=null,flash=cut*.5,shake=0,impact=0,pov=0,flight=0,
    lines=null,rock=null,crash=null,engulf=null,roar=0;
  const onMark=Object.freeze({u:1,landed:true,y:0,drift:0,spin:0,axis:'x',yaw:0,down:0,rising:0});
  const air=(y,drift,spin,tag,u=k)=>Object.freeze({u,landed:false,combo:tag,y:y*Hd,drift:away*drift,spin:-Math.PI/2*spin,axis:'x',yaw:0});
  const blow=(size)=>{if(hitAge<0)return;flash=Math.max(flash,hitAge<50+30*size?1-hitAge/(50+30*size):0);
    shake=hitAge<300+80*size?size*Math.sin(hitAge*.19)*Math.exp(-hitAge/(120+30*size)):0;impact=hitAge<240?1-hitAge/240:0;};
  if(film==='leap'){
    if(name==='coil'){roar=.25*ease((k-.5)/.4);}
    else if(name==='spring'){const u=clamp((L-40)/(ph.ms-40),0,1);aY=20*Math.pow(u,1.6);shake=hitAge>=0&&hitAge<200?.5*Math.sin(hitAge*.2)*Math.exp(-hitAge/80):0;}
    else if(name==='up'){aY=12+46*(1-Math.pow(1-k,2));aX=.12*gap*k;lines='attacker';}
    else if(name==='drop'){aY=1.9+42*Math.pow(1-k,1.25);aX=(.5+.36*k)*gap;lines='attacker';pov=Math.min(1,L/60)*clamp((k-.3)/.2,0,1);roar=ease((k-.4)/.3);}
    else if(name==='pov'){showAttacker=false;showDefender=true;launch=onMark;pov=Math.min(1,L/50,(ph.ms-L)/40);}
    else{showAttacker=false;showDefender=true;launch=onMark;pov=1;flash=Math.max(flash,ease((k-.45)/.55));}
  }else{
    const R=ROCK_R,holdY=3.1+R;
    if(name==='close'){roar=.5*ease((k-.15)/.3)*(1-ease((k-.85)/.15));}
    else if(name==='lift'){
      // it strains the boulder up off the ground over its head, then holds it
      const up=ease(clamp(k/.3,0,1));
      rock={x:ax+away*.25,y:R*.8+(holdY-R*.8)*up+.04*Math.sin(L*.02),z:0,r:R,spin:.12*up,on:1};roar=.4*up;
    }else if(name==='throw'){
      // hurled up and forward out of the top of the frame
      const u=clamp(L/Math.max(1,ph.hit||ph.ms),0,1),v=clamp((L-(ph.hit||0)*.35)/(ph.ms*.55),0,1),e=v*v;
      rock={x:ax+away*(.25-.5*Math.sin(Math.PI*Math.min(1,u*1.4))*(1-v)+7*e),y:holdY+.35*Math.sin(Math.PI*Math.min(1,u*1.4))*(1-v)+11*e,z:-1.5*e,r:R,spin:.12+3*e,on:v<1?1:0};
      roar=.6;
    }else if(name==='stand'){roar=.7*ease((k-.1)/.2)*(1-ease((k-.85)/.15));}
    else if(name==='lens'){
      // from under it: the boulder comes down at the lens until it fills it
      showAttacker=false;rock={x:dx,y:18-13.5*Math.pow(k,1.3),z:0,r:R,spin:2+1.2*k,on:1};lines='rock';pov=Math.min(1,L/40);
    }else if(name==='land'){
      // wide: it comes down on the victim; dust, the small numbers
      showAttacker=false;showDefender=hitAge<0;launch=onMark;
      const u=ph.hit?clamp(L/ph.hit,0,1):1,b=hitAge>=0&&hitAge<260?.28*Math.sin(Math.PI*hitAge/260):0;
      rock={x:dx,y:R*.72+(9-R*.72)*(1-u*u)+b,z:0,r:R,spin:3.2,on:1};
      engulf=hitAge>=0&&hitAge<ENGULF_MS?hitAge:null;blow(1.4);
    }else if(name==='sky'){
      // thrown up by it: small against the sun, one rigid pose
      showAttacker=false;showDefender=true;flight=Math.min(1,L/60,(ph.ms-L)/60);
      launch=air(7.5+2.6*(1-Math.pow(1-k,2)),.2+.5*k,.5+.5*k,'sky');
    }else{
      // close on the boulder: the victim drops back onto it; it cracks and blows
      showAttacker=false;showDefender=hitAge<0;
      const u=ph.hit?clamp(L/ph.hit,0,1):1;
      launch=air(5.2-3.6*u*u,.2,1.6,'fall',u);
      rock={x:dx,y:R*.72,z:0,r:R,spin:3.2,on:hitAge<60?1:0,crack:hitAge>=0?1:0};
      if(hitAge>=0)crash=Object.freeze({age:hitAge,far:0,side:.4,rocks:false,chips:true});
      blow(1.8);flash=Math.max(flash,hitAge>=0?ease((after-.55)/.45):0);
    }
  }
  return Object.freeze({...none,active:true,stage:null,strike:sp.strike,engulf,
    combo:Object.freeze({kind:'script',film,phase:name,k,local:L,lift:0,strike:0,aY,aAt:'mark',aX,aZ,aYaw,burst:0,hitAt:ph.hit??null}),
    script:Object.freeze({film,phase:name,k,local:L,rock:rock?Object.freeze(rock):null,lines}),
    showAttacker,showDefender,flash,fire:0,fireKind:'fire',glint:0,streak:0,shake,impact,ring:0,flinch:0,launch,flight,pov,crash,roar,
    aura:1,skyKind:'red',redSky:0,slash:0,contact:0,tilt:0,pops:0});
}
// the script films' cameras (camera() 'combo'+Beat while timing.script). Sizes
// are set against the arcade frames (28° lens: the frame is ~0.5 m tall per
// metre of distance).
function scriptCamera(event,beat,view,T){
  const away=event.attacker===0?1:-1,H=SOLO_SCALE[event.attackerId]||1,Hd=SOLO_SCALE[event.defenderId]||1;
  const ax=sideX(event.attacker),dx=sideX(event.defender),c=view.combo||{},k=c.k||0,p=ease(k),n=c.phase;
  const bx=ax+away*(c.aX||0),by=(c.aY||0)*H,rock=view.script?.rock;
  let x,y,z,targetX,targetY,targetZ=0,zoom=1,angle=0;
  if(T.film==='leap'){
    if(n==='coil'||n==='spring'){
      // head-on, low and close: on all fours it fills three quarters of the frame
      x=ax+away*(4.75-.3*p)*H;y=.5*H;z=1.9*H;targetX=ax+away*.5*H;targetY=.95*H;
      if(n==='spring'){x=ax+away*4.45*H;targetY=(.95+.5*ease(k*2))*H;}
    }else if(n==='up'){
      // from the ground under it: a third of the frame, shrinking into the sky
      x=ax+away*2.2;y=.3;z=2.6;targetX=bx;targetY=by+1.0*H;
    }else if(n==='drop'){
      // from the ground by the victim, looking up: it comes down AT the lens
      x=dx-away*.9;y=.55;z=1.1;targetX=bx;targetY=by+(1.1-.5*p)*H;angle=away*.18;
    }else if(n==='pov'){
      ({x,y,z,targetX,targetY}=povCamera(dx,away,Hd,k));
    }else{
      // the victim close, from above and in front, the lines closing on it
      const head={moose:1.45,shark:.85}[event.defenderId]??.95;
      x=dx-away*(2.6-.5*p)*Hd;y=(3.3-.6*p)*Hd;z=1.3*Hd;targetX=dx;targetY=.7*head*Hd;
    }
  }else{
    const R=ROCK_R;
    if(n==='close'){
      // extreme close-up: head and shoulder fill the frame, low, 3/4 front
      x=ax+away*(3.0-.2*p)*H;y=.8*H;z=1.45*H;targetX=ax+away*.9*H;targetY=1.12*H;
    }else if(n==='lift'){
      // from low in front, looking up at the boulder over its head
      x=ax+away*(7.0-.5*p)*H;y=.35*H;z=2.9*H;targetX=ax+away*.2;targetY=(1.6+1.9*ease(clamp(k/.3,0,1)))*H;
    }else if(n==='throw'){
      // wide, from the side
      x=ax+away*1.6;y=1.1;z=10.5*H;targetX=ax+away*1.2;targetY=2.6*H;
    }else if(n==='stand'){
      // upright, 3/4, nearly the whole animal
      {const tall=T.premium?1.28:1;x=ax+away*(7.2-.3*p)*H*tall;y=1.2*H;z=5.4*H*tall;targetX=ax+away*.1;targetY=1.75*H*tall;} // (2026-12-25: the standing head was out of frame)
    }else if(n==='lens'){
      x=dx-away*.2;y=.9;z=.5;targetX=rock?rock.x-away*.1:dx;targetY=rock?rock.y:10;
    }else if(n==='land'){
      // wide on the victim: the boulder a quarter of the frame
      x=dx-away*3.2;y=1.5;z=16;targetX=dx;targetY=1.5;
    }else if(n==='sky'){
      const l=view.launch,vx=dx+(l?.drift||0),vy=l?.y||1;
      x=vx-away*FLIGHT_CAM.back*Hd;y=FLIGHT_CAM.low*Hd;z=FLIGHT_CAM.dist*Hd;targetX=vx;targetY=vy+FLIGHT_CAM.centre*Hd;
    }else{
      // close on the boulder
      x=dx-away*3.4;y=1.5;z=4.7;targetX=dx;targetY=R*.95;
    }
  }
  const sh=reducedShake(view.shake);
  return Object.freeze({x:x+.11*sh,y:y+.06*sh,z,targetX,targetY,targetZ,zoom,shake:sh,slam:0,angle,
    beat:beat.beat,shot:beat.shot,cut:true,lunge:0,snap:true});
}
// ── end bear rebuild ──
// Per-frame staging of a combo's beats (see COMBO_KINDS). The victim's
// body rides the same `launch` record the flight uses (roll about its own
// length, Euler 'YXZ' in the runtime), so one renderer draws both. The
// attacker's height `aY` (× its size) and where it stands (`aAt`: 'contact'
// = where the first blow landed, 'mark' = its own mark, 'under' = under the
// victim) go to the runtime in `combo`.
function comboView(event,t,timing,sp,ph,none){
  if(ph.kind==='script')return scriptView(event,t,timing,sp,ph,none); // (bear rebuild)
  const away=event.attacker===0?1:-1,Hd=SOLO_SCALE[event.defenderId]||1;
  const L=ph.local,k=ph.k,cut=L<40&&!(timing.victim&&ph.kind==='launcher'&&ph.name==='up')?1-L/40:0;
  const spike=(at,rise,fall)=>L<at?clamp(1-(at-L)/rise,0,1):clamp(1-(L-at)/fall,0,1);
  // (starts where the contact beat left it, soloView `driven` at push 1: the
  // shove, plus PUSH_BACK after a victim shot; the runtime renders that push now)
  const base=(SHOVE+(timing.victim?PUSH_BACK:0))*Hd,side=-Math.PI/2;
  const blowFx=(at,size)=>{const a=L-at;return {
    flash:Math.max(cut*.6,spike(at+8,8,40+30*size)),
    shake:a>=0&&a<260+80*size?size*Math.sin(a*.19)*Math.exp(-a/(110+30*size)):0,
    impact:a>=0&&a<220+40*size?1-a/(220+40*size):0}};
  // spin in quarter turns (×side); the victim is ONE rigid pose turning
  // slowly about its length, never faster than LAUNCH_TURN.rate and never
  // with a yaw spin on top (2026-12-18 reference pass): the yaw argument is
  // kept for the call sites' shape but the body no longer turns flat
  const L8=(y,drift,spin,yaw,tag,u=k)=>{void yaw;return Object.freeze({u,landed:false,combo:tag,y:y*Hd,drift:away*drift,spin:side*spin,axis:'x',yaw:0});};
  let launch=null,showAttacker=true,showDefender=true,fire=0,glint=0,streak=0,flash=cut*.6,shake=0,impact=0,ring=0,flinch=0,lift=0,strikeK=0,aY=0,aAt='contact',burst=0,fireKind='fire';
  const hitFx=size=>{const f=blowFx(ph.hit,size);flash=f.flash;shake=f.shake;impact=f.impact;ring=f.impact;};
  const after=ph.hit!=null?clamp((L-ph.hit)/Math.max(1,ph.ms-ph.hit),0,1):0;
  const name=ph.kind+':'+ph.name;
  if(name==='launcher:up'){
    // a wider two-shot: the attacker's second swipe lands at `hit` and
    // throws the victim up out of the top of the frame
    if(L<ph.hit)flinch=1;
    launch=L8(2.6*Math.pow(after,.8),base+.35*after,.5*after,0,'up',after);
    hitFx(1);
  }else if(name==='launcher:sky'||name==='passes:toss'){
    // the victim alone, tumbling up into the sky, the camera low under it
    const e=1-Math.pow(1-k,2),toss=ph.kind==='passes';
    // (small against the sky, the flight's own speed lines: soloView `flight`)
    showAttacker=false;streak=0;
    launch=toss?L8(2.4+3.2*e,base+.4+.3*k,.6+.7*k,0,'sky'):L8(2.6+4.4*e,base+.35+.5*k,.5+1.1*k,0,'sky');
  }else if(name==='launcher:gather'){
    // the attacker alone in the fire void, rearing up as it gathers itself;
    // the glint flares on its paw at the top
    showDefender=false;fire=ease(L/220);glint=spike(ph.ms-120,260,80);lift=ease(k);aAt='mark';
  }else if(name==='launcher:fall'){
    // (bear rebuild, Nadare Breaker 92.63-94.0 s) the falling victim's own view:
    // straight down at the attacker, tiny on the ground, waiting for it
    showDefender=false;lift=1;
  }else if(name==='launcher:smash'){
    // back in the arena: the victim drops in from the top of the frame onto
    // the attacker's second blow, which sends it off to the rocks (heights
    // are the pivot's: the roll about the body centre lifts it ~0.9 m more)
    const S=ph.hit;strikeK=clamp(L/S,0,1);
    if(L<S){const u=L/S;launch=L8(6.0-5.6*u*u,base+.2,1.6+.3*u,0,'fall',u);}
    // a quake ending: the blow knocks it only a little way off the ground; the
    // ending's own cut drives it down
    else if(timing.ending==='quake')launch=L8(.4+.5*ease(after),base+.2+.3*after,1.9+.1*after,0,'down',after);
    else launch=L8(.4+1.6*after,base+.2+5.5*ease(after),1.9+.3*after,0,'away',after);
    hitFx(1.3);
  }else if(name==='rush:stagger'){
    // the victim alone, reeling back from the first blow
    showAttacker=false;flinch=.7*(1-ease(k));
    launch=L8(0,base+.18*ease(k),0,0,'stagger');
  }else if(name==='rush:hit2'){
    // the reverse angle: the attacker comes in again; the victim is driven back
    if(L<ph.hit)flinch=.4;
    launch=L8(0,base+.18+.32*ease(after),0,.15*ease(after),'reel',after);
    hitFx(1);
  }else if(name==='rush:look'){
    // from low behind the victim, looking up past it at what is coming
    showAttacker=false;launch=L8(0,base+.5,0,.15,'brace');flinch=.25;
  }else if(name==='rush:pov'){
    // the POV (POV_MS): from high above, the victim small on the ground,
    // cowering and looking up at what is coming down on it
    showAttacker=false;launch=L8(0,base+.5,0,0,'below');streak=0;
  }else if(name==='rush:final'){
    // the last blow bursts white around the victim and throws it up and away
    if(L<ph.hit)flinch=.5;
    launch=L8(1.9*Math.pow(after,.7),base+.5+2.6*ease(after),.6*after,0,'away',after);
    hitFx(1.5);burst=after>0?Math.min(1,after*4):0;
  }else if(name==='rush:burst'){
    // wide: a white cloud blooms where it was hit, the victim flung out of it
    burst=1-ease(k)*.85;flash=Math.max(flash,.55*(1-k));streak=0;
    launch=L8(1.9+1.6*k,base+3.1+4*ease(k),.6+.8*k,0,'away');
  }else if(name==='passes:rise'){
    // the attacker launches itself up out of the arena into the sky
    showDefender=false;aAt='mark';aY=7*Math.pow(ease(clamp((k-.15)/.85,0,1)),1.5);streak=k>.6?(k-.6)/.4:0;
  }else if(name==='passes:dive'){
    // seen from high above: the victim small on the ground, rushing closer
    showAttacker=false;streak=1;launch=L8(0,base,0,0,'below');
  }else if(name==='passes:brace'){
    showAttacker=false;flinch=.2;launch=L8(0,base,0,0,'brace');
  }else if(name==='passes:slam1'){
    // it comes down out of the sky onto the victim, which is thrown up
    aY=L<ph.hit?6*Math.pow(1-L/ph.hit,1.6):0;
    if(L<ph.hit)flinch=.3;
    launch=L8(2.6*Math.pow(after,.8),base+.3*after,.6*after,0,'up',after);
    hitFx(1.3);
  }else if(name==='passes:slam2'){
    // the victim drops back onto the attacker's blow
    const S=ph.hit;
    if(L<S){const u=L/S;launch=L8(5.0-4.6*u*u,base+.5,1.3+.4*u,0,'fall',u);}
    else launch=L8(.4+.6*after,base+.5+.4*after,1.7+.3*after,0,'away',after);
    hitFx(1.4);
  }else if(name==='passes:carry'){
    // wide and low: the attacker rises again with the victim pinned above it
    const e=Math.pow(ease(k),1.3);aAt='under';aY=6.5*e;streak=k>.5?(k-.5)/.5:0;
    // carried up belly-up, limbs hanging (the arcade bear at 279.75 s): upside
    // down, so the splayed limbs read as flung (upright they read as standing)
    launch=L8(1.6+6.5*e,base+.5,2.0+.1*k,0,'carry');
  }
  // the heaviest blows bury the victim in a dust explosion that hides it while
  // the numbers burst on the cloud (arcade 335.27-335.73 s, the storm 132.4-133.5 s)
  const engulf=ENGULF_BLOWS.includes(name)&&ph.hit!=null&&L>=ph.hit&&L-ph.hit<ENGULF_MS?L-ph.hit:null;
  return Object.freeze({...none,active:true,stage:fire>0?'fire':null,strike:sp.strike,engulf,
    combo:Object.freeze({kind:ph.kind,phase:ph.name,k,local:L,lift,strike:strikeK,aY,aAt,burst,
      hitAt:ph.hit}),
    showAttacker,showDefender,flash,fire,fireKind,glint,streak,shake,impact,ring,flinch,launch,
    flight:name==='launcher:sky'||name==='passes:toss'?Math.min(1,L/60,(ph.ms-L)/60):0,
    // the POV's radial speed lines converge on the victim (DOM .ark-flight)
    pov:name==='rush:pov'||name==='passes:dive'?Math.min(1,L/50,(ph.ms-L)/50):0,
    aura:1,skyKind:'red',redSky:0,slash:0,contact:0,tilt:0,pops:0});
}
// The arcade's damage tally (2026-11-30, from the user's Shark reference
// 46.4–47.6 s and the white "… Damage!" HUD in the bear videos): a strike is
// a burst of small equal hit numbers popping fast on the victim, then their
// sum as one big number with the bonus that lifted the total (the red total
// under the health bar) named underneath. Display only: the chips divide the
// damage before its bonus multipliers; the red total is the real damage.
const TALLY_CHIPS=Object.freeze({G:3,T:5,P:6,S:8,combo:7,gold:9,miracle:10});
const TALLY_MS=Object.freeze({chip:420,gap:110,total:950,totalRevive:550});
function tallyBonus(event,miracleFilmOn=Boolean(event?.miracleName&&event?.special&&event?.miracleFresh!==false)){
  const m=event?.mult||{};
  const parts=[];
  if(miracleFilmOn)parts.push(['MIRACLE DAMAGE!',m.gold||1]);
  else if(event?.special)parts.push([event.superMiracle?'SUPER MIRACLE DAMAGE!':'GOLD DAMAGE!',m.gold||1]);
  if((m.tie||1)>1.001)parts.push(['TIEBREAK DAMAGE!',m.tie]);
  if((m.ability||1)>1.001)parts.push([(event.passive?String(event.passive).toUpperCase()+' ':'')+'BONUS!',m.ability]);
  if(event?.doubled)parts.push(['DOUBLE DAMAGE!',1]);
  const factor=parts.reduce((a,[,f])=>a*(Number(f)||1),1);
  // the label: the biggest named bonus (a ✦ always names itself)
  const label=parts.length?parts.slice().sort((a,b)=>(b[1]||1)-(a[1]||1)||0)[0][0]:'';
  const special=parts.find(p=>/MIRACLE|GOLD/.test(p[0]));
  return {factor,label:special?special[0]:label};
}
function tally(event,timing){
  const scale=DISPLAY_SCALE,total=Math.max(0,Math.round(event?.damage||event?.previewDamage||0))*scale;
  const kind=timing?.miracle?'miracle':timing?.gold?'gold':event?.special?'S':timing?.combo?'combo':event?.move||'P';
  const count=TALLY_CHIPS[kind]||TALLY_CHIPS[event?.technique]||5;
  const {factor,label}=tallyBonus(event,Boolean(timing?.miracle));
  // equal chips (to the nearest 10 on screen), never more than the total
  const chip=Math.max(10,Math.floor(total/Math.max(1,factor)/count/10)*10);
  const n=Math.max(1,Math.min(count,Math.floor(total/chip)||1));
  // with no bonus multiplier the big number is simply the damage
  const sum=factor>1.001?chip*n:total;
  // when the blows land, only while the victim is on screen: the contact
  // and its flight; a Gold art's hit beat and its cross + launch; a
  // Miracle's blast
  const contactAt=(timing?.actionLead||0)+(timing?.contact||0)+20,land=(timing?.landAt||0)-160;
  let windows;
  if(timing?.gold){
    let a=timing.titleIn;const at={};for(const [nm,d] of timing.goldBeats||GOLD_FILM){at[nm]=[a,a+d];a+=d;}
    windows=at.pound?[[at.hit[0]+40,at.hit[1]-80],[at.pound[0]+STOMP.first,at.pound[1]-200]]:
      [[at.hit[0]+40,at.hit[1]-80],[at.cross[0]+200,land]];
  }else if(timing?.miracle)windows=[[timing.launchAt+80,timing.launchAt+MIRACLE_BLAST_MS-100]];
  else if(timing?.mfilm)windows=timing.tallyWindows.map(w=>[...w]); // ── moose rebuild ──
  else if(timing?.barrage)windows=[[contactAt,timing.barrageAt-40],[timing.launchAt+20,land]];
  else if(timing?.combo){
    // the first blow, then each of the combo's blows, and its flights up
    // into the sky (the victim is on screen, the numbers keep coming)
    // (bear rebuild: a script film has no opening blow; its beats say which hits are blows on the victim)
    windows=timing.script?[]:[[contactAt,timing.comboAt-40]];let a=timing.comboAt;
    for(const b of timing.comboBeats||COMBO_KINDS[timing.comboKind||'launcher']){
      if(b.hit!=null&&b.chips!==false)windows.push([a+b.hit,a+b.ms-60]);
      else if(b.hit==null&&(b.name==='sky'||b.name==='toss'))windows.push([a,a+b.ms-300]);
      a+=b.ms;}
  }
  // (Batting Bear: no small numbers in the air - only the total where it lands)
  else if(timing?.film==='batting')windows=[];
  else windows=[[contactAt,Math.max(contactAt+TALLY_MS.gap,land)]];
  // each window gets its share of the chips as a rapid burst (≤ 95 ms apart)
  const span=windows.reduce((t,[a,b])=>t+Math.max(0,b-a),0)||1;
  const times=[];let left=n;
  windows.forEach(([a,b],w)=>{
    const d=Math.max(0,b-a),rest=windows.length-1-w,k=rest===0?left:Math.max(1,Math.min(left-rest,Math.round(n*d/span)));
    const g=k>1?Math.min(95,d/(k-1)):0;
    for(let i=0;i<k;i++)times.push(Math.round(a+i*g));
    left-=k;
  });
  // scattered round the victim (fixed pattern, no randomness on screen)
  const SPOT=[[0,0],[-.07,.05],[.06,-.05],[-.04,-.07],[.08,.04],[-.09,-.02],[.03,.08],[.09,-.08],[-.05,.09],[.0,-.1]];
  const chips=times.map((at,i)=>Object.freeze({value:chip,at,dx:SPOT[i%SPOT.length][0],dy:SPOT[i%SPOT.length][1]}));
  return Object.freeze({chips:Object.freeze(chips),sum,total,label:label||'',labelled:Boolean(label),gap:n>1?(times[1]-times[0]):0,
    totalAt:(timing?.landAt||0)+60,totalLife:event?.resurrected?TALLY_MS.totalRevive:TALLY_MS.total});
}
// Per-frame staging of a Gold Change film's beats (titleIn→launchAt).
const spanK=(k,a,b)=>clamp((k-a)/(b-a),0,1);
function goldView(event,t,timing){
  const span=spanK;
  const ph=goldPhase(t-timing.titleIn,timing.goldBeats),k=ph.k,L=ph.local,n=ph.name;
  const cut=L<60?1-L/60:0;
  const onA=n==='splash'||n==='gold'||n==='power'||n==='roar'||n==='pound';
  // the pound: ms since the last stomp landed (null before the first)
  let stomp=null,stompN=0;
  if(n==='pound'&&L>=STOMP.first){stompN=Math.min(STOMP.count,1+Math.floor((L-STOMP.first)/STOMP.every));
    stomp=L-STOMP.first-(stompN-1)*STOMP.every;}
  const flash=n==='splash'?Math.max(L<50?1:0,ease((k-.85)/.15)):
    n==='gold'?Math.max(.8*cut,ease((k-.9)/.1)):
    n==='hit'?Math.max(cut,L>40&&L<120?.85:0):
    n==='cross'?(k>.42&&k<.52?1:.8*cut):n==='pound'?(L<STOMP.first?.7*cut:0):n==='burst'?(L<90?.9:0):.7*cut;
  return Object.freeze({active:true,phenomenon:false,
    gold:Object.freeze({wave:timing.goldWave,phase:n,k,local:L,t:t-timing.titleIn,stomp,stompN,
      ending:timing.goldEnding}),
    // each stomp throws a dust burst round the boulder; the burst blows it apart
    engulf:stomp!=null&&stomp<ENGULF_MS?stomp:null,
    crash:n==='burst'?Object.freeze({age:L,far:0,side:0,rocks:false}):null,
    dread:n==='burst'?Object.freeze({k:1,crack:ease(clamp(L/220,0,1)),rumble:0}):null,
    showAttacker:onA,showDefender:n==='cower'||n==='hit'||n==='cross'||n==='pound'||n==='burst',
    roar:n==='splash'?ease(L/250):n==='gold'?.35:n==='power'?ease(span(k,.45,.7)):n==='roar'?ease(L/200):0,
    aura:onA?1:0,
    // energy gathering at the front of the body (paws, antlers, jaws)
    orbs:n==='power'?ease(span(k,.1,.8)):0,
    flinch:n==='hit'?ease(L/120)*(1-ease(span(k,.6,1))):n==='cross'?ease(span(k,.45,.6)):0,
    // pinned under the boulder: lying where it stood
    launch:n==='pound'||n==='burst'?Object.freeze({u:1,landed:true,y:0,drift:0,spin:0,axis:'x',yaw:0,down:1,rising:0}):null,
    lookUp:0,stage:null,redSky:0,skyKind:'red',flash,fire:0,glint:0,burst:0,streak:0,slash:0,
    impact:n==='hit'?Math.max(0,1-L/700):0,lunge:0,
    shake:(n==='hit'&&L<300)||(n==='cross'&&k>.45&&k<.75)?.6*Math.sin(L*.25):stomp!=null&&stomp<180?.7*Math.sin(stomp*.3)*(1-stomp/180):n==='burst'&&L<400?1.1*Math.sin(L*.2)*(1-L/400):0,
    pops:0,strike:'gold',contact:0,ring:n==='hit'?Math.min(1,L/420):0,star:0,xslash:0,slam:0,tilt:0,blast:0});
}
// Per-frame staging of a Miracle film's phenomenon beats (titleIn→launchAt).
function phenomenonView(event,t,timing){
  const ph=miraclePhase(t-timing.titleIn),k=ph.k,L=ph.local,n=ph.name;
  const type=timing.miracleType;
  // a crisp white frame on each hard cut, a full white-out to close the flash
  const cut=L<60?1-L/60:0;
  const flash=n==='flash'?Math.max(cut,k>.72?ease((k-.72)/.2):0):
    n==='sky'&&L<240?1-L/240:n==='burst'?(L<50?1:0):
    n==='strike'?Math.max(.8*cut,ease((k-.86)/.14)):(n==='pillar'||n==='victim')?.8*cut:0;
  // the sky turns as the pillar goes up (the phenomenon's own sky), and
  // stays turned over the victim
  const sky=n==='pillar'?ease(L/500):n==='flash'||n==='victim'?1:0;
  return Object.freeze({active:true,phenomenon:n==='sky'||n==='strike',
    mir:Object.freeze({type,phase:n,k,local:L,t:t-timing.titleIn}),
    showAttacker:n==='burst'||n==='title'||n==='pillar'||n==='flash',
    showDefender:n==='victim',
    roar:n==='burst'?ease(L/220):n==='title'?1-ease(L/300):0,
    aura:n==='burst'||n==='title'||n==='pillar'||n==='flash'?1:0,
    pillar:n==='pillar'?ease(L/260):n==='flash'?1-ease(k/.75):0,
    // the victim looks up at the sky the phenomenon has taken
    lookUp:n==='victim'?ease(L/420):0,
    stage:sky>0?'red':null,redSky:sky,skyKind:type,
    flash,fire:0,glint:0,burst:0,streak:0,slash:0,impact:0,lunge:0,
    shake:n==='strike'&&k>.6?.5*Math.sin(L*.2)*(1-k):0,launch:null,pops:0,strike:'miracle',
    contact:0,flinch:0,ring:0,star:0,xslash:0,slam:0,tilt:0,blast:0});
}
// World slots: player one is LEFT (-X), player two is RIGHT (+X).
// Framing must never infer a side from the name of the animal: Bear may
// occupy either slot and mirror matches have identical move choreography.
function sideX(slot){return slot===0?-2.02:slot===1?2.02:NaN;}
// Every cut is a genuinely different view direction around the winner.
// The 2026-11-16 review exposed why four changes in zoom alone look like one
// long profile shot. All locations remain centered on the correct slot.
// The POV of the victim before the decisive blow: high above it and a little
// toward the attacker (so its upturned face is toward the lens), pushing down.
function povCamera(vx,away,Hd,k){
  const p=ease(clamp(k,0,1));
  // (in front of it and ~50° down: straight down the Moose read as a dark
  // blob with pale legs; from here its face and rack turn up at the lens)
  // (far enough that it is small: at ~8 m the crouched Bear filled the frame)
  return {x:vx-away*(7.4-1.0*p)*Hd,y:(9.8-1.6*p)*Hd,z:(1.4-.3*p)*Hd,targetX:vx-away*.3*Hd,targetY:.45*Hd};
}
// [from,to] film ms of the POV beat (single strike, signature rush, or the
// passes' dive), or null: the FOCUS!! cut-in is timed on it
function povWindow(timing){
  if(!timing?.solo)return null;
  if(timing.pov&&timing.povAt!=null)return [timing.actionLead+timing.povAt,timing.actionLead+(timing.leap?timing.leap.diveAt:timing.contact)];
  if(timing.combo&&timing.comboBeats){let a=timing.comboAt;
    for(const b of timing.comboBeats){if(b.name==='pov'||b.name==='dive')return [a,a+b.ms];a+=b.ms;}}
  return null;
}
function camera(event,elapsed,nativeMs){
  const beat=shot(event,elapsed,nativeMs);
  const attackerX=sideX(event.attacker),defenderX=sideX(event.defender);
  if(!Number.isFinite(attackerX)||!Number.isFinite(defenderX)||
      attackerX===defenderX)throw new RangeError('Cinematic slots must be distinct');
  const facing=event.attacker===0?1:-1;
  let x=0,targetX=0,y=2.8,z=12.2,targetY=1.23,zoom=1,targetZ=0;
  // ── moose rebuild ── a Moose film's shot: its own camera, in the attack frame (X mirrored by the slot)
  if(beat.solo&&beat.timing.mfilm&&(Number(elapsed)||0)>=beat.timing.actionLead){
    const mv=(Number(elapsed)||0)<Math.min(beat.timing.returnAt,beat.timing.victoryStart)?
      MFILMS.view(event.move,(Number(elapsed)||0)-beat.timing.actionLead):null;
    if(mv){const c=mv.cam,k=mv.fx.shake||0;
      return Object.freeze({x:facing*c.x+.09*k*Math.sin((Number(elapsed)||0)/17),y:c.y+.06*k*Math.cos((Number(elapsed)||0)/13),z:c.z,
        targetX:facing*c.tx,targetY:c.ty,targetZ:c.tz||0,zoom:c.zoom||1,shake:0,slam:0,angle:(c.roll||0)*facing,
        beat:beat.beat,shot:beat.shot,cut:true,lunge:0,snap:true,mfilm:true});}
  }
  // ── end moose rebuild ──
  if(beat.solo){
    const view=soloView(event,elapsed,nativeMs),T=beat.timing;
    const H=SOLO_SCALE[event.attackerId]||1,Hd=SOLO_SCALE[event.defenderId]||1;
    const charge=T.strike==='charge';
    // The Moose's antlers stand well above its back: pull the strike shots
    // back so they never clip the top of the frame.
    const Hc=H*(event.attackerId==='moose'?1.16:1);
    // low side view of the two animals meeting in the middle (arcade framing)
    // the wide side shot of both animals on their marks (real footage)
    if(beat.shot==='clash'){const Wd=wideCam();x=0;targetX=0;y=Wd.y;z=Wd.z;targetY=Wd.targetY;zoom=1;} // ── round flow ──
    else if(beat.shot==='clashIntro'){
      // the attacker alone before its title, low 3/4 front, easing in (arcade
      // 22.73 s, 43.43 s, 84.43 s, 121.90 s)
      const k=ease(clamp((beat.local-(T.titleIn-CLASH_MS.intro))/CLASH_MS.intro,0,1));
      x=attackerX+facing*(4.4-.5*k)*Hc;y=.75*H;z=(3.2-.35*k)*Hc;targetX=attackerX+facing*.4*H;targetY=.85*H;zoom=1;}
    else if(beat.beat==='GOLDART'||beat.shot==='crater'){
      const away=event.attacker===0?1:-1,k=beat.progress;let lunge=0;
      if(beat.shot==='goldSplash'){x=attackerX+facing*5.4*Hc;y=.62*H;z=2.4*Hc;targetX=attackerX;targetY=1.2*H;}
      else if(beat.shot==='goldGold'){
        // low 3/4 push-in on the golden animal in its arena
        const p=ease(k);x=attackerX+facing*(4.2-1.2*p)*Hc;y=.55*H;z=(4.6-1.2*p)*Hc;targetX=attackerX;targetY=1.1*H;
      }else if(beat.shot==='goldPower'){
        // low close-up against the sky as it gathers its power
        x=attackerX+facing*3.4*Hc;y=.25*H;z=1.6*Hc;targetX=attackerX;targetY=(1.7+.4*ease(k))*H;
      }else if(beat.shot==='goldRoar'){
        x=attackerX+facing*4.2*Hc;y=.9*H;z=.9*Hc;targetX=attackerX;targetY=1.2*H;lunge=.55+.35*ease(k);
      }else if(beat.shot==='goldCower'){
        // low and close on it as it cowers (0.53 s), then from high above, alone
        const away2=event.attacker===0?1:-1,head={moose:1.45,shark:.85}[event.defenderId]??.95;
        if(beat.local<530){x=defenderX-away2*3.0*Hd;y=.45*Hd;z=2.2*Hd;targetX=defenderX;targetY=head*Hd;}
        else{const q=ease((beat.local-530)/400);x=defenderX-away2*(2.6+.8*q)*Hd;y=(5.2+1.2*q)*Hd;z=(3.2+.6*q)*Hd;targetX=defenderX;targetY=.2*Hd;}
      }else if(beat.shot==='goldPound'||beat.shot==='goldBurst'||beat.shot==='crater'){
        // from high above at 3/4, the boulder on the victim and the golden
        // attacker on top (arcade 64.7-70.2 s)
        const away2=event.attacker===0?1:-1;
        // (wide enough to hold the golden attacker standing on the boulder)
        x=defenderX-away2*5.0*Hd;y=8.8*Hd;z=7.4*Hd;targetX=defenderX;targetY=1.3*Hd;
      }else if(beat.shot==='goldHit'||beat.shot==='goldCross'){
        // the victim from in front, a touch high, room above it
        x=defenderX-away*5.2*Hd;y=1.3*Hd;z=3.2*Hd;targetX=defenderX;targetY=1.1*Hd;
      }else{x=attackerX+facing*5.4*Hc;y=.62*H;z=2.4*Hc;targetX=attackerX;targetY=1.2*H;}
      return Object.freeze({x,y,z,targetX,targetY,zoom:1,shake:0,slam:0,angle:beat.shot==='goldPower'?-.1:0,
        beat:beat.beat,shot:beat.shot,cut:true,lunge,snap:true});
    }
    else if(beat.beat==='PHENOMENON'){
      const away=event.attacker===0?1:-1,k=beat.progress;
      if(beat.shot==='mirBurst'||beat.shot==='mirTitle'){
        // low and head-on as the attacker blazes, pushing in
        const p=beat.shot==='mirBurst'?ease(k):1;
        x=attackerX+facing*(5.6-.9*p)*Hc;y=.62*H;z=(2.3-.3*p)*Hc;
        targetX=attackerX;targetY=1.2*H;
      }else if(beat.shot==='mirPillar'||beat.shot==='mirFlash'){
        // wide and low in front of it, tilting up the column of light
        const up=beat.shot==='mirPillar'?ease(k):1;
        x=attackerX+facing*9.6*Hc;y=.5*H;z=4.6*Hc;
        targetX=attackerX;targetY=(1.4+9*up)*H;
      }else if(beat.shot==='mirVictim'){
        // the victim alone, from low in front of it, looking up past it
        x=defenderX-away*4.6*Hd;y=.42*Hd;z=2.4*Hd;
        targetX=defenderX;targetY=(1.5+.5*ease(k))*Hd;
      }else{x=attackerX+facing*9.6*Hc;y=.5*H;z=4.6*Hc;targetX=attackerX;targetY=10.4*H;}
      zoom=1.0;
      return Object.freeze({x,y,z,targetX,targetY,zoom,shake:0,slam:0,angle:0,
        beat:beat.beat,shot:beat.shot,cut:true,lunge:0,snap:true});
    }
    else if(beat.shot==='soloTitle'){
      // Low profile push-in on the arena stage under the title card.
      const p=ease((beat.local-T.titleIn)/Math.max(1,(T.titleEnd??T.actionLead)-T.titleIn));
      x=attackerX+facing*1.0;y=.78*H;z=(6.8-1.2*p)*H;
      targetX=attackerX+facing*.35;targetY=1.02*H;zoom=1.0;
    }else if(T.film==='nadare'&&(beat.shot==='soloRise'||beat.shot==='soloRear'||beat.shot==='lunge')){
      // ── bear rebuild ── (Nadare Breaker 87.67-88.87 s) ONE head-on shot, low and close: on all
      // fours it is ~60% of the frame; the runtime's dolly is the bound at the lens
      x=attackerX+facing*5.7*H;y=.45*H;z=1.75*H;targetX=beat.shot==='lunge'?attackerX:attackerX+facing*.5*H;targetY=.85*H;zoom=1.0;
    }else if(T.film==='batting'&&(beat.shot==='soloRise'||beat.shot==='soloRear'||beat.shot==='showcase')){
      // (Batting Bear 190.0-192.3 s) ONE head-on shot, low: it rises off all
      // fours until it stands ~85% of the frame and cocks its arm
      // (the paid Bear stands ~a quarter taller than the free one)
      const tall=T.premium?1.28:1;
      x=attackerX+facing*9.4*H*tall;y=.5*H;z=2.5*H*tall;targetX=attackerX+facing*.2*H;targetY=1.62*H*tall;zoom=1.0; // (2026-12-25: back far enough that the standing head is in frame)
    }else if(T.film==='batting'&&(beat.shot==='soloFire'||beat.shot==='lunge')){
      // (192.5-193.3 s) the fire void: waist up it fills the frame
      const tall=T.premium?1.28:1;
      x=attackerX+facing*4.4*H*tall;y=1.55*H*tall;z=1.6*H*tall;targetX=attackerX+(beat.shot==='lunge'?0:facing*.3*H);targetY=2.05*H*tall;zoom=1.0;
    }else if(T.film==='batting'&&beat.shot==='launch'){
      // (193.47-196.37 s) ONE fixed wide from the side, low: the red arena, the
      // victim in from the top and down to where it lies, right of centre
      const away=event.attacker===0?1:-1,cx=defenderX+away*(THROUGH_MS.far-1.15);
      x=cx;y=1.4;z=18;targetX=cx;targetY=1.1;zoom=1.0;
    }else if(T.script&&(beat.shot==='boom'||beat.shot==='stand')){
      // (the panda 23.75-29.5 s, the black bear 141-145.5 s) the explosion where
      // the victim stood, wide; then the attacker big in front of the smoke,
      // turned to the lens: the camera on its own side looking back past it
      const away=event.attacker===0?1:-1,c=view.crash||{},sx=defenderX+away*(c.far??SCRIPT_AT.far);
      if(beat.shot==='boom'){const p=ease(clamp((c.age||0)/(T.crashMs?.boom||BOOM_MS.boom),0,1));
        x=sx-away*5;y=1.6;z=19-1.2*p;targetX=sx;targetY=2.6+.5*p;}
      else{const p=ease(clamp(c.watch||0,0,1));
        x=attackerX-away*(5.9-.4*p)*H;y=1.0*H;z=2.5*H;targetX=attackerX+away*.7*H;targetY=1.1*H;}
      zoom=1.0;
      // ── end bear rebuild ──
    }else if(beat.shot==='showcase'){
      // the held showcase (BOOM_MS note): low 3/4 front, room above the head
      // for the rear / rack toss, a slow push-in over the whole beat
      const p=ease(((Number(elapsed)||0)-(T.titleEnd??T.actionLead))/Math.max(1,T.showcase));
      // (the paid Bear's roarStand rears up on its hind legs: further back, aimed
      // higher, so its head stays in the frame)
      const tall=T.showcaseClip==='roarStand'?1.3:1;
      x=attackerX+facing*(6.6-1.3*p)*Hc*tall;y=.62*H*tall;z=(2.7-.5*p)*Hc*tall;
      targetX=attackerX+facing*.25*Hc;targetY=(1.2+.12*p)*H*(tall>1?1.35:1);zoom=1.0;
    }else if(beat.shot==='pov'){
      // high above the victim, a little toward the attacker so it looks up
      // into the lens, pushing down onto it (POV_MS)
      const away=event.attacker===0?1:-1;
      ({x,y,z,targetX,targetY}=povCamera(defenderX,away,Hd,view.povK||0));zoom=1.0;
    }else if(beat.shot==='boom'||beat.shot==='stand'){
      // the distant explosion: a wide long lens on the spot far off; then the
      // attacker turned toward the lens on its mark, the smoke behind it
      const away=event.attacker===0?1:-1,c=view.crash||{};
      const sx=defenderX+away*(c.far??BOOM_AT.far),sz=c.side??BOOM_AT.side;
      if(beat.shot==='boom'){
        const p=ease(clamp((c.age||0)/(T.crashMs?.boom||BOOM_MS.boom),0,1));
        x=sx-away*7.5;y=2.4;z=sz+(26-1.5*p);targetX=sx;targetY=2.6+.8*p;targetZ=sz;
      }else{
        // (2026-12-18 framing pass, arcade Lv.2 far crash) the attacker at the
        // frame's edge, turned to the lens, at most a third of the width; the
        // explosion's smoke big in the rest of the frame. Further back and aimed
        // a third of the way out to the blast (it stood in the middle with the
        // smoke cut by the edge). (Hc: the Moose's rack needs more room.)
        const p=ease(clamp(c.watch||0,0,1)),w=STAND_CAM.w;
        // (the shark, narrow head-on, ends BIG in the foreground: arcade
        // 192.3-194.4 s, 74.9-76.6 s - about 40% of the frame wide)
        const near=event.attackerId==='shark'?STAND_CAM.swim:1;
        x=attackerX+away*STAND_CAM.side*Hc*near;y=STAND_CAM.y*H;z=(STAND_CAM.back-.6*p)*Hc*near;
        targetX=attackerX+(sx-attackerX)*w*near;targetY=(near<1?1.75:STAND_CAM.ty+.2*p)*H;targetZ=sz*w*near;
      }
      zoom=beat.shot==='stand'?STAND_CAM.zoom:1.0;
    }else if(beat.shot==='leapCoil'){
      // the premium leap: low 3/4 front as it coils and springs
      x=attackerX+facing*5.6*Hc;y=.55*H;z=2.6*Hc;targetX=attackerX+facing*.3*Hc;targetY=1.0*H;zoom=1.0;
    }else if(beat.shot==='leapUp'){
      // from the ground in front of it, the lens tilting up after it as it goes
      // up into the sky and gets small (arcade panda 15.5-17 s)
      // (2026-12-18 framing pass) the camera stays low and cranes back while the
      // lens widens, so the animal shrinks fast to ~12% of the frame height high
      // in the sky, the horizon just under the frame (it stayed ~35% tall)
      const lp=view.leap||{y:0,reach:0},C=LEAP_CAM.up,u=clamp(lp.y/((T.leap?.height||13)*H),0,1);
      const ax=attackerX+(leapSpotX(attackerX,defenderX,H,Hd)-attackerX)*lp.reach;
      x=attackerX+facing*(C.back+C.backUp*u)*Hc;y=C.y*H;z=(C.side+C.sideUp*u)*Hc;
      targetX=ax;targetY=C.ty*H+C.tilt*lp.y;zoom=1-C.widen*u;
    }else if(beat.shot==='leapDive'){
      // low behind the victim looking up: the attacker drops out of the sky onto
      // it, small at first and growing as the lens rushes in toward the blow
      const lp=view.leap||{y:0,k:1,reach:1},away=event.attacker===0?1:-1,C=LEAP_CAM.dive,p=ease(clamp(lp.k??1,0,1));
      const cx=defenderX-away*1.2*Hd,cy=1.0*Hd,r=(C.from+(C.to-C.from)*p)*Hd;
      const bx=attackerX+(leapSpotX(attackerX,defenderX,H,Hd)-attackerX)*(lp.reach??1),by=(lp.y||0)+1.2*H;
      x=cx+away*r*C.dx;y=cy+r*C.dy;z=r*C.dz;
      targetX=bx+(cx-bx)*C.w;targetY=by+(cy-by)*C.w;zoom=C.zoom0+(C.zoom1-C.zoom0)*p;
    }else if(T.rush&&beat.local<0&&beat.shot==='soloRise'){
      // a swimmer's rush AT the lens (arcade sharks 49.4-50.0, 182.1-182.7,
      // 64.28-64.84 s): dead ahead of it and low, far enough that it starts
      // ~a quarter of the frame; the runtime dollies into its open mouth
      // (view.lunge over the coil) and the cut is on the mouth
      x=attackerX+facing*RUSH_CAM.far*Hc;y=RUSH_CAM.y*H;z=RUSH_CAM.side*Hc;
      targetX=attackerX;targetY=RUSH_CAM.ty*H;zoom=1.0;
    }else if(T.rush&&(beat.shot==='soloRise'||!T.flip&&(beat.shot==='soloRear'||beat.shot==='lunge'))){
      // the ground rush (arcade 50.3-50.9, 183.0-183.9, 65.12-65.96 s): the lens
      // rides low over the ground behind its flank, the victim small and far
      // ahead; it widens as the shark drives forward
      const C=GROUND_CAM,p=ease(clamp(beat.local/Math.max(1,(T.flip?T.cutAt:T.pauseAt??T.contact)),0,1));
      x=attackerX-facing*(C.back-C.gain*p)*H;y=C.y*H;z=C.side*H;
      targetX=defenderX;targetY=C.ty*Hd;zoom=C.zoom-C.widen*p;
    }else if(T.flip&&(beat.shot==='soloRear'||beat.shot==='lunge')){
      // the flip (arcade 51.2-51.8, 184.2-184.8, 66.24-66.8 s): low and wide
      // from beside the victim, which sits small and low in the frame; the
      // shark arcs up and over it, its whole body against the sky
      const away=event.attacker===0?1:-1,C=FLIP_CAM;
      x=defenderX+away*C.past*Hd;y=C.y*Hd;z=C.dist*Math.max(H,Hd);
      targetX=defenderX-away*C.lead*Hd;targetY=C.ty*Math.max(H,Hd);zoom=1.0;
    }else if(beat.shot==='soloRise'){
      // Head-on and low: the attacker crouched and coiled, filling the frame.
      // (a swimmer is narrow head-on: closer, so it fills half the frame -
      // the arcade shark's held showcase, 25.85-28.1 s)
      const sw=event.attackerId==='shark';
      x=attackerX+facing*(sw?3.9:charge?7.4:6.0)*Hc;y=(sw?1.0:.8)*H;z=(sw?.9:1.4)*Hc;
      targetX=attackerX+facing*(charge?.8:0);targetY=(sw?1.45:1.1)*H;zoom=1.0;
    }else if(beat.shot==='soloRear'){
      // Flash cut: closer as it rears (or as it closes on the lens).
      if(charge){x=attackerX+facing*6.6*Hc;y=.95*H;z=.9*Hc;targetX=attackerX+facing*1.6;targetY=.95*H;}
      else if(event.attackerId==='shark'){x=attackerX+facing*3.5*Hc;y=1.15*H;z=1.4*Hc;targetX=attackerX;targetY=1.6*H;}
      else{x=attackerX+facing*5.4*Hc;y=1.25*H;z=1.9*Hc;targetX=attackerX;targetY=1.75*H;}
      zoom=1.0;
    }else if(beat.shot==='soloFire'){
      // The strike against the fire void, the full rear-up in frame.
      // (the shark breaches ~1.4 m: nearer, aimed at its body, not above it)
      if(event.attackerId==='shark'){x=attackerX+facing*6.3*Hc;y=1.1*H;z=2.1*Hc;targetX=attackerX;targetY=2.15*H;zoom=1.0;}
      else{x=attackerX+facing*7.4*Hc;y=1.15*H;z=2.5*Hc;targetX=attackerX;targetY=1.9*H;zoom=1.0;}
    }else if(beat.shot==='lunge'){
      // The runtime dollies this into the animal's face from the live head
      // bone (view.lunge 0→1); this is the framing it starts from.
      if(T.strike==='fire'&&event.attackerId==='shark'){x=attackerX+facing*6.3*Hc;y=1.1*H;z=2.1*Hc;targetY=2.15*H;}
      else if(T.strike==='fire'){x=attackerX+facing*7.4*Hc;y=1.15*H;z=2.5*Hc;targetY=1.9*H;}
      else if(charge){x=attackerX+facing*6.6*Hc;y=.95*H;z=.9*Hc;targetY=.95*H;}
      else{x=attackerX+facing*5.4*Hc;y=1.25*H;z=1.9*Hc;targetY=1.75*H;}
      targetX=attackerX;zoom=1.0;
    }else if(beat.shot==='contact'&&!T.victim){
      // Two-fighter 3/4 shot from the lens side, slightly behind the
      // attacker, both bodies in frame (runtime refits to the live bones).
      const away=event.attacker===0?1:-1,mid=defenderX-away*1.1*Hd;
      x=mid-away*2.2;y=1.3*Hd;z=5.4*Math.max(H,Hd);targetX=mid+away*.3;targetY=1.0*Hd;zoom=1.0;
    }else if(beat.shot==='victim'||T.victim&&(beat.shot==='contact'||beat.shot==='comboUp'&&T.comboKind==='launcher')){
      // the victim alone, low and close from the attacker's side, a slow
      // push-in (arcade Nadare Breaker 89.0-89.47 s)
      // (aimed at its head: the Moose's stands high, its rack higher still)
      // ONE shot from here to the throw (arcade 89.10-91.13 s, 304.47-306.50 s):
      // the attacker comes into it, rakes the victim back across the ground, then
      // the uppercut throws it out of the top of the frame and the lens tilts up
      // after it. The contact and the knock-up keep this camera (shot 'victim',
      // so the runtime never cuts), easing back a little to hold both animals.
      const away=event.attacker===0?1:-1,p=beat.shot==='victim'?ease(view.victimShot||0):1;
      const head={moose:1.6,shark:.85}[event.defenderId]??1.15,far={moose:1.65,shark:1.3}[event.defenderId]??1.5;
      const pushed=beat.shot==='victim'?0:beat.shot==='contact'?(view.push||0):1;
      const back=beat.shot==='victim'?0:clamp(pushed,0,1);
      const vx=defenderX+away*(.22+PUSH_BACK*back)*Hd;
      let ty=head*Hd;
      if(beat.shot==='comboUp'&&view.launch){
        // the tilt: the aim rises with the victim once it is thrown
        const ly=view.launch.y||0;ty=head*Hd+.85*Math.max(0,ly);
      }
      // (closer than the two-shot: the arcade's victim fills two thirds of the
      // frame, 89.10 s / 304.47 s; it eases back out as the attacker comes in)
      const open=beat.shot==='victim'?.35*ease(clamp((view.victimShot||0)*2-1,0,1)):.35+.65*back;
      const fv=far*(.74+.26*open);
      x=defenderX-away*(3.2-.4*p+.1*back)*fv*Hd;y=.6*Hd;z=(2.9-.3*p+.15*back)*fv*Hd;targetX=vx-away*.3*Hd;targetY=ty;
      const k=view.shake||0;
      return Object.freeze({x,y,z,targetX,targetY,targetZ:0,zoom:1,shake:k,slam:0,angle:0,contactShake:beat.shot!=='victim',
        beat:beat.beat,shot:'victim',cut:true,lunge:0,snap:true});
    }else if(beat.beat==='COMBO'&&T.script){
      return scriptCamera(event,beat,view,T); // (bear rebuild)
    }else if(beat.beat==='COMBO'){
      const away=event.attacker===0?1:-1,mid=defenderX-away*1.1*Hd,c=view.combo||{},l=view.launch;
      const vx=defenderX+(l?.drift||0),vy=l?.y||1;
      if(beat.shot==='comboUp'){
        // wider and lower than the contact two-shot, tilting up after the
        // victim as it is thrown up out of the frame
        x=mid-away*2.6;y=.62*Hd;z=6.4*Math.max(H,Hd);targetX=mid+away*.3;
        targetY=(1.0+1.5*ease(clamp(c.k*1.5-.3,0,1)))*Hd;
      }else if(beat.shot==='comboSky'||beat.shot==='comboToss'){
        // from far below it, the lens following it up: small against the sky
        // (arcade 82.1-82.6 s, 91.1-92.35 s; FLIGHT_CAM)
        x=vx-away*FLIGHT_CAM.back*Hd;y=FLIGHT_CAM.low*Hd;z=FLIGHT_CAM.dist*Hd;targetX=vx;targetY=vy+FLIGHT_CAM.centre*Hd;
      }else if(beat.shot==='comboFall'){
        // ── bear rebuild ── (Nadare Breaker 92.63-94.0 s) straight down from high above: the
        // attacker a dot on the ground, growing as the victim falls toward it
        const p=c.k||0,bxx=defenderX-away*2.5*Hd;
        x=bxx-away*.5;y=38-25*Math.pow(p,.8);z=1.6;targetX=bxx+away*(1.5-2.2*p);targetY=0;
      }else if(T.film==='nadare'&&beat.shot==='comboGather'){
        // (91.13-92.63 s) the fire void, from low and close: knees to head
        const p=ease(c.k||0);
        x=attackerX+facing*(5.2-.4*p)*H;y=.5*H;z=2.4*H;targetX=attackerX;targetY=(1.35+.45*p)*H;
      }else if(T.film==='nadare'&&beat.shot==='comboSmash'){
        // (94.0-94.97 s) low and close: the attacker upright at the frame's
        // edge, looking up; the victim drops in over the other side onto the punch
        const bxx=defenderX-away*2.6*Hd;
        x=bxx+away*2.3;y=.8*H;z=6.4*H;targetX=bxx+away*1.9;targetY=2.0*H;
        // ── end bear rebuild ──
      }else if(beat.shot==='comboGather'){
        // as the strike's fire shot, pushing in slowly
        const p=ease(c.k||0);
        // (the shark gathers low, driving at the lens: nearer, aimed at its body)
        if(event.attackerId==='shark'){x=attackerX+facing*(6.4-.6*p)*Hc;y=1.0*H;z=(2.0-.2*p)*Hc;targetX=attackerX+facing*.9*p*Hc;targetY=1.2*H;}
        else{x=attackerX+facing*(7.6-.8*p)*Hc;y=1.1*H;z=(2.6-.3*p)*Hc;targetX=attackerX;targetY=(1.7+.3*p)*H;}
      }else if(beat.shot==='comboSmash'||beat.shot==='comboSlam2'){
        // low and wide in the arena, room above for the victim dropping in
        x=mid+away*1.2;y=.7*H;z=8.2*Math.max(H,Hd);targetX=mid-away*.4;targetY=1.75*Math.max(H,Hd);
      }else if(beat.shot==='comboStagger'||beat.shot==='comboBrace'){
        // the victim alone, low and close, facing the way the blows come
        // from: wider round to its side than the victim shot before them
        const far={moose:1.65,shark:1.3}[event.defenderId]??1.5,head={moose:1.6,shark:.85}[event.defenderId]??1.15;
        const p=ease(c.k||0);
        x=vx-away*(2.1-.2*p)*far*Hd;y=.45*Hd;z=(3.5-.3*p)*far*Hd;targetX=vx-away*.1*Hd;targetY=head*Hd;
      }else if(beat.shot==='comboHit2'){
        // the reverse angle of the two-shot: from the victim's side
        x=mid+away*3.0;y=.8*Hd;z=6.0*Math.max(H,Hd);targetX=mid-away*.2;targetY=1.05*Math.max(H,Hd);
      }else if(beat.shot==='comboLook'){
        // low behind the victim, looking up past it toward the attacker
        x=vx+away*2.7*Hd;y=.35*Hd;z=2.6*Hd;targetX=vx-away*2.2;targetY=2.5*Hd;
      }else if(beat.shot==='comboFinal'){
        // a wide two-shot, a little high, for the last and biggest blow
        x=mid-away*1.4;y=1.35*Math.max(H,Hd);z=8.4*Math.max(H,Hd);targetX=mid+away*.4;targetY=1.2*Math.max(H,Hd);
      }else if(beat.shot==='comboBurst'){
        // wider still: the white cloud blooms, the victim flies out of it
        x=mid-away*.6;y=1.0*Hd;z=11.5*Math.max(H,Hd);targetX=mid+away*2.4;targetY=2.0*Hd;
      }else if(beat.shot==='comboPov'){
        ({x,y,z,targetX,targetY}=povCamera(vx,away,Hd,c.k||0));
      }else if(beat.shot==='comboRise'){
        // low on the attacker, tilting up after it as it goes up into the sky
        const ay=(c.aY||0)*H;
        x=attackerX-facing*1.6*Hc;y=.45*H;z=6.8*Hc;targetX=attackerX;targetY=Math.max(1.3*H,ay+1.1*H);
      }else if(beat.shot==='comboDive'){
        // straight down from high above the victim, pushing in as it dives
        const p=ease(c.k||0);
        x=vx-away*1.2;y=(15-6*p)*Hd;z=2.4*Hd;targetX=vx;targetY=0;
      }else if(beat.shot==='comboSlam1'){
        // wide and low, room above for the attacker coming down
        x=mid-away*1.8;y=.6*Hd;z=8.0*Math.max(H,Hd);targetX=mid+away*.2;targetY=1.9*Math.max(H,Hd);
      }else{
        // comboCarry: very wide and low, both rising into the sky
        x=mid;y=.45*Hd;z=12*Math.max(H,Hd);targetX=mid+away*.6;targetY=Math.max(2,.6*vy+1.2);
      }
      const k=reducedShake(view.shake);
      return Object.freeze({x:x+.11*k,y:y+.06*k,z,targetX,targetY,targetZ:0,zoom:1,shake:k,slam:0,
        angle:beat.shot==='comboUp'?away*.12:beat.shot==='comboSmash'||beat.shot==='comboSlam2'?-away*.1:beat.shot==='comboHit2'?-away*.14:beat.shot==='comboFinal'?away*.08:0,
        beat:beat.beat,shot:beat.shot,cut:true,lunge:0,snap:true});
    }else if(beat.shot==='launch'){
      // The victim alone, tumbling; horizon low so the red sky fills the frame.
      // Fixed camera behind the victim's start, looking along its flight:
      // it drops in from the top of the frame and recedes (reference 19.9–20.5).
      const away=event.attacker===0?1:-1,l=view.launch;
      if(T.miracle||!l){
        // (pulled back: at 4.4 the first frames were one huge upside-down head)
        x=defenderX-away*6.4;y=1.75*Hd;z=1.7;
        targetX=defenderX+away*4.2;targetY=.85*Hd;zoom=1.0;
      }else{
        // 2026-12-18 reference pass: the thrown victim is SMALL, a rigid
        // silhouette against the sky and the sun (~12-15% of the frame), seen
        // from low and far off on the lens side; the lens follows it out and
        // down to where it lands far off (the throw stays one shot)
        x=defenderX-away*FLIGHT_CAM.back*Hd;y=FLIGHT_CAM.low*Hd;z=FLIGHT_CAM.dist*Hd;
        targetX=defenderX+(l.drift||0);targetY=(l.y||0)+FLIGHT_CAM.centre*Hd*(l.landed?.5:1);zoom=1.0;
      }
    }else if(beat.shot==='crash'||beat.shot==='watch'){
      // far crash: a long lens on the outcrop past the victim's mark; then
      // over the attacker's shoulder, it big at the frame's edge, the smoke far off
      const away=event.attacker===0?1:-1,ox=defenderX+away*(view.crash?.far??CRASH_AT.far),oz=view.crash?.side??CRASH_AT.side;
      if(beat.shot==='crash'){
        // (Nadare Breaker 94.97-97.7 s: the outcrop about a third of the frame wide)
        x=defenderX-away*3;y=1.7;z=9.5;targetX=ox;targetY=T.film==='nadare'?2.3:1.6;targetZ=oz;zoom=T.film==='nadare'?1.15:1.55;
      }else{
        // over its shoulder from behind and to the lens side: its head and
        // shoulders at the frame's edge (≤ a third of the width), the rubble and
        // the smoke big past it (WATCH_CAM; its back filled half the frame)
        const p=ease(clamp(view.crash?.watch||0,0,1)),C=T.film==='nadare'?NADARE_WATCH:WATCH_CAM;
        const lx=ox-attackerX,lz=oz,L=Math.hypot(lx,lz)||1,ux=lx/L,uz=lz/L;
        const nx=ux>0?-uz:uz,nz=Math.abs(ux),b=(C.back-.3*p)*H;
        x=attackerX-ux*b+nx*C.side*H;z=-uz*b+nz*C.side*H;y=C.y*H;
        // aimed so its head sits `edge` of the half-width off centre, turned
        // from the head toward the spot (16:10 lens, film fov 28°)
        const D=Math.hypot(ox-x,oz-z),far=(view.crash?.far??CRASH_AT.far)>4;
        const th=Math.atan2(-z,attackerX+facing*1.2*H-x),ts=Math.atan2(oz-z,ox-x);
        const aim=th+(Math.sign(Math.sin(ts-th))||1)*Math.atan(C.edge*.399/C.zoom);
        targetX=x+D*Math.cos(aim);targetZ=z+D*Math.sin(aim);targetY=(far?C.ty:C.tyNear*Hd)+.3*p;zoom=C.zoom;
      }
    }else if(beat.shot==='dread'){
      // head-on and low on the victim alone, pulling back slowly as it looks
      // about (arcade 412.67-416.0 s)
      const away=event.attacker===0?1:-1,vx=defenderX+away*(view.crash?.far||0),p=ease(clamp(view.dread?.k||0,0,1));
      const head={moose:1.45,shark:.85}[event.defenderId]??.95;
      // (aimed low enough to keep the ground round its feet in frame: the cracks)
      x=vx-away*(5.4+1.2*p)*Hd;y=.75*Hd;z=(1.5+.3*p)*Hd;targetX=vx;targetY=.62*head*Hd;zoom=1.0;
    }else if(beat.shot==='quake'){
      // wide and low from the attacker's side: the ground erupts at the
      // victim's spot (arcade 408-422 s)
      const away=event.attacker===0?1:-1,ox=defenderX+away*(view.crash?.far||0);
      x=ox-away*6.2;y=1.0;z=10.5;targetX=ox;targetY=1.7;zoom=1.05;
    }else if(beat.shot==='pose'){
      // low and close in front of the attacker as it lands and roars (arcade 137-139 s)
      const p=ease(clamp(view.pose?.k||0,0,1));
      // (the shark: nearer and more head-on, aimed at its hovering body)
      if(event.attackerId==='shark'){x=attackerX+facing*(4.3-.4*p)*Hc;y=.9*H;z=(2.3-.2*p)*Hc;targetX=attackerX+facing*.5*Hc;targetY=1.45*H;}
      else{x=attackerX+facing*(4.7-.4*p)*Hc;y=.5*H;z=(4.4-.3*p)*Hc;targetX=attackerX+facing*.35*Hc;targetY=(1.25+.15*p)*H;}
    }else if(beat.shot==='landing'){
      // Hard cut to the arena wide: the landing in the distance.
      const away=event.attacker===0?1:-1,landX=defenderX+away*(soloSpec(event)?.distance||2);
      targetX=landX;targetY=.75;x=landX-away*2.6;y=2.3;z=11.6;zoom=1.0;
    }else{const Wd=wideCam();x=0;targetX=0;y=Wd.y;z=Wd.z;targetY=Wd.targetY;zoom=1;} // ── round flow ── (the cut back)
    const k=reducedShake(view.shake)*(view.slam?1.8:1);
    return Object.freeze({x:x+.11*k,y:y+.06*k*(view.slam?3:1),z,targetX,targetY,targetZ,zoom,shake:k,slam:view.slam||0,
      angle:(event.attacker===0?1:-1)*(beat.shot==='lunge'?(view.tilt||0):beat.shot==='contact'?(view.slam?.31:.26):0),
      beat:beat.beat,shot:beat.shot,cut:true,lunge:view.lunge,
      snap:beat.shot==='launch'||beat.shot==='lunge'||beat.shot==='contact'||beat.shot==='quake'||beat.shot==='dread'||beat.shot==='pose'||beat.shot==='pov'||beat.shot==='boom'||beat.shot==='stand'||beat.shot==='showcase'||beat.shot==='leapCoil'||beat.shot==='leapUp'||beat.shot==='leapDive'||Boolean(T.rush)&&(beat.shot==='soloRise'||beat.shot==='soloRear')});
  }else if(beat.beat==='VICTORY'){
    // Reference win (2026-11-24 footage): the winner stays on all fours in
    // its fire aura and walks at the lens roaring, cut as side → front
    // three-quarter → low roar close-up → wide, then the sky outro.
    const ap=victoryApproach(beat.local);
    const wx=attackerX+facing*ap.travel,wz=ap.depth;
    const hx=facing*Math.cos(ap.turn),hz=Math.sin(ap.turn);
    let nx=-hz,nz=hx;if(nz<0){nx=-nx;nz=-nz;}
    const H=SOLO_SCALE[event.attackerId]||1;
    const at=(fwd,side,cy,ty)=>{x=wx+hx*fwd+nx*side;z=wz+hz*fwd+nz*side;y=cy*H;targetX=wx;targetY=ty*H;return wz;};
    // one low-angle front shot, a touch off-axis, easing slowly in
    const push=ease(clamp(beat.local/VICTORY_END_MS,0,1));
    // aimed above the head so the body sits low and the thrown-back roaring
    // head stays clear of the PERFECT! / You win! banner across the top
    // (the Moose rears up on its hind legs at the end: frame it lower still)
    const moose=event.attackerId==='moose';
    // ── round flow ── (the arcade's winner fills half the frame's height and
    // more, Brown Bear 100.4-102.6 s; from 7 m ours stood a third of the frame
    // tall, far off in the field. The runtime's frame guard still dollies out
    // for the thrown-back head and the Moose's rear.)
    at((moose?6.4:5.2)-1.0*push,.7,.62,moose?1.85:1.55);
    zoom=1.0;
    return Object.freeze({x,y,z,targetX,targetY,targetZ:wz,zoom,angle:0,
      // The arcade's sky-coloured outro is a cabinet screen transition; held
      // in our game it read as the scene vanishing, so the roaring winner and
      // the forest stay on screen instead.
      beat:beat.beat,shot:beat.shot,cut:true,outro:0});
  }else if(beat.beat==='FOCUS'){
    // Each technique earns its own visual identity, not the same generic
    // closeup of Bear's face before every strike.
    targetX=attackerX;
    if(event.move==='G'){
      // The heavy charge gathers weight from a low rear-quarter view.
      x=attackerX-facing*2.3;y=1.1;z=6.9;
      targetY=1.08;zoom=1.09;
    }else if(event.move==='T'){
      // Paw-level preparation emphasizes the lowered swipe.
      x=attackerX+facing*1.25;y=.78;z=6.25;
      targetY=.83;zoom=1.22;
    }else if(event.move==='P'){
      // The high strike is introduced from a front quarter at head height.
      // The restaged wind-up keeps the Bear low during this beat, so the old
      // tight, high framing (y 2.18, zoom 1.29, z 2.5) showed only a hump of
      // back fur in the 8:42 PM recording. Pull back so head and forepaws read.
      x=attackerX+facing*4.6;y=1.85;z=4.4;
      targetY=1.3;zoom=1.08;
    }else{
      // Special remains the largest, most frontal moment.
      x=attackerX+facing*6.65;y=1.8;z=2.9;
      targetY=1.88;zoom=1.29;
    }
  }else if(beat.shot==='rush'){
    // Compressed, low front-third shot, distinct from anticipation and the
    // wide impact; the rapid edit is a signature action punctuation.
    x=defenderX-facing*1.18;targetX=0;
    y=1.22;z=9.1;targetY=1.16;zoom=1.06;
  }else if(beat.shot==='sweep'){
    x=attackerX+facing*.95;targetX=attackerX+facing*.48;
    y=.85;z=8.8;targetY=.82;zoom=1.06;
  }else if(beat.beat==='MIRACLE'){
    x=0;targetX=0;y=3.1;z=12.3;zoom=.96;
  }else if(beat.beat==='INTRO'&&event.move==='G'){
    // Introduce where both animals are before the charge: previous hero
    // closeup made Bear appear to teleport across the Moose.
    x=0;targetX=0;y=2.8;z=12.8;zoom=.94;
  }else if(beat.beat==='CONTACT'){
    // Impact is readable only if both combatants share the frame.
    x=0;targetX=0;y=2.2;z=12.2;
    targetY=1.28;zoom=1.02;
  }else if(beat.beat==='REACTION'){
    x=defenderX-facing*.45;targetX=defenderX;
    y=2.55;z=10.1;targetY=1.22;zoom=.98;
  }else if(beat.beat==='INTRO'){
    targetX=attackerX+facing*.48;
    x=attackerX+facing*.98;
    y=event.move==='T'?1.32:1.85;
    z=9.4;targetY=event.move==='P'?1.55:1.18;zoom=1.04;
  }else{
    // Attack travel shot leaves visible screen-space for the victim.
    x=attackerX+facing*1.1;targetX=attackerX+facing*.72;
    y=event.move==='P'?2.05:2.1;
    // High Paw Strike's key pose rears the Bear to full height: frame its head.
    z=event.move==='P'?12.2:10.8;targetY=event.move==='P'?1.9:1.3;zoom=1.00;
  }
  // Once an ordinary exchange has finished, the result card and the next
  // reels play over a neutral two-shot. Holding the defender close-up left
  // the attacker cut off at the edge for the whole result pause.
  // Long native recoveries (Low Swipe is 4 s) must not hold the close-up.
  const settled=!event.finished&&beat.beat==='REACTION'&&
    beat.local>=Math.min(beat.timing.finish-beat.timing.actionLead,beat.timing.contact+1300);
  if(settled){x=0;targetX=0;y=2.8;z=12.2;targetY=1.23;zoom=1;}
  // Cine director framing guard: all four victory angles must keep the
  // entire standing animal inside a perspective viewport. Preserve each
  // distinct azimuth by dollying along the shot ray rather than forcing
  // another generic side view. The 9:49 AM recording failed this guard.
  const age=beat.local-beat.timing.contact;
  const punch=beat.beat==='CONTACT'&&!beat.solo?
    Math.max(0,1-Math.max(0,age)/145):0;
  const shake=beat.beat==='CONTACT'?Math.sin(age*.16)*.085*punch:0;
  return Object.freeze({x:x+shake,y:y+shake*.35,z,targetX,targetY,
    zoom:zoom+.075*punch,angle:0,
    beat:beat.beat,shot:beat.shot,cut:true});
}
// A sub-100ms impact freeze is a core part of the original arcade's
// perceived force. It freezes both rigs for the first impact frames while
// audio, sparks and the shot remain active; the battle clock never pauses.
// In the original-game victory, the animal earns its finish: it gathers
// breath, lowers the muzzle, then throws its head back and cries. A motion
// curve, not a camera zoom, drives this sequence on the user's local rig.
// From the actual reference footage: the winner approaches on four paws,
// looks up, roars, and only then the result transitions away. The user
// approved the first three existing victory camera cuts; this retimes
// the final cut to feature movement instead of a static hind-leg idle.
// Victory timing from the reference (video_1 49.3–55 s, video_4 41.3–46.7 s):
// PERFECT!/You win! slam within ~0.3 s of the win, ~2.4 s of quick cuts of
// the winner walking at the lens and roaring, then a sky-coloured outro
// holding the banner.
// User decision 2026-11-26 (after two reviews): the winner faces the lens
// from frame one, centred, in ONE low-angle shot that slowly dollies in
// through the roar - no profile walk-in, no cuts, no wide pull-back.
const VICTORY_SHOTS=Object.freeze([['vicHold',0]]);
const VICTORY_BANNER_MS=280;       // "You win!" (PERFECT! lands at 0 when earned)
// The roar starts right after the banner (a 1 s static stand under "You
// lose…" read as a freeze; Nov 27 review).
const VICTORY_HOWL_START_MS=360;   // inhale
const VICTORY_HOWL_CUE_MS=720;     // roar sound with the jaw drop
const VICTORY_APPROACH_END_MS=2300;
const VICTORY_OUTRO_MS=2450;
const VICTORY_END_MS=4700;
// Kept for older callers; the winner no longer rears up.
const VICTORY_LOWER_START_MS=0,VICTORY_LOWER_READY_MS=0,VICTORY_APPROACH_START_MS=0;
function victoryShot(v){let name=VICTORY_SHOTS[0][0];for(const [n,at] of VICTORY_SHOTS)if(v>=at)name=n;return name;}
function victoryApproach(victoryElapsed){
  const elapsed=Math.max(0,Number(victoryElapsed)||0);
  // Planted at centre stage, a little toward the lens, squarely facing the
  // camera on frame one (sideX is ±2.02, so travel 2.02 lands on x = 0).
  void elapsed;
  return Object.freeze({lowered:1,step:1,active:false,stride:0,
    travel:2.02,depth:.6,turn:Math.PI/2});
}
function bearHowl(victoryElapsed){
  const elapsed=Math.max(0,Number(victoryElapsed)||0);
  const zero=Object.freeze({active:false,phase:'stand',intensity:0,
    headPitch:0,headYaw:0,neckPitch:0,chestPitch:0,jawOpen:0,
    forePaw:0,bodyLean:0,bodyDrop:0,breath:0});
  if(elapsed<VICTORY_HOWL_START_MS)return zero;
  const H0=VICTORY_HOWL_START_MS;
  const inhale=ease((elapsed-H0)/200);
  const throwBack=ease((elapsed-(H0+200))/240);
  const open=ease((elapsed-(VICTORY_HOWL_CUE_MS-60))/200);
  const fade=ease((elapsed-2900)/700);
  const vocal=Math.sin((elapsed-VICTORY_HOWL_CUE_MS)*.021);
  return Object.freeze({
    active:true,
    phase:elapsed<H0+200?'inhale':elapsed<VICTORY_HOWL_CUE_MS?'throw':
      elapsed<2900?'roar':'hold',
    intensity:inhale*(1-.3*fade),
    // Head comes up toward the low lens, mouth wide, as it walks in.
    headPitch:(.10*inhale-.30*throwBack+.012*vocal*open)*(1-.6*fade),
    headYaw:.04*throwBack*Math.sin(elapsed*.003),
    neckPitch:(.05*inhale-.22*throwBack)*(1-.6*fade),
    chestPitch:(.06*inhale-.10*throwBack)*(1-.6*fade),
    jawOpen:clamp((.96+.04*vocal)*open*(1-.85*fade),0,1),
    forePaw:0,bodyLean:.04*inhale-.05*throwBack,bodyDrop:0,
    breath:(.7+.22*Math.abs(vocal))*open*(1-fade)
  });
}
const HIT_STOP_MS=88;
function hitStop(event,elapsed,nativeMs){
  if(!event||!Number.isFinite(elapsed))return false;
  const timing=duration(event,nativeMs);
  if(timing.script)return false; // (bear rebuild: a script film has no contact freeze)
  if(timing.mfilm)return false; // ── moose rebuild ──
  const age=elapsed-timing.actionLead-timing.contact;
  return age>=0&&age<(timing.solo?(timing.hitStop||SOLO_MS.hitStop):HIT_STOP_MS);
}
// Art-direct root motion independently from the imported attack FBX.
// Source FBXs may contain long horizontal RigRoot translations; these must
// not fling an animal through/behind its opponent. The pivot owns travel.
// Skeleton gap (front bone of attacker → nearest bone of defender, idle
// pose) that each native strike still leaves open at contact. Measured on the
// private Bear rig: without closing, paws stopped 0.75–0.95 units short of
// the Moose. The runtime closes the idle gap down to these values so the
// strike lands with ~0.25 units of bone clearance (skin on skin).
const CONTACT_KEEP=Object.freeze({
  bear:Object.freeze({G:1.50,T:1.22,P:1.55,S:1.55}),
  moose:Object.freeze({G:1.05,T:0.35,P:0.70,S:1.00}),
  shark:Object.freeze({G:0.95,T:0.60,P:0.80,S:0.95})
});
function contactKeep(attackerId,move){
  return (CONTACT_KEEP[attackerId]||CONTACT_KEEP.bear)[move]??1.3;
}
function blocking(event,elapsed,nativeMs){
  const timing=duration(event,nativeMs);
  // (bear rebuild: a script film places and poses its fighters itself: no strike choreography)
  if(timing.script)return Object.freeze({attackerTravel:0,closing:0,windup:0,strike:0,recoil:0,attackerLean:0,attackerLift:0,
    defenderTravel:0,defenderKnock:0,defenderLean:0,contact:0,ready:true,ended:(Number(elapsed)||0)>=timing.finish,move:event.move});
  const t=Math.max(0,(Number(elapsed)||0)-timing.actionLead);
  const contact=timing.contact;
  const move=event.move;
  const travel={G:.84,T:.24,P:.43,S:.68}[move];
  const windup={G:.18,T:.28,P:.31,S:.23}[move];
  const start=contact*windup;
  const approach=ease(clamp((t-start)/Math.max(1,contact-start),0,1));
  const withdrawal=1-ease(clamp((t-contact-110)/540,0,1));
  const offset=travel*approach*withdrawal;
  const prep=ease(clamp(t/Math.max(1,start),0,1))*
    (1-ease(clamp((t-start)/Math.max(1,contact-start),0,1)));
  const strike=ease(clamp((t-contact+80)/150,0,1))*
    (1-ease(clamp((t-contact-120)/360,0,1)));
  const recoilMs=Math.max(0,t-contact);
  const recoil=ease(clamp(recoilMs/140,0,1))*
    (1-ease(clamp((recoilMs-120)/510,0,1)));
  return Object.freeze({
    attackerTravel:offset,closing:approach*withdrawal,windup:timing.mfilm?0:prep,strike:timing.mfilm?0:strike,recoil,
    // These small rig-container adjustments give impact mass without
    // forcing every animal to use the same procedural leg animation.
    attackerLean:-.045*prep+.085*strike,
    attackerLift:move==='P' ? -.035*prep+.035*strike :
      move==='G' ? -.025*prep+.018*strike : -.018*prep+.01*strike,
    defenderTravel:{G:.38,T:.24,P:.44,S:.52}[move]*recoil,
    // A knockout is not a bounce: the loser is driven back and stays there.
    defenderKnock:{G:.62,T:.48,P:.78,S:.90}[move]*
      ease(clamp(recoilMs/260,0,1)),
    defenderLean:-.060*recoil,
    contact,ready:t>=contact,ended:t>=timing.finish-timing.actionLead,
    move
  });
}
function panel(event,elapsed,nativeMs){
  const b=shot(event,elapsed,nativeMs);
  const descriptor=spec(event.attackerId,event.move),m=miracle(event.miracleName);
  const sp=soloSpec(event);
  const title=b.beat==='GOLDART'?b.timing.goldName:b.beat==='MIRACLE'||b.beat==='PHENOMENON'?m?.label||'MIRACLE':
    b.beat==='FOCUS'?descriptor.name:
    b.beat==='VICTORY'?'VICTORY':descriptor.name;
  const focusSub={G:'GATHER THE FORCE',T:'LOW AND PRECISE',
    P:'RISE FOR THE FINISH',S:'UNLEASH THE WILD'};
  const sub=b.solo&&(b.beat==='TITLE'||b.beat==='FOCUS')?rankLine(event):
    b.solo&&(b.beat==='LAUNCH'||b.beat==='IMPACT')?String(event.damage):
    b.beat==='MIRACLE'?'A WILD FORCE AWAKENS':
    b.beat==='FOCUS'?focusSub[event.move]:
    b.beat==='CONTACT'?'DIRECT HIT':
    b.beat==='REACTION'?('−'+event.damage+' · '+(event.knockout?'KNOCKOUT':'HIT REACTION')):
    b.beat==='VICTORY'?'THE WILD HAS A CHAMPION':
    'GUTS · TECHNIQUE · POWER';
  return Object.freeze({beat:b.beat,title,sub,accent:b.accent,solo:Boolean(b.solo),
    miracle:b.beat==='MIRACLE'||b.beat==='PHENOMENON'?m?.type||'starfall':null,
    attacker:event.attacker,defender:event.defender,finished:b.beat==='VICTORY',
    duration:b.timing.total});
}
return Object.freeze({mooseFilm,mooseAt,MOOSE_FILMS:MFILMS,ATTACKS,MIRACLES,POSES,HIT_STOP_MS,
  VICTORY_LOWER_START_MS,VICTORY_LOWER_READY_MS,
  VICTORY_APPROACH_START_MS,VICTORY_APPROACH_END_MS,
  VICTORY_HOWL_START_MS,VICTORY_HOWL_CUE_MS,VICTORY_BANNER_MS,VICTORY_END_MS,VICTORY_OUTRO_MS,VICTORY_SHOTS,victoryShot,
  spec,miracle,duration,shot,camera,CRASH_MS,CRASH_AT,victoryApproach,bearHowl,hitStop,blocking,contactKeep,setMeasuredContact,clearMeasuredContacts,measuredContact,staging,MOOSE_CONTACT,SHARK_CONTACT,AUTHORED_LENGTH,keyPose,KEY_POSES,POSE_FIELDS,SOLO,SOLO_MS,SOLO_SCALE,LAUNCH_MS,MIRACLE_FILM,MIRACLE_FILM_MS,MIRACLE_BLAST_MS,miraclePhase,miracleFilm,GOLD_FILM,GOLD_FILM_MS,GOLD_ARTS,goldPhase,goldFilm,TALLY_CHIPS,TALLY_MS,tally,tallyBonus,DISPLAY_SCALE,soloSpec,rankLine,powerClash,CLASH_MS,soloView,panel,COMBO_MS,COMBO_BEATS,COMBO_KINDS,comboPhase,QUAKE_MS,POSE_MS,REVIVE_MS,GOLD_CRUSH,GOLD_CRUSH_MS,STOMP,ENGULF_MS,THROUGH_MS,REACT_MS,PUSH_BACK,SHOVE,SHOVE_MS,victimReaction,victimBlows,LAUNCH_TURN,FLIGHT_CAM,rigidTurn,POV_MS,BOOM_MS,BOOM_AT,povWindow,povCamera,SOLO_LEGACY,SCRIPT_AT,PREMIUM_CLIP_MS,PREMIUM_FILMS,LEAP_MS,setPremium,premiumFilm,premiumContact,premiumStrike,RUSH_CAM,GROUND_CAM,FLIP_CAM,STAND_CAM,WIDE_CAM,wideCam});
});
