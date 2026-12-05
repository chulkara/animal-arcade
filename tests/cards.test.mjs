import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const cards=require('../src/cards-core.js');
const combat=require('../src/combat-engine.js');
function storage(){
  const map=new Map();
  return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),map};
}

test('catalog has distinct original cards in all three scanned card classes',()=>{
  assert.equal(cards.CARDS.length,17);
  assert.deepEqual([...new Set(cards.CARDS.map(c=>c.type))].sort(),['animal','miracle','strong']);
  assert.equal(new Set(cards.CARDS.map(c=>c.id)).size,cards.CARDS.length);
  assert.equal(cards.CARDS.filter(c=>c.type==='animal').length,3);
  for(const c of cards.CARDS){
    assert.equal(cards.BY_ID[c.id],c);
    assert.match(c.description,/.+/);
  }
});

test('starter collection is playable and independently editable for two players',()=>{
  const db=cards.createStore(storage());
  const s=db.getState();
  assert.equal(Object.values(s.inventory).filter(n=>n>0).length,8);
  assert.equal(s.inventory['animal:bear'],1);
  assert.equal(s.inventory['animal:moose'],1);
  assert.equal(s.inventory['animal:shark'],1,'the shark is a starter card');
  assert.equal(s.inventory['strong:wind'],0);
  assert.equal(db.getDeck('p1').animal,'animal:bear');
  assert.equal(db.getDeck('p2').animal,'animal:moose');
  assert.equal(db.equip('p1','strong:wind'),false,'locked cards cannot be equipped');
  assert.equal(db.equip('p1','animal:moose'),true);
  assert.equal(db.getDeck('p1').animal,'animal:moose');
  assert.equal(db.getDeck('p2').animal,'animal:moose','local player two deck is independent');
  assert.equal(db.unequip('p1','animal'),false,'one Animal card required');
  assert.equal(db.unequip('p1','miracle'),true);
  assert.equal(db.getDeck('p1').miracle,null);
});

test('reward unlocks missing cards first and duplicate stacks later',()=>{
  const db=cards.createStore(storage());
  const allLocked=cards.CARDS.filter(c=>db.getState().inventory[c.id]===0);
  for(let i=0;i<allLocked.length;i++){
    const reward=db.grantReward(()=>0);
    assert.equal(reward.id,allLocked[i].id);
    assert.equal(reward.newCard,true);
    assert.equal(reward.count,1);
  }
  const next=db.grantReward(()=>0);
  assert.equal(next.newCard,false);
  assert.equal(next.count,2);
  assert.equal(db.getState().wins,allLocked.length+1);
  assert.equal(db.equip('p1','strong:wind'),true);
  assert.equal(db.getDeck('p1').strong,'strong:wind');
});

test('inventory and decks persist through page reload and valid JSON backup',()=>{
  const disk=storage(),db=cards.createStore(disk);
  db.grantReward(()=>0);db.equip('p2','strong:wind');
  const backup=db.exportSave();
  const restored=cards.createStore(disk);
  assert.equal(restored.getDeck('p2').strong,'strong:wind');
  assert.equal(restored.getState().wins,1);
  const second=cards.createStore(storage());
  assert.equal(second.importSave(backup),true);
  assert.equal(second.getDeck('p2').strong,'strong:wind');
  assert.equal(second.getState().inventory['strong:wind'],1);
});

test('malformed, forged, and future-version saves cannot gain phantom cards or crash',()=>{
  const disk=storage(),db=cards.createStore(disk);
  assert.equal(db.importSave('garbage'),false);
  assert.equal(db.importSave('{"schema":5,"inventory":{},"decks":{}}'),false);
  assert.equal(db.getState().wins,0);
  const forged={schema:1,inventory:{'animal:bear':-5,'strong:wind':2000,
    'strong:impossible':50},decks:{p1:{animal:'animal:impossible',strong:'strong:wind',
      miracle:'miracle:dawn'},p2:{strong:'strong:impossible'}},wins:-10,lastReward:'wrong'};
  assert.equal(db.importSave(JSON.stringify(forged)),true);
  const s=db.getState();
  assert.equal(s.inventory['animal:bear'],1,'starter cannot be lost');
  assert.equal(s.inventory['strong:wind'],0,'overflow inventory is discarded');
  assert.equal(s.decks.p1.animal,'animal:bear');
  assert.equal(s.decks.p1.strong,'strong:fang');
  assert.equal(s.wins,0);
  assert.equal(s.lastReward,null);
});

test('read-only and unavailable browser storage keeps a session inventory',()=>{
  const blocked={getItem(){throw Error('denied')},setItem(){throw Error('denied')}};
  const db=cards.createStore(blocked);
  assert.equal(db.getState().persistence,'memory');
  assert.equal(db.grantReward(()=>0).newCard,true);
  assert.equal(db.getState().wins,1);
});

