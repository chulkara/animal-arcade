import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const c=require('../src/combat-cinematics-core.js');
// Bear rebuild (docs/arcade-shot-log.md "Bear rebuild"): each of the Bear's films
// replicates ONE arcade bear attack shot for shot. These tests hold our shot lists to
// the measured arcade lists (lengths within 15%) and check the framings by projecting
// points through camera() (film camera: 28° vertical fov, 16:10).
const FOV=28,ASPECT=1.6;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l);};
function ndc(cam,p){
  const C=[cam.x,cam.y,cam.z],f=norm(sub([cam.targetX,cam.targetY,cam.targetZ||0],C));
  const r=norm(cross(f,Math.abs(f[1])>.999?[0,0,-1]:[0,1,0])),u=cross(r,f);
  const v=sub(p,C),zc=dot(v,f),t=Math.tan(FOV/2*Math.PI/180)/(cam.zoom||1);
  return {x:dot(v,r)/zc/(t*ASPECT),y:dot(v,u)/zc/t,d:zc};
}
const ALL=Object.keys(c.PREMIUM_CLIP_MS.bear);
const ev=(move,slot=0,extra={})=>({attackerId:'bear',defenderId:'moose',attacker:slot,defender:1-slot,move,damage:40,key:'rb'+move+slot,...extra});
const X=s=>s===0?-2.02:2.02;
// the film's shots after the title, as [name, seconds] (camera().shot: the shot the
// runtime cuts on - a victim shot runs on through the ram)
function shots(e,nat){
  const t=c.duration(e,nat),out=[];let last=null,st=0;
  for(let ms=t.titleEnd;ms<t.returnAt;ms+=5){const s=c.camera(e,ms,nat).shot;
    if(s!==last){if(last)out.push([last,(ms-st)/1000]);last=s;st=ms;}}
  if(last)out.push([last,(t.returnAt-st)/1000]);
  return out;
}
const near=(got,want,label,tol=.15)=>assert.ok(Math.abs(got-want)<=want*tol+.011,label+': '+got.toFixed(2)+' s vs the arcade\'s '+want+' s');
const paid=fn=>{c.setPremium('bear',ALL);try{fn();}finally{c.setPremium('bear',null);}};

test('G = Nadare Breaker: the arcade shot list, lengths within 15% (paid Bear takes)',()=>paid(()=>{
  const e=ev('G'),t=c.duration(e,2000),s=shots(e,2000),len=n=>s.filter(x=>x[0]===n).reduce((a,x)=>a+x[1],0);
  assert.equal(t.film,'nadare');
  assert.deepEqual(s.map(x=>x[0]),['soloRise','soloRear','lunge','victim','comboSky','comboGather','comboFall','comboSmash','crash','watch'],
    'head-on, the bound at the lens, ONE victim shot through the ram and the uppercut, sky, fire void, the falling view, the punch, rocks, watch');
  near(len('soloRise')+len('soloRear'),1.2,'head-on on all fours');
  near(len('lunge'),.2,'the bound at the lens');
  // the victim alone 0.5 + the ram 0.7 + the uppercut 0.2 are one shot (arcade 89.07-90.47 s)
  near(len('victim'),1.4,'victim alone, the ram, the uppercut');
  assert.equal(t.victim,500);assert.equal(t.pressure,700);
  near(len('comboSky'),.67,'the victim small in the sky');
  near(len('comboGather'),1.5,'the fire void');
  near(len('comboFall'),1.37,'the falling victim\'s view down');
  near(len('comboSmash'),.96,'the wait and the punch');
  near(len('crash'),2.73,'the far rocks');
  near(len('watch'),2.07,'over the shoulder');
  assert.equal(t.showcase,0,'no showcase roar: the arcade goes from the title to the head-on crouch');
  // the same camera through the head-on shot (no cut), then the dolly
  const A=t.actionLead,c0=c.camera(e,t.titleEnd+50,2000),c1=c.camera(e,A+t.lungeAt-20,2000);
  assert.deepEqual([c0.x,c0.y,c0.z],[c1.x,c1.y,c1.z]);
  assert.equal(c.soloView(e,A+t.cutAt,2000).flash,0,'no flash cut inside the head-on shot');
}));

