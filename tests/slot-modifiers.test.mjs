// Reel strips, slot modifiers, passives and the damage formula (2026-11-28).
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const combat=require('../src/combat-engine.js');
const cards=require('../src/cards-core.js');
const flow=require('../src/engine/match-state-machine.js');

const C=cards.BY_ID;
const mods=(animal,strong,miracle)=>cards.modifiersFor(C['animal:'+animal],strong?C[strong]:null,miracle?C[miracle]:null);
const duel=(opts={})=>combat.createBattle({mode:'DUEL',picks:['bear','moose'],...opts});
function swing(b,[t0,t1],[p0,p1]){
  if(b.getState().phase==='ATTACK'){b.stop(t0);b.stop(t1);}
  b.stop(p0);b.stop(p1);return b.getState().lastEvent;
}
const sum=a=>a.reduce((x,y)=>x+y,0);

test('strips: 8 fixed slots per reel, stepped in order and wrapping around',()=>{
  assert.equal(combat.NUMBER_STRIP.length,8);
  assert.equal(combat.NUMBER_STRIP.filter(v=>v==='MARK').length,1);
  for(const id of ['bear','moose','shark'])assert.equal(combat.TYPE_STRIPS[id].length,8);
  const b=duel();
  assert.deepEqual(b.reel(0,'ATTACK'),[...combat.TYPE_STRIPS.bear]);
  assert.deepEqual(b.reel(1,'ATTACK'),[...combat.TYPE_STRIPS.moose]);
  assert.deepEqual(b.reel(0,'POWER'),[...combat.NUMBER_STRIP]);
  // the flow reads the strip one slot per step and wraps after 8
  const f=flow.start({mode:'DUEL',phase:'NUMBER_SPIN',seed:0});
  const at=ms=>flow.reelIndex({...f,elapsed:ms},0,8);
  assert.equal(at(0),0);assert.equal(at(flow.STEP_MS),1);assert.equal(at(flow.STEP_MS*7+1),7);
  assert.equal(at(flow.STEP_MS*8),0);assert.equal(at(flow.STEP_MS*9),1);
  // locking takes exactly the slot on the payline
  const locked=flow.lock({...f,elapsed:flow.STEP_MS*6+10},0,combat.NUMBER_STRIP);
  assert.equal(locked.locks[0],combat.NUMBER_STRIP[6]);
});

test('cadence (arcade): 67 ms, 50 ms on a tiebreak reroll, 42 ms jammed, per player',()=>{
  assert.equal(flow.STEP_MS,67);
  assert.equal(flow.stepFor('TYPE_SPIN',{jammed:true}),67,'only number reels are jammed');
  assert.equal(flow.stepFor('NUMBER_SPIN'),67);
  assert.equal(flow.stepFor('NUMBER_SPIN',{tie:true}),50);
  assert.equal(flow.stepFor('NUMBER_SPIN',{tie:true,jammed:true}),42);
  const f=flow.start({mode:'DUEL',phase:'NUMBER_SPIN',stepMs:[155,95]});
  const t={...f,elapsed:95*4};
  assert.equal(flow.reelIndex(t,0,8),2);
  assert.equal((flow.reelIndex(t,1,8)-2+8)%8,4,'the jammed reel ran 4 slots in the same time');
});

test('stakes beat: a 700 ms hold before the numbers spin, nothing can be locked in it',()=>{
  const f=flow.start({mode:'DUEL',phase:'NUMBER_SPIN',lead:flow.STAKES_MS});
  assert.equal(flow.STAKES_MS,700);
  assert.ok(flow.inStakes(f));
  assert.equal(flow.lock(f,0,combat.NUMBER_STRIP).locks[0],null);
  const after=flow.tick(f,flow.STAKES_MS+1,combat.NUMBER_STRIP);
  assert.ok(!flow.inStakes(after));
  assert.equal(flow.secondsLeft(f),5,'the flame timer starts after the beat');
  assert.equal(flow.lock(after,0,combat.NUMBER_STRIP).locks[0],combat.NUMBER_STRIP[0]);
});

