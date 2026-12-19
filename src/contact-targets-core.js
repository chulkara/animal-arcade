/* Authored contact targets: every strike lands on a chosen spot of the victim.
 *
 * Idea (Shopify's 2026 BFCM skate game predicts the landing and snaps the
 * trick to its best spot): instead of parking the attacker by whatever bone
 * of the raw clip happens to lead, each move names the part of the attacker
 * that strikes (paw, jaws, antlers, hooves, tail) and the part of the victim
 * it lands on (neck, shoulder, chest, back...). The runtime measures both on
 * the live skeletons at the contact frame and this module works out how far
 * to slide the attacker so the strike meets the spot, within tight limits,
 * never pushing bodies further into each other than the old placement did.
 *
 * Pure data + math (no THREE, no DOM): points are plain {x,y,z} in world
 * metres; `dir` is the attack direction along x (+1 slot 0, -1 slot 1).
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NoahsContactTargets=api;
})(typeof window==='object'?window:null,function(){
'use strict';

// ── Body parts, per species ────────────────────────────────────────────────
// A part is the surface of the skinned mesh whose vertices are mostly bound
// to these bones (the runtime samples it), or a rigid mesh hung on a bone
// (`mesh`: the Moose's antlers are a separate mesh on RigHead, no bones).
// `ref` = the bone that stands for the part when no surface can be sampled.
// Bone names are the rigs' own (logged from the packed FBX/GLB, 2026-12-18):
// Bear/Moose share the pack's Rig* names (Moose: RigJaw1, 3-bone neck/legs,
// no digit bones); the Shark is Rigify (DEF-*; RigHead/RigJaw are loader aliases).
const PARTS=Object.freeze({
  bear:Object.freeze({
    jaws:Object.freeze({ref:'RigHead',bones:['RigHead','RigJaw','RigTongue_1','RigTongue_2','RigTongue_3']}),
    pawL:Object.freeze({ref:'RigLFLegDigit11',bones:['RigLFLegDigit11','RigLFLegAnkle']}),
    pawR:Object.freeze({ref:'RigRFLegDigit11',bones:['RigRFLegDigit11','RigRFLegAnkle']}),
    head:Object.freeze({ref:'RigHead',bones:['RigHead','RigJaw']}),
    neck:Object.freeze({ref:'RigNeck2',bones:['RigNeck1','RigNeck2']}),
    shoulder:Object.freeze({ref:'RigChest',bones:['RigChest','RigLFLeg1','RigRFLeg1']}),
    chest:Object.freeze({ref:'RigChest',bones:['RigChest']}),
    flank:Object.freeze({ref:'RigSpine2',bones:['RigSpine1','RigSpine2']}),
    back:Object.freeze({ref:'RigSpine2',bones:['RigSpine1','RigSpine2','RigChest']})
  }),
  moose:Object.freeze({
    antlers:Object.freeze({ref:'RigHead',mesh:'Chifre_Moose'}),
    brow:Object.freeze({ref:'RigHead',bones:['RigHead']}),
    hoofL:Object.freeze({ref:'RigLFLegAnkle',bones:['RigLFLegAnkle','RigLFLeg3']}),
    hoofR:Object.freeze({ref:'RigRFLegAnkle',bones:['RigRFLegAnkle','RigRFLeg3']}),
    head:Object.freeze({ref:'RigHead',bones:['RigHead','RigJaw1']}),
    // a moose is tall: its neck and head targets sit high (head bone ~1.8 m)
    neck:Object.freeze({ref:'RigNeck2',bones:['RigNeck1','RigNeck2','RigNeck3']}),
    shoulder:Object.freeze({ref:'RigChest',bones:['RigChest','RigLFLeg1','RigRFLeg1']}),
    chest:Object.freeze({ref:'RigChest',bones:['RigChest','RigNeck1']}),
    flank:Object.freeze({ref:'RigSpine2',bones:['RigSpine1','RigSpine2']}),
    back:Object.freeze({ref:'RigSpine2',bones:['RigSpine1','RigSpine2','RigChest']})
  }),
  shark:Object.freeze({
    jaws:Object.freeze({ref:'DEF-spine008_099',bones:['DEF-jaw_0104','DEF-jaw001_0102','DEF-jaw002_0109','DEF-jaw003_0107','DEF-spine008_099']}),
    tail:Object.freeze({ref:'DEF-spine_0144',bones:['DEF-spine_0144','DEF-spine001_0143','DEF-back_finBBk_048','DEF-back_finB001Bk_049','DEF-back_finTBk_051','DEF-back_finT001Bk_052','DEF-back_finT002Bk_053']}),
    head:Object.freeze({ref:'DEF-spine008_099',bones:['DEF-spine008_099','DEF-spine007_0113','DEF-jaw_0104','DEF-jaw001_0102','DEF-jaw003_0107']}),
    neck:Object.freeze({ref:'DEF-spine007_0113',bones:['DEF-spine007_0113']}),
    shoulder:Object.freeze({ref:'DEF-spine005_0139',bones:['DEF-spine007_0113','DEF-spine005_0139','DEF-side_finL_0122','DEF-side_finR_0133']}),
    chest:Object.freeze({ref:'DEF-spine007_0113',bones:['DEF-spine007_0113','DEF-spine005_0139']}),
    flank:Object.freeze({ref:'DEF-spine004_0140',bones:['DEF-spine004_0140','DEF-spine005_0139','DEF-spine003_0141','DEF-side_finL_0122','DEF-side_finR_0133']}),
    back:Object.freeze({ref:'DEF-spine004_0140',bones:['DEF-spine004_0140','DEF-spine003_0141','DEF-top_fin_088','DEF-top_fin001_089']})
  })
});
// Bones that stand for each body's mass (fallback for the guard when no
// surface can be sampled).
const CORE=Object.freeze({
  bear:Object.freeze(['RigPelvis','RigSpine1','RigSpine2','RigChest','RigNeck1','RigNeck2','RigHead']),
  moose:Object.freeze(['RigPelvis','RigSpine1','RigSpine2','RigChest','RigNeck1','RigNeck2','RigNeck3','RigHead']),
  shark:Object.freeze(['DEF-spine003_0141','DEF-spine004_0140','DEF-spine005_0139','DEF-spine007_0113','DEF-spine008_099'])
});

// ── The authored table ─────────────────────────────────────────────────────
// strike: the attacker's part(s) that land the blow (several = whichever
// leads at the contact frame); target: the victim's part, by name (each
// species maps it to its own bones above); sink: metres the strike presses
// into the victim's surface (fur/skin give), × the attacker's film scale.
// fwd (optional): this move's own cap on stepping in (m, × scale), where the
// rig check showed the bodies crowding before the strike could land.
const T=(strike,target,sink,note,fwd)=>Object.freeze({strike:Object.freeze([].concat(strike)),target,sink,note,...(fwd!=null?{fwd}:{})});
const TABLE=Object.freeze({
  bear:Object.freeze({
    G:T(['jaws','pawL','pawR'],'neck',.04,'Bull Rush pounce: forepaws high, jaws open, onto the neck/shoulder'),
    T:T('pawR','shoulder',.04,'Claw Swipe: the raking right forepaw across the shoulder/flank'),
    // (the neck sits behind the antlers: reaching it buried the Bear's head in
    // the Moose's; even the head target put the two heads one behind the other
    // from the lens, so this one only steps in a little)
    P:T(['pawL','pawR'],'head',.05,'High Paw Strike: the leading forepaw down onto the head',.15),
    S:T('pawR','head',.04,'Twin Maul: the right hook (the furthest-reaching one) to the head'),
    // the PAID Bear's takes (premium films, cinematics PREMIUM_FILMS), keyed by clip
    biteForward:T('jaws','neck',.05,'premium lunging bite: jaws into the neck'),
    meleeLeft:T(['pawL','pawR'],'shoulder',.04,'premium rear + left paw brought down on the shoulder'),
    swingClaws:T(['pawL','pawR'],'shoulder',.04,'premium four-paw claw rake'),
    swingForward:T(['pawL','pawR'],'head',.05,'premium two-paw overhead slam onto the head',.15),
    knockDown:T(['pawL','pawR'],'head',.05,'premium tall knock-down slam onto the head',.15),
    knockDownBite:T('jaws','neck',.05,'premium low lunging bite'),
    melee4:T(['pawL','pawR'],'head',.04,'premium four-swipe flurry: the leading paw to the head'),
    jumpDown:T(['pawL','pawR'],'neck',.05,'premium pounce out of the sky: forepaws onto the neck',.2)
  }),
  moose:Object.freeze({
    G:T(['antlers','brow'],'chest',.06,'Antler charge: antler tips / forehead into the chest'),
    T:T('antlers','shoulder',.05,'Antler Sweep: the rack raking across the shoulder/flank'),
    P:T(['hoofL','hoofR'],'back',.03,'Rear Stomp: both forehooves down onto the shoulders/back'),
    S:T('antlers','back',.05,'Leap Drive: antlers driven down onto the back')
  }),
  shark:Object.freeze({
    G:T('jaws','flank',.05,'Ramming Bite: jaws into the flank'),
    T:T('tail','flank',.04,'Tail Lash: the tail tip across the side'),
    P:T('jaws','back',.05,'Breach Strike: jaws down onto the back'),
    S:T('jaws','neck',.05,'Deep-Sea Frenzy: jaws at the neck')
  })
});
// Combo blows (cinematics COMBO_KINDS): which of the film's combo moves lands
// each beat's hit. The blow then uses that move's own table entry. Blows on a
// falling/tossed victim (`aerial`) only move the spark: the attacker is never
// slid under a body in the air.
const COMBO_BLOWS=Object.freeze({
  'launcher:up':Object.freeze({role:'up'}),
  'launcher:smash':Object.freeze({role:'blow',aerial:true}),
  'rush:hit2':Object.freeze({role:'up'}),
  'rush:final':Object.freeze({role:'blow'}),
  'passes:slam1':Object.freeze({role:'pass',aerial:true}),
  'passes:slam2':Object.freeze({role:'blow',aerial:true})
});
// Correction limits (metres at film scale 1; × the attacker's scale):
// along the approach axis only: sideways slides let one head pass behind the
// other (it read as buried from the lens, Bear P 2026-12-18), never up or down
// (grounded bodies), and anything past `absurd` is a measuring error.
const LIMITS=Object.freeze({fwd:.9,back:.9,lateral:0,up:0,down:0,absurd:2.2,combo:.45});
// The separation guard works on the SURFACES of the bodies' masses (head,
// neck, chest: `GUARD_PARTS`, never the striking limb or the antlers). It
// measures PENETRATION along the attack: how far any attacker skin point has
// passed the first victim skin point lined up with it (within `band` across
// the approach). The solve may not make that deeper than the old placement
// did, nor deeper than `SEPARATION` (a fur-deep touch) where the old
// placement had none, so a head never sinks into the other body. (Bone
// distances missed the muzzles, ~0.6 m past the head bones, and a closest-
// distance test reads 0 once two clouds touch, so it could not tell a touch
// from a head buried in a neck: both happened on the first rig pass.)
const SEPARATION=.05;
const BAND=.4;
const GUARD_PARTS=Object.freeze(['head','neck','chest']);
const HEAD_STRIKES=Object.freeze(['jaws','brow','head']);

const MOVES=Object.freeze(['G','T','P','S']);
function spec(attackerId,move,victimId){
  const row=TABLE[attackerId]?.[move];
  if(!row)return null;
  const own=PARTS[attackerId],vic=PARTS[victimId];
  if(!own||!vic||!vic[row.target])return null;
  const strike=row.strike.map(name=>own[name]?{name,...own[name]}:null).filter(Boolean);
  if(!strike.length)return null;
  return Object.freeze({attackerId,move,victimId,strike,target:Object.freeze({name:row.target,...vic[row.target]}),
    sink:row.sink,note:row.note,limits:Object.freeze(row.fwd!=null?{fwd:row.fwd}:{}),
    // a bite strikes WITH the head: the attacker's head can't be kept out of the victim then
    guard:Object.freeze(strike.every(p=>HEAD_STRIKES.includes(p.name))?GUARD_PARTS.filter(g=>g!=='head'):GUARD_PARTS)});
}
// The blow of a combo beat ('launcher:up', 'rush:final'...), given the film's
// combo moves ({up,blow,pass}); null for beats without a blow.
function comboSpec(attackerId,beat,comboMoves,victimId){
  const b=COMBO_BLOWS[beat];if(!b)return null;
  const move=(comboMoves||{})[b.role]||{up:'T',blow:'P',pass:'S'}[b.role];
  const s=spec(attackerId,move,victimId);
  return s?Object.freeze({...s,beat,aerial:Boolean(b.aerial)}):null;
}

// ── Geometry helpers (plain objects) ───────────────────────────────────────
const fin=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const len=v=>Math.hypot(v.x,v.y,v.z);
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
// The tip of a striking part: the sampled surface point that leads along the
// attack direction (the first thing to touch as it comes in).
function strikeTip(points,dir){
  let best=null;
  for(const p of points||[])if(fin(p)&&(!best||p.x*dir>best.x*dir))best=p;
  return best;
}
// Where that tip lands on the victim's part: of the part's surface points
// lined up with the tip across the approach axis (within the closest cross
// distance + `band`), the first one met coming from the attacker's side.
function landingSpot(points,tip,dir,band=.12){
  if(!fin(tip))return null;
  const pts=(points||[]).filter(fin);if(!pts.length)return null;
  const cross=p=>Math.hypot(p.y-tip.y,p.z-tip.z);
  let near=Infinity;for(const p of pts)near=Math.min(near,cross(p));
  let best=null;
  for(const p of pts)if(cross(p)<=near+band&&(!best||p.x*dir<best.x*dir))best=p;
  return best;
}
// The leading part of several candidates: the one whose tip is furthest along.
function leadingPart(tips,dir){
  let best=-1;
  tips.forEach((t,i)=>{if(fin(t)&&(best<0||t.x*dir>tips[best].x*dir))best=i;});
  return best;
}
// How far apart two sets of core points are (closest pair).
function minDistance(a,b,shift={x:0,y:0,z:0}){
  let d=Infinity;
  for(const p of a||[])if(fin(p))for(const q of b||[])if(fin(q))
    d=Math.min(d,Math.hypot(p.x+shift.x-q.x,p.y+shift.y-q.y,p.z+shift.z-q.z));
  return d;
}

// ── The solver ─────────────────────────────────────────────────────────────
// strike: the strike tip at the contact frame; target: the landing spot on
// the victim; dir: ±1; sink: press-in (m); scale: attacker film scale.
// Returns the pivot offset {x,y,z} to ADD to the current (old) placement,
// or ok:false (offset 0) when bones are missing or the correction is absurd.
function solve({strike,target,dir=1,sink=0,scale=1,limits=LIMITS}={}){
  const L={...LIMITS,...limits};
  if(!fin(strike)||!fin(target)||!(dir===1||dir===-1))
    return Object.freeze({ok:false,reason:'missing',offset:Object.freeze({x:0,y:0,z:0}),gapBefore:null,gapAfter:null,clamped:false});
  const s=Number.isFinite(scale)&&scale>0?scale:1;
  const want={x:target.x-strike.x+dir*sink*s,y:target.y-strike.y,z:target.z-strike.z};
  const gapBefore=len(sub(target,strike));
  if(len(want)>L.absurd*s)
    return Object.freeze({ok:false,reason:'absurd',offset:Object.freeze({x:0,y:0,z:0}),gapBefore,gapAfter:gapBefore,clamped:false,raw:Object.freeze(want)});
  // along the approach axis: forward (toward the victim) up to fwd, back up to back
  const along=clamp(want.x*dir,-L.back*s,L.fwd*s);
  const offset={x:along*dir||0,y:clamp(want.y,-L.down*s,L.up*s)||0,z:clamp(want.z,-L.lateral*s,L.lateral*s)||0};
  const clamped=Math.abs(offset.x-want.x)>1e-9||Math.abs(offset.y-want.y)>1e-9||Math.abs(offset.z-want.z)>1e-9;
  const moved={x:strike.x+offset.x,y:strike.y+offset.y,z:strike.z+offset.z};
  return Object.freeze({ok:true,reason:clamped?'clamped':'solved',offset:Object.freeze(offset),raw:Object.freeze(want),
    gapBefore,gapAfter:len(sub(target,moved)),clamped});
}
// How deep the attacker's points have passed into the victim's along the
// attack (max over attacker points of how far past the first victim point in
// line with it; negative = still short of it; -Infinity = nothing in line).
function penetration(att,vic,dir=1,shift={x:0,y:0,z:0},band=BAND){
  let depth=-Infinity;
  for(const a0 of att||[]){
    if(!fin(a0))continue;
    const a={x:a0.x+shift.x,y:a0.y+shift.y,z:a0.z+shift.z};
    let first=Infinity;
    for(const v of vic||[])if(fin(v)&&Math.hypot(v.y-a.y,v.z-a.z)<=band)first=Math.min(first,v.x*dir);
    if(first<Infinity)depth=Math.max(depth,a.x*dir-first);
  }
  return depth;
}
// The body-separation guard: scale the offset back (toward the old placement)
// until the attacker's guard points are no deeper into the victim's than
// SEPARATION × scale (a fur-deep touch). If the old placement itself was
// deeper, the attacker backs off along the approach (up to `back`) until the
// bodies only touch: the separation outranks the strike's target, so the
// result is never deeper than the old placement. Pure; bisects.
function guard({offset,attackerCore,victimCore,dir=1,scale=1,separation=SEPARATION,band=BAND,back=LIMITS.back}={}){
  const zero={x:0,y:0,z:0};
  if(!offset||!attackerCore?.length||!victimCore?.length)return Object.freeze({offset:Object.freeze({...(offset||zero)}),k:1,limited:false,before:null,after:null});
  const b=band*scale;
  const before=penetration(attackerCore,victimCore,dir,zero,b);
  const allow=separation*scale;
  if(before>allow+1e-6){
    // already too deep at the old placement: back off straight along the approach
    const out=t=>penetration(attackerCore,victimCore,dir,{x:-dir*t,y:0,z:0},b);
    const max=back*scale;let lo=0,hi=max;
    if(out(max)>allow+1e-6)lo=max;
    else for(let i=0;i<24;i++){const m=(lo+hi)/2;if(out(m)<=allow+1e-6)hi=m;else lo=m;}
    const t=out(max)>allow+1e-6?max:hi;
    // the solve already wanted to back off at least that far: keep it
    if(offset.x*dir<=-t&&penetration(attackerCore,victimCore,dir,offset,b)<=allow+1e-6)
      return Object.freeze({offset:Object.freeze({...offset}),k:1,limited:false,before,after:penetration(attackerCore,victimCore,dir,offset,b)});
    return Object.freeze({offset:Object.freeze({x:-dir*t,y:0,z:0}),k:0,limited:true,backed:t,before,after:out(t)});
  }
  const at=k=>penetration(attackerCore,victimCore,dir,{x:offset.x*k,y:offset.y*k,z:offset.z*k},b);
  if(at(1)<=allow+1e-6)return Object.freeze({offset:Object.freeze({...offset}),k:1,limited:false,before,after:at(1)});
  let lo=0,hi=1;
  for(let i=0;i<24;i++){const m=(lo+hi)/2;if(at(m)<=allow+1e-6)lo=m;else hi=m;}
  const k=lo;
  return Object.freeze({offset:Object.freeze({x:offset.x*k,y:offset.y*k,z:offset.z*k}),k,limited:true,before,after:at(k)});
}
// Per-frame keep-out for the beat after the blow (the clips keep moving):
// how far to back the attacker off along the approach so its guard points are
// no deeper than `separation` (0 = already clear). Pure; bisects to ~1 cm.
function backOff({attackerCore,victimCore,dir=1,scale=1,separation=SEPARATION,band=BAND,max=LIMITS.back,steps=12}={}){
  if(!attackerCore?.length||!victimCore?.length)return 0;
  const b=band*scale,allow=separation*scale,m=max*scale;
  const at=t=>penetration(attackerCore,victimCore,dir,{x:-dir*t,y:0,z:0},b);
  if(at(0)<=allow+1e-6)return 0;
  if(at(m)>allow+1e-6)return m;
  let lo=0,hi=m;
  for(let i=0;i<steps;i++){const mid=(lo+hi)/2;if(at(mid)<=allow+1e-6)hi=mid;else lo=mid;}
  return hi;
}
// A combo's ground blow (2026-12-18 contact-gap fix): the step for the
// PREDICTED contact pose (tip + guard points of the pose that lands). The
// table's target comes first; if the body-separation guard leaves the strike
// clearly short of it (a paw raking low under the Moose's head can't reach its
// shoulder without the Bear's head going through the Moose's), the first body
// surface the strike meets instead (head / neck / chest...) is used when that
// lands clearly closer. candidates: [{name, points}], table target first.
// Returns {name, spot, offset, gapBefore, gapAfter, along, want, guarded} or null.
function comboStep({tip,candidates,dir=1,sink=0,scale=1,victimScale=1,attackerCore,victimCore,limit=LIMITS.combo}={}){
  if(!fin(tip))return null;
  let best=null;
  for(const c of candidates||[]){
    const spot=landingSpot(c.points,tip,dir,.12*victimScale);if(!spot)continue;
    const r=solve({strike:tip,target:spot,dir,sink,scale,limits:{fwd:limit,back:limit,lateral:0}});
    if(!r.ok)continue;
    const g=guard({offset:r.offset,attackerCore,victimCore,dir,scale:(scale+victimScale)/2,back:limit*scale/((scale+victimScale)/2)});
    const moved={x:tip.x+g.offset.x,y:tip.y+g.offset.y,z:tip.z+g.offset.z};
    const res={name:c.name,spot,offset:g.offset,gapBefore:r.gapBefore,gapAfter:len(sub(spot,moved)),
      along:(spot.x-tip.x)*dir,want:r.offset.x*dir,guarded:g.limited};
    if(!best||res.gapAfter<best.gapAfter-.1*victimScale)best=res;
  }
  return best?Object.freeze(best):null;
}
// One call: choose the strike tip (leading part), the landing spot, solve, guard.
// parts: [{name, points:[...]}] for the strike candidates; targetPoints: the
// victim part's surface points; cores: {attacker:[...], victim:[...]}.
function place({parts,targetPoints,dir,sink=0,scale=1,victimScale=1,cores,limits}={}){
  const tips=(parts||[]).map(p=>strikeTip(p.points,dir));
  const i=leadingPart(tips,dir);
  if(i<0)return Object.freeze({ok:false,reason:'missing',offset:Object.freeze({x:0,y:0,z:0}),part:null,tip:null,spot:null,gapBefore:null,gapAfter:null});
  const tip=tips[i],spot=landingSpot(targetPoints,tip,dir,.12*victimScale);
  const r=solve({strike:tip,target:spot,dir,sink,scale,limits});
  if(!r.ok)return Object.freeze({...r,part:parts[i].name,tip,spot});
  const g=guard({offset:r.offset,attackerCore:cores?.attacker,victimCore:cores?.victim,dir,scale:(scale+victimScale)/2,back:(limits?.back??LIMITS.back)*scale/((scale+victimScale)/2)});
  const moved={x:tip.x+g.offset.x,y:tip.y+g.offset.y,z:tip.z+g.offset.z};
  return Object.freeze({...r,offset:g.offset,guarded:g.limited,guardK:g.k,
    reason:g.limited?'guarded':r.reason,gapAfter:len(sub(spot,moved)),
    // signed gap along the approach: >0 short of the spot, <0 past it (inside)
    alongBefore:(spot.x-tip.x)*dir,alongAfter:(spot.x-moved.x)*dir,
    part:parts[i].name,tip,spot});
}

return Object.freeze({PARTS,CORE,GUARD_PARTS,TABLE,COMBO_BLOWS,LIMITS,SEPARATION,BAND,MOVES,penetration,backOff,
  spec,comboSpec,strikeTip,landingSpot,leadingPart,minDistance,solve,guard,place,comboStep});
});
