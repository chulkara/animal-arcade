import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const c=require('../src/combat-cinematics-core.js');

// The quake ending's dread (arcade 412.67-416.0 s): after the blow drives it
// down, the victim stands ALONE on its feet, level, at its own spot, in its
// brace crouch while the ground cracks under it; then the eruption throws it
// up and it lies in the crater. (2026-12-18: the Moose stood on end through
// the dread - the runtime's launch block re-played the airborne Splay over
// the brace because the dread sits inside the launch window.)
const quakeFilms=[['bear','moose','T'],['moose','bear','G']];
const premiumKeys=[...Object.keys(c.PREMIUM_CLIP_MS.bear),'jumpStart'];

function checkDread(attackerId,defenderId,move,label){
  // (rebuild:false: the Bear's Technique was the quake film before the rebuild; that row stays as
  // the quake grammar's fixture)
  const ev={rebuild:false,mfilm:false,attacker:0,attackerId,defenderId,move,solo:true,film:true,damage:30,key:'qd'};
  const T=c.duration(ev);
  assert.equal(T.ending,'quake',label);
  assert.ok(T.dreadAt>T.launchAt&&T.landAt>T.dreadAt,label);
  for(let t=T.dreadAt+1;t<T.landAt;t+=50){
    const v=c.soloView(ev,t);
    assert.equal(c.shot(ev,t).shot,'dread',`${label} shot @${t}`);
    // planted: landed, on the ground, no roll/yaw, at the spot it was driven down
    assert.equal(v.launch.landed,true,`${label} landed @${t}`);
    assert.equal(v.launch.y,0,`${label} y @${t}`);
    assert.equal(v.launch.spin,0,`${label} spin @${t}`);
    assert.equal(v.launch.yaw,0,`${label} yaw @${t}`);
    assert.ok(!v.flinch,`${label} flinch @${t}`);
    // braced, not the airborne splay
    assert.equal(c.victimReaction(ev,t).pose,'brace',`${label} pose @${t}`);
  }
  // the drive down before it: airborne (splay); the eruption after: thrown, then lying
  assert.equal(c.victimReaction(ev,T.launchAt+50).pose,'splay',label);
  assert.equal(c.soloView(ev,T.landAt+200).launch.landed,false,label);
  assert.equal(c.victimReaction(ev,T.landAt+200).pose,'splay',`${label} thrown: rigid splay`);
  assert.equal(c.soloView(ev,T.landAt+c.QUAKE_MS.throw+50).launch.down,1,label);
  assert.equal(c.victimReaction(ev,T.landAt+c.QUAKE_MS.throw+50).pose,null,`${label} in the crater`);
}

test('quake dread: the victim stands level in its brace (free rigs)',()=>{
  c.setPremium('bear',null);
  for(const [a,d,m] of quakeFilms)checkDread(a,d,m,`free ${a} ${m}`);
});

test('quake dread: the victim stands level in its brace (with the paid Bear loaded: the fixture ignores its takes)',()=>{
  assert.equal(c.setPremium('bear',premiumKeys),true);
  try{
    const ev={rebuild:false,attacker:0,attackerId:'bear',defenderId:'moose',move:'T',solo:true,film:true,damage:30,key:'qd'};
    assert.equal(c.duration(ev).premium,undefined,'the fixture row never takes the paid takes');
    checkDread('bear','moose','T','paid bear T');
  }finally{c.setPremium('bear',null);}
});

test('runtime: the launch splay never replaces the dread brace',()=>{
  const src=readFileSync(new URL('../src/arena3d-runtime.js',import.meta.url),'utf8');
  const i=src.indexOf('the launch: the victim splays');
  assert.ok(i>0);
  const block=src.slice(i,src.indexOf('defender.fly(',i));
  // the launch window [launchAt, landAt) holds the whole dread on a quake
  assert.match(block,/dreadAt/);
  // a quake victim lies down in the crater after the throw, not at the eruption
  assert.match(src,/timing\.ending!=='quake'\|\|sequence\.elapsed>=timing\.landAt\+\(cinematics\.QUAKE_MS\?\.throw/);
});
