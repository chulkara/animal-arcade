/* Noah's Arkade private-asset 3D arena manifest and deterministic event selection.
 * Pure utilities: no source FBX or textures, networking, or filesystem access. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NoahsArena3DCore=api;
})(typeof window!=='undefined'?window:null,function(){
  'use strict';
  const MAX_FILE=85*1024*1024,MAX_TOTAL=310*1024*1024;
  const REQUIRED=Object.freeze({
    bear:Object.freeze({
      base:'Bear Animated.fbx',
      motions:Object.freeze({
        idle:'Stand_Idle_01.FBX',run:'Loco_Run.FBX',
        G:'Attack_Run_01_AttackF.FBX',T:'Attack_StandAngry_01_Low.FBX',
        P:'Attack_StandAngry_01_High.FBX',S:'Attack_StandAngry_02_High.FBX',
        hit:'Hit_Stand_F01.FBX',knockout:'Death_Stand_R01.FBX',
        victory:'StandHind_Idle_01.FBX'
      }),
      textures:Object.freeze({body:'Bear Body 2.png',head:'Bear Head 2.png',teeth:'Bear Teef.png'})
    }),
    moose:Object.freeze({
      base:'Moose Animated.fbx',
      motions:Object.freeze({
        idle:'Stand_Idle_01.FBX',breathing:'Stand_Breathing_01.FBX',
        run:'Loco_Run.FBX',jump:'JumpStand.FBX',
        hit:'Hit_Stand_L01.FBX',knockout:'Death_Stand_R01.FBX',
        victory:'Stand_Idle_02.FBX'
      }),
      textures:Object.freeze({body:'Moose Body.png',head:'Moose Head.png',antlers:'Moose Horn.png'})
    })
  });
  // Extra local clips enhance staging when the complete private pack is
  // selected. They are NOT required for existing users or public builds.
  // Strikes keyed in Blender on the pack rig (tools/blender/bear_moves.py).
  // The pack's three stand attacks all rear and slam; these replace two of
  // them: T a four-paw claw swipe, S an upright twin maul (left hook, then the
  // right hook as the hit), G a charge on all fours into a jaws-open pounce.
  // The contact is still measured from the clip.
  const AUTHORED_MOVES=Object.freeze({
    bear:Object.freeze({G:'Bull_Rush.FBX',T:'Claw_Swipe.FBX',S:'Twin_Maul.FBX'})
  });
  const OPTIONAL=Object.freeze({
    bear:Object.freeze({
      rear:'Trans_Stand_to_StandHind.FBX',
      lower:'Trans_StandHind_to_Stand.FBX',
      walk:'Loco_Walk.FBX',
      angry:'StandAngry_Breathing_01.FBX',
      // A native roar is optional. Local motion packs have different file
      // names, so we also discover compatible roar/growl/howl FBXs below.
      // our own four-paw roar, keyed in Blender on this rig (2026-12-11)
      roar:'Roar_Quad.FBX',
      // the pack's own reactions (2026-12-05 audit of all 90 clips): a tucked
      // tumble for the launch, a flinch on the ground, a real get-up
      tumble:'CanonBall.FBX',groundHit:'Hit_Lying_R01.FBX',getup:'Trans_Lying_to_Stand.FBX',
      // our own contact recoil (tools/blender/recoil.py): head snapped back
      // and away, chest up, forelegs off the ground, hind hooves braced
      recoil:'Recoil.FBX',
      // the victim's reactions (tools/blender/reactions.py, from the arcade's
      // victims): braced before the blow, staggering back, splayed in the air
      brace:'Brace.FBX',stagger:'Stagger.FBX',splay:'Splay.FBX',down:'Down.FBX',rise:'Rise.FBX',
      // the Brace's cower with the face turned UP at what is coming (the POV shot looks down on it)
      braceUp:'BraceUp.FBX'
    }),
    // The Moose walks at the lens when it wins, like the Bear.
    moose:Object.freeze({walk:'Loco_Walk.FBX',
      // our own Guts strike, keyed in Blender on this rig (2026-12-11): the
      // pack's gallop with the head down, antlers levelled, a hook at contact
      charge:'Charge_Antler.FBX',
      // T / P / S keyed the same way (tools/blender/moose_moves.py): a low
      // cross-antler sweep, a rear-up two-hoof slam, the pack's JumpStand
      // leap retimed in place with the antlers driven down at contact
      sweep:'Antler_Sweep.FBX',stomp:'Rear_Stomp.FBX',leap:'Leap_Drive.FBX',
      // ── moose rebuild ── the replicated films' own clips (tools/blender/moose_films.py): the lifter, the ram's gallop
      lift:'Antler_Lift.FBX',ram:'Ram_Run.FBX',
      recoil:'Recoil.FBX',brace:'Brace.FBX',braceUp:'BraceUp.FBX',stagger:'Stagger.FBX',splay:'Splay.FBX',down:'Down.FBX',rise:'Rise.FBX',
      tumble:'CanonBall.FBX',groundHit:'Hit_Lying_L01.FBX',getup:'Trans_Lying_to_Stand.FBX'})
  });
  // Bear and Moose ship with the game (the creator allows redistribution,
  // user 2026-11-23): the same FBX files the 3D setup takes, fetched from the
  // site so the arena loads by itself. Embedded preview PNGs in the base FBX
  // are blanked (same byte length); the game binds its own textures by name.
  const PACKED=Object.freeze({
    bear:Object.freeze({dir:'./assets/models/bear/'}),
    moose:Object.freeze({dir:'./assets/models/moose/'})
  });
  // The PAID Bear (WildMesh 3D, Standard License: no redistribution, and the
  // repo is public): its files live only in the git-ignored private-assets
  // folder on the owner's machine (tools/blender/premium_bear.py builds them).
  // When its manifest is there the packed Bear uses that base + textures and
  // gains the extra clips below; Pages/CI never have it and keep the free one.
  const PREMIUM=Object.freeze({bear:Object.freeze({dir:'./private-assets/wildmesh/bear/',manifest:'manifest.json'})});
  // extra clip keys the premium pack can add (game key -> pack take)
  const PREMIUM_CLIPS=Object.freeze({bear:Object.freeze({
    roarQuad:'Performance_Roar',roarStand:'Performance_RoarStandupELITE',swingClaws:'Performance_SwingClaws',
    knockDown:'Attack_KnockDownELITE',knockDownBite:'Attack_KnockDownBiteELITE',melee4:'Attack_Melee4ComboELITE',
    meleeLeft:'Attack_MeleeLeftELITE',swingForward:'Attack_SwingForwardELITE',biteForward:'Attack_BiteForwardELITE',
    jumpDown:'Attack_JumpDownELITE',getupR02:'Getup_Stand_R02',hitSitting:'Hit_Sitting_F01',
    jumpStart:'Jump_start',jumpLoop:'Jump_loop',jumpEnd:'Jump_end',retreat:'Retreat'})});
  const safePath=p=>typeof p==='string'&&p.length<160&&/^[\w][\w .\-\/]*$/.test(p)&&!/(^|\/)\.\.(\/|$)/.test(p);
  // A premium manifest -> a validated plan, or null (then the free files load).
  // Premium clips may only ADD keys: they never replace a move or reaction.
  function premiumPlan(id,manifest){
    const p=PREMIUM[id];
    if(!p||!manifest||typeof manifest!=='object'||manifest.id!==id)return null;
    if(!safePath(manifest.base)||!/\.fbx$/i.test(manifest.base))return null;
    const textures={};
    for(const [role,file] of Object.entries(manifest.textures||{})){
      if(!/^\w+$/.test(role)||!safePath(file)||!/\.(png|jpe?g|webp)$/i.test(file))return null;
      textures[role]=file;
    }
    if(!Object.keys(textures).length)return null;
    const taken=new Set([...Object.keys(REQUIRED[id]?.motions||{}),...Object.keys(OPTIONAL[id]||{}),...Object.keys(AUTHORED_MOVES[id]||{})]);
    const clips={};
    for(const [key,file] of Object.entries(manifest.clips||{})){
      if(!Object.hasOwn(PREMIUM_CLIPS[id]||{},key)||taken.has(key)||!safePath(file)||!/\.fbx$/i.test(file))continue;
      clips[key]=file;
    }
    const materials={};
    for(const [name,spec] of Object.entries(manifest.materials||{}))
      if(spec&&typeof spec==='object'&&textures[spec.map])materials[name]=Object.freeze({...spec});
    return Object.freeze({id,dir:p.dir,base:manifest.base,textures:Object.freeze(textures),
      materials:Object.freeze(materials),clips:Object.freeze(clips),
      mouth:manifest.mouth==='native'?'native':null});
  }
  function packedFiles(id,premium=null){
    const p=PACKED[id],c=REQUIRED[id];if(!p||!c)return [];
    const clips=new Set([...Object.values(c.motions),...Object.values(OPTIONAL[id]||{}),...Object.values(AUTHORED_MOVES[id]||{})]);
    const free=[...clips].map(n=>p.dir+'clips/'+n);
    if(premium&&premium.id===id)return [premium.dir+premium.base,...Object.values(premium.textures).map(n=>premium.dir+n),
      ...free,...Object.values(premium.clips).map(n=>premium.dir+n)];
    return [p.dir+c.base,...Object.values(c.textures).map(n=>p.dir+n),...free];
  }
  // Animals whose model ships with the game (loaded automatically, not from a
  // private pack). The shark: CC-BY 4.0, Mateus Schwaab (THIRD_PARTY_ASSETS.md).
  const BUNDLED=Object.freeze({
    shark:Object.freeze({
      url:'./assets/models/shark/great_white_shark.glb',
      // game key -> the model's own clip name
      clips:Object.freeze({idle:'rig|Swim',run:'rig|SwimFast',swimFast:'rig|SwimFast',
        bite1:'rig|Bite1',bite2:'rig|Bite2',hit:'rig|Hit',hit2:'rig|Hit01'})
    })
  });
  const known=id=>Object.hasOwn(REQUIRED,id)||Object.hasOwn(BUNDLED,id);
  // contact frames / lengths of the keyframed (procedural) attacks
  const AUTHORED=Object.freeze({
    moose:Object.freeze({contact:Object.freeze({G:830,T:680,P:1220,S:1330}),length:Object.freeze({G:1450,T:1300,P:1840,S:2280})}),
    shark:Object.freeze({contact:Object.freeze({G:840,T:1300,P:1250,S:1400}),length:Object.freeze({G:1450,T:2200,P:1850,S:2300})})
  });
  function basename(path){
    return String(path||'').replace(/\\/g,'/').split('/').pop().trim().toLowerCase();
  }
  function planFiles(id,input,premium=null){
    const config=premium&&premium.id===id?{...REQUIRED[id],base:premium.base,textures:premium.textures}:REQUIRED[id];
    if(!config)throw new RangeError('Unknown private animal');
    const files=Array.from(input||[]);
    const total=files.reduce((sum,f)=>sum+(Number(f?.size)||0),0);
    if(total>MAX_TOTAL)throw new RangeError('Selected folder exceeds the 310 MB limit');
    const byName=new Map();
    for(const file of files){
      if(!file||!Number.isFinite(file.size)||file.size<0||file.size>MAX_FILE)
        throw new RangeError('Invalid or oversized local asset');
      const name=basename(file.name);
      if(!/\.(fbx|png|jpe?g|webp)$/.test(name))continue;
      if(byName.has(name)){
        // A nested source folder can contain duplicates. Avoid silently
        // choosing the wrong native animation or material variation.
        throw new Error('Duplicate asset name: '+file.name+'; select one extracted model folder');
      }
      byName.set(name,file);
    }
    const model=byName.get(basename(config.base))||null;
    const clips=Object.fromEntries(Object.entries(config.motions).map(
      ([key,name])=>[key,byName.get(basename(name))||null]));
    for(const [key,name] of Object.entries(OPTIONAL[id]||{})){
      const file=byName.get(basename(name));
      if(file)clips[key]=file;
    }
    // our own keyed strikes take a move's place when they are there
    for(const [key,name] of Object.entries(AUTHORED_MOVES[id]||{})){
      const file=byName.get(basename(name));
      if(file)clips[key]=file;
    }
    // the premium pack's extra clips (optional: absent files are skipped)
    if(premium&&premium.id===id)for(const [key,name] of Object.entries(premium.clips)){
      const file=byName.get(basename(name));
      if(file)clips[key]=file;
    }
    if(id==='bear'&&!clips.lower){
      const lowerNames=files.filter(file=>/\.fbx$/i.test(file.name)&&
        /(?:standhind|hindstand|rear|upright).*(?:to|2|down).*(?:stand|idle|four)|(?:stand|idle).*(?:from|down).*(?:hind|upright|rear)/i.test(
          basename(file.name)));
      lowerNames.sort((a,b)=>basename(a.name).localeCompare(basename(b.name)));
      if(lowerNames.length)clips.lower=lowerNames[0];
    }
    if(id==='bear'&&!clips.walk){
      const walkNames=files.filter(file=>/\.fbx$/i.test(file.name)&&
        /(?:loco|motion|cycle|quad|four).*(?:walk|amble)|^(?:walk|amble)/i.test(
          basename(file.name)));
      walkNames.sort((a,b)=>basename(a.name).localeCompare(basename(b.name)));
      if(walkNames.length)clips.walk=walkNames[0];
    }
    if(id==='bear'&&!clips.roar){
      // Prefer upright roaring clips if a complete private Motion Lab pack
      // has one. Never infer that an idle attack is a mouth animation.
      const candidates=files.filter(file=>/\.fbx$/i.test(file.name)&&
        /(?:roar|growl|howl|bellow|vocal)/i.test(basename(file.name)));
      const priority=file=>/(?:standhind|hind|rear|upright)/i.test(file.name)?0:1;
      candidates.sort((a,b)=>priority(a)-priority(b)||
        basename(a.name).localeCompare(basename(b.name)));
      if(candidates.length)clips.roar=candidates[0];
    }
    const textures=Object.fromEntries(Object.entries(config.textures).map(
      ([key,name])=>[key,byName.get(basename(name))||null]));
    const missing=[];
    if(!model)missing.push(config.base);
    for(const [key,file] of Object.entries(clips))if(!file)missing.push(config.motions[key]);
    for(const [key,file] of Object.entries(textures))if(!file)missing.push(config.textures[key]);
    return Object.freeze({id,model,clips,textures,missing,ready:missing.length===0,
      size:total,count:files.length});
  }
  // The film's move: S (the signature) for a ✦ Gold Change, a Miracle (its
  // phenomenon film plays over it) or the special skill's ULTIMATE.
  function motionKey(id,technique,special=false){
    if(!known(id))throw new RangeError('Unknown animal');
    if(!['G','T','P','M'].includes(technique))throw new RangeError('Invalid technique');
    return special||technique==='M'?'S':technique;
  }
  function battleEvent(s){
    if(!s||!['RESULT','FINISHED'].includes(s.phase)||s.lastEvent?.kind!=='HIT')
      return null;
    const hit=s.lastEvent;
    if(!Number.isInteger(hit.attacker)||![0,1].includes(hit.attacker)||
       !Number.isInteger(hit.defender)||hit.defender===hit.attacker ||
       !['G','T','P','M'].includes(hit.technique))return null;
    const ids=s.animals?.map(a=>a.id);
    if(!ids||ids.length!==2||ids.some(id=>!known(id)))return null;
    return Object.freeze({
      key:[s.session?.bout??1,s.round,hit.attacker,hit.defender,hit.damage,
        hit.technique,hit.special?1:0,hit.remainingHp].join(':'),
      attacker:hit.attacker,defender:hit.defender,
      attackerId:ids[hit.attacker],defenderId:ids[hit.defender],
      move:motionKey(ids[hit.attacker],hit.technique,Boolean(hit.special||hit.ultimate)),
      technique:hit.technique,special:Boolean(hit.special),
      // the Miracle face won / the special skill's Ultimate (Animal + Strong)
      miracle:Boolean(hit.miracle),ultimate:Boolean(hit.ultimate),ultimateName:hit.ultimateName||null,
      match:Boolean(hit.match),
      knockout:s.animals[hit.defender].hp===0,
      finished:s.phase==='FINISHED',
      miracleName:hit.miracle||hit.miracleBonus>0?hit.miracleName:null,
      miracleBonus:hit.miracleBonus||0,damage:hit.damage||0,
      remainingHp:hit.remainingHp,mode:s.mode||null,
      // comeback layers + how the damage is shown (see combat-engine.js)
      hits:Object.freeze(Array.isArray(hit.hits)&&hit.hits.length?[...hit.hits]:[hit.damage||0]),
      focusGuard:Boolean(hit.focusGuard),guarded:hit.guarded||0,resurrected:Boolean(hit.resurrected),
      goldChange:Boolean(hit.goldChange),superMiracle:Boolean(hit.superMiracle),miracleFresh:hit.miracleFresh!==false,
      // slot modifiers + passive (film call-outs, see combat-cinematics.js)
      level:Number.isInteger(hit.level)?hit.level:null,
      passive:hit.passive||null,mult:hit.mult?Object.freeze({...hit.mult}):null,
      // card effects that fired (film call-outs)
      tieBreak:hit.tieBreak||null,pierced:hit.pierced||null,reviveCard:hit.reviveCard||null,
      cardGuard:hit.cardGuard?Object.freeze({...hit.cardGuard}):null,
      zeroReversal:Number.isInteger(hit.zeroReversal)?hit.zeroReversal:null,
      doubled:Array.isArray(hit.doubled)?Object.freeze([...hit.doubled]):null,
      jam:hit.jam?Object.freeze({...hit.jam}):null,surge:hit.surge?Object.freeze({...hit.surge}):null,
      perfect:s.animals[hit.attacker].hp>=(s.animals[hit.attacker].maxHp||Infinity)
    });
  }
  function contactMs(id,move,durationMs){
    if(!known(id))throw new RangeError('Unknown animal');
    if(!['G','T','P','S'].includes(move))throw new RangeError('Invalid move');
    if(AUTHORED[id])return AUTHORED[id].contact[move];
    const duration=Number.isFinite(durationMs)&&durationMs>0?durationMs:1050;
    // Reviewed Bear V2 clips have a visible commitment before the paw or
    // muzzle makes contact. The old fixed 47% trigger made the victim fall
    // before the native Bear actually delivered the strike.
    const ratios={G:.58,T:.68,P:.74,S:.69};
    return Math.max(180,Math.min(duration+180,2400,
      Math.round(duration*ratios[move])));
  }
  function actionDuration(id,move,nativeMs){
    if(!known(id)||!['G','T','P','S'].includes(move))
      throw new RangeError('Unknown action duration');
    // Exact lengths of our Moose V2 action-score keyframes. Native Bear
    // source durations are read at runtime from the actual imported clip.
    if(AUTHORED[id])return AUTHORED[id].length[move];
    return Number.isFinite(nativeMs)&&nativeMs>0?nativeMs:1450;
  }
  function settleMs(id,move,nativeMs){
    return Math.max(contactMs(id,move,nativeMs)+400,actionDuration(id,move,nativeMs)+280);
  }
  return Object.freeze({REQUIRED,OPTIONAL,AUTHORED_MOVES,BUNDLED,PACKED,PREMIUM,PREMIUM_CLIPS,premiumPlan,packedFiles,AUTHORED,known,MAX_FILE,MAX_TOTAL,basename,planFiles,motionKey,
    battleEvent,contactMs,actionDuration,settleMs});
});
