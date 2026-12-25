// Pacing rules (2026-12-18): Resurrection only for the solo boss or from a
// card, no Gold Change arts for the solo CPU, ✦ only after a CHANCE SPIN,
// and the solo CPU's max health by ladder tier.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const combat=require('../src/combat-engine.js');
const {createMatch}=require('../src/match-session.js');
const cards=require('../src/cards-core.js');
const {createBattle,BASE_HP,TIER_HP,MARK_CHANCE,MARK_SLOT,NUMBER_STRIP}=combat;

function seeded(seed){
  let a=seed>>>0;
  return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
// a duel exchange: player one wins the power clash 50 to 10
function p1Strikes(b){b.stop('P');b.stop('G');b.stop(50);return b.stop(10);}
const REVIVE={effects:[{kind:'revive',share:.3,source:'IRON HEART'}]};

test('pacing constants: tier health, chance odds, the ✦ slot',()=>{
  assert.deepEqual({...TIER_HP},{rookie:135,rival:180,boss:225});
  assert.ok(MARK_CHANCE>0&&MARK_CHANCE<1);
  assert.equal(NUMBER_STRIP[MARK_SLOT],'MARK');
});

test('a KO is a Resurrection only where the battle allows it',()=>{
  const allowed=createBattle({mode:'DUEL',initialHp:[BASE_HP,5]});
  const r=p1Strikes(allowed);
  assert.equal(r.lastEvent.resurrected,true,'default resurrect=[true,true] keeps the old rule');
  assert.equal(r.phase,'RESULT');
  const off=createBattle({mode:'DUEL',initialHp:[BASE_HP,5],resurrect:[true,false]});
  const k=p1Strikes(off);
  assert.equal(k.lastEvent.resurrected,false);
  assert.equal(k.phase,'FINISHED');assert.equal(k.winner,0);assert.equal(k.animals[1].hp,0);
  assert.equal(k.revived[1],false);
});

test('a revive card still grants a Resurrection, with its own share',()=>{
  const b=createBattle({mode:'DUEL',initialHp:[BASE_HP,5],resurrect:[false,false],modifiers:[{},REVIVE]});
  const s=p1Strikes(b);
  assert.equal(s.lastEvent.resurrected,true);
  assert.equal(s.lastEvent.reviveCard,'IRON HEART');
  assert.equal(s.animals[1].hp,Math.round(BASE_HP*.3));
  // once a bout: the next KO stands
  b.nextRound();
  const again=p1Strikes(b);
  assert.equal(again.lastEvent.resurrected,false);assert.equal(again.winner,0);
});

test('a ✦ that KOs an animal that cannot resurrect is a Super Miracle',()=>{
  const b=createBattle({mode:'DUEL',initialHp:[BASE_HP,5],resurrect:[false,false]});
  b.stop('P');b.stop('G');b.stop('MARK');const s=b.stop(10);
  assert.equal(s.winner,0);
  assert.equal(s.lastEvent.superMiracle,true);
  assert.equal(s.lastEvent.mult.gold,combat.SUPER_MULT);
  // where it would be resurrected instead, the ✦ stays a plain Gold Change
  const r=createBattle({mode:'DUEL',initialHp:[BASE_HP,5]});
  r.stop('P');r.stop('G');r.stop('MARK');const e=r.stop(10).lastEvent;
  assert.equal(e.resurrected,true);assert.equal(e.mult.gold,combat.GOLD_MULT);
});

function soloBout(session,{player=50}={}){
  for(let n=0;n<60;n++){
    const s=session.getState();
    if(s.phase==='FINISHED')return s;
    if(s.phase==='RESULT'){session.nextRound();continue;}
    session.stop(s.phase==='ATTACK'?'P':player);
  }
  throw Error('Solo bout did not finish');
}
const revivals=(s,p)=>s.history.filter(e=>e.kind==='HIT'&&e.defender===p&&e.resurrected).length;

test('solo: only the boss (last bout) resurrects; rookie and rival do not',()=>{
  const session=createMatch({mode:'SOLO',rng:()=>0,opponents:['moose','shark','moose']});
  for(let bout=1;bout<=3;bout++){
    const s=soloBout(session);
    assert.equal(s.winner,0);
    assert.equal(revivals(s,1),bout===3?1:0,`bout ${bout}`);
    if(bout<3)session.nextBout();
  }
  // without a ladder the third bout is still the boss bout
  const plain=createMatch({mode:'SOLO',rng:()=>0});
  for(let bout=1;bout<=3;bout++){
    const s=soloBout(plain);
    assert.equal(revivals(s,1),bout===3?1:0,`plain bout ${bout}`);
    if(bout<3)plain.nextBout();
  }
});

test('solo: the player is not resurrected (no card), so a KO ends the run',()=>{
  // rng .99: no CHANCE SPIN for the player, the CPU stops on its last face (30)
  const session=createMatch({mode:'SOLO',rng:()=>.99});
  const s=soloBout(session,{player:10});
  assert.equal(s.winner,1);
  assert.equal(revivals(s,0),0);
  assert.equal(s.session.result,'DEFEATED');
  // a revive card on the player still grants it
  const carded=createMatch({mode:'SOLO',rng:()=>.99,modifiers:[REVIVE,{}]});
  const c=soloBout(carded,{player:10});
  assert.equal(revivals(c,0),1);
  assert.equal(c.history.find(e=>e.resurrected).reviveCard,'IRON HEART');
});

test('duel: Resurrection only from a card',()=>{
  const play=session=>{
    for(let n=0;n<60;n++){
      const s=session.getState();
      if(s.phase==='FINISHED')return s;
      if(s.phase==='RESULT'){session.nextRound();continue;}
      if(s.phase==='ATTACK'){session.stop('P');session.stop('G');}
      else{session.stop(50);session.stop(10);}
    }
    throw Error('Duel bout did not finish');
  };
  const plain=play(createMatch({mode:'DUEL',rng:()=>0}));
  assert.equal(plain.winner,0);assert.equal(revivals(plain,1),0);
  const carded=play(createMatch({mode:'DUEL',rng:()=>0,modifiers:[{},REVIVE]}));
  assert.equal(carded.winner,0);assert.equal(revivals(carded,1),1);
});

test('solo CPU never gets ✦ on its power reel and never lands a Gold Change',()=>{
  // the CPU decks include FALLING STAR (an extra ✦) and ECLIPSE OATH (a desperate
  // strip with ✦): neither may put ✦ on the solo CPU's reel
  const decks=[cards.cpuModifiers('bear'),{effects:[{kind:'desperate',below:1,strip:[40,50,'MARK']}]}];
  for(const [i,cpu] of decks.entries()){
    const rng=seeded(11+i);
    const session=createMatch({mode:'SOLO',rng,cpuAim:.3,modifiers:[{},cpu],markChance:1});
    let rounds=0;
    for(let n=0;n<4000&&rounds<300;n++){
      const s=session.getState();
      if(s.phase==='FINISHED'){if(s.session.complete)session.reset();else session.nextBout();continue;}
      if(s.phase==='RESULT'){session.nextRound();continue;}
      if(s.phase==='POWER'){
        const info=session.reelInfo(1,'POWER');
        assert.ok(!info.strip.includes('MARK'),'CPU strip carries ✦');
        assert.equal(info.chance,false);
        assert.ok(session.reel(0,'POWER').includes('MARK'),'player keeps ✦ at markChance 1');
      }
      const strip=session.reel(0,s.phase);
      const a=session.stop(strip[Math.floor(rng()*strip.length)]);
      if(a.lastEvent?.kind==='HIT'&&a.phase!=='POWER'){
        rounds++;
        if(a.lastEvent.attacker===1)assert.equal(a.lastEvent.goldChange,false);
      }
      for(const e of a.history)if(e.powers)assert.notEqual(e.powers[1],'MARK');
    }
    assert.ok(rounds>=300);
  }
  // cpuMark stays on by default in the engine (and in duels nobody is a CPU)
  const b=createBattle({mode:'SOLO',rng:()=>0});
  assert.ok(b.reel(1,'POWER').includes('MARK'));
});

test('CHANCE SPIN: rolled from the rng each round, not on a tie reroll',()=>{
  const seq=[.1,.9, .9,.1, .3,.6];let used=0;
  const rng=()=>{used++;return seq.shift();};
  const b=createBattle({mode:'DUEL',rng,markChance:.5});
  assert.equal(used,2,'rolled at battle creation, one per player');
  assert.deepEqual(b.getState().chance,[true,false]);
  assert.equal(b.reelInfo(0,'POWER').chance,true);
  assert.equal(b.reelInfo(1,'POWER').chance,false);
  b.stop('P');b.stop('G');
  const tie=b.stop(30)&&b.stop(30);
  assert.equal(tie.lastEvent.kind,'TIE');
  assert.equal(used,2,'a tie reroll spins no chance');
  assert.deepEqual(tie.chance,[true,false]);
  b.stop(50);b.stop(10);
  b.nextRound();
  assert.equal(used,4,'rolled again at the start of the next round');
  assert.deepEqual(b.getState().chance,[false,true]);
  // a session uses the same rule (and its default odds)
  const s=createMatch({mode:'DUEL',rng:()=>MARK_CHANCE-1e-9});
  assert.deepEqual(s.getState().chance,[true,true]);
  const s2=createMatch({mode:'DUEL',rng:()=>MARK_CHANCE});
  assert.deepEqual(s2.getState().chance,[false,false]);
});

test('without a chance the ✦ slot is a 20 (still 8 slots); with one it is marked',()=>{
  const off=createBattle({mode:'DUEL',markChance:0});
  const i=off.reelInfo(0,'POWER');
  assert.equal(i.strip.length,8);
  assert.equal(i.strip[MARK_SLOT],20);
  assert.ok(!i.strip.includes('MARK'));
  assert.equal(i.chance,false);assert.ok(i.marks.every(m=>m===null));
  assert.throws(()=>{off.stop('P');off.stop('G');off.stop('MARK');},/No ✦/);
  const on=createBattle({mode:'DUEL',markChance:1});
  const j=on.reelInfo(1,'POWER');
  assert.deepEqual(j.strip,[...NUMBER_STRIP]);
  assert.equal(j.marks[MARK_SLOT],'chance');assert.equal(j.chance,true);
  assert.equal(on.reelInfo(1,'ATTACK').chance,false);
  // a card's extra ✦ (FALLING STAR) only shows on a chance spin; the chance mark follows the strip's own slot
  const star={effects:[{kind:'reel',phase:'POWER',add:['MARK'],source:'FALLING STAR'}]};
  const cOff=createBattle({mode:'DUEL',markChance:0,modifiers:[star,{}]}).reelInfo(0,'POWER');
  assert.equal(cOff.strip.length,9);
  assert.equal(cOff.strip.filter(v=>v==='MARK').length,0);
  assert.ok(!cOff.marks.includes('chance'));
  const cOn=createBattle({mode:'DUEL',markChance:1,modifiers:[star,{}]}).reelInfo(0,'POWER');
  assert.equal(cOn.strip.filter(v=>v==='MARK').length,2);
  assert.equal(cOn.marks.filter(m=>m==='chance').length,1);
  assert.equal(cOn.strip[cOn.marks.indexOf('chance')],'MARK');
  assert.equal(cOn.marks.indexOf('chance'),MARK_SLOT+1,'the card face is spliced in before it');
  // All Big turns the 20 in the ✦ slot into a 50 like any other 20
  const big=createBattle({mode:'DUEL',markChance:0,modifiers:[{effects:[{kind:'bigOnTie'}]},{}]});
  big.stop('P');big.stop('G');big.stop(30);big.stop(30);
  const bi=big.reelInfo(0,'POWER');
  assert.equal(bi.strip[MARK_SLOT],50);assert.equal(bi.marks[MARK_SLOT],'big');
});

test('solo CPU max health follows its ladder tier; the player keeps BASE_HP',()=>{
  const session=createMatch({mode:'SOLO',rng:()=>0,opponents:['moose','shark','moose']});
  const want=[135,180,225];
  for(let bout=1;bout<=3;bout++){
    const st=session.getState();
    assert.equal(st.animals[1].maxHp,want[bout-1]);
    assert.equal(st.animals[1].hp,want[bout-1],'the CPU starts on its own max');
    assert.equal(st.animals[0].maxHp,BASE_HP);
    soloBout(session);
    if(bout<3)session.nextBout();
  }
  const plain=createMatch({mode:'SOLO',rng:()=>0});
  assert.equal(plain.getState().animals[1].maxHp,BASE_HP);
  const duel=createMatch({mode:'DUEL',rng:()=>0,opponents:['moose','shark','moose']});
  assert.deepEqual(duel.getState().animals.map(a=>a.maxHp),[BASE_HP,BASE_HP]);
  // engine: maxHp bounds initial hp
  const b=createBattle({maxHp:[BASE_HP,225],initialHp:[BASE_HP,225]});
  assert.equal(b.getState().animals[1].maxHp,225);
  assert.throws(()=>createBattle({maxHp:[BASE_HP,135],initialHp:[BASE_HP,180]}),/Invalid initial HP/);
  assert.throws(()=>createBattle({maxHp:[BASE_HP,9999]}),/Invalid max HP/);
});

test('the solo CPU aims more each bout and never on the rookie',()=>{
  const {AIM_RAMP}=require('../src/match-session.js');
  assert.equal(AIM_RAMP[0],0);
  assert.ok(AIM_RAMP[1]>0&&AIM_RAMP[2]>AIM_RAMP[1]);
});

test('FALLING STAR: its extra ✦ only shows on a chance spin (a 20 otherwise, same strip length)',()=>{
  const {createBattle}=combat;
  const mods={effects:[{kind:'reel',phase:'POWER',add:['MARK']}],miracleName:'FALLING STAR'};
  const off=createBattle({mode:'DUEL',modifiers:[mods,{}],markChance:0});
  off.stop('P');off.stop('G');
  const a=off.reelInfo(0,'POWER');
  assert.equal(a.strip.filter(v=>v==='MARK').length,0);
  assert.equal(a.chance,false);
  const on=createBattle({mode:'DUEL',modifiers:[mods,{}],markChance:1});
  on.stop('P');on.stop('G');
  const b=on.reelInfo(0,'POWER');
  assert.equal(b.strip.filter(v=>v==='MARK').length,2);
  assert.equal(a.strip.length,b.strip.length);
});