test('G: the falling view looks straight down at the Bear, a dot that grows; the watch is close over its shoulder',()=>{
  for(const slot of [0,1]){
    const e=ev('G',slot),t=c.duration(e,1500),away=slot===0?1:-1;
    let a=t.comboAt;const at={};for(const b of t.comboBeats){at[b.name]=[a,a+b.ms];a+=b.ms;}
    const bx=X(1-slot)-away*2.6*1.18,size=ms=>{const cam=c.camera(e,ms,1500);
      assert.equal(cam.shot,'comboFall');assert.ok(cam.y>10,'high above');
      const p=ndc(cam,[bx-.9,0,0]),q=ndc(cam,[bx+.9,0,0]);
      assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(q.x)<1&&Math.abs(q.y)<1,'the Bear is in the frame');
      return Math.hypot((p.x-q.x)*ASPECT,p.y-q.y)/2;};
    const s0=size(at.fall[0]+30),s1=size(at.fall[1]-30);
    assert.ok(s0<.12,'a dot on the ground at first ('+s0.toFixed(2)+')');
    assert.ok(s1>s0*2&&s1<.4,'it grows as the victim falls toward it ('+s1.toFixed(2)+')');
    const v=c.soloView(e,at.fall[0]+200,1500);
    assert.equal(v.showAttacker,true);assert.equal(v.showDefender,false);
    assert.equal(c.victimReaction(e,at.fall[0]+200,1500).pose,'splay');
    const w=c.camera(e,t.watchAt+400,1500);
    assert.equal(w.shot,'watch');
    assert.ok(Math.hypot(w.x-X(slot),w.z)<3.4,'close behind it');
  }
});

test('P = Batting Bear: the arcade shot list, lengths within 15% (paid Bear takes)',()=>paid(()=>{
  const e=ev('P'),t=c.duration(e,2000),s=shots(e,2000),len=n=>s.filter(x=>x[0]===n).reduce((a,x)=>a+x[1],0);
  assert.equal(t.film,'batting');
  assert.deepEqual(s.map(x=>x[0]),['showcase','soloRise','soloRear','soloFire','lunge','launch'],
    'head-on rise, the same shot after a white frame, the fire void, into the lens, ONE shot from the red arena to the landing');
  near(len('showcase')+len('soloRise'),1.83,'head-on: rises and cocks its arm');
  near(len('soloRear'),.47,'the same shot between the two white frames');
  near(len('soloFire')+len('lunge'),.96,'the fire void and the face into the lens');
  near(len('launch'),2.9,'red arena, the drop, the landing, the number');
  assert.equal(t.pov,0);assert.equal(t.crashAt,null);assert.equal(t.through,true);
  const A=t.actionLead;
  // ONE head-on camera from the title's white to the fire void
  const cams=[t.titleEnd+40,A-20,A+t.cutAt+100,A+t.fireStart-20].map(ms=>c.camera(e,ms,2000));
  for(const k of cams)assert.deepEqual([k.x,k.y,k.z,k.targetY],[cams[0].x,cams[0].y,cams[0].z,cams[0].targetY]);
  // two white frames: at the cut and again as the fire comes up
  assert.ok(c.soloView(e,A+t.cutAt,2000).flash>.8);assert.ok(c.soloView(e,A+t.fireStart,2000).flash>.8);
  assert.ok(c.soloView(e,A+t.fireStart+300,2000).fire>.9,'the fire void');
  // no contact two-shot: a white frame, then the red arena
  const mid=A+t.contact+40,v=c.soloView(e,mid,2000);
  assert.equal(c.shot(e,mid,2000).shot,'lunge');assert.equal(v.contact,0);assert.equal(v.flash,1);
  assert.ok(t.launchAt-(A+t.contact)<=120,'a frame or two, not a held two-shot');
}));

test('P (free Bear): the same film - the slowed wind-up fills the head-on shot',()=>{
  c.setMeasuredContact('bear','P',983); // (as measured on the packed rig)
  try{
    const e=ev('P'),t=c.duration(e,3000),s=shots(e,3000),len=n=>s.filter(x=>x[0]===n).reduce((a,x)=>a+x[1],0);
    assert.deepEqual(s.map(x=>x[0]),['soloRise','soloRear','soloFire','lunge','launch']);
    near(len('soloRise'),1.83,'head-on: rises and cocks its arm');
    near(len('soloRear'),.47,'between the white frames');
    assert.equal(t.showcase,0);
  }finally{c.clearMeasuredContacts();}
});