test('slot power: winning 50 vs 10 hits harder than 20 vs 10; ties add 25% each (cap 2×)',()=>{
  assert.ok(combat.slotPowerMult(50,10)>combat.slotPowerMult(20,10));
  assert.ok(Math.abs(combat.slotPowerMult(50,10)-1.175)<1e-9);
  assert.ok(Math.abs(combat.slotPowerMult(20,10)-.965)<1e-9);
  assert.equal(combat.tieMult(0),1);assert.equal(combat.tieMult(2),1.5);assert.equal(combat.tieMult(5),2);
  const big=swing(duel(),['G','G'],[50,10]),small=swing(duel(),['G','G'],[20,10]);
  assert.ok(big.damage>small.damage);
  const b=duel();
  assert.equal(swing(b,['G','G'],[30,30]).kind,'TIE');
  const tied=swing(b,['G','G'],[50,10]);
  assert.equal(tied.mult.tie,1.25);
  assert.ok(Math.abs(tied.damage-big.damage*1.25)<=1);
});

test('damage = base × level × slot × tie × gold × passive, as the event reports it',()=>{
  const e=swing(duel(),['P','G'],[40,20]);
  const m=e.mult;
  assert.equal(m.level,combat.LEVEL_MULT[3]);
  assert.equal(e.damage,Math.round(combat.BASE_ATTACK.P*m.level*m.slot*m.tie*m.gold*m.ability));
  assert.deepEqual(Object.values(combat.LEVEL_MULT),[.75,.9,1.05,1.2,1.4]);
});

test('GOLD CHANGE ×1.25 on every ✦ hit; SUPER MIRACLE ×1.35 when the ✦ ends the bout',()=>{
  const g=swing(duel(),['G','G'],['MARK',50]);
  assert.ok(g.goldChange);assert.equal(g.mult.gold,combat.GOLD_MULT);assert.ok(!g.superMiracle);
  // a ✦ on a victim whose Resurrection is spent and who cannot survive it
  const b=duel({initialHp:[180,20]});
  const first=swing(b,['G','G'],[50,10]);
  assert.ok(first.resurrected);
  b.nextRound();
  const fin=swing(b,['G','G'],['MARK',10]);
  assert.equal(fin.winner,0);assert.ok(fin.superMiracle);assert.equal(fin.mult.gold,combat.SUPER_MULT);
  assert.ok(fin.focusGuard,'and Focus Guard still cut it');
  assert.equal(sum(fin.hits),fin.damage);
});

test('the blows always add up to the damage: normal, ✦, tiebreak, Focus Guard, cards',()=>{
  const decks=[[{},{}],[mods('bear','strong:fang','miracle:meteor'),mods('moose','strong:guard','miracle:summit')],
    [mods('shark','strong:still','miracle:tidal'),mods('bear','strong:twin','miracle:storm')]];
  let n=0;
  for(const d of decks)for(const hp of [[180,180],[180,80],[40,50]])
    for(const t of ['G','T','P'])for(const [a,c] of [[50,10],['MARK',30],[20,40],[0,30],[10,'MARK']]){
      const b=combat.createBattle({mode:'DUEL',picks:['bear','moose'],modifiers:d,initialHp:hp});
      const e=swing(b,[t,'P'],[a,c]);
      if(e.kind!=='HIT')continue;
      assert.equal(sum(e.hits),e.damage);assert.ok(Number.isInteger(e.damage)&&e.damage>=1);n++;
    }
  assert.ok(n>100);
});

test('SLOT JAMMER (Static Fin): a Guts hit jams the opponent\'s next number reel, once',()=>{
  const b=duel({modifiers:[mods('bear','strong:static'),{}]});
  const e=swing(b,['G','T'],[40,10]);
  assert.deepEqual(e.jam,{name:'STATIC FIN',target:1});
  assert.equal(b.getState().jammed[1],true);
  b.nextRound();
  assert.equal(b.reelInfo(1,'POWER').jammed,true);
  assert.equal(b.reelInfo(0,'POWER').jammed,false);
  // a Technique hit does not jam; the jam is spent by the next exchange
  const e2=swing(b,['T','T'],[40,10]);
  assert.deepEqual(e2.jammed,[false,true]);assert.equal(e2.jam,null);
  assert.deepEqual(b.getState().jammed,[false,false]);
});

