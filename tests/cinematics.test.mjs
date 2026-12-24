import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const director=require('../src/combat-cinematics-core.js');
const arena=require('../src/arena3d-core.js');
// film:false → the shared-frame fallback grammar; attack-film tests opt in.
// rebuild:false = the Bear's pre-rebuild rows (SOLO_LEGACY), the fixture for the
// shared film grammars these tests cover; its rebuilt films: tests/bear-rebuild.test.mjs
const base={rebuild:false,mfilm:false,attacker:0,defender:1,attackerId:'moose',defenderId:'bear',
 move:'P',finished:false,damage:48,knockout:false,miracleName:null,film:false};

test('each animal has three repeatable signature shot sequences plus a fourth special',()=>{
 for(const id of ['bear','moose']){
   const names=['G','T','P'].map(move=>director.spec(id,move).name);
   assert.equal(new Set(names).size,3);
   const shots=['G','T','P','S'].map(move=>director.spec(id,move).shots);
   for(const set of shots){assert.equal(set.length,4);assert.ok(set.includes('impact'));assert.ok(set.includes('recoil'));}
   assert.notDeepEqual(shots[1],shots[2]);
 }
 assert.throws(()=>director.spec('tiger','G'),RangeError);
});

test('signature attack timeline yields anticipation, committed move, contact, and victim recoil',()=>{
 const evt={...base,move:'P'};
 const t=director.duration(evt,1840);
 const ticks=[0,t.actionLead+100,t.actionLead+500,
   t.actionLead+t.contact+55,t.actionLead+t.contact+230]
   .map(ms=>director.shot(evt,ms,1840));
 assert.deepEqual(ticks.map(v=>v.beat),['FOCUS','INTRO','ATTACK','CONTACT','REACTION']);
 assert.ok(t.actionLead>=t.focusLead&&t.total>1840);
 assert.equal(director.panel(evt,t.actionLead+t.contact+55,1840).sub,'DIRECT HIT');
 assert.match(director.panel(evt,t.actionLead+t.contact+230,1840).sub,/48/);
});

test('universal Miracle introductions apply to either animal, not a specific rig',()=>{
 for(const animal of ['bear','moose']){
   const evt={...base,attackerId:animal,move:'G',miracleName:'STORM BELL',miracleBonus:14};
   const t=director.duration(evt,1200);
   assert.equal(t.miracleLead,850);
   assert.equal(director.shot(evt,300,1200).beat,'MIRACLE');
   assert.equal(director.panel(evt,300,1200).miracle,'storm');
   assert.equal(director.shot(evt,900,1200).beat,'FOCUS');
   assert.equal(director.shot(evt,t.actionLead+30,1200).beat,'INTRO');
 }
 assert.deepEqual(Object.keys(director.MIRACLES),[
  'FALLING STAR','DAWN CHORUS','STORM BELL','TIDAL WISH','ECLIPSE OATH','SUMMIT ROAR'
 ]);
});

test('victory: the winner faces the lens from frame one in one slow push-in (user decision 2026-11-26)',()=>{
 const evt={...base,attacker:1,defender:0,attackerId:'bear',
  defenderId:'moose',move:'G',knockout:true,finished:true};
 const start=director.duration(evt,1000).victoryStart;
 const shots=[start+50,start+700,start+1300,start+2000,start+director.VICTORY_END_MS-10].map(ms=>director.shot(evt,ms,1000));
 assert.ok(shots.every(s=>s.beat==='VICTORY'&&s.shot==='vicHold'),'one shot, no cuts');
 const cams=shots.map(s=>director.camera(evt,start+s.local,1000));
 const dist=c=>Math.hypot(c.x-c.targetX,c.z-c.targetZ);
 for(let i=1;i<cams.length;i++)assert.ok(dist(cams[i])<=dist(cams[i-1])+1e-9,'only ever pushes in, never pulls back');
 assert.ok(dist(cams[0])-dist(cams[cams.length-1])>.8,'a visible push-in');
 for(const c of cams){assert.equal(c.outro,0);assert.ok(Math.abs(c.targetX)<1e-9,'winner centred');
  assert.ok(c.z>c.targetZ+3,'camera in front of the winner');assert.ok(Math.abs(c.x-c.targetX)<1.2,'nearly head-on');}
 const a0=director.victoryApproach(0),a1=director.victoryApproach(3000);
 assert.equal(a0.turn,Math.PI/2,'squarely facing the lens');assert.deepEqual(a0,a1,'no walk, no turn');
 assert.ok(director.VICTORY_END_MS<=5000,'no long static victory footage');
 assert.ok(director.VICTORY_BANNER_MS<=400,'You win! lands within ~0.3 s');
});

test('replacing the defender mirrors only the framing, never the signature attack animation',()=>{
 const one={...base,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'T'};
 const mirror={...one,attacker:1,defender:0};
 assert.deepEqual(director.spec(one.attackerId,one.move),
   director.spec(mirror.attackerId,mirror.move));
 assert.equal(director.shot(one,300,1000).shot,director.shot(mirror,300,1000).shot);
 const c1=director.camera(one,300,1000),c2=director.camera(mirror,300,1000);
 assert.ok(c1.x*c2.x<=0,'camera must mirror for opposite attacker side');
});

test('reel input, storyboard, model camera and sound scripts are wired after the combat engine',()=>{
 const html=readFileSync('index.html','utf8');
 const ui=readFileSync('src/combat-ui.js','utf8');
 const model=readFileSync('src/arena3d-runtime.js','utf8');
 const audio=readFileSync('src/audio.js','utf8');
 assert.ok(html.includes('src/combat-cinematics.css'));
 assert.ok(html.includes('src/arcade-reels.css'));
 const order=['src/combat-ui.js','src/arena3d-core.js','src/combat-cinematics-core.js',
 'src/combat-cinematics.js','src/arena3d-runtime.js'].map(src=>html.indexOf(src));
 assert.ok(order.every((idx,i)=>idx>=0&&(!i||idx>order[i-1])));
 assert.ok(ui.includes("arkade:reelstop"));
 assert.ok(ui.includes('ark-reel-lamps'));
 assert.ok(model.includes('cinematics.camera(event,time,nativeLength(event))'));
 assert.ok(model.includes("defender?.native(sequence.solo||!event.knockout?react:'knockout'"),'a film victim reacts at contact (our recoil when packed, else the pack hit)');
 assert.ok(model.includes("sequence.solo&&defender?.asset?.clips?.recoil?'recoil':'hit'"));
 assert.ok(model.includes("defender.native('knockout',0);")&&model.includes("defender.native('groundHit',0);"),'film victims land body-first, lying (no crossfade from the standing hit pose)');
 assert.ok(model.includes("defender.native('getup',.12);"),'survivors with the full pack use its real get-up');
 assert.ok(model.includes("ko.timeScale=-Math.max("),'survivors get back up: the knockout fall played backwards');
 assert.ok(audio.includes("case 'cinemaMiracle'"));
 assert.ok(audio.includes("case 'cinemaVictory'"));
 assert.ok(readFileSync('src/painted-menu.js','utf8').includes("const ART='./assets/approved-menu.png'"));
});

test('battle event carries equipped Miracle identity and damage into the universal cinematic system',()=>{
 const s={phase:'RESULT',round:2,session:{bout:1},
  animals:[{id:'bear',hp:123},{id:'moose',hp:69}],
  lastEvent:{kind:'HIT',attacker:0,defender:1,technique:'P',special:true,
   damage:38,remainingHp:69,miracleBonus:12,miracleName:'TIDAL WISH'}};
 const e=arena.battleEvent(s);
 assert.equal(e.miracleName,'TIDAL WISH');
 assert.equal(e.miracleBonus,12);
 assert.equal(e.damage,38);
 assert.equal(director.miracle(e.miracleName).type,'tide');
});


test('regression: the winner is centred for either slot and the camera tracks it',()=>{
 for(const attacker of [0,1]){
  const evt={...base,attacker,defender:1-attacker,
   attackerId:'bear',defenderId:'moose',move:'P',finished:true,knockout:true};
  const begin=director.duration(evt,1200).victoryStart;
  const home=attacker===0?-2.02:2.02,facing=attacker===0?1:-1;
  for(const t of [100,700,1300,2000]){
   const cam=director.camera(evt,begin+t,1200),ap=director.victoryApproach(t);
   assert.equal(cam.beat,'VICTORY');
   assert.ok(Math.abs(cam.targetX-(home+facing*ap.travel))<1e-9,'Camera tracks the winner');
   assert.ok(Math.abs(home+facing*ap.travel)<1e-9,'winner stands at centre stage');
   assert.ok(Math.hypot(cam.x-cam.targetX,cam.z-cam.targetZ)>=2.5,'camera never inside the winner');
  }
 }
});


test('regression: Bear contact is a two-fighter shot, not a cropped victim closeup',()=>{
 for(const attacker of [0,1]){
   const evt={...base,attacker,defender:1-attacker,
     attackerId:'bear',defenderId:'moose',move:'T'};
   const t=director.duration(evt,1200);
   const at=t.actionLead+t.contact+55;
   const cam=director.camera(evt,at,1200);
   assert.equal(cam.beat,'CONTACT');
   assert.equal(cam.targetX,0);
   assert.ok(Math.abs(cam.x)<0.15);
   assert.ok(cam.zoom<=1.08);
   assert.ok(cam.z>=10.5);
 }
});

