/* Battle-stage visual director. A move is replayable and the opponent-specific
 * reaction stays separate. Designed to work with or without local 3D assets. */
(function(){
'use strict';
const api=window.NoahsCinematicCore,arena=window.NoahsArena3DCore;
const game=document.getElementById('game'),ui=document.getElementById('ui');
if(!api||!arena||!ui)return;
let stage=null,overlay=null,sequence=null,timer=0,lastBeat='',lastShot='',
  howlCued=false,winCued=false,slotStamp=null,stampUntil=0;
const reduce=()=>Boolean(window.__arkade?.getSettings()?.reducedMotion)||
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const onBattle=()=>window.__arkade?.getScreen()==='BATTLE_PLAY';
const battle=()=>window.NoahsCombat?.getState();
function cleanup(){
 if(timer)cancelAnimationFrame(timer);
 timer=0;
 // Earlier cleanup dropped the JS references without removing the actual
 // DOM node. Each new Bear review appended another .ark-cinema, leaving
 // LOW SWIPE painted over Guts, Power and even the final victory.
 if(stage)delete stage.dataset.cineBeat;
 const filmRoot=ui.querySelector('.ark-reference-layout');if(filmRoot){delete filmRoot.dataset.soloFilm;delete filmRoot.dataset.hpHold;delete filmRoot.dataset.hpKo;delete filmRoot.dataset.vicControls;}
 overlay?.remove();
 ui.querySelectorAll('.combat-battlefield .ark-cinema').forEach(node=>node.remove());
 timer=0;lastBeat='';lastShot='';howlCued=false;winCued=false;
 sequence=null;stage=null;overlay=null;
 const root=ui.querySelector('.ark-reference-layout');
 root?.classList.remove('ark-cinematic-active','ark-cinematic-done');
}
function createOverlay(){
 const battlefield=ui.querySelector('.combat-battlefield');
 if(!battlefield)return;
 stage=battlefield;
 // A screenplay can replace its battlefield during state transitions.
 // There must be exactly one active film overlay at all times.
 battlefield.querySelectorAll('.ark-cinema').forEach(node=>node.remove());
 overlay=document.createElement('div');
 overlay.className='ark-cinema';
 overlay.setAttribute('aria-hidden','true');
 overlay.innerHTML='<div class="ark-cinema-letterbox ark-cinema-top"></div>'+
  '<div class="ark-cinema-letterbox ark-cinema-bottom"></div>'+
  '<div class="ark-cinema-tunnel"></div>'+
  '<div class="ark-cinema-speed"></div>'+
  '<div class="ark-cinema-flash"></div>'+
  '<div class="ark-cinema-title"><small data-ark-cinema-kicker>WILD DUEL</small>'+
  '<strong data-ark-cinema-title></strong><span data-ark-cinema-sub></span></div>'+
  '<div class="ark-cinema-charge" aria-hidden="true"></div>'+
  '<div class="ark-cinema-howl-waves" aria-hidden="true"><i></i><i></i><i></i></div>'+
  '<div class="ark-cinema-solo-flash"></div>'+
  '<div class="ark-cinema-solo-title"><small data-ark-solo-rank></small><strong data-ark-solo-name></strong></div>'+
  '<div class="ark-cinema-dmg" data-ark-dmg><b data-ark-dmg-a></b><b data-ark-dmg-b></b></div>'+
  '<div class="ark-cinema-total" data-ark-dmg-total></div>'+
  // comeback / ✦ cut-ins (driven from film time in draw())
  '<div class="ark-falling-star" aria-hidden="true"><i></i></div><div class="ark-xslash" aria-hidden="true"><i></i><i></i></div>'+
  // the damage tally: a burst of small equal hit numbers on the victim, then
  // their sum with the bonus named underneath (combat-cinematics-core tally)
  '<div class="ark-hitpops" aria-hidden="true"><i class="ark-tally-wash"></i>'+
  Array.from({length:12},(_,i)=>'<b class="ark-chip" data-ark-chip="'+i+'"></b>').join('')+
  '<b class="ark-total" data-ark-total></b></div>'+
  '<div class="ark-callin ark-callin-focus" data-ark-callin="focus" aria-hidden="true"><i data-ark-focus-portrait></i><b>FOCUS!!</b></div>'+
  '<div class="ark-callin ark-callin-guard" data-ark-callin="guard" aria-hidden="true"><b>FOCUS GUARD!</b><small></small></div>'+
  '<div class="ark-callin ark-callin-revive" data-ark-callin="revive" aria-hidden="true"><b>RESURRECTION!</b><small></small></div>'+
  '<div class="ark-callin ark-callin-card" data-ark-callin="card" aria-hidden="true"><b></b><small></small></div>'+
  // Miracle film (a Miracle card's ✦ hit): radiant burst, the MIRACLE title
  // card, the star flare, the MIRACLE!! cut-in on the blast
  '<div class="ark-mir" aria-hidden="true"><div class="ark-mir-glow"></div>'+
  '<div class="ark-mir-title"><div class="ark-mir-swirl"></div><small data-ark-mir-symbol></small><b>MIRACLE!</b><strong data-ark-mir-name></strong></div>'+
  '<div class="ark-mir-star"><i></i><i></i><i></i><i></i><i></i></div>'+
  '<div class="ark-mir-cutin"><i data-ark-mir-portrait></i><b>MIRACLE!!</b></div></div>'+
  // Gold Change art: ink splash card, GOLD CHANGE title, the art crossing
  // a full-screen speed-streak band, the finishing cross (all our own)
  '<div class="ark-gc" aria-hidden="true">'+
  '<svg class="ark-gc-defs" width="0" height="0"><defs>'+
  '<filter id="ark-gc-ink"><feTurbulence type="fractalNoise" baseFrequency=".035 .09" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="14"/></filter><filter id="ark-gc-ink2"><feTurbulence type="fractalNoise" baseFrequency=".06 .2" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter>'+
  '<symbol id="ark-gc-boulder" viewBox="0 0 100 60"><path d="M30 6 L58 2 L80 12 L92 32 L84 52 L58 58 L30 56 L12 44 L8 24 Z" fill="#c99a3c" stroke="#5a3a12" stroke-width="3"/><path d="M30 6 L44 26 L58 2 M44 26 L84 52 M44 26 L12 44 M44 26 L58 58" stroke="#7a5420" stroke-width="2.5" fill="none"/><path d="M34 10 L52 8 L46 20 Z" fill="#ffe7a0" opacity=".8"/></symbol>'+
  '<symbol id="ark-gc-bolt" viewBox="0 0 100 60"><path d="M4 30 Q40 -8 96 22 Q52 6 30 30 Q52 54 96 38 Q40 68 4 30 Z" fill="#fff6c0" stroke="#ffb000" stroke-width="2.5"/><path d="M18 30 L40 22 L36 30 L62 24 L50 32 L80 30" stroke="#8a4cff" stroke-width="3" fill="none"/></symbol>'+
  '<symbol id="ark-gc-fish" viewBox="0 0 100 60"><path d="M2 30 Q14 20 34 18 L46 4 L54 18 Q78 18 92 26 L99 30 L92 34 Q78 42 54 42 L46 52 L42 42 Q22 42 14 38 L4 48 L8 30 L4 14 Z" fill="#ffd257" stroke="#7a4a00" stroke-width="2.5"/><circle cx="84" cy="27" r="2.4" fill="#2a1600"/><path d="M70 36 L90 34" stroke="#7a4a00" stroke-width="2"/></symbol>'+
  '<symbol id="ark-bar-fish" viewBox="0 0 100 60"><path d="M2 30 Q14 20 34 18 L46 4 L54 18 Q78 18 92 26 L99 30 L92 34 Q78 42 54 42 L46 52 L42 42 Q22 42 14 38 L4 48 L8 30 L4 14 Z" fill="#e9eef2" stroke="#1c2630" stroke-width="2.5"/><path d="M4 14 L8 30 L2 30 Q14 20 34 18 L46 4 L54 18 Q78 18 92 26 L99 30 Q80 30 60 31 Q36 31 8 30 Z" fill="#5d7588"/><circle cx="84" cy="27" r="2.2" fill="#0a0f14"/><path d="M66 26 L67 34 M70 26 L71 34 M74 26 L75 33" stroke="#1c2630" stroke-width="1.6"/><path d="M80 35 L93 33" stroke="#1c2630" stroke-width="2"/></symbol>'+
  '</defs></svg>'+
  '<div class="ark-gc-splash"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid meet"><g filter="url(#ark-gc-ink)" fill="#0b0705">'+
  '<path d="M20 120 C80 60 160 40 260 60 C330 74 370 66 392 50 C360 96 280 110 200 104 C120 98 60 120 20 150 Z"/>'+
  '<path d="M70 40 C120 30 170 34 210 46 L196 60 C150 52 110 52 76 58 Z"/>'+
  '</g><text x="200" y="128" filter="url(#ark-gc-ink2)" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="900" font-size="66" letter-spacing="4" fill="#f6efe0" stroke="#0b0705" stroke-width="6" paint-order="stroke">FINAL ART</text>'+
  '</svg></div>'+
  '<div class="ark-gc-title"><b>GOLD CHANGE!</b><small><em>LV.5</em> ATTACK <span><i></i><i></i><i></i><i></i><i></i></span></small><strong data-ark-gc-name></strong></div>'+
  '<div class="ark-gc-wave"><i style="--d:0;--y:18%;--s:1"><svg viewBox="0 0 100 60"><use class="gc-boulders" href="#ark-gc-boulder"/><use class="gc-bolts" href="#ark-gc-bolt"/><use class="gc-shoal" href="#ark-gc-fish"/></svg></i><i style="--d:0.12;--y:58%;--s:1.3"><svg viewBox="0 0 100 60"><use class="gc-boulders" href="#ark-gc-boulder"/><use class="gc-bolts" href="#ark-gc-bolt"/><use class="gc-shoal" href="#ark-gc-fish"/></svg></i><i style="--d:0.22;--y:34%;--s:0.8"><svg viewBox="0 0 100 60"><use class="gc-boulders" href="#ark-gc-boulder"/><use class="gc-bolts" href="#ark-gc-bolt"/><use class="gc-shoal" href="#ark-gc-fish"/></svg></i><i style="--d:0.31;--y:72%;--s:1.1"><svg viewBox="0 0 100 60"><use class="gc-boulders" href="#ark-gc-boulder"/><use class="gc-bolts" href="#ark-gc-bolt"/><use class="gc-shoal" href="#ark-gc-fish"/></svg></i><i style="--d:0.4;--y:12%;--s:0.9"><svg viewBox="0 0 100 60"><use class="gc-boulders" href="#ark-gc-boulder"/><use class="gc-bolts" href="#ark-gc-bolt"/><use class="gc-shoal" href="#ark-gc-fish"/></svg></i><i style="--d:0.5;--y:46%;--s:1.5"><svg viewBox="0 0 100 60"><use class="gc-boulders" href="#ark-gc-boulder"/><use class="gc-bolts" href="#ark-gc-bolt"/><use class="gc-shoal" href="#ark-gc-fish"/></svg></i><i style="--d:0.6;--y:80%;--s:0.85"><svg viewBox="0 0 100 60"><use class="gc-boulders" href="#ark-gc-boulder"/><use class="gc-bolts" href="#ark-gc-bolt"/><use class="gc-shoal" href="#ark-gc-fish"/></svg></i><i style="--d:0.7;--y:28%;--s:1.2"><svg viewBox="0 0 100 60"><use class="gc-boulders" href="#ark-gc-boulder"/><use class="gc-bolts" href="#ark-gc-bolt"/><use class="gc-shoal" href="#ark-gc-fish"/></svg></i></div>'+
  '<div class="ark-gc-cross"><i></i><i></i></div></div>'+
  // the Shark's Breach Strike barrage: its school streaks across the band
  '<div class="ark-barrage" aria-hidden="true"><i style="--d:0;--y:22%;--s:1.2"><svg viewBox="0 0 100 60"><use href="#ark-bar-fish"/></svg></i><i style="--d:0.08;--y:60%;--s:1.6"><svg viewBox="0 0 100 60"><use href="#ark-bar-fish"/></svg></i><i style="--d:0.16;--y:40%;--s:1"><svg viewBox="0 0 100 60"><use href="#ark-bar-fish"/></svg></i><i style="--d:0.24;--y:76%;--s:1.3"><svg viewBox="0 0 100 60"><use href="#ark-bar-fish"/></svg></i><i style="--d:0.32;--y:10%;--s:0.9"><svg viewBox="0 0 100 60"><use href="#ark-bar-fish"/></svg></i><i style="--d:0.42;--y:50%;--s:1.8"><svg viewBox="0 0 100 60"><use href="#ark-bar-fish"/></svg></i><i style="--d:0.52;--y:30%;--s:1.1"><svg viewBox="0 0 100 60"><use href="#ark-bar-fish"/></svg></i><i style="--d:0.62;--y:68%;--s:1.4"><svg viewBox="0 0 100 60"><use href="#ark-bar-fish"/></svg></i><i style="--d:0.72;--y:16%;--s:1.2"><svg viewBox="0 0 100 60"><use href="#ark-bar-fish"/></svg></i></div>'+
  '<div class="ark-cinema-lines"></div>'+
  '<div class="ark-cinema-streak"></div>'+
  // the thrown victim, small against the sky: radial speed lines and a lens
  // ring round it (2026-12-18 reference pass; centred on the projected victim)
  '<div class="ark-flight" aria-hidden="true"><i class="ark-flight-lines"></i><i class="ark-flight-ring"></i></div>'+
  '<div class="ark-cinema-slash"><i></i><i></i><i></i></div>'+
  '<div class="ark-cinema-win-stamp" data-ark-cinema-winner></div>'+
  '<div class="ark-cinema-vic-dark"></div><div class="ark-cinema-outro"></div>'+
  '<div class="ark-cinema-win"><b data-ark-perfect>PERFECT!</b><b data-ark-youwin></b></div>'+
  '<div class="ark-cinema-symbols">'+
  Array.from({length:14},(_,i)=>'<span style="--n:'+i+'"></span>').join('')+'</div>'+
  '<div class="ark-cinema-lock" data-ark-cinema-lock></div>'+
  '<div class="ark-cinema-frame"><span>NOAH’S ARKADE</span><span>WILDLIFE COMBAT · 001</span></div>';
 battlefield.append(overlay);
}
function captureNativeLength(evt){
 const status=window.NoahsArena3D?.getClipDuration?.(evt.attacker,evt.move);
 return Number.isFinite(status)&&status>100?status:undefined;
}
function sync(){
 if(!onBattle()){cleanup();return;}
 const el=ui.querySelector('.combat-battlefield');
 if(!el){cleanup();return;}
 const s=battle(),review=window.NoahsArena3D?.getReviewState?.();
 const event=review?.active?review.event:arena.battleEvent(s);
 if(!event){
   if(sequence){cleanup();}
   return;
 }
 const same=sequence?.event?.key===event.key;
 if(!same){
   if(timer)cancelAnimationFrame(timer);
   sequence={event,started:performance.now(),elapsed:0,done:false,nativeLength:captureNativeLength(event)};
   lastBeat='';lastShot='';howlCued=false;winCued=false;
   // A fresh event should not inherit the previous overlay's move labels
   // or decorative data attributes even if React/DOM reused the stage.
   if(overlay){overlay.dataset.beat='';overlay.dataset.shot='';}
 }
 if(stage!==el||!overlay?.isConnected)createOverlay();
 const panel=ui.querySelector('.ark-reference-layout');
 if(panel){panel.classList.add('ark-cinematic-active');panel.classList.remove('ark-cinematic-done');}
 draw();
}
function cueForBeat(beat,solo,event){
 if(solo&&beat==='TITLE')return window.NoahsAudio?.cue(event?.attackerId==='bear'?'bearHowl':'cinemaFocus');
 if(solo&&beat==='LAUNCH')return window.NoahsAudio?.cue('cinemaRush');
 if(solo&&(beat==='IMPACT'||beat==='FOCUS'))return;
 if(beat==='CONTACT')window.NoahsAudio?.cue('impact');
 else if(beat==='MIRACLE')window.NoahsAudio?.cue('cinemaMiracle');
 else if(beat==='INTRO')window.NoahsAudio?.cue('cinemaIntro');
 else if(beat==='VICTORY')window.NoahsAudio?.cue('cinemaVictory');
 else if(beat==='REACTION')window.NoahsAudio?.cue('cinemaReaction');
 else if(beat==='FOCUS')window.NoahsAudio?.cue('cinemaFocus');
}
function draw(time){
 timer=0;
 if(!onBattle()||!overlay?.isConnected||!sequence)return;
 const now=time??performance.now();
 const {event}=sequence;
 const length=sequence.nativeLength||captureNativeLength(event);
 sequence.nativeLength=length;
 const timing=api.duration(event,length);
 const review=window.NoahsArena3D?.getReviewState?.();
 const rehearsal=Boolean(review?.active&&review.event?.key===event.key);
 // One clock: when the 3D arena is filming this event, follow its time so
 // titles, flashes and banners can never drift off the shots (slow frames).
 const film3d=window.NoahsArena3D?.getSequence?.();
 const elapsed=rehearsal?
   Math.min(timing.total,Math.max(0,review.elapsed)):
   reduce()?timing.total:
   film3d?.key===event.key?Math.min(timing.total,Math.max(0,film3d.elapsed)):
   Math.min(timing.total,Math.max(0,now-sequence.started));
 if(film3d?.key===event.key)sequence.started=now-elapsed;
 sequence.elapsed=elapsed;
 // Health holds at its pre-hit value through the clash and the film and
 // drains only when the victim lands (combat-ui renders data-hp-hold).
 // From the title on, the bottom slot HUD stays away until the next turn.
 const hpRoot=ui.querySelector('.ark-reference-layout');
 if(hpRoot&&!rehearsal&&hpRoot.dataset.hitFilm){
   const landAt=timing.landAt??(timing.actionLead+timing.contact);
   // Resurrection: hold → drain to 0 on the landing → hold at 0 → refill as it rises.
   const releaseAt=event.resurrected&&timing.reviveAt?timing.reviveAt:landAt;
   if(elapsed>=releaseAt){delete hpRoot.dataset.hpHold;delete hpRoot.dataset.hpKo;window.__arkHpReleased=event.key;}
   else if(window.__arkHpReleased!==event.key){
     if(event.resurrected&&elapsed>=landAt){delete hpRoot.dataset.hpHold;hpRoot.dataset.hpKo='1';}
     else hpRoot.dataset.hpHold='1';
   }
   if(elapsed>=(timing.titleIn??timing.actionLead))hpRoot.dataset.filmPast='1';
 }
 const panel=api.panel(event,elapsed,length);
 const beat=panel.beat;
 if(lastBeat!==beat){
   lastBeat=beat;
   overlay.dataset.beat=beat.toLowerCase();
   stage.dataset.cineBeat=beat.toLowerCase();
   overlay.dataset.accent=panel.accent;
   overlay.dataset.miracle=panel.miracle||'';
   overlay.dataset.attacker=String(event.attacker);
   overlay.dataset.defender=String(event.defender);
   const kicker=overlay.querySelector('[data-ark-cinema-kicker]');
   const heading=overlay.querySelector('[data-ark-cinema-title]');
   const sub=overlay.querySelector('[data-ark-cinema-sub]');
   if(kicker)kicker.textContent=rehearsal?'BROWN BEAR · MOTION REVIEW':
     beat==='FOCUS'?'THE SIGNATURE STRIKE':
     beat==='VICTORY'?'BOUT CONQUERED':
      beat==='MIRACLE'?'MIRACLE CARD ACTIVATED':
      beat==='CONTACT'?'THE IMPACT':beat==='REACTION'?'THE AFTERSHOCK':'SIGNATURE MOVE';
   if(heading)heading.textContent=panel.title;
   overlay.dataset.solo=panel.solo?'1':'';
   const rank=overlay.querySelector('[data-ark-solo-rank]'),name=overlay.querySelector('[data-ark-solo-name]');
   if(rank)rank.textContent=!panel.solo?'':event.superMiracle?'SUPER MIRACLE!':event.goldChange?'GOLD CHANGE!':(api.rankLine?.(event)??api.soloSpec(event).rank);
   overlay.dataset.gold=panel.solo&&event.goldChange?'1':'';
   if(name)name.textContent=panel.solo?panel.title:'';
   if(panel.solo){
     // One number pops where the victim lands; the running total sits in
     // red under the victim's health bar as the HUD returns (reference).
     const dmg=Math.max(0,Math.round(event.damage||event.previewDamage||0))*(api.DISPLAY_SCALE||1);
     const total=overlay.querySelector('[data-ark-dmg-total]');if(total)total.textContent=dmg?String(dmg):'';
     const a=overlay.querySelector('[data-ark-dmg-a]'),b=overlay.querySelector('[data-ark-dmg-b]');
     if(a)a.textContent=dmg?String(dmg):'';if(b)b.textContent='';
     overlay.querySelectorAll('[data-ark-chip],[data-ark-total]').forEach(el=>{el.textContent='';el.dataset.placed='';el.style.opacity='0';});
     const portrait=overlay.querySelector('[data-ark-focus-portrait]');
     if(portrait){const src=window.NoahsArena3D?.getPortrait?.(event.defenderId)||
       (window.NoahsRoster?.ANIMALS?.[event.defenderId]?.art||'./assets/bear-placeholder.svg');
       portrait.style.backgroundImage='url("'+src+'")';}
     const guard=overlay.querySelector('[data-ark-callin="guard"] small');
     // Focus Guard's own share (a guard card's cut is called out separately)
     if(guard)guard.textContent=event.focusGuard?'−'+Math.round(((event.guarded||0)-(event.cardGuard?.amount||0))*(api.DISPLAY_SCALE||1)):'';
     const gname=overlay.querySelector('[data-ark-gc-name]');if(gname)gname.textContent=timing.gold?timing.goldName:'';
     const mname=overlay.querySelector('[data-ark-mir-name]');if(mname)mname.textContent=timing.miracle?panel.title:'';
     const msym=overlay.querySelector('[data-ark-mir-symbol]');if(msym)msym.textContent=timing.miracle?(api.miracle(event.miracleName)?.symbol||'✦')+' MIRACLE CARD '+(api.miracle(event.miracleName)?.symbol||'✦'):'';
     const mport=overlay.querySelector('[data-ark-mir-portrait]');
     if(mport&&timing.miracle){const src=window.NoahsArena3D?.getPortrait?.(event.attackerId)||
       (window.NoahsRoster?.ANIMALS?.[event.attackerId]?.art||'./assets/bear-placeholder.svg');
       mport.style.backgroundImage='url("'+src+'")';}
     const revive=overlay.querySelector('[data-ark-callin="revive"] small');
     if(revive)revive.textContent=event.reviveCard?event.reviveCard+' · 40%':'';
   }
   if(sub)sub.textContent=rehearsal?
     beat==='CONTACT'?'STAGED CONTACT · NO HP CHANGES':
     beat==='REACTION'?'OPPONENT HIT REACTION':
     beat==='FOCUS'?'A MOMENT OF STILLNESS BEFORE IMPACT':
     beat==='VICTORY'?'FOUR CAMERA ANGLES · NATIVE VICTORY CLIP':
     'SIGNATURE ATTACK · REPEATABLE MOVEMENT':panel.sub;
   // A locally supplied Forestfall cutscene already owns its soundtrack.
   // Don't play the generic 3D arena soundtrack on top of its audio.
   if(!reduce()&&!window.NoahsForestfall?.getStatus?.().playing)cueForBeat(beat,panel.solo,event);
 }
 const p=api.shot(event,elapsed,length);
 overlay.dataset.shot=p.shot;
 const solo=api.soloView?api.soloView(event,elapsed,length):null;
 const live=!reduce()&&solo?.active;
 overlay.style.setProperty('--solo-flash',live?solo.flash.toFixed(3):'0');
 overlay.style.setProperty('--solo-burst',live?solo.burst.toFixed(3):'0');
 overlay.style.setProperty('--solo-streak',live?solo.streak.toFixed(3):'0');
 // (the POV of the victim before the blow uses the same converging lines)
 const lines=live?Math.max(solo.flight||0,solo.pov||0):0;
 overlay.style.setProperty('--flight',lines.toFixed(3));
 overlay.dataset.pov=live&&solo.pov>0?'1':'';
 // (bear rebuild: the script films' speed lines have no lens ring)
 overlay.dataset.ring=live&&solo.script?'0':'';
 if(lines>0){
   const hit=window.NoahsArena3D?.getHitAnchor?.();
   if(hit&&Number.isFinite(hit.x)){overlay.style.setProperty('--fl-x',(hit.x*100).toFixed(1)+'%');overlay.style.setProperty('--fl-y',(hit.y*100).toFixed(1)+'%');}
 }
 overlay.style.setProperty('--solo-slash',live?solo.slash.toFixed(3):'0');
 overlay.dataset.strike=solo?.strike||'';
 overlay.dataset.pops=solo?.active?String(solo.pops):'0';
 // the red total shows from the landing and clears before the return cut
 // (not in the film review, which has no HUD to sit under)
 overlay.dataset.total=!rehearsal&&solo?.active&&elapsed>=timing.landAt&&elapsed<timing.returnAt?'1':'';
 // Super Miracle: the golden star falls through the strike onto the victim
 // and the blow is a cyan X-slash on it.
 overlay.style.setProperty('--star-u',live?String(solo.star||0):'0');
 overlay.style.setProperty('--star-op',live&&solo.star>0?'1':'0');
 overlay.style.setProperty('--xslash',live?String(solo.xslash||0):'0');
 if(live&&solo.xslash>0){
   const hit=window.NoahsArena3D?.getHitAnchor?.();
   if(hit&&Number.isFinite(hit.x)){overlay.style.setProperty('--hit-x',(hit.x*100).toFixed(1)+'%');overlay.style.setProperty('--hit-y',(hit.y*100).toFixed(1)+'%');}
 }
 // Technique's claw slash is drawn across the victim's body as it is hit.
 if(live&&solo.slash>0){
   const hit=window.NoahsArena3D?.getHitAnchor?.();
   if(hit&&Number.isFinite(hit.x)){overlay.style.setProperty('--hit-x',(hit.x*100).toFixed(1)+'%');overlay.style.setProperty('--hit-y',(hit.y*100).toFixed(1)+'%');}
 }
 // Damage pop, from film time (deterministic, frame-accurate in review):
 // scale .6 → 1.15 → 1 in 180 ms, drift up, fade before the return cut.
 if(solo?.active){
   // The damage tally (arcade): small equal hit numbers burst on the victim
   // as the blows land, then one big number (their sum) at the landing with
   // the bonus that lifted the red total under the health bar named under it.
   const T=api.tally?api.tally(event,timing):null;
   const popAt=()=>{const p=window.NoahsArena3D?.getPopAnchor?.();
     return {x:p&&Number.isFinite(p.x)?p.x:(event.defender===1?.7:.3),y:p&&Number.isFinite(p.y)?p.y:.35};};
   const place=(el,a,dx,dy)=>{
     if(a<90||!el.dataset.placed){const p=popAt();
       el.style.left=(Math.min(.9,Math.max(.1,p.x+dx))*100).toFixed(1)+'%';
       el.style.top=(Math.min(.8,Math.max(.12,p.y+dy))*100).toFixed(1)+'%';
       if(a>=90)el.dataset.placed='1';}
   };
   overlay.querySelectorAll('[data-ark-chip]').forEach((el,i)=>{
     const c=T?.chips?.[i];
     if(!c||reduce()){el.style.opacity='0';return;}
     const a=elapsed-c.at,life=api.TALLY_MS?.chip||420;
     if(a<0||a>=life){el.style.opacity='0';if(a<0)el.dataset.placed='';return;}
     if(el.textContent!==String(c.value))el.textContent=String(c.value);
     place(el,a,c.dx,c.dy);
     const sc=a<60?.5+.65*a/60:a<140?1.15-.15*(a-60)/80:1;
     el.style.opacity=String(a<30?a/30:a>life-140?Math.max(0,(life-a)/140):1);
     el.style.transform='translate(-50%,-50%) translateY('+(-26*a/life).toFixed(1)+'px) scale('+sc.toFixed(3)+')';
   });
   const tot=overlay.querySelector('[data-ark-total]');
   if(tot){
     const a=T?elapsed-T.totalAt:-1,life=T?.totalLife||950;
     if(!T||reduce()||a<0||a>=life){tot.style.opacity='0';if(a<0)tot.dataset.placed='';}
     else{
       if(tot.textContent!==String(T.sum))tot.textContent=String(T.sum);
       tot.dataset.n=T.label||'';
       // clear of the FOCUS GUARD! tag that hangs under the victim
       place(tot,a,0,event.focusGuard?-.09:-.02);
       const sc=a<90?.4+.9*a/90:a<200?1.3-.3*(a-90)/110:1;
       const fade=Math.min(220,life*.35);
       tot.style.opacity=String(a<40?a/40:a>life-fade?Math.max(0,(life-a)/fade):1);
       tot.style.transform='translate(-50%,-50%) translateY('+(-18*a/life).toFixed(1)+'px) scale('+sc.toFixed(3)+')';
     }
     // a white bloom behind the big number as it lands
     const w=a>=0&&a<420&&!reduce()?(a<60?a/60:1-(a-60)/360)*.5:0;
     overlay.style.setProperty('--tally-wash',w.toFixed(3));
     if(T&&!reduce()&&a>=0){const p=popAt();overlay.style.setProperty('--tally-x',(p.x*100).toFixed(1)+'%');overlay.style.setProperty('--tally-y',(p.y*100).toFixed(1)+'%');}
   }
   if(!rehearsal&&!reduce()&&T){
     // a tick per chip, a thump for the total
     T.chips.forEach((c,i)=>{if(elapsed>=c.at&&elapsed<c.at+120&&!sequence['cue_chip'+i]){sequence['cue_chip'+i]=true;window.NoahsAudio?.cue('tallyTick');}});
     if(elapsed>=T.totalAt&&elapsed<T.totalAt+200&&!sequence.cue_total){sequence.cue_total=true;window.NoahsAudio?.cue('tallyTotal');}
   }
   overlay.style.setProperty('--pop-op','0');
   // cut-ins, all from film time
   const win=(a,b,fade=120)=>elapsed<a||elapsed>=b?0:Math.min(1,(elapsed-a)/fade,(b-elapsed)/fade);
   const contactAt=timing.actionLead+timing.contact;
   const age=elapsed-(timing.landAt||0);
   // (timed on the POV of the victim when the film has one: arcade 22.75-23.25 s)
   const pw=api.povWindow?.(timing),fw=pw?[pw[0]+40,pw[1]]:[contactAt-520,contactAt];
   overlay.style.setProperty('--callin-focus',!reduce()&&event.focusGuard?win(fw[0],fw[1],70).toFixed(3):'0');
   // with a Resurrection the guard tag clears before the 0-HP hold
   overlay.style.setProperty('--callin-guard',event.focusGuard?win(timing.landAt+120,timing.landAt+(event.resurrected?620:1100)).toFixed(3):'0');
   // one sting per cut-in, the first frame it shows (never in the review)
   if(!rehearsal&&!reduce()){
     const cue=(name,on)=>{if(on&&!sequence['cue_'+name]){sequence['cue_'+name]=true;window.NoahsAudio?.cue(name);}};
     cue('goldChange',event.goldChange&&elapsed>=timing.titleIn+(timing.gold?900:200)&&elapsed<timing.actionLead);
     cue('focus',event.focusGuard&&elapsed>=fw[0]&&elapsed<fw[1]);
     cue('focusGuard',event.focusGuard&&elapsed>=timing.landAt+120&&elapsed<timing.returnAt);
     cue('resurrect',event.resurrected&&timing.bannerAt!=null&&elapsed>=timing.bannerAt&&elapsed<timing.returnAt);
   }
   // Card effects that fired, each called out on its owner's side when it
   // happens: a tie won, Focus Guard pierced, a hit cut by a guard card.
   if(!sequence.cardCalls){
     const S=api.DISPLAY_SCALE||1,calls=[];
     // over the title, one after another: what decided or boosted the clash
     const title=[];
     if(event.ultimate)title.push({side:event.attacker,name:'ULTIMATE',text:event.ultimateName||'SPECIAL SKILL'});
     if(event.match)title.push({side:event.attacker,name:'MATCH',text:'MIRACLE ×1.3'});
     if(event.tieBreak)title.push({side:event.attacker,name:event.tieBreak,text:'TIE BROKEN'});
     if(event.zeroReversal!=null)title.push({side:event.attacker,name:'ZERO REVERSAL',text:'THEIR NUMBER TURNED BACK'});
     if(event.doubled?.[event.attacker])title.push({side:event.attacker,name:'ALL DOUBLING',text:'NUMBER ×2'});
     if(event.passive)title.push({side:event.attacker,name:event.passive,text:'+'+Math.round((event.mult?.ability-1)*100)+'% DAMAGE'});
     const span=title.length>1?Math.max(650,Math.round(1300/title.length)):1300;
     title.forEach((c,k)=>calls.push({...c,from:timing.titleIn+k*span,to:timing.titleIn+(k+1)*span}));
     if(event.pierced)calls.push({from:contactAt-520,to:contactAt+260,side:event.attacker,name:event.pierced,text:'PIERCES FOCUS GUARD'});
     // after the landing: a guard card, then what this hit sets up next
     let t=timing.landAt+(event.focusGuard?560:120);
     if(event.cardGuard){const to=timing.landAt+(event.resurrected?620:1250);
       calls.push({from:t,to,side:event.defender,name:event.cardGuard.name,text:'−'+Math.round(event.cardGuard.amount*S)});t=to;}
     if(event.jam){calls.push({from:t,to:t+900,side:event.attacker,name:event.jam.name,text:'SLOT JAMMER NEXT SPIN'});t+=900;}
     if(event.surge){calls.push({from:t,to:t+900,side:event.surge.player,name:event.surge.name,text:'ALL BIG NEXT SPIN'});t+=900;}
     sequence.cardCalls=calls;
   }
   // Miracle film beats (film time): burst glow, title card in/out, star
   // flare, MIRACLE!! cut-in through the blast, one sting per beat
   const mir=live?solo.mir:null;
   overlay.dataset.mirType=timing.miracle?timing.miracleType:'';
   overlay.dataset.mirPhase=mir?mir.phase:live&&solo.blast>0?'blast':'';
   const mk=mir?.k||0,ml=mir?.local||0;
   overlay.style.setProperty('--mir-glow',mir?.phase==='burst'?Math.min(1,ml/250).toFixed(3):mir?.phase==='title'?Math.max(0,1-ml/200).toFixed(3):'0');
   overlay.style.setProperty('--mir-title',mir?.phase==='title'?Math.min(1,ml/160).toFixed(3):'0');
   overlay.style.setProperty('--mir-title-out',mir?.phase==='title'?Math.max(0,(ml-(1600-380))/380).toFixed(3):'0');
   overlay.style.setProperty('--mir-star',mir?.phase==='flash'?mk.toFixed(3):'0');
   overlay.style.setProperty('--mir-cut',timing.miracle&&!reduce()?win(timing.launchAt+60,timing.launchAt+(api.MIRACLE_BLAST_MS||1200),90).toFixed(3):'0');
   if(!rehearsal&&!reduce()&&timing.miracle){
     const cue=(name,on)=>{if(on&&!sequence['cue_m'+name]){sequence['cue_m'+name]=true;window.NoahsAudio?.cue(name);}};
     cue('cinemaMiracle',mir?.phase==='title');cue('miracleRise',mir?.phase==='pillar');
     cue('miracleStar',mir?.phase==='flash'&&mk>.1);cue('miracleRumble',mir?.phase==='sky');
     cue('miracleBoom',mir?.phase==='strike'&&mk>.55);cue('impact',live&&solo.blast>0);
   }
   // the barrage band (Shark Breach Strike)
   overlay.style.setProperty('--barrage',live&&solo.barrage>0&&!reduce()?solo.barrage.toFixed(3):'0');
   overlay.dataset.barrageDir=event.attacker===0?'right':'left';
   if(!rehearsal&&!reduce()&&live&&solo.barrage>0&&!sequence.cue_barrage){sequence.cue_barrage=true;window.NoahsAudio?.cue('cinemaRush');}
   // Gold Change art beats (film time)
   const gc=live?solo.gold:null,gk=gc?.k||0,gl=gc?.local||0;
   overlay.dataset.gcWave=timing.gold?timing.goldWave:'';
   overlay.dataset.gcPhase=gc?gc.phase:'';
   overlay.style.setProperty('--gc-splash',gc?.phase==='splash'?Math.min(1,gl/90).toFixed(3):'0');
   overlay.style.setProperty('--gc-splash-k',gc?.phase==='splash'?gk.toFixed(3):'0');
   overlay.style.setProperty('--gc-title',gc?.phase==='gold'?Math.min(1,Math.max(0,(gl-120)/160)).toFixed(3):'0');
   overlay.style.setProperty('--gc-title-out',gc?.phase==='gold'?Math.max(0,(gk-.8)/.12).toFixed(3):'0');
   overlay.style.setProperty('--gc-wave',gc?.phase==='wave'?gk.toFixed(3):'0');
   overlay.style.setProperty('--gc-cross',gc?.phase==='cross'?gk.toFixed(3):'0');
   if(!rehearsal&&!reduce()&&timing.gold){
     const cue=(name,on)=>{if(on&&!sequence['cue_g'+name]){sequence['cue_g'+name]=true;window.NoahsAudio?.cue(name);}};
     cue('cinemaFocus',gc?.phase==='splash');cue('miracleRise',gc?.phase==='power'&&gk>.15);
     cue('cinemaRush',gc?.phase==='wave');cue('impact',gc?.phase==='hit');cue('miracleBoom',gc?.phase==='cross'&&gk>.45);
   }
   const call=reduce()?null:sequence.cardCalls.find(c=>elapsed>=c.from&&elapsed<c.to)||null;
   const plate=overlay.querySelector('[data-ark-callin="card"]');
   if(plate){
     const key=call?call.name+call.text:'';
     if(plate.dataset.key!==key){plate.dataset.key=key;plate.querySelector('b').textContent=call?call.name+'!':'';
       plate.querySelector('small').textContent=call?call.text:'';plate.dataset.side=call?String(call.side):'';}
     overlay.style.setProperty('--callin-card',call?win(call.from,call.to,90).toFixed(3):'0');
     if(call&&!rehearsal&&!sequence['cue_card'+call.name]){sequence['cue_card'+call.name]=true;window.NoahsAudio?.cue('focusGuard');}
   }
   // over the attacker's roar, fading on the cut back to the two-shot (arcade 391.3-393.1 s)
   overlay.style.setProperty('--callin-revive',event.resurrected&&timing.bannerAt!=null?win(timing.bannerAt,timing.returnAt+280,160).toFixed(3):'0');
   // where the victim lands: the guard / revive tags sit under it
   const anchor=age>=0&&age<api.SOLO_MS.pop?window.NoahsArena3D?.getPopAnchor?.():null;
   if(anchor&&Number.isFinite(anchor.x)&&Number.isFinite(anchor.y)){
     overlay.style.setProperty('--pop-x',(Math.min(.88,Math.max(.12,anchor.x))*100).toFixed(1)+'%');
     overlay.style.setProperty('--pop-top',(Math.min(.8,Math.max(.15,anchor.y))*100).toFixed(1)+'%');
     overlay.dataset.popAnchored='1';
   }else if(age<0)overlay.dataset.popAnchored='';
 }
 // During the attack film the arena HUD steps away (as in the reference),
 // returning with the HP drain when the film cuts back to the arena.
 const film=(Boolean(solo?.active)&&['TITLE','ATTACK','CONTACT','BARRAGE','COMBO','LAUNCH','PHENOMENON','GOLDART'].includes(p.beat))||p.beat==='VICTORY';
 const layoutRoot=ui.querySelector('.ark-reference-layout');
 if(layoutRoot){if(film)layoutRoot.dataset.soloFilm='1';else delete layoutRoot.dataset.soloFilm;}
 overlay.dataset.move=event.move;
 overlay.dataset.winner=event.attackerId;
 if(lastShot!==p.shot){
   lastShot=p.shot;
   if(!reduce()&&!window.NoahsForestfall?.getStatus?.().playing&&
      p.beat==='ATTACK'&&(p.shot==='rush'||p.shot==='sweep'))
     window.NoahsAudio?.cue('cinemaRush');
 }
 // A real animal vocal should start when the mouth opens, not at the
 // beginning of the camera's fourth angle. The result appears after the
 // howl so it doesn't drown out the actual celebration.
 const howl=p.beat==='VICTORY'&&event.attackerId==='bear'?
   api.bearHowl(p.local):null;
 overlay.dataset.howlPhase=howl?.phase||'none';
 if(p.beat==='VICTORY'&&!reduce()&&!window.NoahsForestfall?.getStatus?.().playing){
   if(p.local>=api.VICTORY_HOWL_CUE_MS&&!howlCued){
     if(event.attackerId==='moose')window.NoahsAudio?.cue('mooseBellow');
     else if(event.attackerId==='shark')window.NoahsAudio?.cue('sharkThrash');
     else window.NoahsAudio?.cue('bearHowl');
     howlCued=true;
   }
   // the Moose bellows again at the top of its rear-up (runtime mooseVictory)
   if(event.attackerId==='moose'&&p.local>=2300+640&&!sequence.rearCued){
     window.NoahsAudio?.cue('mooseBellow');sequence.rearCued=true;
   }
   // REMATCH / MODE SELECT fade in 1.2 s after the banner, over the held winner
   const vr=ui.querySelector('.ark-reference-layout');
   if(vr&&!rehearsal)vr.dataset.vicControls=p.local>=api.VICTORY_BANNER_MS+1200?'1':'';
   if(p.local>=api.VICTORY_BANNER_MS&&!winCued){
     window.NoahsAudio?.cue('cinemaWin');
     winCued=true;
   }
 }
 // Reference win: a dark dip, PERFECT! (only if the winner is unhurt)
 // slams in, "You win!" under it, then a sky-coloured outro holds it.
 const vic=p.beat==='VICTORY'?p.local:-1;
 const perfect=Boolean(event.perfect);
 const youAt=perfect?api.VICTORY_BANNER_MS:0;
 const slam=age=>age<0?{s:2,o:0}:age<160?{s:2-1.12*age/160,o:Math.min(1,age/60)}:
   age<240?{s:.88+.12*(age-160)/80,o:1}:{s:1,o:1};
 const pf=slam(perfect?vic:-1),yw=slam(vic>=0?vic-youAt:-1);
 overlay.style.setProperty('--perfect-s',pf.s.toFixed(3));overlay.style.setProperty('--perfect-o',pf.o.toFixed(3));
 overlay.style.setProperty('--youwin-s',yw.s.toFixed(3));overlay.style.setProperty('--youwin-o',yw.o.toFixed(3));
 overlay.style.setProperty('--vic-dark',vic<0?'0':(vic<90?vic/90*.7:Math.max(0,.7-(vic-90)/260*.7)).toFixed(3));
 const cam=p.beat==='VICTORY'?api.camera(event,elapsed,length):null;
 overlay.style.setProperty('--outro',String(cam?.outro||0));
 overlay.dataset.result=vic>=youAt?'visible':'hidden';
 const winner=overlay.querySelector('[data-ark-cinema-winner]');
 if(winner)winner.textContent='';
 const you=overlay.querySelector('[data-ark-youwin]');
 if(you&&vic>=0)you.textContent=event.mode==='DUEL'?'P'+(event.attacker+1)+' wins!':
   event.mode==='SOLO'&&event.attacker!==0?'You lose…':'You win!';
 overlay.dataset.perfect=perfect?'1':'';
 const root=ui.querySelector('.ark-reference-layout');
 if(elapsed>=timing.total){
   sequence.done=true;
   // Keep the final winning Bear in view until the user presses Stop.
   // 'done' previously stripped the victory stamp as soon as the review
   // finished, exposing leftover move text instead of the triumphant end.
   const holdWinner=rehearsal&&event.finished;
   if(root){
     root.classList.toggle('ark-cinematic-active',holdWinner);
     root.classList.toggle('ark-cinematic-done',!holdWinner);
   }
   overlay.dataset.beat=holdWinner?'victory':'done';
   if(holdWinner)stage.dataset.cineBeat='victory';
 }else{
   if(root){root.classList.add('ark-cinematic-active');root.classList.remove('ark-cinematic-done');}
 }
 const lock=overlay.querySelector('[data-ark-cinema-lock]');
 if(lock){
   if(slotStamp&&now<stampUntil){lock.textContent=slotStamp;lock.classList.add('ark-is-visible');}
   else lock.classList.remove('ark-is-visible');
 }
 if(!sequence.done&&!document.hidden)timer=requestAnimationFrame(draw);
}
window.addEventListener('arkade:screenchange',sync);
window.addEventListener('arkade:bearreviewchange',sync);
window.addEventListener('arkade:reelstop',e=>{
  const data=e.detail||{};
  const locked=data.value==='MARK'?'✦':String(data.value??'');
  slotStamp=(data.phase==='ATTACK'?'ATTACK':'POWER')+' REEL  ·  '+locked+'  ·  LOCKED';
  stampUntil=performance.now()+420;
  if(onBattle()&&sequence&&overlay?.isConnected)draw();
});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&sequence&&!sequence.done){
   sequence.started=performance.now()-sequence.elapsed;
   if(!timer)timer=requestAnimationFrame(draw);
 }else if(document.hidden&&timer){cancelAnimationFrame(timer);timer=0;}
});
window.NoahsCinematics=Object.freeze({
 getState(){if(!sequence)return null;
   return {event:sequence.event,elapsed:sequence.elapsed,done:sequence.done,
     nativeLength:sequence.nativeLength};
 },
 sync,
 getOverlayState:()=>({active:!!sequence,beat:lastBeat,done:!!sequence?.done})
});
})();
