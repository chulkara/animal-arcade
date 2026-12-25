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

test('a later ✦ in the bout is the Gold Change art, not the phenomenon again',()=>{
  const later={...hit,miracleFresh:false};
  assert.equal(director.miracleFilm(later),null);
  assert.equal(director.goldFilm(later)?.name,'AVALANCHE MAUL');
  assert.equal(director.goldFilm(hit),null,'the first one is the Miracle');
  assert.equal(director.goldFilm({...hit,miracleName:null}).wave,'boulders','no card at all: Gold Change');
  for(const id of ['bear','moose','shark'])assert.ok(director.GOLD_ARTS[id],id);
  // (the Moose's art: the sky ending; the Bear's crushes, see its own test)
  const laterB=later;
  {const later=({...laterB,attackerId:'moose',defenderId:'bear'});
  const T=director.duration(later);
  assert.ok(T.gold&&!T.miracle&&T.miracleLead===0);
  assert.equal(T.launchAt,T.titleIn+director.GOLD_FILM_MS);
  assert.equal(T.fallAt-T.launchAt,director.LAUNCH_MS.gold);assert.equal(T.landAt-T.fallAt,director.SOLO_MS.fall);
  const seen=[];
  for(let t=T.titleIn;t<T.launchAt;t+=50){const s=director.shot(later,t);assert.equal(s.beat,'GOLDART');if(seen.at(-1)!==s.shot)seen.push(s.shot);}
  assert.deepEqual(seen,['goldSplash','goldGold','goldPower','goldWave','goldCower','goldHit','goldRoar','goldCross']);
  const at=name=>{let a=T.titleIn;for(const [n,d] of director.GOLD_FILM){if(n===name)return a+d/2;a+=d;}};
  const v=n=>director.soloView(later,at(n));
  assert.ok(v('power').orbs>0&&v('power').showAttacker&&!v('power').showDefender);
  assert.ok(v('hit').showDefender&&v('hit').impact>0&&!v('hit').showAttacker);
  assert.ok(v('roar').roar>0&&v('cross').showDefender);
  assert.ok(director.camera(later,at('roar')).lunge>0,'the huge golden close-up');
  for(let t=T.titleIn;t<T.launchAt;t+=200){const c=director.camera(later,t);assert.ok(c.snap&&Number.isFinite(c.x+c.y+c.z+c.targetY));}
  assert.equal(director.soloView(later,T.launchAt+100).skyKind,'red');
  }
});

test('the Bear\'s Gold art crushes: pinned under a boulder, pounded, the boulder bursts, a crater (arcade 63.95-70.7 s)',()=>{
  const e={key:'gc',attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'P',special:true,damage:80,film:true};
  const T=director.duration(e,3000);
  assert.equal(T.goldEnding,'crush');assert.equal(T.fallAt,null);assert.equal(T.landAt,T.launchAt,'no flight');
  assert.equal(T.launchAt,T.titleIn+director.GOLD_CRUSH_MS);
  const seen=[];for(let t=T.titleIn;t<T.returnAt;t+=50){const s=director.shot(e,t,3000).shot;if(seen.at(-1)!==s)seen.push(s);}
  assert.deepEqual(seen,['goldSplash','goldGold','goldPower','goldWave','goldCower','goldHit','goldPound','goldBurst','crater']);
  let a=T.titleIn;const at={};for(const [n,d] of director.GOLD_CRUSH){at[n]=a;a+=d;}
  const S=director.STOMP,v=ms=>director.soloView(e,ms,3000);
  assert.equal(v(at.pound+S.first-20).gold.stomp,null);
  assert.equal(v(at.pound+S.first+10).gold.stomp,10);assert.equal(v(at.pound+S.first+S.every+5).gold.stompN,2);
  assert.ok(v(at.pound+800).showAttacker&&v(at.pound+800).showDefender,'the golden bear on top, the victim under');
  assert.equal(director.victimReaction(e,at.pound+800,3000).pose,'down');
  assert.equal(director.victimBlows(T).filter(b=>b>=at.pound&&b<at.burst).length,S.count,'a blow per stomp');
  assert.ok(!v(at.burst+300).showAttacker&&v(at.burst+300).showDefender);
  // no red sky, no flight: it lies where it was pinned, seen from high above
  for(const ms of [T.landAt+10,T.landAt+600])assert.equal(v(ms).redSky,0);
  assert.equal(v(T.landAt+500).launch.drift,0);assert.ok(director.camera(e,T.landAt+500,3000).y>5);
});

test('every Miracle face that wins plays the phenomenon; a ✦ on G/T/P is the Gold Change art',()=>{
  const engine=require('../src/combat-engine.js');
  const mod={strongTechnique:null,strongBonus:0,miracleBonus:6,strongName:null,miracleName:'FALLING STAR',effects:[],fits:null};
  const b=engine.createBattle({mode:'DUEL',picks:['bear','moose'],modifiers:[mod,{...mod}],initialHp:[180,180],rng:()=>.5});
  const hits=[];
  for(const [tech,pow] of [['M',50],['M',50],['P','MARK']]){
    b.stop(tech);b.stop('G');b.stop(pow);b.stop(10);
    hits.push(b.getState().lastEvent);if(b.getState().winner!==null)break;b.nextRound();
  }
  assert.equal(hits[0].miracle,true);assert.equal(hits[0].miracleFresh,true);
  assert.equal(hits[1].miracleFresh,true,'the arcade plays the Miracle every time it lands');
  if(hits[2]){assert.equal(hits[2].miracle,false);assert.equal(hits[2].goldChange,true);assert.equal(hits[2].miracleName,null);}
});