test('ALL DOUBLING (Twin Horn): the first Power attack of a bout doubles its number',()=>{
  const b=duel({modifiers:[mods('bear','strong:twin'),{}]});
  const e=swing(b,['P','G'],[30,50]);
  assert.equal(e.attacker,0,'30 × 2 = 60 beats 50');
  assert.deepEqual(e.numbers,[60,50]);assert.deepEqual(e.doubled,[true,false]);
  b.nextRound();
  const e2=swing(b,['P','G'],[30,50]);
  assert.equal(e2.attacker,1,'once a bout');assert.deepEqual(e2.doubled,[false,false]);
  // other techniques never double; ✦ stays ✦
  assert.deepEqual(swing(duel({modifiers:[mods('bear','strong:twin'),{}]}),['G','G'],[30,50]).doubled,[false,false]);
  const tie=duel({modifiers:[mods('bear','strong:twin'),{}]});
  assert.equal(swing(tie,['P','G'],[30,'MARK']).kind,'TIE','60 against ✦ (60) is a tie');
});

test('ZERO REVERSAL (Still Water): a 0 on the strip beats any number but ✦',()=>{
  const z=mods('shark','strong:still');
  const b=duel({modifiers:[z,{}],picks:['shark','bear']});
  const info=b.reelInfo(0,'POWER');
  assert.equal(info.strip.filter(v=>v===0).length,1);
  assert.equal(info.strip.filter(v=>v===10).length,1,'one 10 became the 0');
  assert.equal(info.marks[info.strip.indexOf(0)],'zero');
  const e=swing(b,['T','P'],[0,50]);
  assert.equal(e.attacker,0);assert.equal(e.zeroReversal,0);
  assert.equal(e.mult.slot,combat.slotPowerMult(50,0),'their 50 is turned against them');
  assert.equal(swing(duel({modifiers:[z,{}],picks:['shark','bear']}),['T','P'],[0,'MARK']).attacker,1);
  assert.equal(swing(duel({modifiers:[z,z],picks:['shark','shark']}),['T','P'],[0,0]).kind,'TIE');
});

test('ALL BIG (Summit Roar): on a tiebreak reroll, 10 / 20 become 40 / 50',()=>{
  // a HEAVY Miracle: it MATCHes the Bear
  const b=duel({modifiers:[mods('bear',null,'miracle:summit'),{}],picks:['bear','moose']});
  assert.ok(!b.reelInfo(0,'POWER').allBig);
  assert.equal(swing(b,['G','G'],[30,30]).kind,'TIE');
  const info=b.reelInfo(0,'POWER');
  assert.ok(info.allBig);
  assert.ok(!info.strip.some(v=>v===10||v===20));
  assert.equal(info.marks.filter(m=>m==='big').length,3);
  assert.deepEqual(b.reel(1,'POWER'),[...combat.NUMBER_STRIP],'only the card owner');
});

test('passives: Bear DESPERATION, Shark BLOODTHIRSTY, Moose ALL BIG SURGE',()=>{
  const bear=swing(duel({initialHp:[54,180]}),['G','G'],[50,10]);
  assert.equal(bear.passive,'DESPERATION');assert.equal(bear.mult.ability,1.2);
  assert.equal(swing(duel({initialHp:[55,180]}),['G','G'],[50,10]).passive,null);
  const shark=swing(duel({picks:['shark','bear'],initialHp:[180,89]}),['G','G'],[50,10]);
  assert.equal(shark.passive,'BLOODTHIRSTY');assert.equal(shark.mult.ability,1.15);
  assert.equal(swing(duel({picks:['shark','bear'],initialHp:[180,90]}),['G','G'],[50,10]).passive,null);
  // the Moose drops below 40%: its next number reel is All Big, once a bout
  const b=duel({initialHp:[180,100]});
  const hit=swing(b,['P','G'],[50,10]);
  assert.ok(hit.remainingHp<72);assert.deepEqual(hit.surge,{name:'ALL BIG SURGE',player:1});
  b.nextRound();
  assert.ok(b.reelInfo(1,'POWER').allBig);
  const next=swing(b,['G','G'],[10,40]);
  assert.deepEqual(next.allBig,[false,true]);
  assert.ok(!b.reelInfo(1,'POWER').allBig,'spent');
  assert.equal(next.surge,null,'once a bout');
  for(const id of ['bear','moose','shark'])assert.match(combat.PASSIVES[id].text,/.+/);
});