test('Strong card applies to its G/T/P feature, Miracle only to special mark',()=>{
  const store=cards.createStore(storage());
  const m=store.getModifiers('p1','bear');
  assert.equal(m.strongTechnique,'P');
  assert.equal(m.strongBonus,8);
  assert.equal(m.miracleBonus,14,'matching forest affinity +4 is a PROTOTYPE rule');
  const sameTechnique=(modifier,mark)=>{
    const battle=combat.createBattle({mode:'DUEL',picks:['bear','moose'],
      modifiers:[modifier,{}]});
    battle.stop('P');battle.stop('G');
    battle.stop(mark? 'MARK':50);battle.stop(10);
    return battle.getState().lastEvent;
  };
  const base=sameTechnique({},false);
  const strong=sameTechnique(m,false);
  // base × level × slot power × gold: Strong +8 on the base, the Bear
  // card's Power level 5 (×1.40 instead of the default level 3's ×1.05)
  const dmg=(base,lv,w,l,g=1)=>Math.round(base*combat.LEVEL_MULT[lv]*combat.slotPowerMult(w,l)*g);
  const P=combat.BASE_ATTACK.P;
  assert.equal(base.damage,dmg(P,3,50,10));
  assert.equal(strong.damage,dmg(P+8,5,50,10));
  assert.equal(strong.level,5);
  assert.equal(strong.miracleBonus,0);
  const specialBase=sameTechnique({},true);
  const special=sameTechnique(m,true);
  assert.equal(specialBase.damage,dmg(P,3,60,10,combat.GOLD_MULT));
  assert.equal(special.damage,dmg(P+8+14,5,60,10,combat.GOLD_MULT));
  assert.equal(special.strongBonus,8);
  assert.equal(special.miracleBonus,14);
  const gBattle=combat.createBattle({mode:'DUEL',picks:['bear','moose'],modifiers:[m,{}]});
  gBattle.stop('G');gBattle.stop('P');gBattle.stop(50);gBattle.stop(10);
  assert.equal(gBattle.getState().lastEvent.strongBonus,0);
  store.equip('p1','animal:moose');
  assert.equal(store.getModifiers('p1','bear').strongBonus,0,
    'stale loadouts cannot buff a different animal');
});

test('combat engine caps arbitrary modifiers to avoid overflow',()=>{
  const battle=combat.createBattle({mode:'DUEL',modifiers:[
    {strongTechnique:'P',strongBonus:999,miracleBonus:900,strongName:'<unsafe>'},{}
  ]});
  battle.stop('P');battle.stop('G');battle.stop('MARK');battle.stop(10);
  const r=battle.getState().lastEvent;
  assert.equal(r.strongBonus,25);
  assert.equal(r.miracleBonus,40);
  assert.equal(r.strongName,null);
});

test('collection scripts and routing are present without changing menu original',()=>{
  const html=readFileSync('index.html','utf8'),app=readFileSync('src/app.js','utf8');
  const ui=readFileSync('src/cards-ui.js','utf8'),p=readFileSync('src/prototype.js','utf8');
  const battle=readFileSync('src/combat-ui.js','utf8');
  assert.ok(html.includes('src/cards-core.js')&&html.includes('src/cards-ui.js'));
  assert.ok(html.includes('src/cards.css'));
  assert.ok(app.includes("MY_CARDS:'CARDS'")&&app.includes("BINDER:'BINDER'"));
  assert.ok(app.includes("window.NoahsCards.render(screen)"));
  assert.ok(p.includes('window.NoahsCards?.equipAnimal('));
  assert.ok(battle.includes('window.NoahsCards?.grantBattleReward('));
  assert.ok(ui.includes('Cloud Binder is planned'));
  assert.ok(readFileSync('src/painted-menu.js','utf8').includes("const ART='./assets/approved-menu.png'"));
});

test('binder codes, stats and sorts',()=>{
  const by=id=>cards.BY_ID[id];
  assert.equal(cards.code(by('animal:bear')),'A01');
  assert.equal(cards.code(by('strong:fang')),'S01');
  assert.equal(cards.code(by('miracle:eclipse')),'M06');
  assert.deepEqual(cards.cardStats(by('animal:bear')),{strength:8000,health:9000});
  assert.deepEqual(cards.cardStats(by('strong:fang')),{strength:400,health:0});
  assert.equal(cards.cardStats(by('strong:guard')).health,400);
  assert.equal(cards.cardStats(by('strong:iron')).health,1350);
  assert.equal(cards.cardStats(by('miracle:tidal')).health,800);
  assert.equal(cards.cardStats(by('miracle:dawn')).health,400);
  // the balance constants mirror the engine
  assert.equal(cards.BALANCE.CARD_HP,combat.BASE_HP);
  assert.deepEqual({...cards.BALANCE.ATTACK_BASE},{...combat.BASE_ATTACK});
  const power=cards.sortCards(cards.CARDS,'power').map(c=>c.id);
  assert.deepEqual(power.slice(0,3),['animal:bear','animal:moose','animal:shark']);
  assert.equal(power[3],'miracle:eclipse');
  const health=cards.sortCards(cards.CARDS.filter(c=>c.type!=='animal'),'health');
  assert.equal(health[0].id,'strong:iron');
  const az=cards.sortCards(cards.CARDS,'az').map(c=>c.name);
  assert.deepEqual(az,[...az].sort((a,b)=>a.localeCompare(b)));
  assert.deepEqual(cards.sortCards(cards.CARDS,'no').map(c=>c.id),cards.CARDS.map(c=>c.id));
});
