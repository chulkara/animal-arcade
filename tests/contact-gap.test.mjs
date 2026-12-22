import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const director=require('../src/combat-cinematics-core.js');
// (mfilm:false: the Moose's own films are replicated shot lists now, tests/moose-films.test.mjs;
// here it keeps the shared grammar covered)
const base={mfilm:false,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'G',damage:30,
 knockout:false,finished:false,miracleName:null,film:true};
// where the runtime puts the victim: its mark + launch.drift in a combo / a
// flight, mark + away·driven·scale in the contact beat (arena3d-runtime applyBlocking)
const victimX=(e,ms)=>{
  const v=director.soloView(e,ms,3000),away=e.attacker===0?1:-1,Hd=director.SOLO_SCALE[e.defenderId]||1;
  if(v.contact)return away*(v.driven||0)*Hd;
  if(v.launch&&!v.launch.landed&&v.combo)return v.launch.drift;
  return null;
};

test('the victim is continuous from the contact beat into the combo (no jump at the knock-up)',()=>{
 const cases=[['bear','moose','G'],['bear','moose','T'],['moose','bear','G'],['moose','bear','T'],
  ['shark','bear','G'],['shark','bear','T'],['bear','moose','S'],['moose','bear','S'],['bear','shark','G']];
 let checked=0;
 for(const [a,d,m] of cases)for(const attacker of [0,1]){
  const e={...base,attacker,defender:1-attacker,attackerId:a,defenderId:d,move:m,key:a+d+m+attacker};
  const t=director.duration(e,3000);
  if(t.comboAt==null)continue;
  const c=t.actionLead+t.contact;
  // every frame from the blow into the combo's first beat: 60 fps steps
  let prev=null;
  for(let ms=c;ms<t.comboAt+200;ms+=1000/60){
   const x=victimX(e,ms);if(x==null)continue;
   if(prev!=null)assert.ok(Math.abs(x-prev)<.08,`${a}>${d} ${m} slot ${attacker}: ${(x-prev).toFixed(3)} m in one frame at ${Math.round(ms-c)} ms after the blow`);
   prev=x;
  }
  // the last contact frame and the first combo frame stand within 5 cm
  // (a passes combo opens with the victim off screen while the attacker rises)
  const last=victimX(e,t.comboAt-1),first=victimX(e,t.comboAt);
  assert.ok(last!=null);if(first==null)continue;
  assert.ok(Math.abs(first-last)<.05,`${a}>${d} ${m}: ${last.toFixed(3)} → ${first.toFixed(3)}`);
  // driven away from the attacker, never toward it
  assert.ok(Math.sign(first)===(attacker===0?1:-1));
  checked++;
 }
 assert.ok(checked>=14,'the launcher/rush/passes combos were all checked');
});

test('the shove eases in at the blow, and the push takes the victim a measured distance over the rake',()=>{
 const e={...base,key:'gap-shove'},t=director.duration(e,3000),c=t.actionLead+t.contact;
 const v=ms=>director.soloView(e,ms,3000);
 assert.equal(v(c-5).driven||0,0,'not before the blow');
 assert.ok(v(c+10).driven<.06,'no snap on the contact frame');
 assert.ok(Math.abs(v(c+director.SHOVE_MS+5).driven-(director.SHOVE+director.PUSH_BACK*v(c+director.SHOVE_MS+5).push))<1e-9);
 assert.ok(Math.abs(v(t.comboAt-1).driven-(director.SHOVE+director.PUSH_BACK))<.01,'all of it by the knock-up');
});

test('the runtime renders the contact push (the defender reset no longer undoes it)',()=>{
 const src=readFileSync(new URL('../src/arena3d-runtime.js',import.meta.url),'utf8');
 assert.match(src,/defender\.pivot\.position\.x=defender\.baseX\+direction\*\(view\.driven\|\|0\)\*sd/);
 assert.match(src,/if\(!view\?\.contact\)defender\.pivot\.position\.x=defender\.baseX\+opposite\*/);
});

test('a combo blow steps for the pose that lands, onto the first body surface it can reach',()=>{
 const CT=require('../src/contact-targets-core.js');
 const line=(x0,x1,y,n=12)=>Array.from({length:n},(_,i)=>({x:x0+(x1-x0)*i/(n-1),y,z:0}));
 // the victim (facing -x) at x≈2.9: its head reaches out to 1.9, its shoulder sits at 2.8
 const head=line(1.9,2.2,.9),shoulder=line(2.75,2.9,.9),victimCore=[...head,...line(2.3,2.9,1.0)];
 // the predicted paw tip at 1.5 (in line with both); the attacker's head at 1.6
 const tip={x:1.5,y:.9,z:0},attackerCore=line(1.1,1.6,.95);
 // the shoulder alone: the full .45 step wanted, the guard holds the head back
 const only=CT.comboStep({tip,candidates:[{name:'shoulder',points:shoulder}],dir:1,attackerCore,victimCore});
 assert.ok(only.guarded&&only.gapAfter>.8,'the shoulder is out of reach');
 // with the head in line, the blow lands on the head instead (within a touch)
 const st=CT.comboStep({tip,candidates:[{name:'shoulder',points:shoulder},{name:'head',points:head}],dir:1,attackerCore,victimCore});
 assert.equal(st.name,'head');
 assert.ok(st.gapAfter<.1,`lands on the head: ${st.gapAfter}`);
 assert.ok(st.offset.x>0&&st.offset.x<=CT.LIMITS.combo+1e-9,'steps in, never past the combo limit');
 // the table's target wins when it is reachable
 const near=CT.comboStep({tip:{x:2.5,y:.9,z:0},candidates:[{name:'shoulder',points:shoulder},{name:'head',points:head}],dir:1,attackerCore:line(1.9,2.1,.95),victimCore:[]});
 assert.equal(near.name,'shoulder');
 // mirrored (player two attacks toward -x)
 const m=p=>p.map(q=>({...q,x:-q.x}));
 const st2=CT.comboStep({tip:{...tip,x:-tip.x},candidates:[{name:'shoulder',points:m(shoulder)},{name:'head',points:m(head)}],dir:-1,attackerCore:m(attackerCore),victimCore:m(victimCore)});
 assert.equal(st2.name,'head');assert.ok(Math.abs(st2.offset.x+st.offset.x)<1e-9);
});
