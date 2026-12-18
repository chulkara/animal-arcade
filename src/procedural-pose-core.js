/* Noah's Arkade procedural post-animation layer: pure math, no DOM / three.js.
 * Runs after the mixer each frame (arena3d-runtime "procedural layer" blocks):
 *  - grounding IK: stance detection per foot, a world latch while the clip has
 *    the foot planted, smooth release when the clip lifts it, a short re-plant
 *    step when the body is moved further than the leg can follow, and a floor
 *    clamp; legs are solved analytically (two-bone, bend plane kept);
 *  - head look-at: bounded, critically damped yaw/pitch split down the neck;
 *  - jaw caps: one table for every jaw driver (clips, our roar, procedural).
 * Vectors are plain {x,y,z}. Every function is deterministic. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NoahsProceduralPose=api;
})(typeof window==='object'?window:null,function(){
'use strict';

// ── vectors ──
const v=(x=0,y=0,z=0)=>({x,y,z});
const add=(a,b)=>v(a.x+b.x,a.y+b.y,a.z+b.z);
const sub=(a,b)=>v(a.x-b.x,a.y-b.y,a.z-b.z);
const scale=(a,k)=>v(a.x*k,a.y*k,a.z*k);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const cross=(a,b)=>v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
const len=a=>Math.sqrt(dot(a,a));
const norm=a=>{const l=len(a);return l>1e-9?scale(a,1/l):v(0,0,0);};
const lerp=(a,b,t)=>v(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
const flat=a=>Math.hypot(a.x,a.z);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};

// ── rigs ──
// Leg chains, by bone name: [upper, mid, end, tip]. upper + mid are solved
// (hip/shoulder and knee/elbow), end keeps its world rotation (so the foot /
// cannon bone keeps the clip's angle) and tip is the contact point on the
// ground. Bear: thigh, shin, foot, toe. Moose: femur/humerus, tibia/radius,
// cannon, hoof. Logged from the packed rigs (2026-12-18).
const LEGS=Object.freeze({
  bear:Object.freeze([
    ['RigLFLeg1','RigLFLeg2','RigLFLegAnkle','RigLFLegDigit11'],
    ['RigRFLeg1','RigRFLeg2','RigRFLegAnkle','RigRFLegDigit11'],
    ['RigLBLeg1','RigLBLeg2','RigLBLegAnkle','RigLBLegDigit11'],
    ['RigRBLeg1','RigRBLeg2','RigRBLegAnkle','RigRBLegDigit11']
  ].map(Object.freeze)),
  moose:Object.freeze([
    ['RigLFLeg1','RigLFLeg2','RigLFLeg3','RigLFLegAnkle'],
    ['RigRFLeg1','RigRFLeg2','RigRFLeg3','RigRFLegAnkle'],
    ['RigLBLeg1','RigLBLeg2','RigLBLeg3','RigLBLegAnkle'],
    ['RigRBLeg1','RigRBLeg2','RigRBLeg3','RigRBLegAnkle']
  ].map(Object.freeze))
});
// Neck + head, root first, with each bone's share of the look rotation.
const NECKS=Object.freeze({
  bear:Object.freeze([['RigNeck1',.3],['RigNeck2',.3],['RigHead',.4]]),
  moose:Object.freeze([['RigNeck1',.22],['RigNeck2',.24],['RigNeck3',.24],['RigHead',.3]])
});
// Look limits (radians): + pitch = nose up, yaw either way. The Moose turns
// less (a heavy rack on a long neck reads as a whip when it turns fast).
const LOOK_LIMITS=Object.freeze({
  bear:Object.freeze({yaw:.55,up:.3,down:.28,omega:9}),
  moose:Object.freeze({yaw:.42,up:.24,down:.24,omega:7.5})
});

// ── grounding parameters, in units of the leg's own length L ──
const IK=Object.freeze({
  hOn:.05,hOff:.1,        // stance: tip within hOn of its rest height; release above hOff
  vOn:.35,vOff:.8,        // clip foot speed (L/s, in the model's own frame): stance below vOn, release above vOff
  blendIn:110,blendOut:130,  // ms latch weight ramps
  replant:.16,            // horizontal latch error that triggers a re-plant step
  stepMs:150,stepArc:.06, // re-plant step: duration, lift
  teleport:.3,            // body moved more than this in one frame: a cut, re-latch in place
  fast:2.5,               // body faster than this (L/s): a dash or slide-in, no foot can plant
  snap:.2,                // the clip moved a foot more than this in one frame: a clip switch
  posed:.05,              // a bone accent moved the foot this far from the clip (girdle frame): hands off
  reach:.985,             // never solve the leg straighter than this fraction of its length
  gateMs:100              // whole-actor gate ramp (airborne / lying poses)
});

// ── jaw caps (radians), consolidated from the runtime; see CLAUDE.md ──
// Bear: past ~40° the lip mesh tears. The spin close-up / Roar_Quad may open
// .55 (~31°), our roar .34, a source clip .21 (~12°). Moose: muzzle weighted to
// its jaw, no mouth inside: .12 (~7°) for every driver. Shark: modelled mouth, none.
const JAW=Object.freeze({
  bear:Object.freeze({roar:.55,howl:.34,clip:.21,hard:.55}),
  moose:Object.freeze({roar:.12,howl:.12,clip:.12,hard:.12}),
  shark:Object.freeze({roar:Infinity,howl:Infinity,clip:Infinity,hard:Infinity})
});
/** The jaw's cap for this frame. ctx: {spinRoar, roarLevel, roarClip, howlJaw, override}
 *  (override = window.__arkJawCap, only for the wide roars). Same results as
 *  the runtime's old inline expression. */