test('cinematic footage UI protects Bear silhouette and hides stale review HUD',()=>{
 const cinemaCss=readFileSync('src/combat-cinematics.css','utf8');
 const reviewCss=readFileSync('src/arena3d.css','utf8');
 const model=readFileSync('src/arena3d-runtime.js','utf8');
 assert.match(cinemaCss,/ark-cine-contact-readable/);
 assert.match(cinemaCss,/overflow-wrap:break-word/);
 assert.match(reviewCss,/ark-bear-reviewing \.ark-arena-hud/);
 assert.match(reviewCss,/ark-bear-reviewing \.combat-battlefield \.combat-animal-name/);
 assert.match(model,/model\.position\.x=restX;model\.position\.z=restZ/);
 assert.ok(model.includes('camera.position.copy(wanted)'));
 assert.match(model,/lastCameraShot/);
 assert.match(model,/rootAnchors/);
 assert.ok(model.includes('actor.soleRest'));
});

test('Bear Guts, Technique and Power have separate bounded approach, impact and recovery',()=>{
 const values={};
 for(const move of ['G','T','P']){
  const evt={...base,attackerId:'bear',defenderId:'moose',move};
  const t=director.duration(evt,1600);
  const start=director.blocking(evt,0,1600);
  const windup=director.blocking(evt,t.actionLead+t.contact*.25,1600);
  const contact=director.blocking(evt,t.actionLead+t.contact,1600);
  const after=director.blocking(evt,t.actionLead+t.contact+900,1600);
  assert.equal(start.attackerTravel,0);
  assert.ok(Math.abs(windup.attackerTravel)<contact.attackerTravel);
  assert.ok(contact.attackerTravel>0&&contact.attackerTravel<=.9);
  assert.ok(contact.attackerLean>0,'Contact has clear forward body weight');
  assert.equal(after.attackerTravel,0,'Bear returns to its starting point');
  assert.equal(after.defenderTravel,0,'Victim cannot drift away over time');
  values[move]=contact.attackerTravel;
 }
 assert.ok(values.G>values.P&&values.P>values.T,
  'Charging Guts travels farther than a high strike or low swipe');
});

test('Guts uses a stable two-fighter setup before the attack cut',()=>{
 const evt={...base,attackerId:'bear',move:'G'};
 const t=director.duration(evt,1600);
 const focus=director.camera(evt,0,1600);
 const intro=director.camera(evt,t.actionLead+20,1600);
 const contact=director.camera(evt,t.actionLead+t.contact+20,1600);
 assert.equal(focus.beat,'FOCUS');
 assert.ok(Math.abs(focus.x-focus.targetX)>2,
  'Guts must approach from a low rear-quarter instead of a static side camera');
 assert.ok(focus.y<1.25,'Guts buildup should feel heavy and ground-level');
 assert.equal(intro.beat,'INTRO');
 assert.equal(intro.targetX,0);
 assert.ok(intro.z>12);
 assert.equal(contact.beat,'CONTACT');
 assert.equal(contact.targetX,0);
 assert.ok(contact.z>12);
});


test('Bear victory is now four camera cuts plus small native-rig celebration accents',()=>{
 const source=readFileSync('src/arena3d-runtime.js','utf8');
 assert.ok(source.includes('actor.victoryGesture=(elapsed,nativeRoar=false)=>'));
 assert.ok(source.includes("winner.victoryGesture(sequence.elapsed-start,Boolean(sequence.roarPlayed))"));
 for(const joint of ['RigHead','RigNeck','RigSpine1','RigLFLeg1','RigRFLeg1'])
   assert.ok(source.includes("set('"+joint+"'"),'Expected a restrained victory accent for '+joint);
 assert.ok(source.includes('camera.position.copy(wanted)'), '3D camera must cut on a new shot');
 assert.ok(source.includes('actor.soleRest'),'Bear must retain a planted hind-foot reference');
 assert.ok(source.includes('rootAnchors'),'Native RigRoot should not teleport the model');
});

test('original-video comparison: signature moves prepare before FBX contact and win on a facial closeup',()=>{
 for(const move of ['G','T','P','S']){
  const event={...base,attacker:0,defender:1,attackerId:'bear',
   defenderId:'moose',move,finished:move==='P'};
  const t=director.duration(event,1300);
  assert.ok(t.focusLead>=300,'Preparation must last long enough to be visible');
  assert.equal(t.actionLead,t.miracleLead+t.focusLead);
  if(t.solo){ // solo attacks prepare with a title card instead
   assert.equal(director.shot(event,t.actionLead-10,1300).beat,'TITLE');
   assert.equal(director.shot(event,t.actionLead+t.contact+25,1300).beat,'CONTACT');
   continue;
  }
  assert.equal(director.shot(event,t.actionLead-10,1300).beat,'FOCUS');
  assert.equal(director.shot(event,t.actionLead+20,1300).beat,'INTRO');
  assert.equal(director.shot(event,t.actionLead+t.contact+25,1300).beat,'CONTACT');
 }
 const event={...base,attacker:0,defender:1,attackerId:'bear',
  defenderId:'moose',move:'P',finished:true};
 const begin=director.duration(event,1300).victoryStart;
 const portrait=director.camera(event,begin+1300,1300);
 assert.equal(portrait.shot,'vicHold','the win holds on the roaring face');
 assert.ok(Math.hypot(portrait.x-portrait.targetX,portrait.z-portrait.targetZ)>=2.5,
    'The winning camera must stay outside the Bear torso');
  assert.ok(portrait.zoom<=1.08);
  const runtime=readFileSync('src/arena3d-runtime.js','utf8');
 const ui=readFileSync('src/combat-cinematics.js','utf8');
 assert.ok(runtime.includes('const lead=timing?.actionLead||0;'),
  'The native source clip must wait until cinematic focus concludes');
 assert.ok(runtime.includes("attacker.native('idle',.2);"),
  'The winner stays on four paws, planted facing the lens (no walk-in)');
 assert.ok(ui.includes("'You win!'")&&ui.includes('PERFECT!'));
 assert.ok(readFileSync('src/audio.js','utf8').includes("case 'cinemaWin'"));
});


test('impact hit stop holds the native animals for less than 100ms, not the battle clock',()=>{
 for(const attackerId of ['bear','moose']){
  for(const move of ['G','T','P']){
   const event={...base,attackerId,move};
   const t=director.duration(event,1200);
   const at=t.actionLead+t.contact;
   assert.equal(director.hitStop(event,at-1,1200),false);
   assert.equal(director.hitStop(event,at,1200),true);
   assert.equal(director.hitStop(event,at+director.HIT_STOP_MS-1,1200),true);
   assert.equal(director.hitStop(event,at+director.HIT_STOP_MS,1200),false);
  }
 }
 const runtime=readFileSync('src/arena3d-runtime.js','utf8');
 assert.ok(runtime.includes('cinematics.hitStop('));
 assert.ok(runtime.includes('actor?.tick(stopped||'));
 assert.ok(runtime.includes('new THREE.PerspectiveCamera'));
 assert.ok(runtime.includes('ground.receiveShadow=true'));
 assert.ok(runtime.includes('new THREE.InstancedMesh'));
});

test('Bear source 3D hit contact matches cinematic timing for all native clip lengths',()=>{
 for(const move of ['G','T','P','S']){
  for(const native of [750,1200,2000,3150]){
   const t=director.duration({...base,attackerId:'bear',move},native);
   assert.equal(t.contact,arena.contactMs('bear',move,native));
   assert.ok(t.actionLead>=t.focusLead);
   assert.ok(t.total>=t.finish);
  }
 }
});

test('bear win has a visible inhale followed by a head-raised roar on the close-up',()=>{
 const none=director.bearHowl(director.VICTORY_HOWL_START_MS-1);
 assert.equal(none.active,false);
 assert.equal(none.jawOpen,0);
 const inhale=director.bearHowl(director.VICTORY_HOWL_START_MS+150);
 assert.equal(inhale.phase,'inhale');
 assert.ok(inhale.headPitch>.05,'First gather breath by lowering the head');
 const roaring=director.bearHowl(1500);
 assert.equal(roaring.phase,'roar');
 assert.ok(roaring.headPitch<-.15,'Then lift the head visibly');
 assert.ok(roaring.neckPitch<-.15);
 assert.ok(roaring.jawOpen>.8);
 // the jaw is open on the roar close-up cut
 const roarAt=director.VICTORY_HOWL_CUE_MS;
 assert.ok(director.bearHowl(roarAt+200).jawOpen>.5);
 assert.ok(director.VICTORY_HOWL_CUE_MS>=roarAt-100&&director.VICTORY_HOWL_CUE_MS<=roarAt+300,'roar sound with the close-up');
});

test('Bear howl drives actual jaw/morph targets when available and has an original vocal cue',()=>{
 const runtime=readFileSync('src/arena3d-runtime.js','utf8');
 const audio=readFileSync('src/audio.js','utf8');
 const overlay=readFileSync('src/combat-cinematics.js','utf8');
 assert.ok(runtime.includes('actor.howlCapabilities'));
 assert.ok(runtime.includes('jawBone'));
 assert.ok(runtime.includes('morphTargetDictionary'));
 assert.ok(runtime.includes('actor.resetHowlFace()'));
 assert.ok(runtime.includes('cinematics.bearHowl(t)'));
 assert.ok(audio.includes("case 'bearHowl'"));
 assert.ok(overlay.includes("window.NoahsAudio?.cue('bearHowl')"));
});

