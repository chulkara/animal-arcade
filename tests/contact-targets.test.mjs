import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const ct=require('../src/contact-targets-core.js');
const cine=require('../src/combat-cinematics-core.js');

const P=(x,y,z=0)=>({x,y,z});

test('every animal has an authored strike → target for G/T/P/S against every victim',()=>{
 for(const a of ['bear','moose','shark'])for(const v of ['bear','moose','shark'])for(const m of ct.MOVES){
  const s=ct.spec(a,m,v);
  assert.ok(s,`${a} ${m} vs ${v}`);
  assert.ok(s.strike.length>=1);
  for(const part of s.strike)assert.ok(part.ref&&(part.bones?.length||part.mesh),`${a} ${m} strike part ${part.name}`);
  assert.ok(s.target.ref&&s.target.bones?.length,`${v} target ${s.target.name}`);
  assert.ok(s.sink>=0&&s.sink<.1);
 }
});

test('the table follows the brief (strike parts and victim spots)',()=>{
 const t=(a,m)=>ct.TABLE[a][m];
 assert.deepEqual(t('bear','G').strike,['jaws','pawL','pawR']);assert.equal(t('bear','G').target,'neck');
 assert.deepEqual(t('bear','T').strike,['pawR']);assert.equal(t('bear','T').target,'shoulder');
 assert.equal(t('bear','P').target,'head');
 assert.equal(ct.spec('bear','P','moose').limits.fwd,.15,'per-move step-in cap');
 assert.deepEqual({...ct.spec('bear','T','moose').limits},{});
 assert.deepEqual([...ct.spec('shark','G','bear').guard],['neck','chest'],'a bite strikes with the head');
 assert.deepEqual([...ct.spec('bear','G','moose').guard],['head','neck','chest']);
 assert.deepEqual(t('bear','S').strike,['pawR']);assert.equal(t('bear','S').target,'head');
 assert.ok(t('moose','G').strike.includes('antlers'));assert.equal(t('moose','G').target,'chest');
 assert.equal(t('moose','T').target,'shoulder');
 assert.deepEqual(t('moose','P').strike,['hoofL','hoofR']);assert.equal(t('moose','P').target,'back');
 assert.equal(t('moose','S').target,'back');
 assert.deepEqual(t('shark','G').strike,['jaws']);assert.deepEqual(t('shark','T').strike,['tail']);
 assert.equal(t('shark','P').target,'back');
 // antlers are a rigid mesh on the head (no antler bones on the rig)
 assert.equal(ct.PARTS.moose.antlers.mesh,'Chifre_Moose');assert.equal(ct.PARTS.moose.antlers.ref,'RigHead');
 // victim spots are per species: the Moose's neck uses its own 3-bone neck
 assert.deepEqual(ct.PARTS.moose.neck.bones,['RigNeck1','RigNeck2','RigNeck3']);
 assert.notDeepEqual(ct.PARTS.bear.neck.bones,ct.PARTS.moose.neck.bones);
 assert.ok(ct.PARTS.shark.flank.bones.every(b=>/^DEF-/.test(b)),'shark parts use deforming bones');
 for(const a of ['bear','moose','shark'])for(const g of ct.GUARD_PARTS)assert.ok(ct.PARTS[a][g],`${a} guard part ${g}`);
});

test('every combo blow of every film resolves to one of the animal\'s own moves',()=>{
 let n=0;
 for(const a of ['bear','moose','shark'])for(const m of ct.MOVES){
  const sp=cine.SOLO[a]?.[m];if(!sp?.combo)continue;
  const kind=sp.combo.kind||'launcher';
  for(const beat of cine.COMBO_KINDS[kind].filter(b=>b.hit!=null)){
   const key=kind+':'+beat.name;
   assert.ok(ct.COMBO_BLOWS[key],`combo beat ${key} has a blow`);
   const s=ct.comboSpec(a,key,sp.combo,a==='bear'?'moose':'bear');
   assert.ok(s&&ct.MOVES.includes(s.move),`${a} ${m} ${key}`);
   n++;
  }
 }
 assert.ok(n>=10);
 assert.equal(ct.comboSpec('bear','launcher:up',{up:'T',blow:'P'},'moose').move,'T');
 assert.equal(ct.comboSpec('bear','launcher:smash',{up:'T',blow:'P'},'moose').move,'P');
 assert.equal(ct.comboSpec('moose','passes:slam1',{kind:'passes',pass:'S',blow:'P'},'bear').move,'S');
 assert.equal(ct.comboSpec('bear','launcher:smash',{up:'T',blow:'P'},'moose').aerial,true);
 assert.equal(ct.comboSpec('bear','rush:final',{kind:'rush',up:'T',blow:'P'},'moose').aerial,false);
 assert.equal(ct.comboSpec('bear','launcher:sky',{},'moose'),null);
});