function jawCap(species,ctx={}){
  const t=JAW[species]||JAW.bear;
  if(t.hard===Infinity)return Infinity;
  if(species==='moose')return t.hard;
  const lvl=ctx.roarLevel||0;
  if((ctx.spinRoar&&lvl>.02)||ctx.roarClip)return Number.isFinite(ctx.override)?ctx.override:t.roar;
  if((ctx.howlJaw||0)>.02||lvl>.02)return t.howl;
  return t.clip;
}
/** Hard species limit whatever drives the jaw (the final safety clamp). */
function jawHardCap(species,override){
  const t=JAW[species]||JAW.bear;
  if(species==='bear'&&Number.isFinite(override))return Math.max(t.hard,override);
  return t.hard;
}
/** Scale factor (0..1] to slerp a jaw back to its cap: angle → min(angle,cap). */
function jawClamp(angle,cap){
  if(!(angle>cap)||!(angle>0))return 1;
  return cap/angle;
}

// ── damping ──
/** Critically damped spring step: returns {x,v}. omega in 1/s, dt in s. */
function damp(x,vel,target,omega,dt){
  if(!(dt>0))return {x,v:vel};
  const w=omega,e=Math.exp(-w*dt),d=x-target,c=vel+w*d;
  return {x:target+(d+c*dt)*e,v:(vel-w*c*dt)*e};
}
/** Linear ramp of a 0..1 weight toward target over `ms` milliseconds. */
function ramp(w,target,ms,dtMs){
  if(!(ms>0))return target;
  const step=dtMs/ms;
  return w<target?Math.min(target,w+step):Math.max(target,w-step);
}

// ── two-bone IK ──
/** Analytic two-bone solve. a = upper joint, b = mid joint, c = end joint,
 *  t = desired end position. The bend stays in the plane of the current pose
 *  (the knee keeps its side: never inverted). Returns {b,c,dist,reach,clamped}
 *  where b/c are the new mid/end positions; bone lengths are preserved. */
