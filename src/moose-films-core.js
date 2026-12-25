/* The Moose's four attack films, each rebuilt shot for shot from ONE real
 * arcade attack of a comparable big horned/tusked charger (2026-12-19,
 * docs/arcade-shot-log.md "Moose rebuild 2026-12-19"):
 *   G ANTLER CHARGE        = Don Bison Lv.1 (pyfDUI6MCqE 18.5-30.4 s): gallops at
 *                            the lens, the charge, the sky, the landing, the
 *                            herd on the horizon, the trample, the dust cloud
 *   T ANTLER SWEEP         = African Elephant "lifter" (ERS-rOofV3E 23.4-34.0 s):
 *                            scoops the victim onto its rack, holds it up,
 *                            flings it into the sky, a far dust blast, the stand
 *   P REAR STOMP           = Don Bison Lv.3 Great (150-162.4 s): the glowing
 *                            showcase, the ground bursting white under the
 *                            victim, the red sky, the world from space on fire
 *   S LEAPING ANTLER DRIVE = Don Bison ram-and-carry (208.75-223.5 s): rams it,
 *                            gallops off with it on its rack, round the world,
 *                            into a rock outcrop, trots back out of the smoke
 * Only shot lists (lengths, camera, staging) follow the arcade; every model,
 * clip, effect, word and sound is ours. Pure: the cinematics core turns a film
 * into a timeline + camera, the 3D runtime places the actors from view().
 *
 * ATTACK FRAME: X runs from the attacker's mark (-2.02) to the victim's
 * (+2.02), Y up, Z toward the lens. yaw 0 = facing its opponent, +pi/2 =
 * facing the lens. Times inside a shot: k = 0..1, ms = local ms. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NoahsMooseFilms=api;
})(typeof window!=='undefined'?window:null,function(){
'use strict';
const A0=-2.02,V0=2.02,PI=Math.PI;
const cl=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,k)=>a+(b-a)*cl(k);
const sm=k=>{k=cl(k);return k*k*(3-2*k);};
// (the pack's gallop is a 0.4 s cycle: ~1.1x reads as a full charge)
const run=(ms,rate=1.1)=>({clip:'run',t:ms/1000*rate,loop:true});
// a blow's white flash: full on its first frames, gone in `len` ms
const pop=(ms,at,len=90)=>ms>=at&&ms<at+len?1-(ms-at)/len:0;
// ── G: the charge and the herd ─────────────────────────────────────────────
// the herd: six of our own moose (clones of the attacker's model)
// (2026-12-25: twelve, in two staggered ranks: the arcade's herd is a wall across the horizon)
const HERD=Object.freeze([-8.5,-5.1,-1.7,1.9,5.3,8.7,-10.4,-6.9,-3.4,.2,3.7,7.1].map((x,i)=>Object.freeze({x,lag:[3,0,5,1.5,4,.5,9,7.5,10.5,8,11,8.8][i]})));
// the trample: who crosses the victim when (ms into the shot) and on which
// line (Z, + = between the lens and the victim); 0 = the Moose itself
const TRAMPLE=Object.freeze([[650,.3],[1250,2.3],[1550,-1.5],[2150,1.2],[900,-2.4],[1850,3.0],[2450,-.7]]);
const TRAMPLE_HITS=Object.freeze([650,1250,1550,2150]);
const TRAMPLE_X=8,TRAMPLE_SPEED=17;
function trampleRunner(i,ms){const [at,z]=TRAMPLE[i];return {x:TRAMPLE_X-2.2+TRAMPLE_SPEED*(ms-at)/1000,z};}
// the victim under the herd: lies where it landed, each pass bounces it up
function trampleVictim(ms){
  let last=-1;for(const h of TRAMPLE_HITS)if(ms>=h)last=h;
  if(last<0)return {y:0,air:false,turn:0};
  const a=(ms-last)/520,n=TRAMPLE_HITS.indexOf(last)+1;
  return {y:a<1?4*(1.5+.25*n)*a*(1-a):0,air:a<1,turn:n*1.1+(a<1?a*.9:.9)};
}
const G=[
  // 18.5-19.1: head-on, far; it gallops AT the lens from a speck to half the frame
  {n:'rushLens',ms:600,beat:'ATTACK',
    a:(k,ms)=>({x:mix(-32.5,-9.6,k),yaw:0,...run(ms,1.15)}),
    v:()=>({hide:true}),
    cam:()=>({x:-.5,y:1.15,z:.45,tx:-12,ty:1.45,tz:0}),
    fx:k=>({lines:.7*cl((k-.55)/.45),linesAt:'a',dust:[{x:mix(-32.5,-9.6,k)-1.5,y:.2,z:0,age:200,size:1.6,kind:'trail'}]})},
  // 19.25-19.6: it passes the lens, close, low, its body filling the frame, dust
  {n:'passLens',ms:350,beat:'ATTACK',
    a:(k,ms)=>({x:mix(-4.6,-.6,k),yaw:0,...run(ms+600,1.15)}),
    v:()=>({clip:'idle',t:0,loop:true}),
    cam:k=>({x:-1.3,y:.7,z:3.9,tx:mix(-4.6,-.6,k)+.3,ty:1.3,tz:0}),
    fx:k=>({streak:.6,dust:[{x:mix(-4.6,-.6,k)-1.6,y:.2,z:0,age:260,size:1.5,kind:'trail'}]})},
  // 19.75: the wide side shot: the blow, a white star, the first number
  {n:'hit',ms:250,beat:'CONTACT',hits:[75],chips:[[75,240]],
    a:k=>({x:mix(-.2,.95,k),yaw:0,clip:'charge',t:mix(.62,.95,k)}),
    v:(k,ms)=>ms<75?{clip:'idle',t:0,loop:true}:{x:V0+.9*cl((ms-75)/175),y:.5*cl((ms-75)/175),clip:'recoil',t:(ms-75)/1000},
    cam:()=>({x:.5,y:1.55,z:11,tx:.9,ty:1.3,tz:0}),
    fx:(k,ms)=>({flash:.6*pop(ms,75,90),impact:pop(ms,75,170),shake:pop(ms,75,160)})},
  // 20.0-21.1: the victim small in the sky, speed lines, turning as one body
  {n:'sky',ms:1250,beat:'LAUNCH',chips:[[40,420]],
    a:()=>({hide:true}),
    v:k=>({x:5,y:36+5*Math.sin(PI*k*.9),z:0,clip:'splay',t:0,roll:-.6-1.9*k}),
    cam:k=>({x:4.2,y:1.2,z:8,tx:5,ty:36+5*Math.sin(PI*k*.9),tz:0}),
    fx:()=>({lines:1,linesAt:'v',sun:1})},
  // 21.25-21.6: it comes down close to the lens in a plume of dust; a second number
  {n:'land',ms:450,beat:'LAUNCH',hits:[135],chips:[[135,330]],
    a:()=>({hide:true}),
    v:(k,ms)=>ms<135?{x:TRAMPLE_X,y:5.2*(1-ms/135)**1.6,clip:'splay',t:0,roll:-1.2}:
      {x:TRAMPLE_X,y:.28*Math.abs(Math.sin(PI*cl((ms-135)/200)))*(ms<335?1:0),clip:'down',t:(ms-135)/1000},
    cam:()=>({x:9.6,y:.7,z:7.4,tx:TRAMPLE_X,ty:1.0,tz:0}),
    fx:(k,ms)=>({shake:pop(ms,135,220),dust:ms>=135?[{x:TRAMPLE_X,y:.3,z:.2,age:ms-135,size:2.6,kind:'plume'}]:[]})},
  // 21.75-22.35: head-on and close, it fills the frame; the light on its rack swells
  {n:'faceLens',ms:700,beat:'ATTACK',
    a:(k,ms)=>({x:0,yaw:PI/2,clip:'idle',t:ms/1000,loop:true}),
    v:()=>({hide:true}),
    cam:k=>({x:0,y:1.5,z:mix(6.9,6.3,k),tx:0,ty:1.5,tz:0}),
    fx:k=>({glow:sm((k-.35)/.5),flash:.55*cl((k-.82)/.18)})},
  // 22.5-25.35: the same head-on shot from further back, held; then its herd
  // shows on the horizon behind it and comes
  {n:'herd',ms:3000,beat:'ATTACK',
    a:(k,ms)=>({x:0,yaw:PI/2,clip:'idle',t:.7+ms/1000,loop:true}),
    v:()=>({hide:true}),
    cam:()=>({x:0,y:1.25,z:10.4,tx:0,ty:1.3,tz:0}),
    fx:(k,ms)=>{const u=cl((ms-1250)/1750);
      return {glow:.18,herd:ms<1250?null:HERD.map(h=>({x:h.x,y:0,z:mix(-60,-9,u)-h.lag,yaw:PI/2,...run(ms+h.lag*90,1.1)})),
        dust:ms<1250?[]:[{x:0,y:.4,z:mix(-60,-9,u)-6,age:600,size:9,kind:'trail'}]};}},
  // 25.5: one flash of its face, radial speed lines
  {n:'face',ms:250,beat:'ATTACK',
    a:(k,ms)=>({x:0,yaw:PI/2,clip:'charge',t:.15+ms/1000*.5}),
    v:()=>({hide:true}),
    cam:k=>({x:.15,y:2.0,z:mix(6.6,6.0,k),tx:0,ty:2.05,tz:.9}),
    fx:()=>({lines:1,linesAt:'head',glow:.12})},
  // 25.75-28.6: side on, the herd tramples through the victim, pass after
  // pass bouncing it up; flashes, numbers stacking; their dust builds
  {n:'trample',ms:3000,beat:'COMBO',hits:TRAMPLE_HITS,chips:TRAMPLE_HITS.map(h=>[h,h+260]),
    a:(k,ms)=>{const r=trampleRunner(0,ms);return {x:r.x,z:r.z,yaw:0,...run(ms,1.15)};},
    v:(k,ms)=>{const b=trampleVictim(ms);return {x:TRAMPLE_X,y:b.y,z:0,clip:b.air?'splay':'down',t:b.air?0:3,roll:b.air?-b.turn:0};},
    cam:()=>({x:TRAMPLE_X,y:1.5,z:9.6,tx:TRAMPLE_X,ty:1.75,tz:0}),
    fx:(k,ms)=>({flash:.75*Math.max(...TRAMPLE_HITS.map(h=>pop(ms,h,100))),shake:Math.max(...TRAMPLE_HITS.map(h=>pop(ms,h,180))),
      impact:Math.max(...TRAMPLE_HITS.map(h=>pop(ms,h,170))),
      herd:TRAMPLE.slice(1).map((_,i)=>{const r=trampleRunner(i+1,ms);return {x:r.x,y:0,z:r.z,yaw:0,...run(ms+i*130,1.15)};}),
      dust:[{x:TRAMPLE_X-1,y:.5,z:1.5,age:Math.max(0,ms-500),size:mix(2,7.5,(ms-500)/2500),kind:'cloud',a:cl((ms-500)/1800)}]})},
  // 28.75-30.4: the dust swallows the frame; the total pops and holds
  {n:'dust',ms:1750,beat:'IMPACT',land:250,
    a:()=>({hide:true}),
    v:()=>({hide:true,x:TRAMPLE_X,y:.4,z:0}),
    cam:()=>({x:TRAMPLE_X,y:1.5,z:9.6,tx:TRAMPLE_X,ty:1.75,tz:0}),
    fx:(k,ms)=>({dust:[{x:TRAMPLE_X,y:1.2,z:4.5,age:2500+ms,size:11,kind:'cloud',a:1}]})}
];
// ── T: the lifter ──────────────────────────────────────────────────────────
// our keyed Antler_Lift clip (tools/blender/moose_films.py), seconds:
// lower 0-.5 / scoop .5-1.6 / hook up 1.6-1.95 / hold + shake 1.95-4.65 / fling 4.65-4.9
const LIFT=Object.freeze({scoop:.5,hook:1.6,hold:1.95,fling:4.65,end:4.9});
const LIFT_X=.15;            // where it stands under the victim
const BLAST=Object.freeze({x:24,z:-7});
const standCam=Object.freeze({x:9,y:1.35,z:8.5,tx:BLAST.x,ty:2.3,tz:BLAST.z});
function standSpot(cam,dist,side){
  const fx=cam.tx-cam.x,fz=cam.tz-cam.z,l=Math.hypot(fx,fz),f=[fx/l,fz/l],r=[-f[1],f[0]];
  return {x:cam.x+f[0]*dist+r[0]*side,z:cam.z+f[1]*dist+r[1]*side,walk:Math.atan2(r[1],r[0]),lens:Math.atan2(-f[1],-f[0])};
}
const RACK=Object.freeze({fwd:.55,up:.35,side:0});
const T=[
  // 23.4-23.9: close on it, side 3/4, the body fills the frame; the head goes down
  {n:'ready',ms:500,beat:'ATTACK',
    a:k=>({x:A0,yaw:0,clip:'lift',t:mix(0,LIFT.scoop,k)}),
    v:()=>({clip:'idle',t:0,loop:true}),
    cam:k=>({x:mix(-.1,.1,k),y:1.3,z:4.3,tx:-2.2,ty:1.4,tz:0}),
    fx:()=>({})},
  // 24.0-25.1: the head and rack in profile, close, before a wall of fire,
  // scooping low and forward
  {n:'scoop',ms:1100,beat:'ATTACK',
    a:k=>({x:mix(A0,LIFT_X-.5,sm(k)),yaw:0,clip:'lift',t:mix(LIFT.scoop,LIFT.hook,k)}),
    v:()=>({hide:true}),
    cam:k=>{const hx=mix(A0,LIFT_X-.5,sm(k))+1.55;return {x:hx+.35,y:1.5,z:3.5,tx:hx,ty:1.55,tz:0};},
    fx:k=>({fire:1,glow:.4*k})},
  // 25.25-25.6: from behind it: the victim goes up on the rack; radial lines, a flash
  {n:'lift',ms:350,beat:'CONTACT',hits:[50],chips:[[50,330]],
    a:k=>({x:LIFT_X,yaw:0,clip:'lift',t:mix(LIFT.hook,LIFT.hold,k)}),
    v:(k,ms)=>({attach:RACK,clip:ms<50?'idle':'splay',t:0,roll:-1.15*k}), // (2026-12-25: it hangs level across the rack, as the arcade's does)
    cam:()=>({x:-6.4,y:1.5,z:2.5,tx:.9,ty:2.5,tz:0}),
    fx:(k,ms)=>({lines:.9,linesAt:'v',flash:.8*pop(ms,50,110),shake:pop(ms,50,170),impact:pop(ms,50,170)})},
  // 25.75-28.4: close, from its flank: the victim held high on the rack, shaken
  {n:'hold',ms:2700,beat:'COMBO',
    a:(k,ms)=>({x:LIFT_X,yaw:.05*Math.sin(ms/140),clip:'lift',t:mix(LIFT.hold,LIFT.fling,k)}),
    v:(k,ms)=>({attach:RACK,clip:'splay',t:0,roll:-1.15+.12*Math.sin(ms/95),pitch:.1*Math.sin(ms/70)}),
    cam:k=>({x:mix(-4.4,-4.1,k),y:1.45,z:4.6,tx:1.25,ty:2.0,tz:0}),
    fx:()=>({})},
  // 28.5-28.7: low and wide: it flings the victim straight up
  {n:'fling',ms:250,beat:'LAUNCH',hits:[60],
    a:k=>({x:LIFT_X,yaw:0,clip:'lift',t:mix(LIFT.fling,LIFT.end,k)}),
    v:(k,ms)=>ms<60?{attach:RACK,clip:'splay',t:0,roll:-1.15}:{x:LIFT_X+1.9,y:mix(3.4,17,((ms-60)/190)),clip:'splay',t:0,roll:-1.15-.55*(ms-60)/190},
    cam:()=>({x:1.2,y:.5,z:12.5,tx:1.2,ty:3.6,tz:0}),
    fx:(k,ms)=>({shake:pop(ms,60,150),dust:ms>=60?[{x:LIFT_X+1.9,y:.3,z:0,age:ms-60,size:1.6,kind:'plume'}]:[]})},
  // 28.75-29.6: the victim in the open sky, a quarter of the frame, turning, receding
  {n:'sky',ms:900,beat:'LAUNCH',
    a:()=>({hide:true}),
    v:k=>({x:4,y:mix(14,27,k),z:0,clip:'splay',t:0,roll:-1.7-2.0*k}),
    cam:k=>({x:3.2,y:1.5,z:6,tx:4,ty:mix(14,27,k),tz:0}),
    fx:()=>({})},
  // 29.75: from above: it falls toward the land far below
  {n:'fall',ms:250,beat:'LAUNCH',
    a:()=>({hide:true}),
    v:k=>({x:mix(15,19.5,k),y:mix(21,12,k),z:mix(.5,-3.6,k),clip:'splay',t:0,roll:-3.7-.5*k}),
    cam:()=>({x:10,y:30,z:8,tx:BLAST.x,ty:0,tz:BLAST.z}),
    fx:()=>({lines:.5,linesAt:'v'})},
  // 30.0-31.1: the far land: a burst of dust where it comes down; the total
  {n:'farBlast',ms:1200,beat:'IMPACT',land:150,
    a:()=>({hide:true}),
    v:()=>({hide:true,x:BLAST.x,y:.5,z:BLAST.z}),
    cam:()=>({x:3,y:2.0,z:9,tx:BLAST.x,ty:2.2,tz:BLAST.z}),
    fx:(k,ms)=>({crash:{age:ms-150,far:BLAST.x-V0,side:BLAST.z,rocks:false,big:1.5},shake:pop(ms,150,260)})},
  // 31.25-33.9: it walks in from the edge, large, and turns to the lens; the dust behind
  {n:'stand',ms:2700,beat:'IMPACT',
    a:(k,ms)=>{const s=standSpot(standCam,7.6,mix(-3.7,-.7,sm(k*1.25)));
      const turn=sm((k-.5)/.38);
      return {x:s.x,z:s.z,yaw:mix(s.walk,s.lens-.35,turn),clip:k<.82?'walk':'idle',t:ms/1000*(k<.82?1.15:1),loop:true};},
    v:()=>({hide:true,x:BLAST.x,y:.5,z:BLAST.z}),
    cam:()=>({...standCam}),
    fx:(k,ms)=>({crash:{age:1050+ms,far:BLAST.x-V0,side:BLAST.z,rocks:false,big:1.5}})}
];
// ── P: the stomp that breaks the world ─────────────────────────────────────
const P=[
  // 150.0-151.75: close 3/4 front; it rears, the light on its rack swelling,
  // and comes down as the frame burns to white
  {n:'showcase',ms:1750,beat:'ATTACK',
    a:k=>({x:A0,yaw:0,clip:'stomp',t:mix(0,1.24,k**1.15)}),
    v:()=>({hide:true}),
    cam:k=>({x:mix(.9,.6,k),y:1.3,z:4.6,tx:-1.85,ty:1.6,tz:0}),
    fx:k=>({glow:sm(k*1.3),flash:cl((k-.84)/.14)})},
  {n:'white1',ms:250,beat:'ATTACK',white:true,
    a:()=>({hide:true}),v:()=>({clip:'brace',t:0,loop:true}),
    cam:()=>({x:2.7,y:.65,z:5.4,tx:V0,ty:1.15,tz:0}),fx:()=>({flash:1})},
  // 152.25-153.5: the victim, low and close: the ground under it bursts into
  // white light, chips of rock flying up round it
  {n:'erupt',ms:1400,beat:'CONTACT',hits:[100,560,1000],chips:[[100,1300]],
    a:()=>({hide:true}),
    v:(k,ms)=>({x:V0,y:.1*Math.abs(Math.sin(ms/38)),clip:'brace',t:ms/1000,loop:true}),
    cam:k=>({x:mix(2.8,2.6,k),y:.65,z:5.4,tx:V0,ty:1.15,tz:0}),
    fx:(k,ms)=>({flash:.85*(1-cl(ms/160)),burst:{k,x:V0,z:0},shake:.6+.4*Math.sin(ms/50),cracks:cl(ms/300)})},
  // 153.75: the whole arena: a pillar of light stands on the victim
  {n:'pillar',ms:250,beat:'CONTACT',hits:[0],
    a:()=>({hide:true}),
    v:k=>({x:V0,y:mix(.3,2.2,k),clip:'splay',t:0}),
    cam:()=>({x:V0,y:2.6,z:17,tx:V0,ty:3.4,tz:0}),
    fx:k=>({burst:{k:1,x:V0,z:0},pillar:1,flash:.5*k})},
  {n:'white2',ms:400,beat:'LAUNCH',white:true,
    a:()=>({hide:true}),v:()=>({hide:true}),
    cam:()=>({x:V0,y:2.6,z:17,tx:V0,ty:3.4,tz:0}),fx:()=>({flash:1})},
  // 154.5-156.25: thrown up through a red sky among the rock chips, small,
  // turning; the numbers stack; the red bleaches to white
  {n:'redSky',ms:1750,beat:'LAUNCH',chips:[[120,1250]],
    a:()=>({hide:true}),
    v:k=>({x:2.5+2*k,y:mix(14,24,k),z:-30,clip:'splay',t:0,roll:-1-3.6*k,pitch:1.4*k}),
    cam:k=>({x:1.5,y:.6,z:13,tx:2.5+2*k,ty:mix(14,24,k)+1,tz:-30}),
    fx:k=>({red:1,chipsSky:k,flash:Math.max(1-cl(k/.08),.95*sm((k-.74)/.26))})},
  {n:'white3',ms:250,beat:'LAUNCH',white:true,
    a:()=>({hide:true}),v:()=>({hide:true}),
    cam:()=>({x:1.5,y:.6,z:13,tx:4.5,ty:25,tz:-30}),fx:()=>({flash:1,red:1})},
  // 156.75-158.0: our world from space; a ring of light opens where it happened
  {n:'world',ms:1250,beat:'IMPACT',
    a:()=>({hide:true}),v:()=>({hide:true}),
    cam:()=>({x:0,y:2,z:12,tx:0,ty:1.2,tz:0}),
    fx:k=>({planet:{mode:'ring',k},flash:1-cl(k/.12)})},
  // 158.0-160.9: the fire spreads over the whole world; the damage lands
  {n:'worldFire',ms:2900,beat:'IMPACT',land:300,
    a:()=>({hide:true}),v:()=>({hide:true}),
    cam:()=>({x:0,y:2,z:12,tx:0,ty:1.2,tz:0}),
    fx:k=>({planet:{mode:'fire',k}})},
  // 161.0-162.4: the burning world fades to white
  {n:'whiteOut',ms:1400,beat:'IMPACT',
    a:()=>({hide:true}),v:()=>({hide:true}),
    cam:()=>({x:0,y:2,z:12,tx:0,ty:1.2,tz:0}),
    fx:k=>({planet:{mode:'fire',k:1+.2*k},flash:sm(k*1.25)})}
];
// ── S: ram and carry ───────────────────────────────────────────────────────
const ROCKS=Object.freeze({x:V0+24,z:-5});
const ON_RACK=Object.freeze({fwd:.75,up:.25,side:0});
const ramLoop=ms=>({clip:'ram',t:ms/1000*1.05,loop:true});
// (carried across the rack: lifted off its feet and laid on its side, jolting with the stride)
const carried=ms=>({attach:ON_RACK,clip:'splay',t:0,roll:-1.15+.07*Math.sin(ms/60)});
const rubbleCam=Object.freeze({x:13.5,y:2.1,z:9,tx:ROCKS.x,ty:1.6,tz:ROCKS.z});
const S=[
  // 208.75-209.25: head-on from far down its line: head lowered, the rack alight, pawing
  {n:'paw',ms:600,beat:'ATTACK',
    a:(k,ms)=>({x:A0,yaw:0,clip:'ram',t:ms/1000*.9,loop:true}),
    v:()=>({hide:true}),
    cam:k=>({x:mix(9.8,9.2,k),y:1.1,z:.5,tx:-2,ty:1.25,tz:0}),
    fx:k=>({glow:.3+.5*sm(k),dust:[{x:A0-.9,y:.15,z:.3,age:300*k+80,size:.9,kind:'plume'}]})},
  // 209.5-210.9: tight on its head driven into the victim, travelling with
  // them; a hot glow where they meet, small numbers, the ground streaking by
  {n:'ram',ms:1500,beat:'CONTACT',hits:[0,420,840,1260],chips:[[20,1400]],
    a:(k,ms)=>({x:mix(.3,13,k),yaw:0,...ramLoop(ms)}),
    v:(k,ms)=>carried(ms),
    cam:k=>{const mx=mix(.3,13,k);return {x:mx+1.5,y:1.6,z:4.3,tx:mx+1.3,ty:1.7,tz:0};},
    fx:(k,ms)=>({streak:1,glow:.45,impact:.35*pop(ms%420,0,200),flash:.6*pop(ms,0,100),shake:.35,
      dust:[{x:mix(.3,13,k)-1.4,y:.2,z:0,age:240,size:1.5,kind:'trail'}]})},
  // 211.0-211.9: in profile, further back: the whole animal at a gallop, the victim on its rack
  {n:'gallop',ms:1000,beat:'COMBO',
    a:(k,ms)=>({x:mix(13,22,k),yaw:0,...ramLoop(ms+1500)}),
    v:(k,ms)=>carried(ms),
    cam:k=>{const mx=mix(13,22,k);return {x:mx+1.2,y:1.4,z:9.8,tx:mx+1.2,ty:1.35,tz:0};},
    fx:k=>({streak:.85,glow:.4,dust:[{x:mix(13,22,k)-1.8,y:.2,z:0,age:280,size:1.8,kind:'trail'}]})},
  // 212.0-212.75: from behind and above: it runs off into the distance
  {n:'runOff',ms:900,beat:'COMBO',
    a:(k,ms)=>({x:mix(22,50,k),yaw:0,...ramLoop(ms+2500)}),
    v:(k,ms)=>carried(ms),
    cam:()=>({x:16.5,y:4.6,z:.9,tx:40,ty:.6,tz:0}),
    fx:k=>({lines:.8,linesAt:'a',dust:[{x:mix(22,50,k)-2,y:.3,z:0,age:300,size:2.2,kind:'trail'}]})},
  // 213.0-218.0: the world from space: a streak of light runs right round it
  {n:'world',ms:4300,beat:'COMBO',
    a:()=>({hide:true}),v:()=>({hide:true}),
    cam:()=>({x:0,y:2,z:12,tx:0,ty:1.2,tz:0}),
    fx:k=>({planet:{mode:'streak',k}})},
  // 218.25-218.9: an empty plain; it comes out of the distance, growing
  {n:'arrive',ms:750,beat:'COMBO',
    a:(k,ms)=>({x:mix(-34,-2,k),z:ROCKS.z,yaw:0,...ramLoop(ms)}),
    v:(k,ms)=>carried(ms),
    cam:()=>({x:9,y:1.3,z:1.5,tx:-20,ty:1.25,tz:ROCKS.z}),
    fx:k=>({crash:{age:-1,far:24,side:ROCKS.z,rocks:true,big:1},dust:[{x:mix(-34,-2,k)-2,y:.3,z:ROCKS.z,age:300,size:2,kind:'trail'}]})},
  // 219.0: it tears past the lens
  {n:'pass',ms:250,beat:'COMBO',
    a:(k,ms)=>({x:mix(4,10.5,k),z:ROCKS.z,yaw:0,...ramLoop(ms+750)}),
    v:(k,ms)=>carried(ms),
    cam:k=>({x:8.6,y:1.25,z:-1.0,tx:mix(4,10.5,k)+.9,ty:1.4,tz:ROCKS.z}),
    fx:()=>({crash:{age:-1,far:24,side:ROCKS.z,rocks:true,big:1},streak:.7})},
  // 219.25-219.9: the lens rushes at a rock outcrop standing in the plain
  {n:'rockPush',ms:750,beat:'COMBO',
    a:()=>({hide:true}),v:()=>({hide:true}),
    cam:k=>({x:mix(2,17.5,k*k),y:2.1,z:-3.4,tx:ROCKS.x,ty:2.7,tz:ROCKS.z}),
    fx:()=>({crash:{age:-1,far:24,side:ROCKS.z,rocks:true,big:1},lines:.9,linesAt:'rocks'})},
  // 220.0-220.25: low at the foot of the rocks: it arrives with the victim on its rack
  {n:'rockHit',ms:400,beat:'COMBO',
    a:(k,ms)=>({x:mix(19.5,ROCKS.x-2.6,k),z:ROCKS.z,yaw:0,...ramLoop(ms+1000)}),
    v:(k,ms)=>carried(ms),
    cam:()=>({x:19.2,y:.9,z:2.2,tx:ROCKS.x-2.5,ty:2.0,tz:ROCKS.z}),
    fx:()=>({crash:{age:-1,far:24,side:ROCKS.z,rocks:true,big:1}})},
  // 220.5-221.0: the rocks burst: white and gold, boulders flying, the total
  {n:'burst',ms:750,beat:'IMPACT',land:60,hits:[0],
    a:()=>({hide:true}),v:()=>({hide:true,x:ROCKS.x,y:.5,z:ROCKS.z}),
    cam:k=>({x:mix(19.2,18.6,k),y:1.6,z:3,tx:ROCKS.x,ty:2.5,tz:ROCKS.z}),
    fx:(k,ms)=>({crash:{age:ms,far:24,side:ROCKS.z,rocks:true,big:1},flash:.95*(1-cl(ms/260)),shake:1-cl(ms/400)})},
  // 221.25-222.0: the outcrop lies collapsed under its smoke
  {n:'rubble',ms:900,beat:'IMPACT',
    a:()=>({hide:true}),v:()=>({hide:true,x:ROCKS.x,y:.5,z:ROCKS.z}),
    cam:()=>({...rubbleCam}),
    fx:(k,ms)=>({crash:{age:750+ms,far:24,side:ROCKS.z,rocks:true,big:1}})},
  // 222.25-223.5: it trots out from behind the rubble to the lens, ending large
  {n:'trot',ms:1500,beat:'IMPACT',
    a:(k,ms)=>({x:mix(23.2,16.3,sm(k)),z:mix(-2.6,5.0,sm(k)),yaw:Math.atan2(7.6,-6.9),clip:'walk',t:ms/1000*1.5,loop:true}),
    v:()=>({hide:true,x:ROCKS.x,y:.5,z:ROCKS.z}),
    cam:()=>({...rubbleCam}),
    fx:(k,ms)=>({crash:{age:1650+ms,far:24,side:ROCKS.z,rocks:true,big:1}})}
];
const deep=o=>Object.freeze(o.map(s=>Object.freeze(s)));
const FILMS=Object.freeze({G:deep(G),T:deep(T),P:deep(P),S:deep(S)});
// the arcade attack each film follows: video id, start/end (s) after its title
const SOURCE=Object.freeze({
  G:Object.freeze({video:'pyfDUI6MCqE',from:18.5,to:30.4,what:'Don Bison Lv.1 (charge + herd)'}),
  T:Object.freeze({video:'ERS-rOofV3E',from:23.4,to:34.0,what:'African Elephant lifter'}),
  P:Object.freeze({video:'pyfDUI6MCqE',from:150.0,to:162.4,what:'Don Bison Lv.3 Great (world on fire)'}),
  S:Object.freeze({video:'pyfDUI6MCqE',from:208.75,to:223.5,what:'Don Bison ram and carry'})
});
// A film as a plan: every shot's start, plus the moments the rest of the game
// needs (ms from the film's first frame): each blow, the windows where hit
// numbers burst, and where the damage lands (the total, the health drain).
function plan(move){
  const film=FILMS[move];if(!film)return null;
  let at=0,landAt=null;const shots=[],blows=[],chips=[];
  for(const s of film){
    shots.push(Object.freeze({name:s.n,at,ms:s.ms,beat:s.beat}));
    for(const h of s.hits||[])blows.push(at+h);
    for(const [a,b] of s.chips||[])chips.push(Object.freeze([at+a,at+b]));
    if(s.land!=null&&landAt==null)landAt=at+s.land;
    at+=s.ms;
  }
  return Object.freeze({move,shots:Object.freeze(shots),blows:Object.freeze(blows),chips:Object.freeze(chips),landAt,length:at});
}
const PLANS=Object.freeze({G:plan('G'),T:plan('T'),P:plan('P'),S:plan('S')});
// Everything on screen at `ms` of the film: which shot, the camera, the two
// animals, the effects. ms past the end holds the last shot.
function view(move,ms){
  const film=FILMS[move],p=PLANS[move];if(!film)return null;
  const t=cl(ms,0,p.length-.001);
  let i=p.shots.length-1;while(i>0&&t<p.shots[i].at)i--;
  const s=film[i],local=t-p.shots[i].at+Math.max(0,ms-(p.length-.001)),k=cl(local/s.ms);
  return {index:i,name:s.n,beat:s.beat,k,ms:local,cut:local<1,white:Boolean(s.white),
    cam:s.cam(k,local),a:s.a(k,local),v:s.v(k,local),fx:s.fx(k,local)};
}
return Object.freeze({FILMS,SOURCE,PLANS,plan,view,HERD,TRAMPLE,TRAMPLE_HITS,TRAMPLE_X,LIFT,BLAST,ROCKS,A0,V0,standSpot});
});