test('strike tip leads along the attack; landing spot is the first surface met in line with it',()=>{
 assert.deepEqual(ct.strikeTip([P(1,1),P(2,1),P(1.5,2)],1),P(2,1));
 assert.deepEqual(ct.strikeTip([P(1,1),P(2,1)],-1),P(1,1));
 // victim surface: a near face at x=3 and a far face at x=4, plus a high point out of line
 const victim=[P(3,1),P(4,1),P(2.5,2.5)];
 assert.deepEqual(ct.landingSpot(victim,P(2,1),1),P(3,1));
 assert.deepEqual(ct.landingSpot(victim,P(5,1),-1),P(4,1));
 assert.equal(ct.landingSpot([],P(0,0),1),null);
 assert.equal(ct.leadingPart([P(1,0),null,P(3,0)],1),2);
 assert.equal(ct.leadingPart([null],1),-1);
});

test('solver puts the strike on the target (plus sink) when the correction is small',()=>{
 const r=ct.solve({strike:P(1,1.5,.1),target:P(1.5,1.5,0),dir:1,sink:.04});
 assert.equal(r.ok,true);
 assert.ok(Math.abs(r.offset.x-.54)<1e-9);
 assert.equal(r.offset.z,0,'no sideways slide by default');
 assert.ok(Math.abs(ct.solve({strike:P(1,1.5,.1),target:P(1.5,1.5,0),dir:1,limits:{lateral:.25}}).offset.z+.1)<1e-9);
 assert.equal(r.offset.y,0,'grounded bodies never move vertically');
 // mirrored slot
 const m=ct.solve({strike:P(-1,1.5),target:P(-1.5,1.5),dir:-1,sink:.04});
 assert.ok(Math.abs(m.offset.x+.54)<1e-9);
 // moving back out when the strike is already inside the victim
 const b=ct.solve({strike:P(2,1),target:P(1.6,1),dir:1});
 assert.ok(b.offset.x<0);
});

test('solver clamps: mostly along the approach, small lateral, none vertical, scaled',()=>{
 const r=ct.solve({strike:P(0,1,0),target:P(1.5,1.6,.8),dir:1});
 assert.equal(r.reason,'clamped');
 assert.ok(Math.abs(r.offset.x-ct.LIMITS.fwd)<1e-9);
 assert.ok(Math.abs(r.offset.z-ct.LIMITS.lateral)<1e-9);
 assert.equal(ct.solve({strike:P(0,1,0),target:P(1.5,1.6,.8),dir:1,limits:{lateral:.3}}).offset.z,.3);
 assert.equal(r.offset.y,0);
 assert.ok(r.gapAfter<r.gapBefore);
 const s=ct.solve({strike:P(0,1,0),target:P(1.5,1,0),dir:1,scale:1.18});
 assert.ok(Math.abs(s.offset.x-ct.LIMITS.fwd*1.18)<1e-9);
 const back=ct.solve({strike:P(0,1,0),target:P(-1.5,1,0),dir:1});
 assert.ok(Math.abs(back.offset.x+ct.LIMITS.back)<1e-9);
});

test('solver falls back (offset 0) when bones are missing or the correction is absurd',()=>{
 for(const r of [ct.solve({strike:null,target:P(0,0)}),ct.solve({strike:P(0,0),target:P(NaN,0)}),ct.solve({strike:P(0,0),target:P(1,0),dir:0})]){
  assert.equal(r.ok,false);assert.equal(r.reason,'missing');assert.deepEqual({...r.offset},{x:0,y:0,z:0});
 }
 const far=ct.solve({strike:P(0,1),target:P(5,1),dir:1});
 assert.equal(far.ok,false);assert.equal(far.reason,'absurd');assert.equal(far.offset.x,0);
 const none=ct.place({parts:[{name:'pawR',points:[]}],targetPoints:[P(1,1)],dir:1});
 assert.equal(none.ok,false);
});

