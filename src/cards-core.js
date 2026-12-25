/* Phase 4 local-first card catalog and inventory: original Noah's Arkade cards.
 * No accounts, purchases, payment, cloud saves, or copyrighted card scans.
 * Strong/Miracle numeric effects are OUR provisional balance, not arcade values. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.ArkadeCardsCore=api;
})(typeof window!=='undefined'?window:null,function(){
  'use strict';
  const KEY='noahs-arkade.cards.v1';
  const TYPES=['animal','strong','miracle'];
  // effects: hooks the combat engine understands (combat-engine.js,
  // cleanEffects). rules: the card's own words for the binder.
  // Animal cards (2026-12-15, from the official Recommended Decks page): a
  // TYPE (HEAVY / MULTI / SPEED), a SPECIAL skill - one technique in a yellow
  // frame - and the ULTIMATE it becomes with a Strong card made for it.
  // Miracle cards have a type too: on an animal of that type the card shows
  // MATCH, hits x1.3 and its special effect works; otherwise it still puts
  // its MIRACLE face on the attack reel, but the effect sleeps.
  const CARDS=Object.freeze([
    {id:'animal:bear',type:'animal',name:'BROWN BEAR',tag:'FOREST GUARDIAN',symbol:'熊',
      animalId:'bear',affinity:'forest',art:'./assets/bear-placeholder.svg',portrait:'./assets/portraits/bear.webp',stats:{G:4,T:3,P:5},
      animalType:'HEAVY',special:'P',ultimate:'BOULDER CRASH',
      description:'A mighty guardian of the old forest.'},
    {id:'animal:moose',type:'animal',name:'MOUNTAIN MOOSE',tag:'HIGHLAND TITAN',symbol:'鹿',
      animalId:'moose',affinity:'highland',art:'./assets/moose-placeholder.svg',portrait:'./assets/portraits/moose.webp',stats:{G:5,T:3,P:4},
      animalType:'MULTI',special:'G',ultimate:'LEAPING ANTLER DRIVE',
      description:'The thunder of hooves across the highland.'},
    {id:'animal:shark',type:'animal',name:'GREAT WHITE SHARK',tag:'ABYSSAL HUNTER',symbol:'鮫',
      animalId:'shark',affinity:'ocean',art:'./assets/shark-placeholder.svg',portrait:'./assets/portraits/shark.webp',stats:{G:3,T:5,P:4},
      animalType:'SPEED',special:'T',ultimate:'DEEP-SEA FRENZY',
      description:'It swims through the air as if the forest were the sea.'},
    {id:'strong:fang',type:'strong',name:'FANG STANDARD',tag:'POWER · +8',symbol:'⚔',
      technique:'P',bonusDamage:8,effects:[],
      rules:['POWER hits +8.'],
      description:'A sharpened strike for the relentless hunter.'},
    {id:'strong:guard',type:'strong',name:'OAKEN GUARD',tag:'GUTS · +7 · GUARD',symbol:'◆',
      technique:'G',bonusDamage:7,effects:[{kind:'guard',against:'G',flat:8}],
      rules:['GUTS hits +7.','Guts hits you take -8.'],
      description:'Courage grows with every step into the wild.'},
    {id:'strong:wind',type:'strong',name:'WIND DANCER',tag:'TECHNIQUE · +9 · TIE',symbol:'〰',
      technique:'T',bonusDamage:9,effects:[{kind:'tieWin',technique:'T'}],
      rules:['TECHNIQUE hits +9.','Win any power tie when you chose Technique.'],
      description:'Move like rain between the branches.'},
    {id:'strong:ember',type:'strong',name:'EMBER CLAW',tag:'POWER · +11 · REEL',symbol:'✶',
      technique:'P',bonusDamage:11,effects:[{kind:'reel',phase:'ATTACK',add:['P']}],
      rules:['POWER hits +11.','An extra P on your attack reel.'],
      description:'The final spark before the leap.'},
    {id:'strong:iron',type:'strong',name:'IRON HEART',tag:'GUTS · +10 · SURVIVOR',symbol:'✦',
      technique:'G',bonusDamage:10,effects:[{kind:'revive',share:.4}],
      rules:['GUTS hits +10.','Resurrection brings you back on 40% instead of 25%.'],
      description:'A spirit that refuses to bend.'},
    // official Strong kinds (2026-12-15): G/T/P evenly, and a Miracle Aura
    {id:'strong:balance',type:'strong',name:'EVEN KEEL',tag:'G · T · P +4',symbol:'≡',
      technique:'ALL',bonusDamage:4,effects:[],
      rules:['GUTS, TECHNIQUE and POWER hits all +4.','Fits no special skill: no Ultimate.'],
      description:'Strength spread through every limb.'},
    {id:'strong:aura',type:'strong',name:'STARLIT MANE',tag:'MIRACLE AURA +10',symbol:'✺',
      technique:null,bonusDamage:0,effects:[{kind:'aura',bonus:10}],
      rules:['MIRACLE AURA: your Miracle attacks hit +10.'],
      description:'It shines brightest just before the sky answers.'},
    // Slot modifiers (2026-11-28): cards that change a number reel
    {id:'strong:static',type:'strong',name:'STATIC FIN',tag:'GUTS · +7 · JAMMER',symbol:'≋',
      technique:'G',bonusDamage:7,effects:[{kind:'jam',technique:'G'}],
      rules:['GUTS hits +7.','SLOT JAMMER: land a Guts hit and the opponent\'s next number reel spins faster.'],
      description:'A crackle in the water before the strike.'},
    {id:'strong:twin',type:'strong',name:'TWIN HORN',tag:'POWER · +5 · DOUBLING',symbol:'∥',
      technique:'P',bonusDamage:5,effects:[{kind:'double',technique:'P'}],
      rules:['POWER hits +5.','ALL DOUBLING: once a bout, the first time you attack with Power your number doubles (30 → 60).'],
      description:'Two crowns of bone, one blow.'},
    {id:'strong:still',type:'strong',name:'STILL WATER',tag:'TECHNIQUE · +6 · ZERO',symbol:'○',
      technique:'T',bonusDamage:6,effects:[{kind:'zero'}],
      rules:['TECHNIQUE hits +6.','ZERO REVERSAL: one 10 on your number reel is a 0. Land it to beat any number but ✦ and turn it back on them.'],
      description:'The calmest pool hides the deepest current.'},
    {id:'miracle:summit',type:'miracle',name:'SUMMIT ROAR',tag:'MIRACLE +11 · ALL BIG',symbol:'▲',
      affinity:'highland',matchType:'HEAVY',bonusDamage:11,effects:[{kind:'bigOnTie'}],
      rules:['MIRACLE attack +11 (a MIRACLE face on your attack reel).','ALL BIG: on a tiebreak reroll every 10 / 20 on your number reel becomes 40 / 50.'],
      description:'An echo that comes back louder.'},
    {id:'miracle:meteor',type:'miracle',name:'FALLING STAR',tag:'MIRACLE +10 · DOUBLE STAR',symbol:'✷',
      affinity:'forest',matchType:'HEAVY',bonusDamage:10,effects:[{kind:'reel',phase:'POWER',add:['MARK']}],
      rules:['MIRACLE attack +10 (a MIRACLE face on your attack reel).','On a ✦ CHANCE spin, a second ✦ on your power reel.'],
      description:'A comet passes over the canopy.'},
    {id:'miracle:dawn',type:'miracle',name:'DAWN CHORUS',tag:'MIRACLE +9 · MENDING',symbol:'☼',
      affinity:'highland',matchType:'MULTI',bonusDamage:9,effects:[{kind:'regen',hp:8,below:.5}],
      rules:['MIRACLE attack +9 (a MIRACLE face on your attack reel).','Each new round, heal 8 (400) while at half health or less.'],
      description:'The first golden light finds its voice.'},
    {id:'miracle:storm',type:'miracle',name:'STORM BELL',tag:'MIRACLE +14 · PIERCE',symbol:'ϟ',
      affinity:'all',matchType:'MULTI',bonusDamage:14,effects:[{kind:'pierce'}],
      rules:['MIRACLE attack +14 (a MIRACLE face on your attack reel).','Your ✦ hits break through Focus Guard.'],
      description:'Thunder answers a distant call.'},
    {id:'miracle:tidal',type:'miracle',name:'TIDAL WISH',tag:'MIRACLE +12 · TIDE GUARD',symbol:'◈',
      affinity:'ocean',matchType:'SPEED',bonusDamage:12,effects:[{kind:'guard',against:'T',cut:.4}],
      rules:['MIRACLE attack +12 (a MIRACLE face on your attack reel).','Technique hits you take are cut by 40%.'],
      description:'Even the sea carries a promise.'},
    {id:'miracle:eclipse',type:'miracle',name:'ECLIPSE OATH',tag:'MIRACLE +15 · LAST LIGHT',symbol:'☾',
      affinity:'all',matchType:'SPEED',bonusDamage:15,
      effects:[{kind:'desperate',below:1/3,strip:[40,50,'MARK']}],
      rules:['MIRACLE attack +15 (a MIRACLE face on your attack reel).','At a third of your health or less, your power reel is only 40, 50 and ✦.'],
      description:'A crown of night over the savanna.'}
  ].map(card=>Object.freeze({...card,
    effects:Object.freeze((card.effects||[]).map(e=>Object.freeze({...e,source:card.name}))),
    rules:Object.freeze(card.rules||[]),
    stats:card.stats?Object.freeze(card.stats):undefined})));
  const BY_ID=Object.freeze(Object.fromEntries(CARDS.map(card=>[card.id,card])));
  const STARTER_IDS=Object.freeze(['animal:bear','animal:moose','animal:shark','strong:fang','strong:guard','miracle:meteor','miracle:dawn','miracle:tidal']);
  // Solo CPU fighters carry a fitting deck of their own (cards the player
  // can also earn), so effects cut both ways.
  const CPU_DECKS=Object.freeze({
    bear:Object.freeze({strong:'strong:fang',miracle:'miracle:meteor'}),
    moose:Object.freeze({strong:'strong:guard',miracle:'miracle:dawn'}),
    shark:Object.freeze({strong:'strong:static',miracle:'miracle:tidal'})
  });
  // MATCH: the Miracle card's type is the animal's type
  const animalTypeOf=animalId=>CARDS.find(c=>c.type==='animal'&&c.animalId===animalId)?.animalType||null;
  const fits=(miracle,animalId)=>Boolean(miracle?.matchType)&&miracle.matchType===animalTypeOf(animalId);
  // Card codes and stats for the binder (display only; the rules read the
  // effects above). Codes run per type like a printed set: A01, S01, M01.
  // STRENGTH: an Animal card's G+T+P as a share of the maximum 15 (the HUD's
  // Total Strength), a support card's bonus damage. HEALTH: an Animal card's
  // battle health (every animal fights on BASE_HP 180), a support card's
  // protection in one typical use (guard, mending, a stronger Resurrection).
  // Both shown x50 like the battle numbers. Mirrors combat-engine constants
  // (a test keeps them in step).
  const DISPLAY=50,CARD_HP=180,REVIVE_BASE=.25,ATTACK_BASE=Object.freeze({G:42,T:40,P:44});
  const PREFIX=Object.freeze({animal:'A',strong:'S',miracle:'M'});
  const CODES=Object.freeze(Object.fromEntries(TYPES.flatMap(t=>CARDS.filter(c=>c.type===t)
    .map((c,i)=>[c.id,PREFIX[t]+String(i+1).padStart(2,'0')]))));
  const code=card=>CODES[card?.id]||'';
  function cardStats(card){
    if(!card)return {strength:0,health:0};
    if(card.type==='animal'){
      const sum=(card.stats?.G||0)+(card.stats?.T||0)+(card.stats?.P||0);
      return {strength:Math.round(sum/15*100)*100,health:CARD_HP*DISPLAY};
    }
    let hp=0;
    for(const e of card.effects){
      if(e.kind==='guard')hp+=e.flat?e.flat:Math.round((e.cut||0)*(ATTACK_BASE[e.against]||0));
      else if(e.kind==='regen')hp+=e.hp;
      else if(e.kind==='revive')hp+=Math.round((e.share-REVIVE_BASE)*CARD_HP);
    }
    return {strength:(card.bonusDamage||0)*DISPLAY,health:hp*DISPLAY};
  }
  // binder sort orders; ties fall back to the card code
  const SORTS=Object.freeze([
    Object.freeze({id:'no',label:'CARD NO.'}),Object.freeze({id:'power',label:'POWER'}),
    Object.freeze({id:'health',label:'HEALTH'}),Object.freeze({id:'az',label:'A–Z'})]);
  const ORDER=Object.fromEntries(CARDS.map((c,i)=>[c.id,i]));
  function sortCards(list,by='no'){
    const key={power:c=>-cardStats(c).strength,health:c=>-cardStats(c).health}[by];
    return [...list].sort((a,b)=>{
      if(by==='az'){const n=a.name.localeCompare(b.name);if(n)return n;}
      else if(key){const d=key(a)-key(b);if(d)return d;}
      return ORDER[a.id]-ORDER[b.id];
    });
  }
  // Rare FINISHES for Animal cards: cosmetic only (no rules change). A
  // finish changes the card's look and the animal's coat in the 3D arena.
  // After a won match the animal P1 fought with may earn one: Doodle is
  // rare, Porcelain rarer, Chrome rarest. `odds` are per won match.
  const FINISHES=Object.freeze([
    Object.freeze({id:'standard',name:'STANDARD',odds:0,note:'The animal as it is in the wild.'}),
    Object.freeze({id:'doodle',name:'DOODLE',odds:.16,note:'Drawn in crayon and ink, as if it walked out of a sketchbook.'}),
    Object.freeze({id:'porcelain',name:'PORCELAIN',odds:.07,note:'Fired white and painted in cobalt blue.'}),
    Object.freeze({id:'chrome',name:'CHROME',odds:.025,note:'Polished mirror metal. The rarest finish.'})
  ]);
  const FINISH_IDS=Object.freeze(FINISHES.map(f=>f.id));
  const RARE_FINISHES=Object.freeze(FINISH_IDS.slice(1));
  const ANIMAL_IDS=()=>CARDS.filter(c=>c.type==='animal').map(c=>c.id);
  // one roll in [0,1): rarest first, so Chrome is the narrowest band
  function rollFinish(value){
    let edge=0;
    for(const f of [...FINISHES].reverse()){if(!f.odds)continue;edge+=f.odds;if(value<edge)return f.id;}
    return null;
  }
  const DEFAULT_DECKS=Object.freeze({
    p1:Object.freeze({animal:'animal:bear',strong:'strong:fang',miracle:'miracle:meteor'}),
    p2:Object.freeze({animal:'animal:moose',strong:'strong:guard',miracle:'miracle:dawn'})
  });
  // Backward-compatible local-save upgrade. Older Tiger/Lion Animal cards
  // convert to the active Bear/Moose choices without losing earned cards or wins.
  const LEGACY_IDS=Object.freeze({'animal:bear':'animal:tiger','animal:moose':'animal:lion'});
  const migrateAnimal=id=>id==='animal:tiger'?'animal:bear':
    id==='animal:lion'?'animal:moose':id;
  const safeCount=n=>Number.isSafeInteger(n)&&n>=0&&n<=99?n:0;
  const clone=obj=>JSON.parse(JSON.stringify(obj));
  const init=()=>({schema:1,inventory:Object.fromEntries(CARDS.map(c=>[c.id,STARTER_IDS.includes(c.id)?1:0])),
    decks:clone(DEFAULT_DECKS),wins:0,lastReward:null,
    finishes:Object.fromEntries(ANIMAL_IDS().map(id=>[id,[]])),lastFinish:null});
  function clean(raw){
    const result=init();
    if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.schema!==1)return result;
    for(const card of CARDS){
      const count=safeCount(raw.inventory?.[card.id]??raw.inventory?.[LEGACY_IDS[card.id]]);
      result.inventory[card.id]=STARTER_IDS.includes(card.id)?Math.max(1,count):count;
    }
    for(const side of ['p1','p2']){
      for(const type of TYPES){
        const id=migrateAnimal(raw.decks?.[side]?.[type]);
        if(typeof id==='string'&&BY_ID[id]?.type===type&&result.inventory[id]>0)
          result.decks[side][type]=id;
      }
    }
    result.wins=Number.isSafeInteger(raw.wins)?Math.max(0,Math.min(1000000,raw.wins)):0;
    const reward=migrateAnimal(raw.lastReward);
    if(typeof reward==='string'&&BY_ID[reward])result.lastReward=reward;
    // finishes (added Nov 28; older saves have none): only known rare ids,
    // no repeats, and a deck only wears a finish its animal owns
    for(const id of ANIMAL_IDS()){
      const list=Array.isArray(raw.finishes?.[id])?raw.finishes[id]:[];
      result.finishes[id]=RARE_FINISHES.filter(f=>list.includes(f));
    }
    for(const side of ['p1','p2']){
      const f=raw.decks?.[side]?.finish;
      const animal=result.decks[side].animal;
      if(typeof f==='string'&&result.finishes[animal]?.includes(f))result.decks[side].finish=f;
    }
    const lf=raw.lastFinish;
    if(lf&&typeof lf==='object'&&result.finishes[lf.card]?.includes(lf.finish))
      result.lastFinish={card:lf.card,finish:lf.finish};
    return result;
  }
  // Engine modifiers for one fighter: the Animal card's G/T/P levels, type,
  // special skill and Ultimate; the Strong card's boost + effect; the
  // Miracle's attack damage (x1.3 and its special effect only on a MATCH).
  function modifiersFor(animal,strong,miracle){
    const none={strongTechnique:null,strongBonus:0,miracleBonus:0,strongName:null,miracleName:null,effects:[],fits:null,
      special:null,ultimateName:null,animalType:null,miracleMatch:false};
    if(!animal)return none;
    strong=strong?.type==='strong'?strong:null;miracle=miracle?.type==='miracle'?miracle:null;
    const fit=miracle?fits(miracle,animal.animalId):null;
    const effects=[{kind:'stat',...animal.stats,source:animal.name}];
    if(strong)effects.push(...strong.effects);
    if(miracle&&fit)effects.push(...miracle.effects);
    return {
      strongTechnique:strong?strong.technique:null,strongBonus:strong?strong.bonusDamage:0,
      miracleBonus:miracle?miracle.bonusDamage:0,
      strongName:strong?strong.name:null,miracleName:miracle?miracle.name:null,
      special:animal.special||null,ultimateName:animal.ultimate||null,animalType:animal.animalType||null,
      miracleMatch:Boolean(fit),
      effects:JSON.parse(JSON.stringify(effects)),fits:fit
    };
  }
  function cpuModifiers(animalId){
    const animal=BY_ID['animal:'+animalId],deck=CPU_DECKS[animalId];
    return modifiersFor(animal,deck?BY_ID[deck.strong]:null,deck?BY_ID[deck.miracle]:null);
  }
  function createStore(storage){
    let state=init();
    let persistence='memory';
    try{
      const raw=storage?.getItem(KEY);
      if(raw)state=clean(JSON.parse(raw));
      if(storage){storage.setItem(KEY,JSON.stringify(state));persistence='browser';}
    }catch{persistence='memory';}
    function persist(){
      try{if(storage){storage.setItem(KEY,JSON.stringify(state));persistence='browser';}}catch{persistence='memory';}
      return persistence;
    }
    function getState(){return clone({...state,persistence});}
    function getCard(id){return BY_ID[id]?{...BY_ID[id]}:null;}
    function getDeck(side='p1'){return clone(state.decks[side==='p2'?'p2':'p1']);}
    function equip(side,id){
      if(side!=='p1'&&side!=='p2')return false;
      const card=BY_ID[id];
      if(!card||!state.inventory[id])return false;
      state.decks[side][card.type]=id;
      // a different animal keeps a finish only if that animal owns it too
      if(card.type==='animal'&&!state.finishes[id]?.includes(state.decks[side].finish))delete state.decks[side].finish;
      persist();
      return true;
    }
    // Wear an owned finish on the side's equipped animal ('standard' removes it).
    function setFinish(side,finish){
      if(side!=='p1'&&side!=='p2'||!FINISH_IDS.includes(finish))return false;
      const animal=state.decks[side].animal;
      if(finish==='standard'){delete state.decks[side].finish;persist();return true;}
      if(!state.finishes[animal]?.includes(finish))return false;
      state.decks[side].finish=finish;persist();return true;
    }
    // The finish a fighter wears: only when that side's Animal card is the
    // animal actually fighting.
    function getFinish(side='p1',animalId){
      const deck=state.decks[side==='p2'?'p2':'p1'];
      return deck.animal==='animal:'+animalId&&deck.finish?deck.finish:'standard';
    }
    function unequip(side,type){
      if(!['p1','p2'].includes(side)||!['strong','miracle'].includes(type))return false;
      state.decks[side][type]=null;
      persist();
      return true;
    }
    // After a won match: a chance at a rare finish for the animal P1 fought
    // with. A finish it already owns is no drop. Returns the new finish or null.
    function grantFinish(animalId,rng=Math.random){
      if(typeof rng!=='function')throw new TypeError('Random source must be a function');
      const card='animal:'+animalId;
      if(!state.finishes[card])return null;
      const value=Number(rng());
      const finish=rollFinish(Number.isFinite(value)?Math.max(0,Math.min(.999999,value)):1);
      if(!finish||state.finishes[card].includes(finish))return null;
      state.finishes[card].push(finish);
      state.finishes[card].sort((a,b)=>FINISH_IDS.indexOf(a)-FINISH_IDS.indexOf(b));
      state.lastFinish={card,finish};
      persist();
      return {card,animalId,finish,name:FINISHES.find(f=>f.id===finish).name};
    }
    function grantReward(rng=Math.random){
      if(typeof rng!=='function')throw new TypeError('Random source must be a function');
      const locked=CARDS.filter(c=>state.inventory[c.id]===0);
      const eligible=locked.length?locked:CARDS.filter(c=>state.inventory[c.id]<99);
      if(!eligible.length)return null;
      const value=Number(rng());
      const bounded=Number.isFinite(value)?Math.max(0,Math.min(0.999999,value)):0;
      const card=eligible[Math.floor(bounded*eligible.length)];
      const first=state.inventory[card.id]===0;
      state.inventory[card.id]++;
      state.wins=Math.min(1000000,state.wins+1);
      state.lastReward=card.id;
      persist();
      return {...card,newCard:first,count:state.inventory[card.id]};
    }
    function getModifiers(side='p1',animalId){
      const deck=getDeck(side);
      const actual=BY_ID['animal:'+animalId];
      // The battle animal selected must match the card in this slot;
      // never apply a stored bonus to a different animal by accident.
      if(!actual||deck.animal!==actual.id)return modifiersFor(null,null,null);
      const owned=id=>id&&state.inventory[id]>0?BY_ID[id]:null;
      return modifiersFor(actual,owned(deck.strong),owned(deck.miracle));
    }
    function exportSave(){return JSON.stringify({schema:1,inventory:state.inventory,
      decks:state.decks,wins:state.wins,lastReward:state.lastReward,
      finishes:state.finishes,lastFinish:state.lastFinish},null,2);}
    function importSave(value){
      if(typeof value!=='string'||value.length>32000)return false;
      let raw;
      try{raw=JSON.parse(value);}catch{return false;}
      if(!raw||raw.schema!==1||typeof raw.inventory!=='object'||!raw.inventory||
         Array.isArray(raw.inventory)||typeof raw.decks!=='object'||!raw.decks)return false;
      state=clean(raw);persist();return true;
    }
    return Object.freeze({getState,getCard,getDeck,equip,unequip,grantReward,grantFinish,setFinish,getFinish,
      getModifiers,exportSave,importSave,getPersistence:()=>persistence});
  }
  return Object.freeze({KEY,CARDS,TYPES,STARTER_IDS,CPU_DECKS,BY_ID,FINISHES,FINISH_IDS,rollFinish,
    init,clean,createStore,modifiersFor,cpuModifiers,fits,animalTypeOf,code,cardStats,SORTS,sortCards,
    BALANCE:Object.freeze({DISPLAY,CARD_HP,REVIVE_BASE,ATTACK_BASE})});
});
