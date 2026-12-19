import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import R from '../src/impact-ripple-core.js';

const src=p=>readFileSync(p,'utf8');

test('the queue holds at most four impacts and drops the weakest when full',()=>{
  const q=R.createQueue();
  for(let i=0;i<4;i++)R.add(q,{x:i*5,z:0,strength:1,t:i*.1});
  assert.equal(q.items.length,4);
  R.add(q,{x:40,z:0,strength:1.4,t:.5});
  assert.equal(q.items.length,R.MAX);
  assert.ok(q.items.some(im=>im.x===40),'the new impact is in');
  assert.ok(!q.items.some(im=>im.x===0),'the oldest (least energy left) was replaced');
});

test('a twin report of the same thud merges into one impact (max strength)',()=>{
  const q=R.createQueue();
  R.add(q,{x:2,z:0,strength:.5,t:1});
  R.add(q,{x:2.3,z:.1,strength:.9,t:1.04});
  assert.equal(q.items.length,1);
  assert.equal(q.items[0].strength,.9);
  R.add(q,{x:2,z:0,strength:.5,t:1.5});
  assert.equal(q.items.length,2,'a later blow on the same spot is its own impact');
});

test('impacts expire after their life; pack writes (x,z,t,strength) and zeroes empty slots',()=>{
  const q=R.createQueue();
  R.add(q,{x:1,z:2,strength:.7,t:10});
  let u=R.pack(q,10.5);
  assert.deepEqual([...u.slice(0,4)].map(v=>+v.toFixed(3)),[1,2,10,.7]);
  assert.equal(u[7],0);
  u=R.pack(q,10+R.WAVE.life+.01);
  assert.equal(q.items.length,0);
  assert.equal(u[3],0);
  R.add(q,{x:NaN,z:0,strength:1,t:0});R.add(q,{x:0,z:0,strength:0,t:0});
  assert.equal(q.items.length,0,'bad or empty impacts are ignored');
});

test('the wave reaches a tuft only when the ring gets there, bends away first, then wobbles back and dies',()=>{
  const r=8,arrive=r/R.WAVE.speed;
  assert.equal(R.wave(r,arrive-.01,1),0);
  const peak=R.wave(r,arrive+Math.PI/2/R.WAVE.omega,1);
  assert.ok(peak>0,'first lobe pushes away from the impact');
  assert.ok(R.wave(r,arrive+1.5*Math.PI/R.WAVE.omega,1)<0,'then springs back past rest');
  assert.ok(Math.abs(R.wave(r,arrive+2.2,1))<peak*.01,'damped out');
  assert.equal(R.wave(r,R.WAVE.life,1),0);
  // farther = weaker, stronger impact = bigger
  const at=d=>R.wave(d,d/R.WAVE.speed+Math.PI/2/R.WAVE.omega,1);
  assert.ok(at(4)>at(12)&&at(12)>at(24));
  assert.ok(R.wave(5,.6,1.4)>R.wave(5,.6,.7));
});

test('lean: away from the impact, clamped, and only the tiny wind with no impact',()=>{
  const t=.5+Math.PI/2/R.WAVE.omega,im=[{x:0,z:0,t:0,strength:1}];
  const [lx,lz]=R.lean(5.5,0,t,im,{wind:0});
  assert.ok(lx>0&&Math.abs(lz)<1e-9,'pushed along +x, away from the impact at the origin');
  const big=Array.from({length:4},()=>({x:0,z:0,t:0,strength:50}));
  const [bx,bz]=R.lean(1,0,1/R.WAVE.speed+Math.PI/2/R.WAVE.omega,big,{wind:0});
  assert.ok(Math.hypot(bx,bz)<=R.WAVE.maxLean+1e-9);
  let most=0;
  for(let s=0;s<20;s+=.05)most=Math.max(most,Math.hypot(...R.lean(3,3,s,[],{wind:1,phase:1})));
  assert.ok(most>0&&most<.06,'ambient wind stays tiny: '+most);
  assert.deepEqual(R.lean(3,3,2,[],{wind:0}),[0,0]);
});

test('impact strengths by kind; heavy impacts push harder than a single blow',()=>{
  assert.ok(R.strengthOf('crash')>R.strengthOf('quake')&&R.strengthOf('quake')>R.strengthOf('landing'));
  assert.ok(R.strengthOf('landing')>R.strengthOf('blow'));
  assert.equal(R.strengthOf('nope'),R.STRENGTH.blow);
  assert.equal(R.strengthOf('blow',0),0);
});

test('coat shiver: a few millimetres to a centimetre, only behind its front, gone in ~300 ms',()=>{
  let peak=0;
  for(let a=0;a<.4;a+=.004)for(let d=0;d<2;d+=.02)peak=Math.max(peak,Math.abs(R.shiver(d,a,1)));
  assert.ok(peak>.002&&peak<=R.SHIVER.amp,'peak '+peak);
  assert.equal(R.shiver(1.5,.05,1),0,'the ring has not reached 1.5 m at 50 ms');
  assert.equal(R.shiver(.1,R.SHIVER.life,1),0);
  assert.equal(R.shiver(.1,-.01,1),0);
  // scales with the animal
  let big=0;for(let a=0;a<.3;a+=.004)for(let d=0;d<3;d+=.02)big=Math.max(big,Math.abs(R.shiver(d,a,1.5)));
  assert.ok(big>peak);
});

test('the GLSL mirrors the JS constants and the runtime wires it once, skin first',()=>{
  assert.match(R.FOLIAGE_PARS,new RegExp('uniform vec4 uRip\\['+R.MAX+'\\]'));
  assert.ok(R.FOLIAGE_PARS.includes(R.WAVE.speed.toFixed(3))&&R.FOLIAGE_PARS.includes(R.WAVE.omega.toFixed(3)));
  assert.ok(R.FOLIAGE_PROJECT.includes('gl_Position=projectionMatrix*mvPosition'));
  assert.ok(R.SHIVER_VERTEX.includes(R.SHIVER.decay.toFixed(3)));
  const runtime=src('src/arena3d-runtime.js'),arena=src('src/forest-arena.js'),html=src('index.html');
  // the shiver rides the aura's single injection, after skinning
  assert.ok(runtime.includes("'#include <skinning_vertex>\\n'+R.SHIVER_VERTEX")||runtime.includes('#include <skinning_vertex>\\n'),'appended after skinning_vertex');
  assert.equal((runtime.match(/shader\.fragmentShader\.includes\('uniform float uAura;'\)\)return/g)||[]).length,1,'one guarded injection');
  assert.ok(runtime.includes('// ── impact ripple ──'));
  assert.ok(arena.includes('FOLIAGE_PROJECT')&&arena.includes('ark-sway'));
  assert.ok(html.indexOf('impact-ripple-core.js')>0&&html.indexOf('impact-ripple-core.js')<html.indexOf('forest-arena.js'));
  assert.ok(runtime.includes('__arkNoRipple')&&runtime.includes('__arkRippleTest'));
});

test('one shared foliage uniform set, made once (the API object is frozen)',()=>{
  const a=R.foliageUniforms(),b=R.foliageUniforms();
  assert.equal(a,b);
  assert.equal(a.uRip.value.length,R.MAX*4);
  assert.ok(Object.isFrozen(R));
});