test('signature finish adds a rush cut, low technique sweep and ground shockwave',()=>{
 const evt={...base,attackerId:'bear',defenderId:'moose',move:'G'};
 const timing=director.duration(evt,1600);
 assert.equal(director.shot(evt,timing.actionLead+timing.contact*.85,1600).shot,'rush');
 assert.equal(director.shot({...evt,move:'T'},
    director.duration({...evt,move:'T'},1600).actionLead+
    director.duration({...evt,move:'T'},1600).contact*.85,1600).shot,'sweep');
 const arenaCode=readFileSync('src/arena3d-runtime.js','utf8');
 const css=readFileSync('src/combat-cinematics.css','utf8');
 assert.ok(arenaCode.includes('new THREE.RingGeometry'));
 assert.ok(arenaCode.includes('shockMaterial.opacity'));
 assert.ok(css.includes('[data-shot="rush"]'));
 assert.ok(css.includes('[data-shot="sweep"]'));
});

test('Guts, Technique, Power and Special have individually directed preparation shots',()=>{
 const names=[];
 const focusCameras={};
 for(const move of ['G','T','P','S']){
   const evt={...base,attackerId:'bear',defenderId:'moose',move};
   const cam=director.camera(evt,100,1600);
   assert.equal(cam.beat,'FOCUS');
   focusCameras[move]=cam;
   names.push(director.panel(evt,100,1600).title);
 }
 assert.equal(new Set(names).size,4,'Each attack has a name during anticipation');
 assert.ok(focusCameras.T.y<focusCameras.G.y,
   'Low swipe camera should be lower than the charge preparation');
 assert.ok(focusCameras.P.y>focusCameras.T.y+1,
   'Power should build with a raised upper-body camera');
 assert.ok(focusCameras.P.x!==focusCameras.G.x,
   'Power and Guts must not share a generic muzzle closeup');
 const runtime=readFileSync('src/arena3d-runtime.js','utf8');
 assert.ok(runtime.includes('new THREE.InstancedMesh'),'Environment depth should be efficient');
 assert.ok(runtime.includes('ground.receiveShadow=true'),'Keep a genuine ground contact plane');
 assert.ok(!runtime.includes('scene.add(trunks,crowns)'),
   'Remove distracting geometry added after the better 9:13 AM footage');
});

test('the winning Bear howl is staged without hiding its muzzle',()=>{
 const css=readFileSync('src/combat-cinematics.css','utf8');
 const ui=readFileSync('src/combat-cinematics.js','utf8');
 assert.ok(css.includes('ark-bear-howl-wave'));
 assert.ok(ui.includes('ark-cinema-howl-waves'));
 assert.ok(ui.includes('overlay.dataset.winner=event.attackerId'));
});

test('9:49 AM regression: victory cameras stay outside the winner and are fitted to its live skeleton',()=>{
 for(const slot of [0,1]){
  const event={...base,attacker:slot,defender:1-slot,attackerId:'bear',
   defenderId:'moose',move:'P',finished:true,knockout:true};
  const begin=director.duration(event,1600).victoryStart;
  for(const offset of [80,700,1300,2000]){
    const view=director.camera(event,begin+offset,1600);
    const dist=Math.hypot(view.x-view.targetX,view.y-view.targetY,view.z-view.targetZ);
    assert.ok(dist>=3,'Victory film camera cannot be inside the winning Bear');
    assert.ok(view.zoom<=1.08,'Cinematic zoom must preserve body visibility');
  }
 }
 const runtime=readFileSync('src/arena3d-runtime.js','utf8');
 assert.ok(runtime.includes('function fitVictoryInFrame(event,wants)'));
 assert.ok(runtime.includes('joint.getWorldPosition(v)'));
 assert.ok(runtime.includes('v.clone().project(filmCamera)'));
});

test('9:49 AM regression: film cleanup removes residual LOW SWIPE overlays',()=>{
 const source=readFileSync('src/combat-cinematics.js','utf8');
 assert.ok(source.includes('overlay?.remove()'));
 assert.ok(source.includes("ui.querySelectorAll('.combat-battlefield .ark-cinema')"));
 assert.ok(source.includes("battlefield.querySelectorAll('.ark-cinema')"));
 const runtime=readFileSync('src/arena3d-runtime.js','utf8');
 assert.ok(!runtime.includes('scene.add(trunks,crowns)'));
 assert.ok(!runtime.includes('new THREE.DodecahedronGeometry'));
});


test('completed Bear review holds the correct winner title instead of reverting to stale move text',()=>{
 const ui=readFileSync('src/combat-cinematics.js','utf8');
 assert.ok(ui.includes('const holdWinner=rehearsal&&event.finished'));
 assert.ok(ui.includes("overlay.dataset.beat=holdWinner?'victory':'done'"));
 assert.ok(ui.includes("if(holdWinner)stage.dataset.cineBeat='victory'"));
 assert.ok(ui.includes("'P'+(event.attacker+1)+' wins!'"));
});

test('attack closing is a bounded curve that returns to the start mark',()=>{
 for(const attackerId of ['bear','moose'])for(const move of ['G','T','P','S']){
  const keep=director.contactKeep(attackerId,move);
  assert.ok(keep>0&&keep<2,'keep gap must be a sane world distance');
  const evt={rebuild:false,attacker:attackerId==='bear'?0:1,defender:attackerId==='bear'?1:0,attackerId,defenderId:attackerId==='bear'?'moose':'bear',move,damage:10};
  const t=director.duration(evt,1200);
  assert.equal(director.blocking(evt,0,1200).closing,0,'no closing before the windup');
  const at=director.blocking(evt,t.actionLead+t.contact,1200).closing;
  assert.ok(at>.95,'fully closed at contact');
  assert.ok(director.blocking(evt,t.actionLead+t.contact+900,1200).closing<.01,'withdrawn after recoil');
 }
});

test('knockout drives the loser back and keeps it there',()=>{
 const evt={rebuild:false,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'P',damage:40,finished:true,knockout:true};
 const t=director.duration(evt,1200),hit=t.actionLead+t.contact;
 assert.equal(director.blocking(evt,hit-10,1200).defenderKnock,0);
 const late=director.blocking(evt,hit+2000,1200);
 assert.ok(late.defenderKnock>.7,'held, not bounced back');
 assert.ok(late.defenderTravel<.01,'ordinary hits still return');
});

test('measured clip contact replaces the ratio guess and can be cleared',()=>{
 const evt={rebuild:false,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'S',damage:10};
 const guess=director.duration(evt,1833).contact;
 assert.ok(director.setMeasuredContact('bear','S',900));
 assert.equal(director.duration(evt,1833).contact,900);
 assert.equal(director.duration(evt,undefined).contact,director.duration(evt).contact,'placeholder path ignores measurements');
 director.clearMeasuredContacts();
 assert.equal(director.duration(evt,1833).contact,guess);
 assert.equal(director.setMeasuredContact('tiger','P',900),false);
});

test('High Paw Strike restaging (Batting Bear): it rises, the cocked arm comes round slowly, a snapped strike, lingering impact',()=>{
 const st=director.staging('bear','P',983,3000);
 assert.ok(st);
 const windupReal=st.realAt(st.windupEnd),strikeReal=st.realContact-st.realAt(st.cockEnd);
 assert.ok(windupReal>st.windupEnd*1.3,'wind-up plays slower than the source');
 assert.ok(strikeReal<(st.contact-st.cockEnd)*.7,'the snap plays faster than the source');
 // (Bear rebuild: between them the raised arm comes round in slow motion - the arcade's 1.2 s of
 // head-on shot, the two white frames and the fire void)
 assert.ok(windupReal<1000,'up on its hind legs within the first second');
 assert.ok(st.realAt(st.cockEnd)-windupReal>1800,'the cocked arm fills the rest');
 assert.ok(st.realLength-st.realContact<1700,'recovery is brisker than the source');
 assert.equal(st.speedAt(st.contact+50),st.segments[3].speed,'impact linger');
 director.setMeasuredContact('bear','P',983);
 // (pov:false: the POV beat holds the clip and moves the blow later by POV_MS)
 const evt={rebuild:false,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'P',damage:30,pov:false};
 assert.equal(director.duration(evt,3000).contact,st.realContact,'director uses real (warped) contact');
 assert.equal(director.duration({...evt,pov:true},3000).contact,st.realContact+director.POV_MS);
 assert.equal(director.duration(evt,3000).attack,st.realLength);
 director.clearMeasuredContacts();
 assert.equal(director.staging('bear','S',900,1833),null,'only listed moves are restaged');
 const mo=director.staging('moose','G',830,1450);
 assert.equal(Math.round(mo.clipAt(mo.realContact)),830,'moose real→clip mapping lands on the authored contact frame');
 const low=director.staging('bear','T',730,1630);
 assert.ok(low.realLength<2000,'the keyed Claw Swipe stays brisk');
 assert.ok(low.realContact>730,'its wind-up still plays slower than the clip');
});

test('after an ordinary exchange the camera settles back to the two-shot',()=>{
 const evt={rebuild:false,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'G',damage:30,finished:false,knockout:false};
 const t=director.duration(evt,1833);
 const held=director.camera(evt,t.finish+300,1833);
 assert.equal(held.targetX,0);assert.equal(held.x,0);
 const reacting=director.camera(evt,t.actionLead+t.contact+400,1833);
 assert.notEqual(reacting.targetX,0,'reaction shot still favours the defender');
});

