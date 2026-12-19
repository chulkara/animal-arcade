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
  // no jumpStart: the leap (P) stays the free film, the others switch
  assert.equal(c.setPremium('bear',ALL.filter(k=>k!=='jumpStart')),true);
  assert.equal(c.premiumFilm(ev('P')),null);
  assert.ok(c.premiumFilm(ev('G')));
  c.setPremium('bear',null);
});

test('premium films: clip strikes play from their own start at their own rate',()=>{
  c.setPremium('bear',ALL);
  try{
    for(const m of ['G','T','S']){
      const f=c.PREMIUM_FILMS.bear[m],clip=c.PREMIUM_CLIP_MS.bear[f.clip];
      const ps=c.premiumStrike(f);
      assert.equal(ps.contact,Math.round((clip.contact-f.from)/f.rate),m+' contact = the take\'s blow');
      const t=c.duration(ev(m),99999);   // the free clip length is ignored
      assert.equal(t.premium,f);
      assert.equal(t.showcase,f.showcase,m+' opens on the showcase roar');
      assert.equal(t.showcaseClip,f.showcaseClip);
      assert.equal(t.actionLead-t.titleEnd,f.showcase);
      // G and T keep the victim-alone shot before the blow (contact moves later by it)
      assert.equal(t.contact,ps.contact+(t.victim||0)+(t.pov||0));
      assert.ok(t.combo>0,m+' is a combo');
      assert.equal(t.comboMoves.up,f.combo.up);assert.equal(t.comboMoves.blow,f.combo.blow);
      assert.equal(t.comboContacts.up,f.combo.upContact??c.PREMIUM_CLIP_MS.bear[f.combo.up].contact);
      assert.equal(t.comboContacts.blow,c.PREMIUM_CLIP_MS.bear[f.combo.blow].contact);
    }
    // the endings of the free films are kept
    assert.ok(c.duration(ev('G'),1).crashAt>0);
    assert.equal(c.duration(ev('T'),1).ending,'quake');
    assert.equal(c.duration(ev('S'),1).ending,'pose');
    assert.equal(c.duration(ev('S'),1).comboKind,'rush');
    // melee4: its SECOND swipe lands the rush's hit2, the third follows inside the beat
    const s=c.duration(ev('S'),1),hit2=s.comboBeats.find(b=>b.name==='hit2');
    const from=s.comboContacts.up-hit2.hit,blows=c.PREMIUM_CLIP_MS.bear.melee4.blows;
    assert.ok(blows.filter(b=>b>=from&&b<from+hit2.ms).length>=2);
  }finally{c.setPremium('bear',null);}
});

test('premium P: the leap - coil, up into the sky, the POV, the dive onto the victim, the boom',()=>{
  c.setPremium('bear',ALL);
  try{
    const e=ev('P'),t=c.duration(e,4000),L=c.LEAP_MS;
    assert.equal(t.strike,'leap');
    assert.equal(t.leap.upAt,L.coil);
    assert.equal(t.povAt,L.coil+L.rise,'the POV cuts in while it is in the sky');
    assert.equal(t.leap.diveAt,t.povAt+t.pov);
    assert.equal(t.contact,L.coil+L.rise+t.pov+L.dive);
    assert.equal(t.crashKind,'boom');
    // jumpDown's pounce lands on the contact
    const f=t.premium;
    assert.ok(Math.abs(f.from+f.rate*L.dive-c.PREMIUM_CLIP_MS.bear.jumpDown.contact)<1);
    const A=t.actionLead,shotAt=ms=>c.shot(e,A+ms,4000).shot;
    assert.equal(shotAt(100),'leapCoil');
    assert.equal(shotAt(L.coil+100),'leapUp');
    assert.equal(shotAt(t.povAt+100),'pov');
    assert.equal(shotAt(t.leap.diveAt+100),'leapDive');
    assert.equal(shotAt(t.contact+5),'contact');
    // height: 0 on the ground, up to `height`, held in the POV, down to 0 at the blow
    const y=ms=>c.soloView(e,A+ms,4000).leap?.y;
    assert.equal(y(100),0);
    assert.ok(y(L.coil+L.rise*.5)>2&&y(L.coil+L.rise*.5)<L.height);
    assert.ok(y(t.povAt+50)>=L.height-.01);
    const d0=y(t.leap.diveAt+1),d1=y(t.contact-10);
    assert.ok(d0>L.diveY*.95&&d1<d0*.15,'it comes down out of the sky onto it');
    assert.equal(c.soloView(e,A+t.contact+50,4000).leap,null);
    // the victim is on screen for the dive (it comes down onto it), not before
    assert.equal(c.soloView(e,A+t.leap.diveAt+100,4000).showDefender,true);
    assert.equal(c.soloView(e,A+L.coil+100,4000).showDefender,false);
    assert.deepEqual(c.povWindow(t),[A+t.povAt,A+t.leap.diveAt]);
    // cameras stay finite and look up at it as it goes
    const cu=c.camera(e,A+L.coil+L.rise*.9,4000),cc=c.camera(e,A+L.coil+50,4000);
    for(const k of ['x','y','z','targetX','targetY'])assert.ok(Number.isFinite(cu[k]));
    assert.ok(cu.targetY>cc.targetY+3,'the lens tilts up after it');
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