test('separation guard: never deeper into the victim than the old placement (or a fur-deep touch)',()=>{
 // attacker head skin ends at x=0; victim chest skin starts at x=1.2, in line
 const att=[P(0,1),P(-.3,1)],vic=[P(1.2,1),P(1.6,1)];
 assert.ok(Math.abs(ct.penetration(att,vic,1)+1.2)<1e-9,'1.2 m short');
 assert.equal(ct.penetration(att,[P(1.2,3)],1),-Infinity,'nothing in line');
 // wants 1.5 m in: stops a touch (SEPARATION) past the surface
 const g=ct.guard({offset:P(1.5,0,0),attackerCore:att,victimCore:vic,dir:1});
 assert.equal(g.limited,true);
 assert.ok(Math.abs(g.after-ct.SEPARATION)<1e-4,`after ${g.after}`);
 assert.ok(Math.abs(g.offset.x-(1.2+ct.SEPARATION))<1e-4);
 // a short step is untouched
 const ok=ct.guard({offset:P(.5,0,0),attackerCore:att,victimCore:vic,dir:1});
 assert.equal(ok.limited,false);assert.equal(ok.offset.x,.5);
 // already 0.3 m inside: may not go deeper, may back out
 const deep=[P(1.5,1)];
 const g2=ct.guard({offset:P(.2,0,0),attackerCore:deep,victimCore:vic,dir:1});
 assert.ok(g2.limited);
 assert.ok(Math.abs(g2.offset.x+(.3-ct.SEPARATION))<1e-4,'backs off until only touching');
 assert.ok(Math.abs(g2.after-ct.SEPARATION)<1e-4);
 // ...but never more than `back`
 assert.ok(Math.abs(ct.guard({offset:P(0,0,0),attackerCore:[P(3,1)],victimCore:vic,dir:1,back:.5}).offset.x+.5)<1e-9);
 const g3=ct.guard({offset:P(-.3,0,0),attackerCore:deep,victimCore:vic,dir:1});
 assert.equal(g3.limited,false);assert.equal(g3.offset.x,-.3);
 // mirrored slot
 const m=ct.guard({offset:P(-1.5,0,0),attackerCore:att.map(p=>P(-p.x,p.y)),victimCore:vic.map(p=>P(-p.x,p.y)),dir:-1});
 assert.ok(Math.abs(m.offset.x+(1.2+ct.SEPARATION))<1e-4);
 // passing BESIDE the victim (out of line across the approach) is allowed
 const side=ct.guard({offset:P(1.5,0,0),attackerCore:[P(0,1,.6)],victimCore:vic,dir:1});
 assert.equal(side.limited,false);
 // missing points: passes the offset through
 assert.equal(ct.guard({offset:P(.4,0,0)}).offset.x,.4);
 assert.equal(ct.minDistance([P(0,0)],[P(3,4)]),5);
});

test('place(): leading part, landing spot, solve and guard in one call',()=>{
 const parts=[{name:'pawL',points:[P(.5,1.2),P(.6,1.1)]},{name:'pawR',points:[P(.9,1.3,.1),P(.8,1.2)]}];
 const target=[P(1.6,1.3,.1),P(1.9,1.3),P(1.6,.4)];
 const r=ct.place({parts,targetPoints:target,dir:1,sink:0,cores:{attacker:[P(-1,1)],victim:[P(2.5,1)]}});
 assert.equal(r.part,'pawR');
 assert.deepEqual(r.spot,P(1.6,1.3,.1));
 assert.ok(Math.abs(r.offset.x-.7)<1e-9);
 assert.ok(r.gapAfter<1e-9);
 assert.ok(r.alongBefore>0&&Math.abs(r.alongAfter)<1e-9);
});

test('the browser loads the module before the 3D runtime, which keeps its hooks marked',()=>{
 const html=readFileSync('index.html','utf8'),rt=readFileSync('src/arena3d-runtime.js','utf8');
 const a=html.indexOf('src/contact-targets-core.js'),b=html.indexOf('src/arena3d-runtime.js');
 assert.ok(a>0&&a<b);
 assert.ok(rt.includes('window.NoahsContactTargets'));
 assert.ok(rt.includes('__arkNoTargets')&&rt.includes('__arkTargetDebug'));
 const opens=rt.split('// ── authored contact targets ──').length-1,ends=rt.split('// ── end authored contact targets ──').length-1;
 assert.ok(opens>=4&&ends>=4);
});

test('backOff(): per-frame keep-out, absolute, only when the bodies sink in',()=>{
 const vic=[P(1.2,1),P(1.6,1)];
 assert.equal(ct.backOff({attackerCore:[P(0,1)],victimCore:vic,dir:1}),0);
 const t=ct.backOff({attackerCore:[P(1.5,1)],victimCore:vic,dir:1});
 assert.ok(Math.abs(t-(.3-ct.SEPARATION))<.002,`t ${t}`);
 assert.ok(Math.abs(ct.backOff({attackerCore:[P(-1.5,1)],victimCore:vic.map(p=>P(-p.x,p.y)),dir:-1})-t)<1e-9,'mirrored');
 assert.equal(ct.backOff({attackerCore:[P(9,1)],victimCore:vic,dir:1,max:.5}),.5,'capped');
 assert.equal(ct.backOff({attackerCore:[],victimCore:vic}),0);
});
