import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const director=require('../src/combat-cinematics-core.js');
const stage=require('../src/miracle-stage.js');

const hit={key:'m',attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'S',special:true,
  miracleName:'FALLING STAR',miracleBonus:10,damage:30,hits:[6,9,15],knockout:false,finished:false};

test('a ✦ hit with a Miracle card is a phenomenon film, its own splash',()=>{
  assert.equal(director.miracleFilm(hit)?.type,'starfall');
  assert.equal(director.miracleFilm({...hit,miracleName:null}),null,'no card: the animal’s own strike');
  assert.equal(director.miracleFilm({...hit,film:false}),null,'shared-frame fallback has no film');
  const T=director.duration(hit);
  assert.equal(T.miracle,true);assert.equal(T.miracleLead,0,'no separate 850 ms card banner');
  assert.equal(T.titleIn,director.CLASH_MS.hit,'plays straight after the power clash');
  assert.equal(T.actionLead,T.titleIn+director.MIRACLE_FILM_MS);
  assert.equal(T.launchAt,T.actionLead,'the blast is the launch');
  assert.equal(T.landAt-T.launchAt,director.LAUNCH_MS.miracle);
  const plain=director.duration({...hit,miracleName:null});
  assert.equal(plain.miracle,undefined);
});

test('the phenomenon beats run in the arcade order',()=>{
  const T=director.duration(hit),seen=[];
  for(let t=T.titleIn;t<T.launchAt;t+=50){const s=director.shot(hit,t);
    assert.equal(s.beat,'PHENOMENON');if(seen.at(-1)!==s.shot)seen.push(s.shot);}
  assert.deepEqual(seen,['mirBurst','mirTitle','mirPillar','mirFlash','mirSky','mirVictim','mirStrike']);
  assert.equal(director.shot(hit,T.titleIn-10).beat,'FOCUS','the clash first');
  assert.equal(director.shot(hit,T.launchAt+10).beat,'LAUNCH');
  assert.equal(director.shot(hit,T.landAt+10).beat,'IMPACT');
});

test('who is on screen, the sky and the blast per beat',()=>{
  const T=director.duration(hit),at=name=>{const ph=director.MIRACLE_FILM;let a=T.titleIn;
    for(const [n,d] of ph){if(n===name)return a+d/2;a+=d;}};
  const v=name=>director.soloView(hit,at(name));
  assert.ok(v('burst').showAttacker&&!v('burst').showDefender&&v('burst').roar>0&&v('burst').aura===1);
  assert.ok(v('pillar').pillar>0&&v('pillar').redSky>0&&v('pillar').skyKind==='starfall');
  for(const n of ['sky','strike'])assert.ok(v(n).phenomenon&&!v(n).showAttacker&&!v(n).showDefender,n);
  assert.ok(v('victim').showDefender&&!v('victim').showAttacker&&v('victim').lookUp>0&&v('victim').redSky===1);
  // a crisp white-out closes the star flare and the strike
  const endFlash=director.soloView(hit,at('flash')+500).flash,endStrike=director.soloView(hit,T.launchAt-5).flash;
  assert.ok(endFlash>.9&&endStrike>.9);
  const b=director.soloView(hit,T.launchAt+600);
  assert.ok(b.blast>.4&&b.blast<.6&&b.redSky===1&&b.skyKind==='starfall'&&b.launch&&b.star===0&&b.xslash===0);
  assert.equal(director.soloView(hit,T.landAt+10).blast,0);
  // the aftermath far above, whiting out before the landing
  const a=director.soloView(hit,T.launchAt+director.MIRACLE_BLAST_MS+100);
  assert.ok(a.phenomenon&&a.mir.phase==='after'&&a.blast===0&&!a.showDefender);
  assert.ok(director.soloView(hit,T.landAt-5).flash>.95);
  assert.equal(director.shot(hit,T.launchAt+director.MIRACLE_BLAST_MS+100).shot,'mirAfter');
});

test('every phenomenon camera is a hard cut with finite framing',()=>{
  const T=director.duration(hit);
  for(let t=T.titleIn;t<T.launchAt;t+=200)for(const a of [0,1]){
    const c=director.camera({...hit,attacker:a,defender:1-a},t);
    assert.ok(c.snap&&['x','y','z','targetX','targetY'].every(k=>Number.isFinite(c[k])),String(t));
  }
});

test('every Miracle card has its own phenomenon',()=>{
  for(const [name,m] of Object.entries(director.MIRACLES)){
    assert.ok(stage.TYPES.includes(m.type),name);
    assert.ok(stage.look(m.type)===stage.LOOK[m.type],name);
    assert.equal(director.miracleFilm({...hit,miracleName:name}).type,m.type);
  }
  assert.equal(new Set(Object.values(director.MIRACLES).map(m=>m.type)).size,Object.keys(director.MIRACLES).length);
});
