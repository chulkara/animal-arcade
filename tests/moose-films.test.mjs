import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const c=require('../src/combat-cinematics-core.js');
const mf=require('../src/moose-films-core.js');
// The Moose's four attack films are shot lists replicated from one arcade
// attack each (docs/arcade-shot-log.md "Moose rebuild 2026-12-19").
const FOV=28,ASPECT=1.6;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l);};
function ndc(cam,p){
  const C=[cam.x,cam.y,cam.z],f=norm(sub([cam.tx,cam.ty,cam.tz||0],C)),r=norm(cross(f,[0,1,0])),u=cross(r,f);
  const v=sub(p,C),zc=dot(v,f),t=Math.tan(FOV/2*Math.PI/180)/(cam.zoom||1);
  return {x:dot(v,r)/zc/(t*ASPECT),y:dot(v,u)/zc/t,d:zc};
}
// (seen from below: its length across the frame, in frame heights)
const span=(cam,p,len)=>{const a=ndc(cam,[p[0]-len/2,p[1],p[2]]),b=ndc(cam,[p[0]+len/2,p[1],p[2]]);return Math.abs(b.x-a.x)*ASPECT/2;};
// share of the frame height a thing `tall` metres high takes at point p
const size=(cam,p,tall)=>{const a=ndc(cam,p),b=ndc(cam,[p[0],p[1]+tall,p[2]]);return Math.abs(b.y-a.y)/2;};
const ev=(move,slot=0,extra={})=>({attackerId:'moose',defenderId:'bear',attacker:slot,defender:1-slot,move,key:'m'+move+slot,damage:30,...extra});
// arcade shot lengths (s), in order, from the shot log tables
const ARCADE={
  G:[.6,.35,.25,1.25,.45,.7,3.0,.25,3.0,1.75],
  T:[.5,1.1,.35,2.7,.25,.9,.25,1.2,2.7],
  P:[1.75,.25,1.4,.25,.4,1.75,.25,1.25,2.9,1.4],
  S:[.6,1.5,1.0,.9,5.0,.75,.25,.75,.4,.75,.9,1.5]
};
test('moose films: the same number of shots as the arcade attack, each within 15% of its length',()=>{
  for(const m of 'GTPS'){
    const p=mf.PLANS[m];
    assert.equal(p.shots.length,ARCADE[m].length,m+' shot count');
    p.shots.forEach((s,i)=>{const a=ARCADE[m][i]*1000;
      assert.ok(Math.abs(s.ms-a)<=Math.max(60,a*.15),`${m} ${s.name}: ${s.ms} vs arcade ${a}`);});
    const total=ARCADE[m].reduce((x,y)=>x+y,0)*1000;
    assert.ok(Math.abs(p.length-total)/total<.1,m+' whole film within 10%');
    assert.ok(mf.SOURCE[m].video&&mf.SOURCE[m].to>mf.SOURCE[m].from);
  }
});
test('moose films: every frame of every shot is a complete, finite picture',()=>{
  for(const m of 'GTPS')for(let t=0;t<mf.PLANS[m].length;t+=33){
    const v=mf.view(m,t);
    for(const k of ['x','y','z','tx','ty','tz'])assert.ok(Number.isFinite(v.cam[k]),`${m} ${v.name} cam.${k}`);
    for(const o of [v.a,v.v])for(const [k,x] of Object.entries(o))if(typeof x==='number')assert.ok(Number.isFinite(x),`${m} ${v.name} ${k}`);
    if(!v.a.hide)assert.ok(v.a.clip,'the attacker always has a pose');
    assert.ok(Math.hypot(v.cam.x-v.cam.tx,v.cam.y-v.cam.ty,v.cam.z-v.cam.tz)>.5,'the camera looks somewhere');
  }
});
test('moose films: the timeline hands the rest of the game its beats',()=>{
  for(const m of 'GTPS')for(const slot of [0,1]){
    const e=ev(m,slot),t=c.duration(e,2000),p=mf.PLANS[m];
    assert.ok(t.solo&&t.mfilm);
    assert.equal(t.actionLead,c.SOLO_MS.lead,'the first shot follows the title white directly');
    assert.equal(t.landAt,t.actionLead+p.landAt);assert.equal(t.returnAt,t.actionLead+p.length);
    assert.ok(t.landAt<t.returnAt-800,'the total has time to read before the return');
    assert.deepEqual(c.victimBlows(t).slice(0,-1),p.blows.map(b=>t.actionLead+b));
    // shots: title, then the film's, then the return
    assert.equal(c.shot(e,t.actionLead-10,2000).shot,'soloTitle');
    const names=p.shots.map(s=>c.shot(e,t.actionLead+s.at+s.ms/2,2000).shot);
    assert.deepEqual(names,p.shots.map(s=>'mf'+s.name[0].toUpperCase()+s.name.slice(1)));
    assert.equal(c.shot(e,t.returnAt+20,2000).shot,'returnWide');
    // the tally bursts only inside the film's own number windows and the total lands at landAt
    const T=c.tally(e,t);
    for(const ch of T.chips)assert.ok(t.tallyWindows.some(([a,b])=>ch.at>=a-1&&ch.at<=b+1),m+' chip inside a window');
    assert.equal(T.totalAt,t.landAt+60);
    assert.equal(c.hitStop(e,t.actionLead+t.contact+10,2000),false);
  }
});
test('moose films: the camera is mirrored for the right-hand player and cuts on every shot',()=>{
  for(const m of 'GTPS'){
    const a=ev(m,0),b=ev(m,1),t=c.duration(a,2000);
    for(const s of mf.PLANS[m].shots){
      const at=t.actionLead+s.at+s.ms*.4,ca=c.camera(a,at,2000),cb=c.camera(b,at,2000);
      assert.ok(ca.snap&&ca.mfilm);
      assert.ok(Math.abs(ca.targetX+cb.targetX)<1e-6&&Math.abs(ca.z-cb.z)<1e-6,m+' '+s.name+' mirrored');
    }
  }
});
test('moose films: a knockout goes from the last shot to the win; a Resurrection holds it for the banner; opt-outs',()=>{
  const e=ev('T',0,{finished:true,knockout:true}),t=c.duration(e,2000);
  assert.equal(t.victoryStart,t.returnAt-300);
  const r=c.duration(ev('T',0,{resurrected:true}),2000),n=c.duration(ev('T'),2000);
  assert.equal(r.returnAt,n.returnAt+c.REVIVE_MS.pose);assert.equal(r.reviveAt,r.returnAt);
  assert.ok(r.bannerAt>n.returnAt&&r.bannerAt<r.returnAt);
  assert.ok(c.soloView(ev('T',0,{resurrected:true}),r.returnAt-500,2000).active);
  assert.ok(!c.duration(ev('G',0,{mfilm:false}),2000).mfilm,'event.mfilm===false keeps the older grammar');
  assert.ok(!c.duration(ev('G',0,{rebuild:false}),2000).mfilm,'so does rebuild:false');
  assert.ok(!c.duration({...ev('G'),attackerId:'bear',defenderId:'moose'},2000).mfilm,'only the Moose');
  assert.ok(!c.duration(ev('P',0,{special:true,goldChange:true}),2000).mfilm,'a Gold art is its own film');
});
test('G (bison charge + herd): framing and staging follow the shot list',()=>{
  const V=(ms)=>mf.view('G',ms);
  // rushLens: head-on, a speck growing to ~half the frame
  const r0=V(10),r1=V(590);
  assert.ok(size(r0.cam,[r0.a.x,0,0],2.5)<.2&&size(r1.cam,[r1.a.x,0,0],2.5)>.38);
  assert.ok(Math.abs(ndc(r1.cam,[r1.a.x,1.3,0]).x)<.2,'dead ahead');
  // sky: the victim ~8% of the frame, alone
  const s=V(1200+600);assert.ok(s.a.hide&&s.fx.lines===1);
  const sv=span(s.cam,[s.v.x,s.v.y,0],2.6);assert.ok(sv>.05&&sv<.14,'victim small in the sky '+sv.toFixed(3));
  // the herd: held alone first, then twelve runners come from the horizon behind it
  const h0=V(3600+600),h1=V(3600+1400),h2=V(3600+2950);
  assert.equal(h0.fx.herd,null);assert.equal(h1.fx.herd.length,12);
  assert.ok(h1.fx.herd.every(m=>m.z<-40)&&h2.fx.herd.every(m=>m.z>-22&&m.z<-8),'from far behind to just behind it');
  const hs=size(h0.cam,[0,0,0],2.5);assert.ok(hs>.42&&hs<.6,'the Moose ~half the frame ('+hs.toFixed(2)+')');
  // trample: four passes each bounce the victim; runners cross left to right
  const T0=6850;
  assert.equal(V(T0+300).v.clip,'down','it lies where it landed until the first pass');
  for(const h of mf.TRAMPLE_HITS)assert.ok(V(T0+h+250).v.y>1,'up in the air after the pass at '+h);
  assert.ok(V(T0+100).fx.herd[0].x<V(T0+900).fx.herd[0].x);
  // dust: both hidden, a cloud between the lens and the spot, the total over it
  const d=V(9850+500);assert.ok(d.a.hide&&d.v.hide&&d.fx.dust[0].kind==='cloud'&&d.fx.dust[0].size>8);
});
test('T (elephant lifter): scoop, lift onto the rack, the long hold, the fling, the far blast, the stand',()=>{
  const V=(ms)=>mf.view('T',ms),L=mf.LIFT;
  assert.equal(V(700).fx.fire,1,'the scoop burns before a wall of fire');
  assert.ok(V(1700).v.attach&&V(3000).v.attach,'the victim rides the rack through the lift and the hold');
  // the clip's own beats land on the shots: hook during `lift`, the hold through `hold`, the fling in `fling`
  assert.ok(V(1600).a.t>=L.hook-.01&&V(1949).a.t<=L.hold+.01);
  assert.ok(V(1960).a.t>=L.hold-.01&&V(4640).a.t<=L.fling+.01);
  assert.ok(V(4660).a.t>=L.fling-.01);
  const h=V(3000);assert.ok(ndc(h.cam,[h.a.x,1.2,0]).x<0,'the Moose fills the left of the hold shot');
  const s0=V(4900+20),s1=V(4900+880);
  assert.ok(span(s0.cam,[s0.v.x,s0.v.y,0],2.6)>.3&&span(s1.cam,[s1.v.x,s1.v.y,0],2.6)<.22,'a quarter of the frame, receding');
  const b=V(6050+400);assert.equal(b.fx.crash.rocks,false);assert.ok(b.fx.crash.age>0);
  const st0=V(7250+50),st1=V(7250+2600);
  assert.ok(ndc(st0.cam,[st0.a.x,1.3,st0.a.z]).x<-.6,'walks in from the edge');
  assert.ok(Math.abs(ndc(st1.cam,[st1.a.x,1.3,st1.a.z]).x)<.35,'ends near the middle');
  const big=size(st1.cam,[st1.a.x,0,st1.a.z],2.5);assert.ok(big>.55&&big<.9,'large in the stand ('+big.toFixed(2)+')');
});
test('P (bison world-breaker): showcase to white, the ground bursting, the red sky, the world on fire',()=>{
  const V=(ms)=>mf.view('P',ms);
  assert.ok(V(1700).fx.flash>.8&&V(600).fx.glow>0);
  assert.ok(V(1800).white&&V(3700).white&&V(5900).white);
  const e=V(2600);assert.ok(e.fx.burst&&e.a.hide&&e.v.clip==='brace');
  assert.ok(V(3500).fx.pillar);
  const r=V(4600);assert.equal(r.fx.red,1);const rs=span(r.cam,[r.v.x,r.v.y,r.v.z||0],2.6);assert.ok(rs>.06&&rs<.18,'small in the red sky '+rs.toFixed(3));
  assert.equal(V(6500).fx.planet.mode,'ring');assert.equal(V(8000).fx.planet.mode,'fire');
  assert.ok(V(11500).fx.flash>.9,'ends in white');
  const e2=ev('P'),t=c.duration(e2,2000),sv=c.soloView(e2,t.actionLead+8000,2000);
  assert.ok(!sv.showAttacker&&!sv.showDefender,'neither animal is drawn over the world');
});
test('S (bison ram and carry): rammed, carried off, round the world, into the rocks, trots back',()=>{
  const V=(ms)=>mf.view('S',ms);
  for(const ms of [700,2500,3500,8500,9100,10200])assert.ok(V(ms).v.attach,'carried at '+ms);
  assert.ok(V(700).a.x<V(2000).a.x&&V(2500).a.x<V(3900).a.x,'it keeps running the same way');
  const ram=V(1200),hs=size(ram.cam,[ram.a.x,0,0],2.5);assert.ok(hs>1.0,'the ram is tight: the body overfills the frame');
  const g=V(2600),gs=size(g.cam,[g.a.x,0,0],2.5);assert.ok(gs>.45&&gs<.65,'the gallop shows the whole animal ('+gs.toFixed(2)+')');
  const o0=V(3110),o1=V(3990);assert.ok(size(o0.cam,[o0.a.x,0,0],2.5)>3*size(o1.cam,[o1.a.x,0,0],2.5),'it shrinks into the distance');
  assert.equal(V(6000).fx.planet.mode,'streak');
  const a0=V(8310),a1=V(9040);assert.ok(size(a0.cam,[a0.a.x,0,a0.a.z],2.5)<.15&&size(a1.cam,[a1.a.x,0,a1.a.z],2.5)>.3,'arrives out of the distance');
  const p0=V(9310),p1=V(10040);
  assert.ok(Math.hypot(p1.cam.x-mf.ROCKS.x,p1.cam.z-mf.ROCKS.z)<.6*Math.hypot(p0.cam.x-mf.ROCKS.x,p0.cam.z-mf.ROCKS.z),'the lens rushes at the rocks');
  assert.ok(V(10200).a.x<mf.ROCKS.x&&V(10440).a.x>mf.ROCKS.x-4,'it reaches the rocks');
  assert.ok(V(10500).fx.crash.rocks&&V(10500).fx.crash.age>=0,'the rocks burst');
  for(const ms of [8500,9100,9600,10300])assert.ok(V(ms).fx.crash.rocks&&V(ms).fx.crash.age<0,'the outcrop stands whole before it');
  const t0=V(12100+50),t1=V(12100+1450);
  assert.ok(size(t1.cam,[t1.a.x,0,t1.a.z],2.5)>2.5*size(t0.cam,[t0.a.x,0,t0.a.z],2.5),'trots out toward the lens, ending large');
});
