import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const P=require('../src/procedural-pose-core.js');
const {v,sub,len,dot}=P.vec;
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<=eps;

test('two-bone keeps bone lengths and reaches a reachable target',()=>{
  const a=v(0,1,0),b=v(.1,.5,0),c=v(0,0,0);
  const t=v(.15,.05,.05);
  const r=P.twoBone(a,b,c,t);
  assert.ok(near(len(sub(r.b,a)),len(sub(b,a)),1e-9));
  assert.ok(near(len(sub(r.c,r.b)),len(sub(c,b)),1e-9));
  assert.ok(len(sub(r.c,t))<1e-9);
  assert.equal(r.clamped,false);
});

test('two-bone keeps the knee on its side (never inverts)',()=>{
  const a=v(0,1,0),b=v(.2,.5,0),c=v(0,0,0);   // knee forward (+x)
  for(const t of [v(-.2,.05,0),v(.2,.1,0),v(0,.3,.1),v(.05,0,-.1)]){
    const r=P.twoBone(a,b,c,t);
    const line=sub(r.c,a),kn=sub(r.b,a);
    // knee's offset from the hip→foot line still points toward +x
    const off=sub(kn,P.vec.scale(P.vec.norm(line),dot(kn,P.vec.norm(line))));
    assert.ok(off.x>0,'knee flipped for target '+JSON.stringify(t));
  }
});

test('two-bone clamps an over-stretched target short of a locked leg',()=>{
  const a=v(0,1,0),b=v(.05,.5,0),c=v(0,0,0);
  const r=P.twoBone(a,b,c,v(0,-2,0));
  assert.equal(r.clamped,true);
  const total=len(sub(b,a))+len(sub(c,b));
  assert.ok(len(sub(r.c,a))<=total*P.IK.reach+1e-9);
  assert.ok(near(len(sub(r.c,r.b)),len(sub(c,b)),1e-9));
});

test('foot latches in stance and holds while the body slides',()=>{
  const s=P.footState(),L=1.3;
  let out;
  // standing still: clip foot still in its own frame
  for(let i=0;i<20;i++)out=P.footStep(s,{anim:v(1,0,0),local:v(0,0,0),ground:0,L,dt:16});
  assert.equal(out.contact,true);
  assert.ok(out.weight>.99);
  // body slides 10 cm (less than the re-plant threshold): the foot stays
  out=P.footStep(s,{anim:v(1.1,0,0),local:v(0,0,0),ground:0,L,dt:16});
  assert.ok(near(out.target.x,1,1e-9));
});

test('foot releases smoothly when the clip lifts it',()=>{
  const s=P.footState(),L=1;
  for(let i=0;i<20;i++)P.footStep(s,{anim:v(0,0,0),local:v(0,0,0),ground:0,L,dt:16});
  // the clip raises the foot fast in its own frame (but less than a snap)
  let out=P.footStep(s,{anim:v(.02,.15,0),local:v(.02,.15,0),ground:0,L,dt:16});
  assert.equal(out.contact,false);
  assert.ok(out.weight>0&&out.weight<1,'blends out, no pop');
  for(let i=0;i<20;i++)out=P.footStep(s,{anim:v(.02,.3,0),local:v(.02,.3,0),ground:0,L,dt:16});
  assert.equal(out.weight,0);
  assert.deepEqual(out.target,v(.02,.3,0));
});

test('a long drag re-plants with a short arcing step that ends on the clip foot',()=>{
  const s=P.footState(),L=1;
  for(let i=0;i<10;i++)P.footStep(s,{anim:v(0,0,0),local:v(0,0,0),ground:0,L,dt:16});
  // the body is dragged 30 cm over ~0.25 s; the clip's foot stays put in the body
  let out,replants=0;
  for(let i=1;i<=15;i++){out=P.footStep(s,{anim:v(.02*i,0,0),local:v(0,0,0),ground:0,L,dt:16});if(out.replant)replants++;}
  assert.equal(replants,1);
  let maxY=0;
  for(let i=0;i<12;i++){out=P.footStep(s,{anim:v(.3,0,0),local:v(0,0,0),ground:0,L,dt:16});maxY=Math.max(maxY,out.target.y);}
  assert.ok(maxY>.02&&maxY<=P.IK.stepArc*L+1e-9,'lifts a little');
  assert.equal(out.stepping,false);
  assert.ok(near(out.target.x,.3,1e-9)&&near(out.target.y,0,1e-9));
});

test('a cut (reset) re-latches in place: no step across the stage',()=>{
  const s=P.footState(),L=1;
  for(let i=0;i<10;i++)P.footStep(s,{anim:v(0,0,0),local:v(0,0,0),ground:0,L,dt:16});
  const out=P.footStep(s,{anim:v(3,0,0),local:v(0,0,0),ground:0,L,dt:16,reset:true});
  assert.equal(out.replant,false);
  assert.ok(near(out.target.x,3));
});

test('the gate stands IK down for airborne poses and never clamps them',()=>{
  const s=P.footState(),L=1;
  for(let i=0;i<10;i++)P.footStep(s,{anim:v(0,0,0),local:v(0,0,0),ground:0,L,dt:16});
  let out;
  for(let i=0;i<20;i++)out=P.footStep(s,{anim:v(0,-.4,0),local:v(0,0,0),ground:0,L,dt:16,allow:0});
  assert.equal(out.weight,0);
  assert.ok(near(out.target.y,-.4),'no floor clamp while gated off');
});