test('key poses: neutral at the ends, distinct silhouettes at wind-up and contact',()=>{
 const cases=[['G',1083,1833],['T',850,4000],['P',983,3000]];
 for(const [move,c,len] of cases){
  const st=director.staging('bear',move,c,len);
  const zero=director.keyPose('bear',move,0,st);
  assert.ok(Object.values(zero).every(v=>v===0),move+' starts neutral');
  assert.ok(Object.values(director.keyPose('bear',move,len,st)).every(v=>v===0),move+' ends neutral');
  const wind=director.keyPose('bear',move,st.windupEnd,st),hit=director.keyPose('bear',move,st.contact,st);
  const diff=director.POSE_FIELDS.reduce((s,f)=>s+Math.abs(wind[f]-hit[f]),0);
  assert.ok(diff>.4,move+' wind-up and contact shapes are clearly different');
  // smooth: no jump across a key time
  for(const t of [st.windupEnd,st.contact,st.holdEnd]){
   const a=director.keyPose('bear',move,t-.5,st),b=director.keyPose('bear',move,t+.5,st);
   for(const f of director.POSE_FIELDS)assert.ok(Math.abs(a[f]-b[f])<.01,move+' '+f+' continuous');
  }
 }
 const P=director.staging('bear','P',983,3000);
 assert.ok(director.keyPose('bear','P',P.windupEnd,P).spine1>.12,'High Paw Strike rears tall');
 assert.ok(director.keyPose('bear','P',P.contact,P).chest<-.1,'then drives the chest down');
 assert.ok(Object.values(director.keyPose('moose','G',500,null)).every(v=>v===0),'no keys → neutral');
});

test('solo attack (Bear High Paw Strike) follows the arcade reference film grammar',()=>{
 director.setMeasuredContact('bear','P',983);
 for(const attacker of [0,1]){
  // (showcase/pov/boom off: this covers the plain strike + through-throw
  // grammar; the Lv.3 showcase / POV / distant explosion have their own test)
  const evt={...base,film:true,attacker,defender:1-attacker,attackerId:'bear',defenderId:'moose',move:'P',damage:30,knockout:false,finished:false,showcase:false,pov:false,boom:false};
  const t=director.duration(evt,3000);
  assert.ok(t.solo&&t.titleIn<t.actionLead&&t.actionLead+t.contact<t.launchAt&&t.launchAt<t.landAt&&t.landAt<t.returnAt&&t.returnAt<t.finish);
  const order=[];
  for(let ms=0;ms<t.total;ms+=20){const b=director.shot(evt,ms,3000).beat;if(order.at(-1)!==b)order.push(b);}
  // (no IMPACT beat: the throw and the landing are one shot, arcade 193.43-196.4 s)
  assert.deepEqual(order,['FOCUS','TITLE','ATTACK','CONTACT','LAUNCH','REACTION']);
  // the victim is off screen from the title to the blow; at contact both
  // animals share one tilted two-shot through the hit-stop
  const v=ms=>director.soloView(evt,ms,3000);
  assert.equal(v(t.titleIn+300).showDefender,false);
  assert.equal(v(t.actionLead+t.contact-5).showDefender,false);
  const hit=v(t.actionLead+t.contact+5);
  assert.ok(hit.showDefender&&hit.showAttacker&&hit.contact===1,'two-fighter contact frame');
  const cc=director.camera(evt,t.actionLead+t.contact+5,3000);
  assert.equal(cc.shot,'contact');assert.ok(cc.snap&&Math.abs(cc.angle)>.2,'hard cut, Dutch-tilted');
  assert.equal(v(t.launchAt+300).showAttacker,false);
  assert.ok(v(t.finish-10).showAttacker&&v(t.finish-10).showDefender);
  // reference shot order inside the strike
  const shots=[];for(let ms=t.actionLead;ms<t.launchAt;ms+=10){const n=director.shot(evt,ms,3000).shot;if(shots.at(-1)!==n)shots.push(n);}
  assert.deepEqual(shots,['soloRise','soloRear','soloFire','lunge','contact']);
  // aura during the title, fire behind the strike, glint before the lunge, flash after it
  assert.ok(v(t.titleIn+400).aura>.9&&v(t.titleIn+400).fire===0);
  assert.ok(v(t.actionLead+t.contact-1).fire>.9);
  assert.equal(v(t.actionLead+t.contact+5).fire,0,'the contact two-shot is in the forest, not the fire void');
  assert.ok(v(t.actionLead+t.lungeAt-50).glint>.9,'claw glint at the top of the swing');
  assert.ok(v(t.actionLead+t.contact+10).flash>.9,'white flash right on the hit');
  assert.ok(v(t.actionLead+t.contact+50).flash<.05,'a crisp ~40 ms flash, not a milky fade');
  assert.ok(v(t.actionLead+t.contact-1).lunge>.9,'lunges into the lens before the flash');
  assert.ok(v(t.titleEnd-1).flash>.9,'title closes to white');
  assert.equal(v(t.actionLead+t.contact+120).flash,0,'impact flash is crisp (a couple of frames)');
  assert.equal(v(t.titleIn+1).burst,0,'no ray burst across the animal');
  assert.ok(v(t.launchAt+10).impact>.9,'the blow lands on the victim as the launch begins');
  assert.equal(director.hitStop(evt,t.actionLead+t.contact+30,3000),true);
  assert.equal(director.hitStop(evt,t.actionLead+t.contact+t.hitStop,3000),false);
  assert.ok(t.hitStop<=50,'at most one arcade frame (20 fps) of freeze: the arcade never holds two');
  // the stage never changes: only the launch is re-lit red
  assert.equal(v(t.titleIn+300).stage,null);
  assert.equal(v(t.launchAt+100).stage,'red');
  // the victim is already airborne and turning over on the launch's first frame
  const first=v(t.launchAt).launch;
  assert.ok(first.y>1&&Math.abs(first.spin)>1.5,'tumbling from frame one');
  assert.ok(t.through?first.y>1.5&&first.y<2.1:first.y>2&&first.y<=2.05,'enters high but inside the frame (reference 19.9; never an empty first frame)');
  const peak=v((t.launchAt+(t.crashAt??t.landAt))/2).launch;
  assert.ok(peak.y<first.y,'and drops away into the distance');
  assert.equal(Math.sign(peak.drift),attacker===0?1:-1);
  // the Bear's Power is its single strike (arcade Batting Bear): the victim
  // drops in the arena and the landing wide holds; the far crash is its combo's
  assert.equal(t.crashAt,null);
  assert.equal(director.shot(evt,t.landAt+10,3000).shot,'launch','lands in the same shot it was thrown in');
  assert.ok(v(t.landAt+10).showDefender,'lands in the arena');
  assert.equal(v(t.landAt+10).pops,1,'one damage number pops on landing');
  assert.equal(v(t.landAt+director.SOLO_MS.pop+10).pops,0,'and expires');
  // cameras: title is a low profile on the attacker's own slot; launch tracks the victim
  const sx=attacker===0?-2.02:2.02;
  assert.equal(director.camera(evt,t.titleIn+300,3000).targetX,sx+(attacker===0?.35:-.35));
  const lc=director.camera(evt,(t.launchAt+t.landAt)/2,3000);
  const away=attacker===0?1:-1;
  assert.ok(away*(lc.targetX-lc.x)>5,'launch camera looks along the flight, away from the attacker');
  assert.equal(lc.snap,true);
  assert.equal(director.panel(evt,t.titleIn+300,3000).sub,'LV.2 SIGNATURE');
 }
 // every Bear and Moose move is a film; film:false keeps the shared-frame fallback
 for(const id of ['bear','moose'])for(const move of ['G','T','P','S'])
  assert.equal(director.duration({...base,film:true,attackerId:id,defenderId:id==='bear'?'moose':'bear',move},1833).solo,true);
 assert.equal(director.duration({...base,attackerId:'bear',defenderId:'moose',move:'G'},1833).solo,undefined);
 assert.equal(director.duration({...base,film:true,attackerId:'bear',defenderId:'moose',move:'G'},1833).strike,'charge');
 assert.equal(director.duration({...base,film:true,attackerId:'bear',defenderId:'moose',move:'T'},1833).strike,'slash');
 director.clearMeasuredContacts();
});