test('P: one fixed wide shot from the side - the victim drops in from the top and lies right of centre; only the total pops',()=>{
  for(const slot of [0,1]){
    const e=ev('P',slot),t=c.duration(e,2000),away=slot===0?1:-1;
    const cams=[t.launchAt+20,t.landAt-10,t.landAt+900,t.returnAt-20].map(ms=>c.camera(e,ms,2000));
    // (fixed but for the blow's shake)
    for(const k of cams){assert.equal(k.shot,'launch');assert.ok(Math.abs(k.x-cams[3].x)<.2&&Math.abs(k.y-cams[3].y)<.1&&k.z===cams[3].z&&k.targetX===cams[3].targetX&&k.targetY===cams[3].targetY);}
    const at=ms=>{const l=c.soloView(e,ms,2000).launch;return ndc(c.camera(e,ms,2000),[X(1-slot)+l.drift,l.y,0]);};
    const a=at(t.launchAt+30),b=at(t.launchAt+330),d=at(t.landAt+600);
    assert.ok(a.y>.9,'it comes in at the top of the frame ('+a.y.toFixed(2)+')');
    assert.ok(b.y<a.y&&b.y>d.y,'falling');
    assert.ok(d.y<-.05&&d.y>-.6,'on the ground in the lower half');
    assert.ok(d.x*away>.05&&d.x*away<.4,'right of centre, as the arcade (mirrored for player two)');
    assert.ok((a.x-d.x)*away<0,'travelling across the frame as it falls');
    assert.ok(c.soloView(e,t.launchAt+200,2000).redSky>.9,'the arena is washed red');
    assert.equal(c.soloView(e,t.landAt+400,2000).redSky,0,'day again soon after the landing');
    assert.equal(c.soloView(e,t.launchAt+200,2000).flight,0,'no sky speed lines: it is the arena');
    const y=c.tally(e,t);assert.equal(y.chips.length,0);assert.ok(Math.abs(y.totalAt-t.landAt)<=100);
  }
});

const SCRIPTS={
  T:{film:'leap',beats:[['comboCoil',1.0],['comboSpring',.4],['comboUp',.65],['comboDrop',.9],['comboPov',.6],['comboClose',.25],['boom',2.25],['stand',3.3]]},
  S:{film:'boulder',beats:[['comboClose',1.5],['comboLift',1.5],['comboThrow',.85],['comboStand',1.4],['comboLens',.3],['comboLand',.6],['comboSky',.7],['comboCrack',.6],['boom',1.5],['stand',2.8]]}};
test('T = the leap, S = the boulder drop: script films, the arcade shot lists exactly (free and paid)',()=>{
  const check=()=>{for(const [m,want] of Object.entries(SCRIPTS)){
    const e=ev(m),t=c.duration(e,1700),s=shots(e,1700);
    assert.equal(t.film,want.film);assert.equal(t.script,true);
    assert.deepEqual(s.map(x=>x[0]),want.beats.map(x=>x[0]),m);
    s.forEach((x,i)=>near(x[1],want.beats[i][1],m+' '+x[0],.02));
    // no opening strike, no contact two-shot, no hit-stop, no strike choreography
    assert.equal(t.actionLead,t.titleEnd);assert.equal(t.contact,0);assert.equal(t.comboAt,t.titleEnd);
    for(let ms=t.titleEnd;ms<t.returnAt;ms+=40){
      assert.equal(c.hitStop(e,ms,1700),false);
      const b=c.blocking(e,ms,1700);assert.equal(b.attackerTravel,0);assert.equal(b.strike,0);
      assert.notEqual(c.shot(e,ms,1700).shot,'contact');}
    // the explosion is where the victim stood; the attacker stands in front of it, turned to the lens
    const boom=c.soloView(e,t.landAt+500,1700);
    assert.equal(boom.crash.kind,'boom');assert.ok(Math.abs(boom.crash.far)<1&&boom.crash.side===0);
    assert.equal(boom.showAttacker,false);assert.equal(boom.showDefender,false);
    const stand=c.soloView(e,t.watchAt+500,1700),cam=c.camera(e,t.watchAt+500,1700);
    assert.equal(stand.showAttacker,true);assert.ok(stand.crash.turn>2,'turned back toward the lens');
    const head=ndc(cam,[X(0),1.2,0]),blast=ndc(cam,[X(1)+stand.crash.far,2,0]);
    assert.ok(Math.abs(head.x)<.45,'the attacker near the centre');assert.ok(blast.d>head.d+3,'the blast behind it');
    assert.ok(Math.abs(blast.x)<1,'and in the frame');
  }};
  check();paid(check);
});

