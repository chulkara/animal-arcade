import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const c=require('../src/combat-cinematics-core.js');
const ct=require('../src/contact-targets-core.js');
const a3=require('../src/arena3d-core.js');
// The paid Bear's own films (PREMIUM_FILMS) only switch on when the runtime has
// registered its loaded clips (setPremium); the free Bear's films never change.
const ALL=Object.keys(c.PREMIUM_CLIP_MS.bear);
const ev=(move,extra={})=>({attackerId:'bear',defenderId:'moose',attacker:0,defender:1,move,key:'k'+move,...extra});
const snap=t=>JSON.stringify(t);
const freeTimings=()=>Object.fromEntries(['G','T','P','S'].map(m=>[m,snap(c.duration(ev(m),3000))]));

test('premium films: off by default, and the free films are identical with them off',()=>{
  c.setPremium('bear',null);
  const before=freeTimings();
  assert.equal(c.premiumFilm(ev('P')),null);
  assert.equal(c.setPremium('bear',ALL),true);
  for(const m of ['G','T','P','S'])assert.equal(snap(c.duration(ev(m,{premium:false}),3000)),before[m],'event.premium===false keeps the free film '+m);
  c.setPremium('bear',null);
  assert.deepEqual(freeTimings(),before,'clearing restores the free films');
  // the free model (no premium clips) never switches anything on
  assert.equal(c.setPremium('bear',['G','T','P','S','idle','roar']),false);
  assert.equal(c.premiumFilm(ev('G')),null);
});

test('premium films: every clip they name is one of the paid pack\'s keys, with a measured contact',()=>{
  const keys=new Set(Object.keys(a3.PREMIUM_CLIPS.bear));
  for(const [m,f] of Object.entries(c.PREMIUM_FILMS.bear)){
    for(const k of [f.clip,f.showcaseClip,f.combo?.up,f.combo?.blow].filter(Boolean)){
      assert.ok(keys.has(k),`${m}: ${k} is a premium clip key`);
      const ms=c.PREMIUM_CLIP_MS.bear[k];
      assert.ok(ms&&ms.contact>=0&&ms.contact<ms.len,`${m}: ${k} contact inside the clip`);
    }
  }
});

test('premium films: a move only switches when all of its clips are loaded',()=>{
  // no roarStand: Batting Bear (P) stays the free film, Nadare Breaker (G) switches
  assert.equal(c.setPremium('bear',ALL.filter(k=>k!=='roarStand')),true);
  assert.equal(c.premiumFilm(ev('P')),null);
  assert.ok(c.premiumFilm(ev('G')));
  c.setPremium('bear',null);
});

// (Bear rebuild: the takes play inside the replicated arcade films. G and P are clip strikes;
// the leap (T) and the boulder drop (S) are script films whose beats name their own clips,
// paid first - tests/bear-rebuild.test.mjs.)
test('premium films: clip strikes play from their own start at their own rate',()=>{
  c.setPremium('bear',ALL);
  try{
    for(const m of ['G','P']){
      const f=c.PREMIUM_FILMS.bear[m],clip=c.PREMIUM_CLIP_MS.bear[f.clip];
      const ps=c.premiumStrike(f);
      assert.equal(ps.contact,Math.round((clip.contact-f.from)/f.rate),m+' contact = the take\'s blow');
      const t=c.duration(ev(m),99999);   // the free clip length is ignored
      assert.equal(t.premium,f);
      assert.equal(t.contact,ps.contact+(t.victim||0)+(t.pov||0));
    }
    // G keeps the free film's shape: no showcase, the victim-alone shot, the Nadare beats, the far rocks
    const g=c.duration(ev('G'),1),free=c.duration(ev('G',{premium:false}),1);
    assert.equal(g.showcase,0);assert.equal(g.film,'nadare');assert.equal(g.victim,free.victim);
    assert.deepEqual(g.comboBeats,free.comboBeats);assert.ok(g.crashAt>0);
    assert.equal(g.comboMoves.up,'swingClaws');assert.equal(g.comboMoves.blow,'knockDown');
    assert.equal(g.comboContacts.up,c.PREMIUM_CLIP_MS.bear.swingClaws.contact);
    assert.equal(g.comboContacts.blow,c.PREMIUM_CLIP_MS.bear.knockDown.contact);
    // the script films carry no premium strike; their beats list a paid take first
    for(const m of ['T','S']){const t=c.duration(ev(m),1);assert.equal(t.premium,undefined);assert.equal(t.script,true);
      for(const b of t.comboBeats)if(b.clip)assert.ok(c.PREMIUM_CLIP_MS.bear[b.clip[0].key],m+' '+b.name);}
  }finally{c.setPremium('bear',null);}
});

test('premium P: Batting Bear - it rears up at once in the head-on shot, then the left paw comes round onto the blow',()=>{
  c.setPremium('bear',ALL);
  try{
    const e=ev('P'),t=c.duration(e,4000),f=t.premium,K=c.PREMIUM_CLIP_MS.bear;
    assert.equal(t.film,'batting');assert.equal(t.strike,'fire');assert.equal(t.leap,null);
    assert.equal(t.showcaseClip,'roarStand');assert.equal(t.showcase,f.showcase);
    assert.ok(f.showcaseFrom<980,'opens before it is fully up');
    assert.ok((980-f.showcaseFrom)/f.showcaseRate<800,'on its hind legs within the first 0.8 s (arcade: by 0.6 s)');
    assert.ok(f.showcaseFrom+f.showcase*f.showcaseRate<2440,'still standing when the strike take cuts in');
    assert.equal(f.clip,'meleeLeft');assert.ok(f.from>=583,'the take opens reared');
    assert.ok(Math.abs((K.meleeLeft.contact-f.from)/f.rate-t.contact)<2);
    const A=t.actionLead,shotAt=ms=>c.shot(e,A+ms,4000).shot;
    assert.equal(c.shot(e,t.titleEnd+200,4000).shot,'showcase');
    assert.equal(shotAt(t.cutAt+100),'soloRear');assert.equal(shotAt(t.fireStart+100),'soloFire');
    assert.equal(shotAt(t.lungeAt+50),'lunge');assert.equal(shotAt(t.contact+30),'lunge','no contact two-shot');
    assert.equal(c.shot(e,t.launchAt+100,4000).shot,'launch');assert.equal(t.crashKind,null);
    assert.equal(c.povWindow(t),null);
  }finally{c.setPremium('bear',null);}
});

test('premium films: their clips have striking parts in the contact table',()=>{
  for(const f of Object.values(c.PREMIUM_FILMS.bear)){
    for(const k of [f.clip,f.combo?.up,f.combo?.blow].filter(Boolean))
      assert.ok(ct.spec('bear',k,'moose'),k+' has a contact-target entry');
  }
  // combo blows resolve to the take's own entry
  assert.equal(ct.comboSpec('bear','launcher:smash',{up:'swingClaws',blow:'knockDown'},'moose').move,'knockDown');
});
