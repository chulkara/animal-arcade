// Attack pass 2026-12-19 (docs/arcade-shot-log.md "Attack pass"): the swimmer's
// rush opening, the Shark's tail move as the arcade films it, closer head-on
// showcases, the stand shot with the shark large in the foreground.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const director=require('../src/combat-cinematics-core.js');
const shark=require('../src/shark-action-core.js');
// (mfilm:false: the Moose's own films are replicated shot lists now, tests/moose-films.test.mjs;
// here it keeps the shared grammar covered)
const mk=(id,move,extra={})=>({mfilm:false,film:true,attacker:0,defender:1,attackerId:id,defenderId:id==='bear'?'moose':'bear',move,damage:30,...extra});
const shots=(e,from,to)=>{const out=[];for(let ms=from;ms<to;ms+=10){const n=director.shot(e,ms).shot;if(out.at(-1)!==n)out.push(n);}return out;};

test('rush opening: the coil is the attacker coming at the lens, the dolly ends on the cut',()=>{
 for(const [id,mv] of [['shark','G'],['shark','T'],['moose','G']]){
  const e=mk(id,mv),t=director.duration(e);
  assert.equal(t.rush,true,id+mv);
  assert.equal(t.actionLead-t.titleEnd,900,'a short coil: the rush itself');
  // head-on, dead ahead of it, the dolly accelerating to 1 at the cut
  const c0=director.camera(e,t.titleEnd+30),c1=director.camera(e,t.actionLead-10);
  assert.equal(c0.shot,'soloRise');
  assert.ok(Math.abs(c0.z)<1,'head-on, not a 3/4');
  assert.ok(c0.lunge<.05&&c1.lunge>.95,'the lens closes on its face over the coil');
  const mid=director.soloView(e,(t.titleEnd+t.actionLead)/2).lunge;
  assert.ok(mid<.6,'it accelerates, then holds on the mouth for the cut');
  // speed lines only once it is close; none of the dolly before the blow
  assert.equal(director.soloView(e,t.titleEnd+50).streak,0);
  assert.ok(director.soloView(e,t.actionLead-20).streak>.9);
  assert.equal(director.soloView(e,t.actionLead+t.lungeAt+60).lunge,0);
 }
});

test('ground rush: behind its flank, low, a wide lens, the victim on screen far ahead',()=>{
 for(const [id,mv] of [['shark','G'],['shark','T'],['moose','G']]){
  const e=mk(id,mv),t=director.duration(e),ms=t.actionLead+200;
  const c=director.camera(e,ms),v=director.soloView(e,ms);
  assert.ok(c.x<-2.02,'behind the attacker (slot 0 stands at -2.02)');
  assert.ok(c.targetX>2,'aimed at the victim');
  assert.ok(c.zoom<=.5,'wide lens');
  assert.equal(v.showDefender,true);
  assert.equal(v.streak,1);
 }
 // mirrored for slot 1
 const e={...mk('shark','T'),attacker:1,defender:0},t=director.duration(e);
 assert.ok(director.camera(e,t.actionLead+200).x>2.02);
});

test("the Shark's tail move, as the arcade: rush, ground rush, flip two-shot, slam, sky, second blow, far explosion, stand",()=>{
 const e=mk('shark','T'),t=director.duration(e);
 assert.equal(t.victim,0,'no victim-alone shot: the flip is seen in the two-shot');
 assert.deepEqual(shots(e,t.titleEnd,t.returnAt),
  ['soloRise','soloRear','lunge','contact','comboUp','comboSky','comboGather','comboSmash','boom','stand']);
 // the flip: from the victim's far side, low, both on screen, held to the contact
 const flipAt=t.actionLead+t.cutAt+100,c=director.camera(e,flipAt);
 assert.ok(c.x>2.02&&c.y<.6&&c.z>7,'low and wide, past the victim');
 assert.equal(director.camera(e,t.actionLead+t.contact-20).x,c.x,'one shot to the contact');
 assert.equal(director.soloView(e,flipAt).showDefender,true);
 // the second blow is its tail again; it goes straight to the explosion
 assert.deepEqual({up:t.comboMoves.up,blow:t.comboMoves.blow},{up:'G',blow:'T'});
 assert.equal(t.crashKind,'boom');
 assert.equal(t.crashAt,t.launchAt,'no second flight from the ground');
 // the move itself: a long low charge, then the flip onto the contact
 const low=shark.sampleMove('Technique',640).pose,top=shark.sampleMove('Technique',1150).pose;
 assert.ok(low.lift<-.2&&low.travel>1&&Math.abs(low.pitch)<.3,'charging low and level');
 assert.ok(top.lift>1.3&&top.travel>3.5,'up and over the victim');
});

test('closer head-on shots for the shark, and it ends large in the stand shot',()=>{
 const dist=(e,ms)=>{const c=director.camera(e,ms);return Math.hypot(c.x-(-2.02),c.z);};
 const sp=mk('shark','P'),bp=mk('bear','P',{rebuild:false,premium:false,showcase:false}),ts=director.duration(sp),tb=director.duration(bp);
 assert.ok(dist(sp,ts.actionLead-400)<dist(bp,tb.actionLead-400)*.75,'the narrow swimmer is filmed nearer');
 const ss=mk('shark','S'),ms=mk('moose','S'),t1=director.duration(ss),t2=director.duration(ms);
 assert.equal(director.shot(ss,t1.watchAt+500).shot,'stand');
 assert.ok(dist(ss,t1.watchAt+500)<dist(ms,t2.watchAt+500)*.6,'about twice as near as the Moose');
 // the school move ends on its blast: the red-sky throw, no far rocks
 assert.equal(ts.crashAt,null);assert.ok(ts.barrage>0&&ts.through);
});