function twoBone(a,b,c,t,reachFrac=IK.reach){
  const l1=len(sub(b,a)),l2=len(sub(c,b));
  const reach=(l1+l2)*reachFrac,minReach=Math.abs(l1-l2)*1.02+1e-6;
  let to=sub(t,a);let d=len(to);
  const clamped=d>reach||d<minReach;
  if(d<1e-9){to=sub(c,a);d=len(to)||1e-6;}
  const dir=norm(to);
  d=clamp(d,minReach,reach);
  // pole: the current knee's offset from the hip→end line (keeps its side)
  const cur=sub(c,a),curDir=len(cur)>1e-9?norm(cur):dir;
  let pole=sub(sub(b,a),scale(curDir,dot(sub(b,a),curDir)));
  // re-project the pole onto the plane normal to the NEW direction
  pole=sub(pole,scale(dir,dot(pole,dir)));
  if(len(pole)<1e-7){
    // straight leg: bend toward any perpendicular (keeps the previous plane if possible)
    const any=Math.abs(dir.y)<.9?v(0,1,0):v(1,0,0);
    pole=cross(dir,cross(any,dir));
  }
  pole=norm(pole);
  // law of cosines: distance along dir and height toward the pole of the knee
  const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));
  const nb=add(a,add(scale(dir,x),scale(pole,h)));
  const nc=add(a,scale(dir,d));
  return {b:nb,c:nc,dist:len(to),reach:(l1+l2),clamped};
}

// ── foot stance / latch ──
/** New per-foot state. */
function footState(){return {latched:false,latch:null,latchLocal:null,weight:0,step:null,prevLocal:null,prevAnim:null,out:null,contact:false};}
/** One frame for one foot.
 *  input: {anim:{x,y,z} world tip from the clip+body layers, local:{x,y,z} tip in the
 *  model frame (world units), ground: rest tip height, L: leg length, dt: ms,
 *  allow: 0..1 actor gate, reset: true on a cut/teleport, authored: world-space
 *  displacement of the clip's foot in the body frame since the latch (state.latchLocal),
 *  free: a procedural accent is posing this leg (release it)}
 *  Returns {target, weight, contact, stepping, replant} and mutates state. */
function footStep(s,input,P=IK){
  const {anim,local,ground,L,dt}=input;
  const allow=input.allow??1;
  // clip speed of the foot in its own body frame: the authored motion only
  let speed=0;
  if(s.prevLocal&&dt>0)speed=len(sub(local,s.prevLocal))/(dt/1000);
  s.prevLocal=local?{...local}:null;
  // the clip itself snapped the foot (an instant clip switch): follow the snap,
  // never dress it up as a step
  const snapped=s.prevAnim&&len(sub(anim,s.prevAnim))>P.snap*L;
  s.prevAnim={...anim};
  if(input.reset||snapped){s.latched=false;s.latch=null;s.latchLocal=null;s.step=null;s.weight=0;s.contact=false;}
  const height=anim.y-ground;
  const wasContact=s.contact;
  const contact=allow>.001&&!input.free&&(wasContact?
    height<P.hOff*L&&speed<P.vOff*L:
    height<P.hOn*L&&speed<P.vOn*L);
  s.contact=contact;
  let replant=false;
  // authored drift since the latch (world units): the clip's own VERTICAL foot
  // motion is followed (a paw it lifts a little stays lifted); its horizontal
  // creep while in stance is foot-skate and stays locked like body motion
  const drift=s.latched&&input.authored?v(0,input.authored.y,0):v(0,0,0);
  if(contact){
    if(!s.latched){s.latched=true;s.latch=v(anim.x,Math.max(anim.y,ground),anim.z);s.latchLocal=local?{...local}:null;s.step=null;}
    // the body went further than the leg should follow: step to the clip's foot
    if(!s.step){
      const err=Math.hypot(anim.x-s.latch.x-drift.x,anim.z-s.latch.z-drift.z);
      if(err>P.replant*L){s.step={from:add(s.latch,drift),age:0};replant=true;}
    }
    s.weight=ramp(s.weight,1,P.blendIn,dt);
  }else{
    s.weight=ramp(s.weight,0,P.blendOut,dt);
    if(s.weight<=0){s.latched=false;s.latch=null;s.latchLocal=null;s.step=null;}
  }
  let target=anim;
  if(s.latched){
    let lt=add(s.latch,drift);
    if(s.step){
      s.step.age+=dt;
      const u=clamp(s.step.age/P.stepMs,0,1),e=smooth(u);
      const to=v(anim.x,Math.max(anim.y,ground),anim.z);
      lt=lerp(s.step.from,to,e);
      lt.y+=Math.sin(Math.PI*u)*P.stepArc*L;
      if(u>=1){s.latch=to;s.latchLocal=local?{...local}:null;s.step=null;lt=to;}
    }
    const w=s.weight*clamp(allow,0,1);
    target=lerp(anim,lt,w);
  }
  // floor: a planted (or planting) foot never sinks below its rest height
  const w2=clamp(allow,0,1);
  if(w2>0&&target.y<ground)target=v(target.x,target.y+(ground-target.y)*w2,target.z);
  s.out=target;
  return {target,weight:s.latched?s.weight*clamp(allow,0,1):0,contact,stepping:Boolean(s.step),replant};
}