test('T: springs out of the frame, shrinks into the sky, falls at the lens until it fills it, then the POV of the tiny victim',()=>{
  for(const slot of [0,1]){
    const e=ev('T',slot),t=c.duration(e,1700),at={};let a=t.comboAt;for(const b of t.comboBeats){at[b.name]=[a,a+b.ms];a+=b.ms;}
    const bear=(ms,tall=2.4)=>{const v=c.soloView(e,ms,1700),cam=c.camera(e,ms,1700),away=slot===0?1:-1;
      const bx=X(slot)+away*v.combo.aX,lo=ndc(cam,[bx,v.combo.aY,0]),hi=ndc(cam,[bx,v.combo.aY+tall,0]);
      // (seen from below, its size on screen is its body length, not its height)
      const p=ndc(cam,[bx-1.2,v.combo.aY+1,0]),q=ndc(cam,[bx+1.2,v.combo.aY+1,0]);
      return {v,cam,lo,hi,frac:Math.max(Math.abs(hi.y-lo.y)/2,Math.hypot((p.x-q.x)*ASPECT,p.y-q.y)/2),d:lo.d};};
    const coil=bear(at.coil[0]+300,1.5);
    assert.equal(coil.v.showDefender,false);assert.ok(coil.frac>.4&&coil.frac<.95,'on all fours it fills most of the head-on frame ('+coil.frac.toFixed(2)+')');
    assert.ok(coil.cam.y<1,'low');
    const sp=bear(at.spring[1]-60,1.5);assert.ok(sp.lo.y>1,'out of the top of the frame by the end of the spring');
    assert.deepEqual(c.victimBlows(t),[],'the dust under its feet is not a blow on the victim');
    const up=[.05,.4,.95].map(f=>bear(at.up[0]+(at.up[1]-at.up[0])*f));
    for(const u of up)assert.ok(Math.abs(u.lo.x)<1&&Math.abs(u.lo.y)<1,'in the frame');
    assert.ok(up[0].frac>.2&&up[0].frac<.5,'about a third of the frame at first ('+up[0].frac.toFixed(2)+')');
    assert.ok(up[2].frac<.12,'small by the end ('+up[2].frac.toFixed(2)+')');
    const dr=[.05,.5,.97].map(f=>bear(at.drop[0]+(at.drop[1]-at.drop[0])*f));
    assert.ok(dr[0].frac<.2&&dr[1].frac>dr[0].frac&&dr[2].frac>.9,'it grows until it fills the lens ('+dr.map(x=>x.frac.toFixed(2))+')');
    assert.equal(dr[1].v.script.lines,'attacker');
    // POV: the victim alone, small, looking up; then close; no chips, the total on the explosion
    const pv=c.soloView(e,at.pov[0]+300,1700),cam=c.camera(e,at.pov[0]+300,1700);
    assert.equal(pv.showAttacker,false);assert.equal(pv.showDefender,true);assert.ok(pv.pov>.9);
    const v0=ndc(cam,[X(1-slot),0,0]),v1=ndc(cam,[X(1-slot),2.2,0]);
    assert.ok(Math.hypot(v0.x-v1.x,v0.y-v1.y)/2<.25,'tiny from high above');
    assert.equal(c.victimReaction(e,at.pov[0]+300,1700).pose,'braceUp');
    assert.equal(c.victimReaction(e,at.close[0]+100,1700).pose,'braceUp');
    assert.deepEqual(c.povWindow(t),at.pov);
    assert.ok(c.soloView(e,at.close[1]-5,1700).flash>.9,'white into the explosion');
    const y=c.tally(e,t);assert.equal(y.chips.length,0);assert.ok(Math.abs(y.totalAt-t.landAt)<=100,'the total pops on the explosion');
  }
});