test('each move has its own impact: hit-stop, tilt and launch; victims land lying and only survivors rise',()=>{
 // (combo:false: the Bear's Guts combo replaces its own flight; launches are tested here)
 const mk=(move,extra={})=>({...base,film:true,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move,damage:30,combo:false,pov:false,boom:false,...extra});
 const T=Object.fromEntries(['G','T','P'].map(m=>[m,director.duration(mk(m),3000)]));
 assert.deepEqual(['G','T','P'].map(m=>T[m].launch),['skid','roll','blast']);
 assert.deepEqual(['G','T','P'].map(m=>T[m].hitStop),[45,45,50]);
 const mid=m=>director.soloView(mk(m),(T[m].launchAt+(T[m].crashAt??T[m].fallAt??T[m].landAt))/2,3000).launch;
 assert.ok(mid('P').y>mid('G').y,'Power flies higher than Guts');
 // every launch rolls about the body's length and is ON ITS SIDE before it lands
 for(const m of ['G','T','P']){
  assert.equal(mid(m).axis,'x');
  const end=director.soloView(mk(m),(T[m].crashAt??T[m].landAt)-1,3000).launch;
  const r=((end.spin%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
  assert.ok(Math.abs(r-1.5*Math.PI)<.05,m+' lands on its side, not on its antlers');
 }
 assert.ok(mid('G').y<=.7,'Guts stays low');
 // a real hop for Guts (fast, never hanging), and every roll turns ONE way:
 // never back through upright on the way to its side (reviewer: mid-air reversal)
 assert.ok(T.G.landAt-T.G.launchAt<=450,'Guts airtime ≤ 450 ms');
 for(const m of ['G','T','P']){
  let prev=null,up=0,left=false;
  for(let t=T[m].launchAt;t<(T[m].crashAt??T[m].landAt);t+=10){
   const sp=director.soloView(mk(m),t,3000).launch.spin;
   // (2026-12-18: a slow rigid drift: from belly-up for a high throw, from
   // upright for a low one; one way, never faster than LAUNCH_TURN.rate)
   const dir=m==='P'||T[m].through?1:-1;
   if(prev!==null)assert.ok((sp-prev)*dir>=-1e-9,m+' rolls monotonically');
   if(prev!==null)assert.ok(Math.abs(sp-prev)<=director.LAUNCH_TURN.rate*.010+1e-9,m+' turns slowly');
   const r=((sp%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
   const near=r<.15||r>2*Math.PI-.15;
   if(!near)left=true;else if(left)up++;
   prev=sp;
  }
  assert.equal(up,0,m+' never passes back through upright mid-air');
 }
 // the victim is blown away from the lens and lands far off
 for(const m of ['G','T','P']){
  const first=director.soloView(mk(m),T[m].launchAt,3000).launch,last=director.soloView(mk(m),(T[m].crashAt??T[m].landAt)-1,3000).launch;
  assert.ok(last.drift>first.drift+3,'travels away');
  if(m==='T'&&!T[m].through)assert.ok(first.y<.05,'Technique leaves the ground from where it stood in the contact shot');
  if(m==='P')assert.ok(first.y>last.y,'Power drops in from above');
 }
 // red sky holds through the flight and fades back to daylight on the landing
 // (the Lv.3 blast lands in the arena; the Lv.2 crash cuts to daylight at the rocks)
 const S=director.duration(mk('S'),3000);
 const red=ms=>director.soloView(mk('S'),ms,3000).redSky;
 const ramp=S.through?100:250;
 assert.ok(red(S.launchAt+ramp*.4)>0&&red(S.launchAt+ramp*.4)<1,'red light ramps in, no hard swap');
 assert.equal(red(S.launchAt+300),1);
 const fade=S.through?director.THROUGH_MS.redFade:director.SOLO_MS.redFade;
 assert.ok(red(S.landAt+fade/3)>.2&&red(S.landAt+fade/3)<1,'continuous fade, not a hard cut');
 assert.equal(red(S.landAt+fade+10),0);
 assert.equal(director.soloView(mk('P'),T.P.crashAt+20,3000).redSky,0,'daylight at the rocks');
 const tiltP=director.camera(mk('P'),T.P.actionLead+T.P.contact-10,3000).angle;
 assert.ok(Math.abs(tiltP)>.25,'Power impact frame is Dutch-tilted');
 assert.equal(director.camera(mk('G'),T.G.actionLead+T.G.contact-10,3000).angle,0);
 // landing: lying (down); as in the arcade (Hornbill 194.3-196.4 s) it lies
 // through the landing shot and is back on its mark in the next one; only a
 // Resurrection gets up on screen; a knockout never does
 const live=director.soloView(mk('S'),S.landAt+10,3000).launch;
 assert.equal(live.landed,true);assert.equal(live.down,1);
 assert.equal(director.soloView(mk('S'),S.returnAt-20,3000).launch.rising,0,'a survivor stays down');
 // (a Resurrection is never seen getting up either: see the Resurrection test)
 const rv=mk('S',{resurrected:true}),RV=director.duration(rv,3000);
 assert.equal(director.soloView(rv,RV.landAt+1500,3000).launch.rising,0);
 const ko=mk('S',{knockout:true});
 assert.equal(director.soloView(ko,S.landAt+director.SOLO_MS.downHold+300,3000).launch.rising,0);
 // a Resurrection keeps its ending (it is not seen getting up)
 assert.equal(director.duration(mk('P',{resurrected:true}),3000).landAt,T.P.landAt);
 // a knockout by crash goes from the watch straight to the win
 const kc=director.duration(mk('P',{knockout:true,finished:true}),3000);
 assert.ok(kc.victoryStart>kc.watchAt&&kc.victoryStart<=kc.returnAt);
 // numbers on screen at arcade scale; rules untouched
 assert.equal(director.DISPLAY_SCALE,50);
});

test('iteration 5: contact beat reads (≥300 ms), victim flinches, burst + ring on the blow',()=>{
  const ev={rebuild:false,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'T',damage:60,key:'i5',mode:'SOLO'};
  const t=director.duration(ev,3000),contactAt=t.actionLead+t.contact;
  assert.ok(t.launchAt-contactAt>=300,'contact two-shot long enough to read');
  const v=director.soloView(ev,contactAt+20,3000);
  assert.equal(v.flinch,1);assert.ok(v.impact>.9&&v.ring>.9,'spark burst + shockwave on the contact frame');
  assert.ok(v.slash>.9,'Technique claw slash on the contact frame');
  assert.equal(director.soloView(ev,contactAt-5,3000).flinch,0);
});

test('iteration 5: Super Miracle has its own cosmic sequence; Resurrection cuts to the attacker, the bar refills on the return',()=>{
  const sup={rebuild:false,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'S',damage:90,key:'sm',mode:'SOLO',
    goldChange:true,superMiracle:true,finished:true,knockout:true};
  const t=director.duration(sup,3000),contactAt=t.actionLead+t.contact;
  const mid=director.soloView(sup,t.actionLead+t.fireStart+100,3000);
  assert.equal(mid.fireKind,'cosmic','cosmic void, not the fire backdrop');
  assert.ok(mid.star>0&&mid.star<1,'the star is falling through the strike');
  assert.ok(director.soloView(sup,contactAt+20,3000).xslash>.9,'X-slash on the blow');
  const plain=director.soloView({...sup,goldChange:false,superMiracle:false,key:'p'},t.actionLead+t.fireStart+100,3000);
  assert.equal(plain.fireKind,'fire');assert.equal(plain.star,0);
  const rev={rebuild:false,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'T',damage:60,key:'rv',mode:'SOLO',resurrected:true,combo:false};
  const normal=director.duration({...rev,resurrected:false,key:'nr'},3000),r=director.duration(rev,3000);
  assert.equal(normal.reviveAt,null);assert.equal(normal.poseAt,null);
  // arcade 388.6-393.8 s: after the landing, the attacker roars at the lens with
  // RESURRECTION! over it; the victim is never seen getting up; the bar refills
  // on the cut back to the two-shot
  const R=director.REVIVE_MS;
  assert.equal(r.poseAt,normal.returnAt);assert.equal(r.returnAt,normal.returnAt+R.pose);
  assert.equal(r.reviveAt,r.returnAt);assert.equal(r.bannerAt,r.poseAt+R.banner);
  assert.equal(director.shot(rev,r.poseAt+100,3000).shot,'pose');
  const v=director.soloView(rev,r.poseAt+800,3000);
  assert.equal(v.showAttacker,true);assert.equal(v.showDefender,false);assert.ok(v.roar>.5);
  assert.equal(director.soloView(rev,r.poseAt-10,3000).launch.rising,0,'it lies there; it never rises on screen');
  // a pose ending already has the attacker at the lens: it only holds longer
  const pz={...rev,attackerId:'bear',move:'S',combo:true,key:'pz'},P0=director.duration({...pz,resurrected:false},3000),P1=director.duration(pz,3000);
  assert.equal(P1.ending,'pose');assert.equal(P1.poseAt,P1.launchAt);assert.equal(P1.returnAt-P0.returnAt,R.poseExtra);
});

test('the Bear Guts combo (arcade Nadare Breaker): knock-up, sky, gather, second blow, far crash',()=>{
 for(const attacker of [0,1]){
  const evt={...base,film:true,attacker,defender:1-attacker,attackerId:'bear',defenderId:'moose',move:'G',damage:30,knockout:false,finished:false};
  const t=director.duration(evt,3000),C=director.COMBO_MS,v=ms=>director.soloView(evt,ms,3000);
  assert.ok(t.comboAt>t.actionLead+t.contact,'after the first blow');
  assert.equal(t.combo,C.up+C.sky+C.gather+C.smash);
  assert.equal(t.launchAt,t.comboAt+t.combo);
  assert.equal(t.crashAt,t.launchAt,'the second blow sends it straight to the rocks');
  const shots=[];for(let ms=t.actionLead;ms<t.returnAt;ms+=10){const n=director.shot(evt,ms,3000).shot;if(shots.at(-1)!==n)shots.push(n);}
  assert.deepEqual(shots.slice(shots.indexOf('contact')),['contact','comboUp','comboSky','comboGather','comboSmash','crash','watch']);
  const away=attacker===0?1:-1,at=(ph,ms)=>t.comboAt+['up','sky','gather','smash'].slice(0,['up','sky','gather','smash'].indexOf(ph)).reduce((a,k)=>a+C[k],0)+ms;
  // knocked up at the hit, higher still in the sky, gone from the gather
  assert.ok(v(at('up',C.hit-20)).launch.y<.05);
  assert.ok(v(at('up',C.up-10)).launch.y>1.5);
  assert.ok(v(at('sky',C.sky-10)).launch.y>v(at('sky',10)).launch.y);
  assert.equal(v(at('sky',100)).showAttacker,false);
  assert.ok(v(at('sky',100)).flight>.9,'small against the sky in its own speed lines');
  assert.equal(v(at('gather',100)).showDefender,false);
  assert.ok(v(at('gather',600)).fire>.9,'gathers in the fire void');
  // drops in onto the second blow, then flies off away from the attacker
  assert.ok(v(at('smash',0)).launch.y>v(at('smash',C.strike-10)).launch.y);
  assert.ok(v(at('smash',C.strike+10)).flash>.5,'flash on the second blow');
  const a=v(at('smash',C.smash-10)).launch.drift,b=v(at('smash',C.strike+10)).launch.drift;
  assert.equal(Math.sign(a-b),away);
  // every camera in the combo is a hard cut
  for(const ph of ['up','sky','gather','smash'])assert.equal(director.camera(evt,at(ph,50),3000).snap,true);
  // the chips burst on both blows
  const tl=director.tally(evt,t);assert.ok(tl.chips.some(c=>c.at>at('smash',0)));
  // a Resurrection keeps the far crash (the arcade cuts away instead of a get-up)
  const rv=director.duration({...evt,resurrected:true},3000);
  assert.ok(rv.crashAt!=null&&rv.poseAt>rv.watchAt);
 }
});

test('victim-alone shot before the blow (G and T): the attacker clip waits, the contact moves later',()=>{
 for(const [id,move] of [['bear','G'],['bear','T'],['moose','G'],['shark','G']]){
  const evt={...base,film:true,attacker:0,defender:1,attackerId:id,defenderId:id==='bear'?'moose':'bear',move,damage:30};
  const t=director.duration(evt,3000),off=director.duration({...evt,victimShot:false},3000);
  assert.equal(t.victim,450);
  assert.equal(t.contact-off.contact,450,'the blow lands after the victim shot');
  assert.ok(t.pauseAt>=t.lungeAt&&t.pauseAt<off.contact);
  assert.equal(director.shot(evt,t.actionLead+t.pauseAt-5,3000).shot,'lunge');
  assert.equal(director.shot(evt,t.actionLead+t.pauseAt+200,3000).shot,'victim');
  assert.equal(director.shot(evt,t.actionLead+t.contact+5,3000).shot,'contact');
  const v=director.soloView(evt,t.actionLead+t.pauseAt+200,3000);
  assert.equal(v.showAttacker,false);assert.equal(v.showDefender,true);
  assert.equal(director.camera(evt,t.actionLead+t.pauseAt+200,3000).snap,true);
 }
 // a fire strike has none (arcade Batting Bear goes straight from the lunge to the sky)
 const p=director.duration({...base,film:true,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'P',damage:30},3000);
 assert.equal(p.victim,0);assert.equal(p.pauseAt,null);
});

test('every animal has a combo of its own moves',()=>{
 const mv=(id,move)=>director.duration({...base,film:true,attacker:0,defender:1,attackerId:id,defenderId:id==='bear'?'moose':'bear',move,damage:30},3000).comboMoves;
 const pick=m=>({up:m.up,blow:m.blow});
 assert.deepEqual(pick(mv('bear','G')),{up:'T',blow:'P'});
 assert.deepEqual(pick(mv('bear','T')),{up:'G',blow:'S'});
 assert.deepEqual(pick(mv('moose','G')),{up:'T',blow:'P'});
 assert.deepEqual(pick(mv('shark','G')),{up:'T',blow:'P'});
 assert.equal(mv('bear','P'),null,'Power stays the single strike (arcade Batting Bear)');
});

test('three combo grammars from the arcade: launcher, rush, passes',()=>{
 const run=(id,move)=>{
  const evt={...base,film:true,attacker:0,defender:1,attackerId:id,defenderId:id==='bear'?'moose':'bear',move,damage:30};
  const t=director.duration(evt,3000),shots=[];
  for(let ms=t.actionLead;ms<t.returnAt;ms+=10){const n=director.shot(evt,ms,3000).shot;if(shots.at(-1)!==n)shots.push(n);}
  return {t,evt,shots:shots.slice(shots.indexOf('contact'))};
 };
 const kinds={bear:{G:'launcher',T:'launcher',P:null,S:'rush'},moose:{G:'launcher',T:'rush',P:null,S:'passes'},shark:{G:'rush',T:'launcher',P:null,S:'passes'}};
 for(const [id,mv] of Object.entries(kinds))for(const [m,k] of Object.entries(mv))
  assert.equal(run(id,m).t.comboKind,k,id+' '+m);
 // rush (Bengal Tiger Lv.1): blow after blow with the victim alone between, a burst, the far rocks
 assert.deepEqual(run('moose','T').shots,['contact','comboStagger','comboHit2','comboLook','comboFinal','comboBurst','crash','watch']);
 // passes (Dunkleosteus Lv.3): up into the sky, the dive from above, slam, toss, slam, carried up, falls back
 assert.deepEqual(run('moose','S').shots,['contact','comboRise','comboDive','comboBrace','comboSlam1','comboToss','comboSlam2','comboCarry','launch','boom','stand']);
 const {t,evt}=run('moose','S'),K=director.COMBO_KINDS.passes,at=n=>t.comboAt+K.slice(0,K.findIndex(b=>b.name===n)).reduce((a,b)=>a+b.ms,0);
 const v=ms=>director.soloView(evt,ms,3000);
 assert.ok(v(at('rise')+1200).combo.aY>4,'the attacker goes up into the sky');
 assert.equal(v(at('dive')+100).showAttacker,false);
 assert.ok(v(at('slam1')+50).combo.aY>v(at('slam1')+250).combo.aY,'it comes down onto the victim');
 assert.equal(v(at('slam1')+K[3].hit+60).combo.aY,0);
 assert.equal(v(at('carry')+1400).combo.aAt,'under');
 assert.ok(v(at('carry')+1400).launch.y>v(at('carry')+1400).combo.aY,'the victim rides on top');
 // every blow in a combo is a hit window for the chips
 const r=run('bear','S'),tl=director.tally(r.evt,r.t);
 assert.ok(new Set(tl.chips.map(c=>Math.floor((c.at-r.t.comboAt)/400))).size>=3);
});

test('combo endings: far rocks, the ground erupting, the attacker posing, the red-sky fall',()=>{
 const mk=(id,move,extra={})=>({...base,film:true,attacker:0,defender:1,attackerId:id,defenderId:id==='bear'?'moose':'bear',move,damage:30,...extra});
 const endOf=(id,m,x)=>{const t=director.duration(mk(id,m,x),3000);return t.ending||(t.crashKind==='boom'?'boom':t.crashAt!=null?'crash':'land');};
 // (boom: the arcade's distant explosion, 2026-12-18)
 assert.deepEqual(['G','T','P','S'].map(m=>endOf('bear',m)),['crash','quake','boom','pose']);
 assert.deepEqual(['G','T','P','S'].map(m=>endOf('moose',m)),['quake','crash','boom','boom']);
 // (2026-12-19 attack pass: Guts poses, the tail move ends in the distant explosion, the school move on its blast)
 assert.deepEqual(['G','T','P','S'].map(m=>endOf('shark',m)),['pose','boom','land','boom']);
 assert.equal(endOf('bear','P',{boom:false}),'land');
 // a Resurrection keeps the move's own ending
 assert.equal(endOf('bear','T',{resurrected:true}),'quake');
 // quake: driven down at its own spot; then ALONE, braced and looking about while
 // the ground cracks (arcade 412.67-416.0 s); the eruption throws it; the watch
 const q=mk('bear','T'),tq=director.duration(q,3000),Q=director.QUAKE_MS;
 assert.equal(tq.dreadAt,tq.launchAt+Q.drop);assert.equal(tq.landAt,tq.dreadAt+Q.dread);assert.equal(tq.watchAt,tq.landAt+Q.boom);
 assert.equal(director.shot(q,tq.dreadAt+100,3000).shot,'dread');
 const dv=ms=>director.soloView(q,tq.dreadAt+ms,3000);
 assert.equal(dv(300).launch.down,0);assert.equal(dv(300).launch.landed,true);assert.equal(dv(300).showAttacker,false);
 assert.equal(dv(300).dread.crack,0);assert.ok(dv(Q.dread-50).dread.crack>.9,'the ground cracks open late in the beat');
 assert.equal(director.victimReaction(q,tq.dreadAt+500,3000).pose,'brace');
 const d0=director.camera(q,tq.dreadAt+50,3000),d1=director.camera(q,tq.landAt-50,3000);
 assert.ok(Math.abs(d1.x-d1.targetX)>Math.abs(d0.x-d0.targetX),'a slow pull-back');
 assert.ok(director.soloView(q,tq.landAt+Q.throw/2,3000).launch.y>1.5,'the eruption throws it up');
 assert.equal(director.shot(q,tq.landAt+100,3000).shot,'quake');
 assert.equal(director.shot(q,tq.watchAt+100,3000).shot,'watch');
 const vq=director.soloView(q,tq.landAt+Q.throw+100,3000);
 assert.equal(vq.crash.rocks,false);assert.equal(vq.showDefender,true);assert.equal(vq.launch.landed,true);
 assert.equal(director.soloView(q,tq.returnAt-20,3000).launch.rising,0,'it stays down through the watch');
 assert.ok(director.soloView(q,tq.launchAt-60,3000).launch.y<1.2,'the second blow keeps it low, not thrown away');
 // pose: the attacker lands close to the lens and roars, the victim off screen
 const p=mk('bear','S'),tp=director.duration(p,3000),P=director.POSE_MS;
 assert.equal(tp.returnAt,tp.launchAt+P.hold);
 const vp=ms=>director.soloView(p,tp.launchAt+ms,3000);
 assert.ok(vp(20).pose.aY>1&&vp(P.land+10).pose.aY===0);
 assert.equal(vp(500).showDefender,false);assert.ok(vp(900).roar>.5);
 assert.equal(director.shot(p,tp.launchAt+500,3000).shot,'pose');
 // a knockout goes from the ending's last shot straight to the win
 const k=director.duration(mk('bear','S',{knockout:true,finished:true}),3000);
 assert.equal(k.victoryStart,k.returnAt-300);
});

test('victim reactions: brace before the blow, stagger, splay in the air, lie on landing, never set alight by a hit',()=>{
 const mk=(id,move,extra={})=>({...base,film:true,attacker:0,defender:1,attackerId:id,defenderId:id==='bear'?'moose':'bear',move,damage:30,...extra});
 const seq=e=>{const t=director.duration(e,3000),out=[];let last;for(let ms=0;ms<t.total;ms+=20){const p=director.victimReaction(e,ms,3000).pose;if(p!==last){out.push(p);last=p;}}return out.filter(Boolean);};
 // Bear Technique (launcher + quake): braced alone, flung up, flung again,
 // braced in the dread, thrown up rigid by the eruption
 assert.deepEqual(seq(mk('bear','T')),['brace','brace','recoil','splay','splay','brace','splay']);
 // (every film opens on the loser shying after the plates meet: the first 'brace')
 // Bear Special (rush + pose ending): squashed under each blow, cowering
 // between them, then flung (never a stagger: 2026-12-18 reference pass)
 assert.deepEqual(seq(mk('bear','S')),['brace','recoil','brace','recoil','brace','braceUp','splay']);
 // Bear Power (single strike): cowering under the POV with its face turned up at the lens
 // (braceUp), flung, then lies on the
 // landing; with the distant explosion it is gone into the fireball
 assert.deepEqual(seq(mk('bear','P',{boom:false})),['brace','braceUp','splay','down']);
 assert.deepEqual(seq(mk('bear','P')),['brace','braceUp','splay']);
 // Moose Special (passes): looking up at the dive until the slam, flung, into the explosion
 assert.deepEqual(seq(mk('moose','S')),['brace','braceUp','splay']);
 assert.deepEqual(seq(mk('moose','S',{boom:false})),['brace','braceUp','splay','down']);
 // a rush with no POV beat keeps the plain cower
 assert.deepEqual(seq(mk('moose','T')),['brace','brace','recoil','brace','recoil','brace','splay']);
 // measured: a hit never sets the victim alight (the fire is the trait aura)
 const e=mk('bear','P'),t=director.duration(e,3000),blows=director.victimBlows(t);
 assert.equal(blows[0],t.actionLead+t.contact);
 for(const ms of [blows[0]+5,blows[0]+100,(t.launchAt+t.landAt)/2])assert.equal(director.victimReaction(e,ms,3000).burn,0);
 const c=director.duration(mk('bear','S'),3000);
 assert.equal(director.victimBlows(c).length,3,'the rush lands three blows');
 // nothing after the film
 assert.equal(director.victimReaction(e,t.returnAt+50,3000).pose,null);
});

test('the throw and the landing are ONE shot: over the lens, down far off, red to day in place (arcade 193.43-196.4 s)',()=>{
 const mk=(move,extra={})=>({...base,film:true,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move,damage:30,boom:false,...extra});
 const P=mk('P'),t=director.duration(P,3000),TH=director.THROUGH_MS;
 assert.equal(t.through,true);assert.equal(t.fallAt,null);
 assert.equal(t.landAt-t.launchAt,TH.fly);assert.equal(t.returnAt-t.landAt,TH.land);
 const shots=new Set();for(let ms=t.launchAt;ms<t.returnAt;ms+=10)shots.add(director.shot(P,ms,3000).shot);
 assert.deepEqual([...shots],['launch'],'no cut from the throw to the landing');
 const v=ms=>director.soloView(P,ms,3000).launch;
 assert.ok(v(t.launchAt+5).y>1.5&&v(t.launchAt+5).drift<-2,'it comes in over the lens, high');
 assert.ok(v(t.landAt-10).y<.3&&v(t.landAt-10).drift>6.5,'and comes down far off');
 assert.equal(v(t.landAt+500).landed,true);
 // red holds through the flight, then turns to day in place, fast
 const red=ms=>director.soloView(P,ms,3000).redSky;
 assert.ok(red(t.landAt-20)>.95&&red(t.landAt+TH.redFade+10)<.01);
 assert.equal(director.victimReaction(P,t.launchAt+300,3000).pose,'splay');
 assert.equal(director.victimReaction(P,t.landAt+100,3000).pose,'down');
 // event.through===false keeps the old drop-in cut
 const o=director.duration(mk('P',{through:false}),3000);
 assert.equal(o.landAt-o.fallAt,director.SOLO_MS.fall);
 // a Guts skid stays low (no drop); crashes and endings have their own
 assert.equal(director.duration(mk('G',{combo:false}),3000).fallAt,null);
 assert.equal(director.duration(mk('G'),3000).fallAt,null,'the Guts combo ends in the far crash');
 // the Gold art braces, then reels under each volley
 const g={...mk('P'),special:true,goldChange:true},G=director.duration(g,3000);
 if(G.gold){let a=G.titleIn,at={};for(const [n,d] of director.GOLD_FILM){at[n]=a;a+=d;}
  assert.equal(director.victimReaction(g,at.hit+50,3000).pose,'brace');
  assert.equal(director.victimReaction(g,at.hit+600,3000).pose,'recoil');}
});

test('the victim shot runs on into the blow: the attacker enters it and drives the victim back (arcade 89.10-91.13 s)',()=>{
 const e={...base,film:true,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'G',damage:30};
 const t=director.duration(e,3000),A=t.actionLead,c=A+t.contact;
 assert.equal(t.comboAt-c,director.SOLO_MS.pressure,'0.43 s of raking before the knock-up');
 // one camera key from the victim alone through the knock-up: no cut
 const shots=new Set();for(let ms=A+t.pauseAt+5;ms<t.comboAt+700;ms+=10)shots.add(director.camera(e,ms,3000).shot);
 assert.deepEqual([...shots],['victim']);
 // the attacker comes into the shot over its last SOLO_MS.enter ms
 assert.equal(director.soloView(e,c-director.SOLO_MS.enter-20,3000).showAttacker,false);
 const v=director.soloView(e,c-40,3000);assert.equal(v.showAttacker,true);assert.ok(v.enter>.6&&v.enter<1);
 // pushed back steadily, not snapped
 const p=ms=>director.soloView(e,ms,3000).push;
 assert.ok(p(c+20)<.1&&p(c+200)>.3&&p(t.comboAt-10)>.95);
 // the lens tilts up after the thrown victim
 const up=director.COMBO_KINDS.launcher[0].hit;
 assert.ok(director.camera(e,t.comboAt+690,3000).targetY>director.camera(e,t.comboAt+up-10,3000).targetY+.5);
 // no white flash on the first touch (measured: no white frame in that shot)
 assert.ok(director.soloView(e,c+12,3000).flash<.05);
});

test('the victim shot never jumps as the attacker enters and the blow lands (one continuous camera)',()=>{
 for(const [a,d,m] of [['bear','moose','G'],['moose','bear','G'],['bear','moose','T']]){
  const e={...base,film:true,attacker:0,defender:1,attackerId:a,defenderId:d,move:m,damage:30};
  const t=director.duration(e,3000);let prev=null;
  for(let ms=t.actionLead+t.pauseAt+20;ms<t.comboAt+200;ms+=10){
   const c=director.camera(e,ms,3000);
   if(prev)assert.ok(Math.hypot(c.x-prev.x,c.y-prev.y,c.z-prev.z)<.06,`${a} ${m}: camera jumped at ${ms-t.actionLead-t.contact} ms from contact`);
   prev=c;}
 }
});

test('the heaviest combo blows bury the victim in a dust explosion (arcade 335.27-335.73 s)',()=>{
 const e={...base,film:true,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'S',damage:30};
 const t=director.duration(e,3000);let a=t.comboAt,final=null;
 for(const b of t.comboBeats){if(b.name==='final')final=a+b.hit;a+=b.ms;}
 assert.equal(director.soloView(e,final-20,3000).engulf,null);
 assert.equal(director.soloView(e,final+100,3000).engulf,100);
 assert.equal(director.soloView(e,final+director.ENGULF_MS+10,3000).engulf??null,null);
});

test('the number clash, as measured: calm wide, the meet, the loser shies, the attacker alone, the title',()=>{
 const e={...base,film:true,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'P',damage:30};
 const C=director.CLASH_MS,t=director.duration(e,3000);
 assert.equal(t.titleIn,C.hit);
 assert.equal(director.shot(e,C.slam,3000).shot,'clash');
 assert.equal(director.shot(e,C.hit-C.intro+10,3000).shot,'clashIntro');
 assert.equal(director.soloView(e,C.hit-C.intro+10,3000).showDefender,false,'the attacker alone');
 assert.equal(director.soloView(e,C.slam-50,3000).showDefender,true);
 assert.equal(director.victimReaction(e,C.slam+400,3000).pose,'brace','the loser shies');
 assert.equal(director.victimReaction(e,C.slam-100,3000).pose,null);
 assert.ok(director.soloView(e,C.slam+700,3000).roar>.5,'the winner growls');
 assert.equal(director.soloView(e,C.slam-100,3000).roar,0);
});

test('Lv.3 attack grammar: showcase hold, the victim POV before the blow, the distant explosion (2026-12-18 reference pass)',()=>{
 const mk=(id,move,extra={})=>({...base,film:true,attacker:0,defender:1,attackerId:id,defenderId:id==='bear'?'moose':'bear',move,damage:30,...extra});
 // SHOWCASE: the still coil becomes a 2 s held shot for the Bear/Moose P and S
 for(const [id,m] of [['bear','P'],['bear','S'],['moose','P'],['moose','S']]){
  const e=mk(id,m),t=director.duration(e,3000),off=director.duration(mk(id,m,{showcase:false}),3000);
  assert.equal(t.showcase,2000,id+m);assert.equal(t.actionLead-t.titleEnd,2000);
  assert.equal(t.actionLead-off.actionLead,2000-director.SOLO_MS.coil);
  assert.equal(director.shot(e,t.titleEnd+100,3000).shot,'showcase');
  assert.equal(director.shot(e,t.actionLead+5,3000).shot,'soloRise');
  const c0=director.camera(e,t.titleEnd+50,3000),c1=director.camera(e,t.actionLead-20,3000);
  assert.ok(Math.hypot(c1.x-c1.targetX,c1.z)<Math.hypot(c0.x-c0.targetX,c0.z),'a slow push-in');
  assert.equal(director.soloView(e,t.titleEnd+500,3000).showDefender,false,'the attacker alone');
 }
 assert.equal(director.duration(mk('bear','G'),3000).showcase,0,'Lv.1 moves keep the coil');
 // POV: a single fire strike holds its clip while the lens looks down on the victim
 const p=mk('bear','P'),tp=director.duration(p,3000),A=tp.actionLead;
 assert.equal(tp.pov,director.POV_MS);assert.equal(tp.victim,0);assert.equal(tp.pauseAt,null);
 assert.ok(tp.povAt>=tp.lungeAt);
 assert.equal(director.shot(p,A+tp.povAt-5,3000).shot,'lunge');
 assert.equal(director.shot(p,A+tp.povAt+300,3000).shot,'pov');
 assert.equal(director.shot(p,A+tp.contact+5,3000).shot,'contact');
 const pv=director.soloView(p,A+tp.povAt+300,3000);
 assert.equal(pv.showAttacker,false);assert.equal(pv.showDefender,true);assert.equal(pv.pov,1);assert.equal(pv.fire,0);
 assert.equal(director.victimReaction(p,A+tp.povAt+300,3000).pose,'braceUp','cowering, face turned up at the lens');
 const pc=director.camera(p,A+tp.povAt+300,3000);
 assert.ok(pc.y>4.5&&pc.y-pc.targetY>Math.abs(pc.x-pc.targetX)*1.1,'high above, looking down (~50°)');
 assert.ok(pc.x<pc.targetX,'from the attacker\'s side, so the victim looks up into the lens');
 assert.ok(director.soloView(p,A+tp.contact+10,3000).flash>.9,'the blow still flashes');
 assert.deepEqual(director.povWindow(tp),[A+tp.povAt,A+tp.contact]);
 // the signature rush gets a POV beat before its final blow; Lv.1 rushes do not
 const s=director.duration(mk('bear','S'),3000),names=s.comboBeats.map(b=>b.name);
 assert.equal(names[names.indexOf('final')-1],'pov');
 assert.ok(!director.duration(mk('moose','T'),3000).comboBeats.some(b=>b.name==='pov'));
 const w=director.povWindow(s);assert.equal(w[1]-w[0],director.POV_MS);
 assert.equal(director.shot(mk('bear','S'),w[0]+100,3000).shot,'comboPov');
 assert.equal(director.soloView(mk('bear','S'),w[0]+200,3000).pov,1);
 assert.equal(director.victimReaction(mk('bear','S'),w[0]+200,3000).pose,'braceUp');
 // (the passes' dive is its POV)
 const ms=director.duration(mk('moose','S'),3000),dw=director.povWindow(ms);
 assert.equal(director.victimReaction(mk('moose','S'),dw[0]+200,3000).pose,'braceUp','face up at the diving attacker');
 assert.equal(director.shot(mk('moose','S'),dw[0]+100,3000).shot,'comboDive');
 assert.equal(director.soloView(mk('moose','S'),dw[0]+200,3000).pov,1);
 // BOOM: thrown, then far off it comes down into a fireball that holds in a
 // wide shot, then the attacker stands before the smoke
 for(const [id,m] of [['bear','P'],['moose','P'],['moose','S']]){
  const e=mk(id,m),t=director.duration(e,3000),B=director.BOOM_MS;
  assert.equal(t.crashKind,'boom');assert.equal(t.ending,null);
  assert.equal(t.landAt-t.crashAt,B.fly);assert.equal(t.watchAt-t.landAt,B.boom);assert.equal(t.returnAt-t.watchAt,B.stand);
  const shots=[];for(let x=t.launchAt;x<t.returnAt;x+=10){const n=director.shot(e,x,3000).shot;if(shots.at(-1)!==n)shots.push(n);}
  assert.deepEqual(shots,['launch','boom','stand'],id+m);
  const v=director.soloView(e,t.landAt+1500,3000);
  assert.equal(v.crash.rocks,false);assert.equal(v.crash.hold,B.boom);assert.ok(v.crash.big>1);
  assert.equal(v.showDefender,false,'gone into the fireball');assert.equal(v.showAttacker,false);
  const st=director.soloView(e,t.watchAt+600,3000);
  assert.equal(st.showAttacker,true);assert.ok(st.crash.turn>1,'turned toward the lens');assert.ok(st.roar>.3);
  // the smoke stands behind the attacker: the explosion is deep in the scene
  const sc=director.camera(e,t.watchAt+600,3000);assert.ok(sc.z>4&&sc.targetZ<0);
  assert.ok(director.camera(e,t.landAt+300,3000).z-v.crash.side>20,'the boom is seen wide, from far off');
  assert.ok(director.soloView(e,t.landAt+10,3000).flash>.5);
 }
 // the Shark's Power keeps its barrage; the blast throws it through the red sky (no far rocks)
 assert.ok(director.duration(mk('shark','P'),3000).barrage>0);
 assert.equal(director.duration(mk('shark','P'),3000).crashKind,null);
 // a knockout goes from the stand shot to the win
 const k=director.duration(mk('bear','P',{knockout:true,finished:true}),3000);
 assert.equal(k.victoryStart,k.returnAt-300);
});

test('POV beats: the victim turns its face UP at the lens (BraceUp), every POV window, held to the blow',()=>{
 const mk=(id,move,extra={})=>({...base,film:true,attacker:0,defender:1,attackerId:id,defenderId:id==='bear'?'moose':'bear',move,damage:30,...extra});
 for(const [id,mv] of [['bear','P'],['bear','S'],['moose','P'],['moose','S'],['shark','P'],['shark','S']]){
  const e=mk(id,mv),t=director.duration(e,3000),w=director.povWindow(t);
  assert.ok(w,id+mv+' has a POV window');
  for(const ms of [w[0]+5,(w[0]+w[1])/2,w[1]-5])assert.equal(director.victimReaction(e,ms,3000).pose,'braceUp',id+mv+' @'+ms);
  assert.notEqual(director.victimReaction(e,w[0]-60,3000).pose,'braceUp',id+mv+' not before the POV');
 }
 // a single strike's POV ends at the blow: thrown, never still looking up
 const p=mk('bear','P'),tp=director.duration(p,3000);
 assert.equal(director.victimReaction(p,tp.actionLead+tp.contact+5,3000).pose==='braceUp',false);
 // POV off: the plain cower
 const n=mk('bear','P',{pov:false}),tn=director.duration(n,3000);
 assert.equal(tn.pov,0);
 for(let ms=0;ms<tn.total;ms+=20)assert.notEqual(director.victimReaction(n,ms,3000).pose,'braceUp');
 // the clip is an OPTIONAL key on both rigs and a held pose (no flinch / look-at layers on it)
 for(const id of ['bear','moose'])assert.equal(arena.OPTIONAL[id].braceUp,'BraceUp.FBX');
 const src=readFileSync(new URL('../src/arena3d-runtime.js',import.meta.url),'utf8');
 assert.match(src,/const HELD_POSES=\[[^\]]*'braceUp'/);
 assert.match(src,/pose==='braceUp'&&\(defender\.asset\?\.clips\?\.braceUp\|\|defender\.asset\?\.clips\?\.brace\)/,'falls back to the Brace');
});