test('floor clamp lifts a sinking planted foot to its rest height',()=>{
  const s=P.footState(),L=1;
  const out=P.footStep(s,{anim:v(0,-.03,0),local:v(0,0,0),ground:0,L,dt:16});
  assert.ok(out.target.y>=0);
});

test('look angles: sign, clamps and level target',()=>{
  const lim=P.LOOK_LIMITS.bear;
  // facing +x, target to the left (−z is left of +x? +yaw = counter-clockwise from above: +x → −z)
  const left=P.lookAngles(v(1,0,0),v(0,1,0),v(1,1,-1),lim);
  assert.ok(left.yaw>0);
  const right=P.lookAngles(v(1,0,0),v(0,1,0),v(1,1,1),lim);
  assert.ok(right.yaw<0);
  const up=P.lookAngles(v(1,0,0),v(0,1,0),v(1,3,0),lim);
  assert.equal(up.pitch,lim.up);
  const behind=P.lookAngles(v(1,0,0),v(0,1,0),v(-1,1,0),lim);
  assert.equal(Math.abs(behind.yaw),lim.yaw);
  const ahead=P.lookAngles(v(-1,0,0),v(0,1,0),v(-3,1,0),lim);
  assert.ok(near(ahead.yaw,0)&&near(ahead.pitch,0));
});

test('splitChain shares an angle across the neck',()=>{
  const parts=P.splitChain(.5,P.NECKS.moose.map(([,s])=>s));
  assert.ok(near(parts.reduce((a,b)=>a+b,0),.5,1e-12));
  assert.equal(parts.length,4);
});

test('critically damped look settles without overshoot',()=>{
  const s=P.lookState();
  let max=0,out;
  for(let i=0;i<120;i++){out=P.lookStep(s,{yaw:.4,pitch:-.2,weight:1},16,9,false);max=Math.max(max,s.yaw);}
  assert.ok(max<=.4+1e-9,'no overshoot');
  assert.ok(near(out.yaw,.4,1e-3)&&near(out.pitch,-.2,1e-3));
  P.lookStep(s,{yaw:-.1,pitch:0,weight:1},16,9,true);
  assert.equal(s.yaw,-.1);
});

test('jaw caps match the documented species limits',()=>{
  assert.equal(P.jawCap('moose',{spinRoar:true,roarLevel:1}),.12);
  assert.equal(P.jawCap('moose',{}),.12);
  assert.equal(P.jawCap('bear',{spinRoar:true,roarLevel:1}),.55);
  assert.equal(P.jawCap('bear',{roarClip:true}),.55);
  assert.equal(P.jawCap('bear',{roarClip:true,override:.4}),.4);
  assert.equal(P.jawCap('bear',{howlJaw:.5}),.34);
  assert.equal(P.jawCap('bear',{roarLevel:.5}),.34);
  assert.equal(P.jawCap('bear',{}),.21);
  assert.equal(P.jawCap('shark',{}),Infinity);
  // no driver may pass the hard cap; under 40° (lip mesh tear) for the Bear
  assert.ok(P.jawHardCap('bear')<40*Math.PI/180);
  assert.equal(P.jawHardCap('moose'),.12);
  assert.equal(P.jawClamp(.3,.12),.4);
  assert.equal(P.jawClamp(.1,.12),1);
});

test('the clip’s own small lift is followed; its horizontal creep stays locked',()=>{
  const s=P.footState(),L=1.3;
  for(let i=0;i<10;i++)P.footStep(s,{anim:v(0,0,0),local:v(0,0,0),ground:0,L,dt:16});
  // slowly, the clip lifts the foot 3 cm and creeps it 5 cm; the body moves 8 cm
  const out=P.footStep(s,{anim:v(.13,.03,0),local:v(.05,.03,0),ground:0,L,dt:200,authored:v(.05,.03,0)});
  assert.ok(near(out.target.x,0,1e-9));
  assert.ok(near(out.target.y,.03,1e-9));
});

test('a clip snap of the foot is followed at once (no step dressing it)',()=>{
  const s=P.footState(),L=1.3;
  for(let i=0;i<10;i++)P.footStep(s,{anim:v(0,0,0),local:v(0,0,0),ground:0,L,dt:16});
  const out=P.footStep(s,{anim:v(.6,0,0),local:v(.6,0,0),ground:0,L,dt:16});
  assert.equal(out.stepping,false);
  assert.ok(near(out.target.x,.6));
});

test('a leg posed by a procedural accent is released (no fighting the flinch)',()=>{
  const s=P.footState(),L=1.3;
  for(let i=0;i<10;i++)P.footStep(s,{anim:v(0,0,0),local:v(0,0,0),ground:0,L,dt:16});
  let out;
  for(let i=0;i<12;i++)out=P.footStep(s,{anim:v(.02,.03,0),local:v(0,0,0),ground:0,L,dt:16,free:true});
  assert.equal(out.weight,0);
  assert.ok(near(out.target.x,.02));
});