// ── look-at ──
/** Yaw/pitch (radians) from `from` toward `to`, relative to a horizontal
 *  `forward` (world up = +y). + yaw turns left (counter-clockwise seen from
 *  above), + pitch = up. Clamped by limits {yaw, up, down}. */
function lookAngles(forward,from,to,limits){
  const f=norm(v(forward.x,0,forward.z));
  const d=sub(to,from);
  const dh=v(d.x,0,d.z);
  const yaw=Math.atan2(cross(f,dh).y,dot(f,dh));
  const pitch=Math.atan2(d.y,Math.max(1e-6,flat(d)));
  const L=limits||{yaw:.5,up:.3,down:.3};
  return {yaw:clamp(yaw,-L.yaw,L.yaw),pitch:clamp(pitch,-L.down,L.up),rawYaw:yaw,rawPitch:pitch};
}
/** Split an angle across a chain by share (shares need not sum to 1;
 *  they are normalised). Returns per-bone angles. */
function splitChain(angle,shares){
  const tot=shares.reduce((s,x)=>s+x,0)||1;
  return shares.map(s=>angle*s/tot);
}
/** Look state: damped yaw/pitch + weight. */
function lookState(){return {yaw:0,vy:0,pitch:0,vp:0,weight:0,vw:0};}
/** Advance a look state toward {yaw,pitch,weight}. snap = jump to target (cuts).
 *  Returns the applied {yaw,pitch} (= damped angles × damped weight). */
function lookStep(s,target,dtMs,omega,snap){
  const dt=dtMs/1000;
  if(snap){s.yaw=target.yaw;s.pitch=target.pitch;s.vy=s.vp=0;}
  else{
    let r=damp(s.yaw,s.vy,target.yaw,omega,dt);s.yaw=r.x;s.vy=r.v;
    r=damp(s.pitch,s.vp,target.pitch,omega,dt);s.pitch=r.x;s.vp=r.v;
  }
  const r=damp(s.weight,s.vw,clamp(target.weight,0,1),omega*.8,dt);
  s.weight=clamp(r.x,0,1);s.vw=r.v;
  return {yaw:s.yaw*s.weight,pitch:s.pitch*s.weight};
}

return Object.freeze({LEGS,NECKS,LOOK_LIMITS,IK,JAW,jawCap,jawHardCap,jawClamp,
  damp,ramp,twoBone,footState,footStep,lookAngles,splitChain,lookState,lookStep,
  vec:Object.freeze({v,add,sub,scale,dot,cross,len,norm,lerp})});
});
