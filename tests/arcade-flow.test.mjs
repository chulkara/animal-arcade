import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const core=require('../src/arcade-flow-core.js');

test('solo flow follows the arcade order',()=>{
  const f=core.createFlow({mode:'SOLO',rng:()=>0});
  assert.deepEqual(f.steps.map(s=>s.id),['STRENGTH','ANIMAL','STRONG','MIRACLE','READY','ROUTE','OPPONENT','TUTORIAL']);
});
test('players screen leads when asked for',()=>{
  const f=core.createFlow({mode:'SOLO',withPlayers:true,rng:()=>0});
  assert.equal(core.current(f).id,'PLAYERS');
  core.setMode(f,'DUEL');
  assert.equal(f.steps[0].id,'PLAYERS');
  assert.ok(!f.steps.some(s=>s.id==='STRENGTH'),'no enemy strength in versus');
});
test('versus picks three cards for each player',()=>{
  const f=core.createFlow({mode:'DUEL',rng:()=>0});
  const cards=f.steps.filter(s=>core.cardType(s));
  assert.deepEqual(cards.map(s=>s.player+s.id),['0ANIMAL','0STRONG','0MIRACLE','1ANIMAL','1STRONG','1MIRACLE']);
});
test('one backdrop per game, never the same twice in a row',()=>{
  for(const prev of core.STAGES)for(const r of [0,.4,.99]){
    const s=core.pickStage(()=>r,prev);
    assert.ok(core.STAGES.includes(s));assert.notEqual(s,prev);
  }
  const f=core.createFlow({rng:()=>.5});
  const stage=f.stage;
  while(!f.done)core.advance(f);
  assert.equal(f.stage,stage,'the stage holds for the whole flow');
});
test('back skips passing beats and stops at the first step',()=>{
  const f=core.createFlow({mode:'SOLO',rng:()=>0});
  while(core.current(f).id!=='OPPONENT')core.advance(f);
  assert.ok(core.retreat(f));
  assert.equal(core.current(f).id,'MIRACLE');
  f.index=0;assert.equal(core.retreat(f),false);
});
test('enemy strength only changes CPU aim',()=>{
  const f=core.createFlow({mode:'SOLO',rng:()=>0});
  assert.equal(core.cpuAim(f),.3);
  f.strength='STRONG';assert.equal(core.cpuAim(f),.45);
  assert.equal(core.cpuAim(core.createFlow({mode:'DUEL',rng:()=>0})),0);
});