test('the damage tally: a burst of equal chips, then their sum with the bonus named',()=>{
  const base={attacker:0,defender:1,attackerId:'shark',defenderId:'bear',move:'T',technique:'T',damage:42,hits:[21,21],combo:false};
  // a tiebreak: the chips divide the damage before the tie bonus; the big
  // number is their sum and the red total (the real damage) is larger
  const tie={...base,mult:{level:1,slot:1,tie:1.25,gold:1,ability:1}},Tt=director.duration(tie),t=director.tally(tie,Tt);
  assert.equal(t.chips.length,director.TALLY_CHIPS.T);
  assert.ok(t.chips.every(c=>c.value===t.chips[0].value&&c.value%10===0));
  assert.equal(t.sum,t.chips[0].value*t.chips.length);
  assert.equal(t.total,42*director.DISPLAY_SCALE);
  assert.ok(t.sum<t.total&&t.label==='TIEBREAK DAMAGE!');
  // fast, in order, from the blow, all before the total at the landing
  for(let i=1;i<t.chips.length;i++)assert.ok(t.chips[i].at>t.chips[i-1].at&&t.chips[i].at-t.chips[i-1].at<=95);
  assert.ok(t.chips[0].at>=Tt.actionLead+Tt.contact&&t.chips.at(-1).at<t.totalAt&&t.totalAt>=Tt.landAt);
  assert.equal(new Set(t.chips.map(c=>c.dx+','+c.dy)).size,t.chips.length,'each chip at its own spot');
  // no named bonus: the big number is simply the damage
  const plain=director.tally({...base,mult:{tie:1,gold:1,ability:1}},Tt);
  assert.equal(plain.sum,plain.total);assert.equal(plain.label,'');
  // ✦: Gold art / Miracle name themselves; chips only while the victim is on screen
  const gold={...base,attackerId:'bear',move:'S',special:true,goldChange:true,miracleName:'FALLING STAR',miracleFresh:false,damage:80,mult:{tie:1,gold:1.25,ability:1}};
  const Tg=director.duration(gold),g=director.tally(gold,Tg);
  assert.equal(g.label,'GOLD DAMAGE!');
  for(const c of g.chips){const v=director.soloView(gold,c.at);assert.ok(v.showDefender||v.launch,'chip at '+c.at+' over the victim');}
  const mir={...gold,miracleFresh:true},Tm=director.duration(mir),m=director.tally(mir,Tm);
  assert.equal(m.label,'MIRACLE DAMAGE!');
  for(const c of m.chips)assert.ok(director.soloView(mir,c.at).blast>0,'Miracle chips in the blast');
});

test('the Shark Breach Strike carries a barrage between the blow and the launch',()=>{
  const e={key:'b',attacker:1,defender:0,attackerId:'shark',defenderId:'bear',move:'P',technique:'P',damage:40,hits:[13,13,14]};
  const T=director.duration(e);
  assert.ok(T.barrage>0&&T.barrageAt>T.actionLead+T.contact&&T.launchAt===T.barrageAt+T.barrage);
  assert.equal(director.shot(e,T.barrageAt-5).beat,'CONTACT');
  assert.equal(director.shot(e,T.barrageAt+10).beat,'BARRAGE');
  assert.equal(director.shot(e,T.launchAt+10).beat,'LAUNCH');
  const v=director.soloView(e,T.barrageAt+T.barrage/2);
  assert.ok(v.barrage>.4&&v.barrage<.6&&!v.showAttacker&&!v.showDefender);
  // no tally chip pops while the band covers the victim
  for(const c of director.tally(e,T).chips)assert.ok(c.at<T.barrageAt||c.at>=T.launchAt);
  // other moves and animals have none
  assert.ok(!director.duration({...e,move:'G',technique:'G'}).barrage);
  assert.ok(!director.duration({...e,attackerId:'bear',defenderId:'shark'}).barrage);
});

test('the Gold art victim cowers alone before the art strikes (arcade 62.77-63.70 s)',()=>{
  const cine=require('../src/combat-cinematics-core.js');
  const ev={key:'gc',attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'P',special:true,damage:80,film:true};
  const t=cine.duration(ev,3000);assert.ok(t.gold);
  let a=t.titleIn;for(const [nm,d] of cine.GOLD_FILM){if(nm==='cower')break;a+=d;}
  assert.equal(cine.shot(ev,a+100,3000).shot,'goldCower');
  const v=cine.soloView(ev,a+100,3000);assert.equal(v.showDefender,true);assert.equal(v.showAttacker,false);
  assert.equal(cine.victimReaction(ev,a+100,3000).pose,'brace');
  // low and close first, then from high above
  assert.ok(cine.camera(ev,a+100,3000).y<1&&cine.camera(ev,a+800,3000).y>4);
});