test('S: the boulder - held overhead, hurled, at the lens, onto the victim, the victim against the sun, the crack and the blast',()=>{
  for(const slot of [0,1]){
    const e=ev('S',slot),t=c.duration(e,1700),at={},away=slot===0?1:-1;let a=t.comboAt;for(const b of t.comboBeats){at[b.name]=[a,a+b.ms];a+=b.ms;}
    const V=(n,f)=>c.soloView(e,at[n][0]+(at[n][1]-at[n][0])*f,1700),K=(n,f)=>c.camera(e,at[n][0]+(at[n][1]-at[n][0])*f,1700);
    assert.equal(V('close',.5).script.rock,null);
    const cu=K('close',.5);assert.ok(Math.hypot(cu.x-(X(slot)+away*.9),cu.z)<2.8,'extreme close-up');
    // lift: over its head, in the frame, more than half of it
    const lf=V('lift',.8).script.rock,lc=K('lift',.8);
    assert.ok(lf.on&&lf.y-lf.r>1.9,'the boulder is over its head');assert.ok(Math.abs(lf.x-X(slot))<.6);
    const top=ndc(lc,[lf.x,lf.y+lf.r,0]),bot=ndc(lc,[lf.x,lf.y-lf.r,0]);
    assert.ok(top.y<1&&bot.y>-1,'in the frame');assert.ok((top.y-bot.y)/2>.4&&(top.y-bot.y)/2<.8,'most of the frame ('+((top.y-bot.y)/2).toFixed(2)+')');
    assert.ok(lc.y<.6&&lc.targetY>2,'from low, looking up');
    // throw: it leaves upward and toward the victim; gone by the end
    const t0=V('throw',.2).script.rock,t1=V('throw',.8).script.rock;
    assert.ok(t1.y>t0.y+3&&(t1.x-t0.x)*away>2);assert.ok(!V('throw',.999).script.rock.on);
    assert.equal(V('stand',.5).script.rock,null);assert.equal(V('stand',.5).showAttacker,true);
    // lens: from under it, it grows until it fills the frame
    const size=f=>{const r=V('lens',f).script.rock,k=K('lens',f),p=ndc(k,[r.x+r.r,r.y,0]),q=ndc(k,[r.x-r.r,r.y,0]);return Math.hypot((p.x-q.x)*ASPECT,p.y-q.y)/2;};
    assert.ok(size(.05)<.32&&size(.98)>.8,'the boulder comes down at the lens ('+size(.05).toFixed(2)+' to '+size(.98).toFixed(2)+')');
    assert.equal(V('lens',.5).showAttacker,false);assert.equal(V('lens',.5).showDefender,false);
    // land: on the victim's mark, dust, a blow
    const lb=t.comboBeats.find(b=>b.name==='land'),hit=lb.hit/lb.ms;
    assert.equal(V('land',hit*.5).showDefender,true);assert.equal(c.victimReaction(e,at.land[0]+20,1700).pose,'braceUp');
    const rest=V('land',.9).script.rock;assert.ok(Math.abs(rest.x-X(1-slot))<.01&&rest.y<rest.r,'it sits on the victim\'s mark');
    assert.ok(V('land',hit+.1).engulf!=null,'dust');assert.equal(V('land',.9).showDefender,false,'under it');
    // sky: the victim alone, small against the sun
    const sk=V('sky',.5);assert.equal(sk.showDefender,true);assert.ok(sk.flight>.9&&sk.launch.y>6);
    assert.equal(c.victimReaction(e,at.sky[0]+300,1700).pose,'splay');
    // crack: it comes back down on the boulder, which blows
    const cr0=V('crack',.1),cr1=V('crack',.8);
    assert.ok(cr0.script.rock.on);assert.ok(!cr1.script.rock.on,'the boulder is gone');
    assert.ok(cr1.crash&&cr1.crash.age>0,'the blast');
    // blows: the boulder's landing and the crack; chips only there
    assert.deepEqual(c.victimBlows(t).map(Math.round),[at.land[0]+lb.hit,at.crack[0]+300]);
    const y=c.tally(e,t);assert.ok(y.chips.length>=4);
    for(const ch of y.chips)assert.ok(ch.at>=at.land[0]+100&&ch.at<t.landAt,'chips from the landing on');
  }
});

test('script beats name a clip for the paid Bear and one for the free Bear',()=>{
  const free=new Set(['idle','run','walk','G','T','P','S','roar','victory','rear','lower','brace']);
  for(const m of ['T','S'])for(const b of c.SOLO.bear[m].script){
    if(!b.clip)continue;
    assert.ok(b.clip.some(k=>c.PREMIUM_CLIP_MS.bear[k.key]),m+' '+b.name+': a paid take');
    assert.ok(b.clip.some(k=>free.has(k.key)),m+' '+b.name+': a free clip');
    for(const k of b.clip)assert.ok(k.rate>=0&&(k.from!=null||k.lead!=null));
  }
});

test('the old Bear rows stay available as the shared-grammar fixture (event.rebuild===false)',()=>{
  const k=m=>c.duration(ev(m,0,{rebuild:false}),3000);
  assert.equal(k('G').comboKind,'launcher');assert.equal(k('T').ending,'quake');
  assert.equal(k('P').showcase,2000);assert.equal(k('S').comboKind,'rush');
  for(const m of 'GTPS')assert.equal(k(m).film,null);
  // and it never picks up the paid takes
  paid(()=>{assert.equal(k('P').premium,undefined);assert.equal(c.premiumFilm(ev('P',0,{rebuild:false})),null);});
});