test('the solo CPU aims for its highest number (never ✦) some of the time',()=>{
  const b=combat.createBattle({mode:'SOLO',picks:['bear','moose'],rng:()=>0,cpuAim:.3});
  b.stop('G');b.stop(40);
  const e=b.getState().lastEvent;
  assert.equal(e.attacker,1);assert.equal(e.power,50,'rng 0 < aim: the CPU lands its 50, not its ✦');
  const off=combat.createBattle({mode:'SOLO',picks:['bear','moose'],rng:()=>0});
  off.stop('G');off.stop(50);
  assert.equal(off.getState().lastEvent.attacker,0,'no aim: rng 0 is the first face, 10');
});

test('the attack film gets every call-out field: card effects, modifiers, passive',async()=>{
  const core=require('../src/arena3d-core.js');
  const b=duel({picks:['shark','bear'],modifiers:[mods('shark','strong:still'),mods('bear','strong:guard')],initialHp:[180,80]});
  swing(b,['T','G'],[0,40]);
  const s={...b.getState(),session:{bout:1}};
  const ev=core.battleEvent(s);
  assert.equal(ev.zeroReversal,0);assert.equal(ev.passive,'BLOODTHIRSTY');assert.equal(ev.mult.ability,1.15);
  const g=duel({modifiers:[mods('bear','strong:static'),mods('moose','strong:guard')]});
  swing(g,['G','G'],[50,10]);
  const e2=core.battleEvent({...g.getState(),session:{bout:1}});
  assert.deepEqual(e2.jam,{name:'STATIC FIN',target:1});
  assert.equal(e2.cardGuard.name,'OAKEN GUARD');
});

test('the film title shows the real move level, not a fixed one',()=>{
  const core=require('../src/arena3d-core.js');
  const cine=require('../src/combat-cinematics-core.js');
  const b=duel({modifiers:[mods('bear'),{}]});
  swing(b,['P','G'],[50,10]);
  const ev=core.battleEvent({...b.getState(),session:{bout:1}});
  assert.equal(ev.level,5);
  assert.equal(cine.rankLine(ev),'LV.5 SIGNATURE');
  assert.equal(cine.rankLine({...ev,level:null}),cine.soloSpec(ev).rank);
});

test('number clash: the animals hold their marks, the plates smash (real arcade footage)',()=>{
  const cine=require('../src/combat-cinematics-core.js');
  const C=cine.CLASH_MS;
  assert.equal(cine.SOLO_MS.titleIn,C.hit,'a hit film opens on the clash');
  assert.equal(flow.TIE_LEAD_MS,C.tie,'the reroll waits for the tie clash');
  const at=(u,tie)=>cine.powerClash(u,{tie});
  // nobody charges, shoves or gains ground: no movement fields at all
  for(let u=0;u<=C.hit;u+=25){const p=at(u);assert.ok(p.onMarks);
    for(const k of ['approach','recoil','sway','gain','pushing','running'])assert.equal(p[k],undefined,k);}
  // one jolt as the plates meet, after they have flown in
  assert.ok(C.slam>C.plates&&C.tieBump>0);
  // measured 2026-12-17: ~1.75 s to the meet, ~1.8 s of the loser shying, a 0.6 s attacker shot
  assert.ok(C.slam>=1600&&C.slam<=1960&&C.hit-C.slam-C.intro>=1600&&C.intro>=550&&C.intro<=750);
  assert.equal(at(C.slam-1).impact,0);assert.equal(at(C.slam).impact,1);assert.equal(at(C.slam+C.impactLen).impact,0);
  assert.equal(at(C.tieBump,true).impact,1);
  assert.ok(at(C.hit).done&&at(C.tie,true).done&&!at(C.hit-1).done);
});

test('a Miracle card splash plays after the clash, as in the arcade',()=>{
  const cine=require('../src/combat-cinematics-core.js');
  const ev={key:'m',attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'P',
    damage:60,knockout:false,finished:false,miracleName:'FALLING STAR'};
  const t=cine.duration(ev,3000);
  assert.equal(t.miracleAt,cine.CLASH_MS.hit);
  assert.equal(cine.shot(ev,200,3000).shot,'clash');
  assert.equal(cine.shot(ev,cine.CLASH_MS.hit+100,3000).beat,'MIRACLE');
  assert.equal(cine.shot(ev,t.titleIn+10,3000).beat,'TITLE');
  assert.equal(cine.soloView(ev,cine.CLASH_MS.hit+100,3000).active,false,'the splash owns the screen');
});
