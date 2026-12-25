/* Noah's Arkade Phase 3: original, two-reel combat prototype.
 * Inspired by verified arcade interaction (technique -> power -> higher wins).
 * Damage values and creature balancing are ORIGINAL PROTOTYPE VALUES, not
 * claims about Animal Kaiser internals. No proprietary animations/assets. */
(function(root,factory){
  const roster=typeof module==='object'&&module.exports?
    require('./roster-core.js'):root?.NoahsRoster;
  const api=factory(roster);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.ArkadeCombatEngine=api;
})(typeof window!=='undefined'?window:null,function(roster){
  'use strict';
  // Any roster animal may fight (rules are animal-agnostic).
  const ROSTER_IDS=Object.freeze([...(roster?.ids||['bear','moose','shark'])]);
  const TECHNIQUES=Object.freeze(['G','T','P']);
  // The attack reel's MIRACLE face (2026-12-15, from the Animal Kaiser+
  // operation manual 5-2-1: the Miracle card "is registered in 'Super' in the
  // set slot machine"): a fighter with a Miracle card has one M on its attack
  // reel. Land M, then win the power reel, and the Miracle card's own attack
  // plays (our phenomenon film) instead of a G/T/P strike.
  const MIRACLE='M';
  const ATTACK_FACES=Object.freeze([...TECHNIQUES,MIRACLE]);
  const MIRACLE_BASE=44,MATCH_MULT=1.3,ULTIMATE_MULT=1.2;
  // Animal types (official: each animal has one, e.g. "multi"; a Miracle card
  // whose type matches the animal's shows "Match" and hits harder)
  const ANIMAL_TYPES=Object.freeze(['HEAVY','MULTI','SPEED']);
  const POWERS=Object.freeze([10,20,30,40,50,'MARK']);
  // Every face a number reel can stop on (0 = a Zero Reversal face).
  const FACES=Object.freeze([0,...POWERS]);
  // Reel strips (2026-11-28): fixed 8-slot circles stepped in order, so a
  // player can learn a strip and time the stop. ✦ sits between a 10 and a
  // 30: an early or late press costs you.
  const NUMBER_STRIP=Object.freeze([10,30,50,20,40,10,'MARK',30]);
  const TYPE_STRIPS=Object.freeze({
    bear:Object.freeze(['P','G','T','P','G','T','P','G']),
    moose:Object.freeze(['G','T','P','G','P','G','T','G']),
    shark:Object.freeze(['T','G','T','P','T','G','P','T'])
  });
  const DEFAULT_TYPE_STRIP=Object.freeze(['G','T','P','G','T','P','G','T']);
  // Damage (2026-11-28), shown ×50 so it lands on multiples of 50:
  // base × move level × slot power × tiebreak × gold/miracle × passive.
  const BASE_ATTACK=Object.freeze({G:42,T:40,P:44});
  const LEVEL_MULT=Object.freeze({1:.75,2:.9,3:1.05,4:1.2,5:1.4});
  const GOLD_MULT=1.25,SUPER_MULT=1.35;
  function slotPowerMult(win,lose){
    const w=Math.min(100,Math.max(0,win)),l=Math.min(100,Math.max(0,lose));
    return .85+w/100*.45+Math.max(0,w-l)/100*.25;
  }
  function tieMult(charge){return 1+Math.min(4,Math.max(0,charge))*.25;}
  // One visible trait per animal (original, not the arcade's):
  const PASSIVES=Object.freeze({
    bear:Object.freeze({id:'desperation',name:'DESPERATION',below:.3,mult:1.2,
      text:'+20% damage at or below 30% health'}),
    moose:Object.freeze({id:'surge',name:'ALL BIG SURGE',below:.4,
      text:'Once a bout, below 40% health: its next number reel turns every 10 / 20 into 40 / 50'}),
    shark:Object.freeze({id:'bloodthirst',name:'BLOODTHIRSTY',below:.5,mult:1.15,
      text:'+15% damage while the opponent is below half health'})
  });
  const BASE_HP=180;
  // Pacing (2026-12-18, measured on the arcade's solo run: 3 / 4 / 8 rounds
  // a bout, Gold Change arts on ~13% of hits and only by the player, only the
  // final boss resurrected). The solo CPU's max health by ladder tier:
  const TIER_HP=Object.freeze({rookie:Math.round(BASE_HP*.75),rival:BASE_HP,boss:Math.round(BASE_HP*1.25)});
  const MAX_HP_CAP=TIER_HP.boss;
  // CHANCE SPIN: each round, each fighter's power reel carries its ✦ only with
  // this chance (otherwise that slot is a 20). A skilled player aims at ✦
  // whenever it is there (it ranks 60 and wins every clash), so its PRESENCE
  // has to be rare. Picked by scripts/pace-sim.cjs (the session passes it).
  const MARK_CHANCE=.22;
  const MARK_SLOT=NUMBER_STRIP.indexOf('MARK'),MARK_OFF=20;
  const ATTACK_NAMES=Object.freeze({G:'GUTS',T:'TECHNIQUE',P:'POWER'});
  // Comeback layers (original rules, decided 2026-11-25 on top of G/T/P):
  // Focus Guard - the first HEAVY hit (Power, ✦, or >= 60) an animal takes at
  //   or below half health is cut by 35%. Once per bout per animal.
  // Resurrection - once per bout per animal, a hit that would KO leaves it
  //   on 25% health instead.
  // Hits - how a strike's damage is shown: Guts one blow, Technique two,
  //   Power/✦ three (shares sum exactly to the damage; rules unchanged).
  const FOCUS_CUT=.35,HEAVY_DAMAGE=60,REVIVE_SHARE=.25;
  const HIT_SHARES=Object.freeze({G:[1],T:[.45,.55],P:[.25,.25,.5],MARK:[.25,.25,.5]});
  function splitHits(damage,key){
    const shares=HIT_SHARES[key]||[1];let left=damage;
    return shares.map((share,i)=>{const v=i===shares.length-1?left:Math.round(damage*share);left-=v;return v;});
  }
  function assert(value,message){if(!value)throw new Error(message);}
  function selectFrom(source,rng){
    const n=Math.min(0.999999,Math.max(0,Number(rng())||0));
    return source[Math.floor(n*source.length)];
  }
  // Card effects (data-driven; cards-core.js defines which card has which).
  // Each is a hook the rules consult; every number is clamped here so a
  // hand-edited save can never break a fight.
  //   stat      Animal card G/T/P levels 1-5: (level-3)*STAT_STEP damage
  //   guard     defender: hits of one kind (G/T/P or ✦) cut by flat or share
  //   tieWin    a power TIE goes to you (no reroll) when you attacked with it
  //   reel      extra faces on your own reel (easier to stop on them)
  //   revive    your Resurrection leaves you on this share instead of 25%
  //   regen     at each new round, heal while at or below a share of max HP
  //   pierce    your ✦ hits ignore Focus Guard
  //   desperate at or below a share of max HP your power reel becomes a strip
  //   jam       after you land a hit with that technique, the opponent's next
  //             number reel is jammed (spins faster, static)
  //   double    ALL DOUBLING: once a bout, your number doubles the first time
  //             you attack with that technique
  //   zero      ZERO REVERSAL: one 10 on your number reel is a 0; landing it
  //             beats any number (not ✦) and turns their number against them
  //   bigOnTie  ALL BIG on every tiebreak reroll: 10 / 20 become 40 / 50
  const STAT_STEP=3;
  const EFFECT_KINDS=Object.freeze(['stat','guard','tieWin','reel','revive','regen','pierce','desperate',
    'jam','double','zero','bigOnTie','aura']);
  function cleanEffects(list){
    if(!Array.isArray(list))return [];
    const num=(v,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):null;
    const name=v=>typeof v==='string'&&/^[A-Z0-9 ]{1,40}$/.test(v)?v:null;
    const out=[];
    for(const e of list.slice(0,8)){
      if(!e||typeof e!=='object'||!EFFECT_KINDS.includes(e.kind))continue;
      const source=name(e.source);
      if(e.kind==='stat'){
        const lv={};for(const t of TECHNIQUES){const v=num(e[t],1,5);lv[t]=v==null?3:Math.round(v);}
        out.push({kind:'stat',...lv,source});
      }else if(e.kind==='guard'){
        const against=[...TECHNIQUES,'MARK'].includes(e.against)?e.against:null;
        const flat=Math.round(num(e.flat,0,20)??0),cut=num(e.cut,0,.6)??0;
        if(against&&(flat||cut))out.push({kind:'guard',against,flat,cut,source});
      }else if(e.kind==='tieWin'){
        if(TECHNIQUES.includes(e.technique))out.push({kind:'tieWin',technique:e.technique,source});
      }else if(e.kind==='reel'){
        const phase=e.phase==='ATTACK'||e.phase==='POWER'?e.phase:null;
        const pool=phase==='ATTACK'?TECHNIQUES:POWERS;
        const add=phase&&Array.isArray(e.add)?e.add.filter(v=>pool.includes(v)).slice(0,2):[];
        if(add.length)out.push({kind:'reel',phase,add,source});
      }else if(e.kind==='revive'){
        const share=num(e.share,.1,.5);if(share!=null)out.push({kind:'revive',share,source});
      }else if(e.kind==='regen'){
        const hp=num(e.hp,1,15),below=num(e.below,.1,1);
        if(hp!=null&&below!=null)out.push({kind:'regen',hp:Math.round(hp),below,source});
      }else if(e.kind==='pierce'){
        out.push({kind:'pierce',source});
      }else if(e.kind==='desperate'){
        const below=num(e.below,.1,.5),strip=Array.isArray(e.strip)?e.strip.filter(v=>POWERS.includes(v)).slice(0,6):[];
        if(below!=null&&strip.length>=2)out.push({kind:'desperate',below,strip,source});
      }else if(e.kind==='jam'||e.kind==='double'){
        if(TECHNIQUES.includes(e.technique))out.push({kind:e.kind,technique:e.technique,source});
      }else if(e.kind==='zero'||e.kind==='bigOnTie'){
        out.push({kind:e.kind,source});
      }else if(e.kind==='aura'){
        // MIRACLE AURA (a Strong card): your Miracle attacks hit harder
        const bonus=Math.round(num(e.bonus,1,20)??0);if(bonus)out.push({kind:'aura',bonus,source});
      }
    }
    return out;
  }
  function cleanModifier(m){
    // 'ALL' = a Strong card that strengthens G, T and P evenly
    const tech=TECHNIQUES.includes(m?.strongTechnique)||m?.strongTechnique==='ALL'?m.strongTechnique:null;
    const bounded=(value,max)=>Number.isSafeInteger(value)?Math.max(0,Math.min(max,value)):0;
    const label=value=>typeof value==='string'&&/^[A-Z0-9 ]{1,40}$/.test(value)?value:null;
    return {
      strongTechnique:tech,
      strongBonus:tech?bounded(m?.strongBonus,25):0,
      miracleBonus:bounded(m?.miracleBonus,40),
      strongName:tech?label(m?.strongName):null,
      miracleName:label(m?.miracleName),
      // the Animal card's special skill (its yellow-framed technique) and the
      // Ultimate it becomes with a compatible Strong card; the Miracle's Match
      special:TECHNIQUES.includes(m?.special)?m.special:null,
      ultimateName:label(m?.ultimateName),
      animalType:ANIMAL_TYPES.includes(m?.animalType)?m.animalType:null,
      miracleMatch:Boolean(m?.miracleMatch)&&Boolean(label(m?.miracleName)),
      effects:cleanEffects(m?.effects)
    };
  }
  // resurrect[p]: may player p's KO become a Resurrection (a 'revive' card
  //   grants it regardless). cpuMark: may the SOLO CPU's power reel carry ✦.
  // markChance: the per-round CHANCE SPIN that puts ✦ on a power reel.
  // maxHp: each animal's max health (the solo CPU's ladder tier).
  function createBattle({mode='SOLO',picks=['bear','moose'],rng=Math.random,modifiers=[],initialHp=[BASE_HP,BASE_HP],cpuAim=0,
    resurrect=[true,true],cpuMark=true,markChance=1,maxHp=[BASE_HP,BASE_HP]}={}){
    assert(mode==='SOLO'||mode==='DUEL','Unsupported battle mode');
    assert(Array.isArray(picks)&&picks.length===2&&picks.every(id=>ROSTER_IDS.includes(id)),'Choose two valid animals');
    assert(typeof rng==='function','RNG must be a function');
    assert(Array.isArray(maxHp)&&maxHp.length===2&&
      maxHp.every(hp=>Number.isInteger(hp)&&hp>=1&&hp<=MAX_HP_CAP),'Invalid max HP');
    assert(Array.isArray(initialHp)&&initialHp.length===2&&
      initialHp.every((hp,i)=>Number.isInteger(hp)&&hp>=1&&hp<=maxHp[i]),'Invalid initial HP');
    assert(Array.isArray(resurrect)&&resurrect.length===2,'Invalid resurrect flags');
    assert(Number.isFinite(markChance)&&markChance>=0&&markChance<=1,'Invalid mark chance');
    const original=[...picks];
    const initialHealth=[...initialHp],maxHealth=[...maxHp];
    const mayRevive=resurrect.map(Boolean);
    // the solo CPU never lands a Gold Change art when cpuMark is off
    const noMark=p=>p===1&&mode==='SOLO'&&!cpuMark;
    // CHANCE SPIN: ✦ on this player's power reel this round? (no rng is spent
    // when the answer is certain, so fixed-sequence rngs keep their meaning)
    function rollChance(){
      return [0,1].map(p=>noMark(p)?false:markChance>=1?true:markChance<=0?false:Number(rng())<markChance);
    }
    const initialModifiers=[cleanModifier(modifiers?.[0]),cleanModifier(modifiers?.[1])];
    let state;
    function reset(){
      state={
        mode,animals:original.map((id,i)=>({id,hp:initialHealth[i],maxHp:maxHealth[i],player:i+1})),
        round:1,phase:'ATTACK',actor:0,selected:[{technique:null,power:null},{technique:null,power:null}],
        tieCharge:0,lastEvent:null,winner:null,history:[],
        focusUsed:[false,false],revived:[false,false],regen:[null,null],
        // slot modifiers: jammed = this side's next number reel is jammed;
        // allBig = armed for this side's next number reel; doubleUsed /
        // surgeUsed are once a bout
        jammed:[false,false],allBig:[false,false],doubleUsed:[false,false],surgeUsed:[false,false],
        modifiers:initialModifiers.map(m=>({...m,effects:m.effects.map(e=>({...e}))})),
        // CHANCE SPIN, rolled at the start of every round (not on a tie reroll)
        chance:[false,false]
      };
      state.chance=rollChance();
      return getState();
    }
    function getState(){return JSON.parse(JSON.stringify(state));}
    const fx=(p,kind)=>state.modifiers[p].effects.filter(e=>e.kind===kind);
    // A player's reel strip right now: the animal's 8-slot strip plus any
    // card's extra faces (spread into the middle), the desperation strip,
    // then the slot modifiers (Zero Reversal, All Big).
    function reelInfo(player,phase=state.phase){
      const p=player===1?1:0,a=state.animals[p];
      let strip,marks,markAt=-1;
      // no ✦ at all on the solo CPU's power reel when cpuMark is off
      const finish=info=>{
        if(phase!=='ATTACK'&&noMark(p))info.strip.forEach((v,i)=>{if(v==='MARK'){info.strip[i]=MARK_OFF;info.marks[i]=null;}});
        return info;
      };
      if(phase==='ATTACK'){
        strip=[...(TYPE_STRIPS[a.id]||DEFAULT_TYPE_STRIP)];
        // one MIRACLE face, across the strip from the start, when a Miracle card is set
        if(state.modifiers[p].miracleName)strip.splice(Math.floor(strip.length/2),0,MIRACLE);
      }else{
        const d=fx(p,'desperate').find(e=>a.hp>0&&a.hp<=a.maxHp*e.below);
        if(d)return finish({strip:[...d.strip],marks:d.strip.map(()=>null),desperate:true,allBig:false,
          jammed:state.jammed[p],chance:Boolean(state.chance[p])});
        strip=[...NUMBER_STRIP];
        // CHANCE SPIN: without it the strip's ✦ slot is a 20 (still 8 slots)
        if(state.chance[p])markAt=MARK_SLOT;else strip[MARK_SLOT]=MARK_OFF;
      }
      for(const e of fx(p,'reel'))if(e.phase===phase)
        for(const card of e.add){
          // a card's extra ✦ (FALLING STAR) only shows on a CHANCE spin; otherwise a 20 (same length)
          const v=card==='MARK'&&phase!=='ATTACK'&&!state.chance[p]?MARK_OFF:card;
          const at=Math.ceil(strip.length/2)+(strip.length%2?0:1);
          strip.splice(at,0,v);if(markAt>=at)markAt++;
        }
      marks=strip.map(()=>null);
      if(phase==='ATTACK'){
        // the special skill's faces carry its yellow frame; M is the Miracle
        const sp=state.modifiers[p].special;
        strip.forEach((v,i)=>{if(v===MIRACLE)marks[i]='miracle';else if(sp&&v===sp)marks[i]='special';});
      }else{
        if(fx(p,'zero').length){const z=strip.indexOf(10);if(z>=0){strip[z]=0;marks[z]='zero';}}
        if(allBigNow(p))strip.forEach((v,i)=>{if(v===10||v===20){strip[i]=v+30;marks[i]='big';}});
        if(markAt>=0&&strip[markAt]==='MARK'&&marks[markAt]===null)marks[markAt]='chance';
      }
      return finish({strip,marks,desperate:false,allBig:phase!=='ATTACK'&&allBigNow(p),jammed:phase!=='ATTACK'&&state.jammed[p],
        chance:phase!=='ATTACK'&&Boolean(state.chance[p])});
    }
    function allBigNow(p){return state.allBig[p]||(state.tieCharge>0&&fx(p,'bigOnTie').length>0);}
    function reel(player,phase=state.phase){return reelInfo(player,phase).strip;}
    // The CPU does not time a reel: some of the time it lands its highest
    // NUMBER (less often when jammed); otherwise wherever the reel happens to
    // be. It never aims for ✦: an aimed ✦ made a Gold Change most turns and
    // the solo run nearly unwinnable (balance sim, 2026-11-29).
    function cpuPick(strip,phase){
      if(phase==='POWER'&&cpuAim>0&&Number(rng())<(state.jammed[1]?cpuAim*.4:cpuAim)){
        const nums=strip.filter(v=>typeof v==='number');
        if(nums.length)return nums.reduce((a,b)=>b>a?b:a);
      }
      return selectFrom(strip,rng);
    }
    function completeAttack(){
      if(mode==='SOLO'&&state.selected[1].technique===null)
        state.selected[1].technique=selectFrom(reel(1,'ATTACK'),rng);
      if(state.selected.every(entry=>entry.technique!==null)){
        state.phase='POWER';state.actor=0;
      }
    }
    function completePower(){
      if(mode==='SOLO'&&state.selected[1].power===null)
        state.selected[1].power=cpuPick(reel(1,'POWER'),'POWER');
      if(state.selected.every(entry=>entry.power!==null))resolve();
    }
    function stop(value){
      if(state.phase==='ATTACK'){
        const actor=state.actor;
        assert(TECHNIQUES.includes(value)||(value===MIRACLE&&reel(actor,'ATTACK').includes(MIRACLE)),
          'Attack slot accepts G, T, P (or M with a Miracle card)');
        assert(state.selected[actor].technique===null,'Attack already stopped');
        state.selected[actor].technique=value;
        if(mode==='DUEL'&&actor===0)state.actor=1;
        completeAttack();
      }else if(state.phase==='POWER'){
        assert(FACES.includes(value),'Power slot accepts 0-50 or MARK');
        const actor=state.actor;
        // ✦ only when it is on this reel (the CHANCE SPIN, a card, or the desperate strip)
        assert(value!=='MARK'||reel(actor,'POWER').includes('MARK'),'No ✦ on this power reel this round');
        assert(state.selected[actor].power===null,'Power already stopped');
        state.selected[actor].power=value;
        if(mode==='DUEL'&&actor===0)state.actor=1;
        completePower();
      }else throw new Error('The slot cannot be stopped during results');
      return getState();
    }
    function rank(v){return v==='MARK'?60:v;}
    function resolve(){
      const sel=state.selected.map(x=>x.power);
      // ALL DOUBLING: the number doubles (✦ and 0 stay as they are)
      const doubled=[0,1].map(p=>!state.doubleUsed[p]&&typeof sel[p]==='number'&&sel[p]>0&&
        fx(p,'double').some(e=>e.technique===state.selected[p].technique));
      const vals=[0,1].map(p=>doubled[p]?sel[p]*2:rank(sel[p]));
      // ZERO REVERSAL: a 0 beats any number that is not ✦
      const zero=[0,1].map(p=>sel[p]===0&&sel[1-p]!==0&&sel[1-p]!=='MARK');
      const reversal=zero[0]?0:zero[1]?1:null;
      const p0=vals[0],p1=vals[1];
      // a tie-winning card settles a tie for the side that attacked with its
      // technique (both or neither: the usual reroll)
      const tw=[0,1].map(p=>fx(p,'tieWin').find(e=>e.technique===state.selected[p].technique)||null);
      const tied=reversal===null&&p0===p1;
      const tieTo=tied&&Boolean(tw[0])!==Boolean(tw[1])?(tw[0]?0:1):null;
      if(tied&&tieTo===null){
        state.tieCharge=Math.min(5,state.tieCharge+1);
        state.lastEvent={kind:'TIE',round:state.round,charge:state.tieCharge,
          powers:[sel[0],sel[1]],numbers:vals,doubled,
          message:'POWER TIE! REROLL FOR A STRONGER STRIKE.'};
        state.history.push(state.lastEvent);
        state.selected.forEach(entry=>{entry.power=null;});
        state.phase='POWER';state.actor=0;
        return;
      }
      const attacker=reversal??tieTo??(p0>p1?0:1),defender=1-attacker;
      const attack=state.selected[attacker];
      const mark=attack.power==='MARK';
      const miracle=attack.technique===MIRACLE;
      // Strong card boosts its named technique (or all three evenly). The
      // Miracle card's damage counts only when its MIRACLE face won (✦ is the
      // power reel's top mark: a Gold Change on any attack).
      const card=state.modifiers[attacker];
      const strongBonus=!miracle&&(card.strongTechnique===attack.technique||card.strongTechnique==='ALL')?card.strongBonus:0;
      const aura=fx(attacker,'aura').reduce((n,e)=>n+e.bonus,0);
      const miracleBonus=miracle?card.miracleBonus+aura:0;
      // ULTIMATE: the animal's special skill with a Strong card made for it
      const ultimate=!miracle&&Boolean(card.special)&&attack.technique===card.special&&card.strongTechnique===card.special;
      // Animal card: the attacker's level in this technique (1-5); a Miracle is level 5
      const stat=fx(attacker,'stat')[0];
      const level=miracle?5:stat?stat[attack.technique]:3;
      // slot power: the winning number against the losing one; a reversal
      // turns the loser's number against it
      const winNum=reversal!==null?vals[defender]:vals[attacker];
      const loseNum=reversal!==null?0:vals[defender];
      const a=state.animals[attacker],victim=state.animals[defender];
      const passive=PASSIVES[a.id];
      const ability=passive?.id==='desperation'&&a.hp<=a.maxHp*passive.below?passive.mult:
        passive?.id==='bloodthirst'&&victim.hp<victim.maxHp*passive.below?passive.mult:1;
      const passiveName=ability>1?passive.name:null;
      const mult={level:LEVEL_MULT[level]||LEVEL_MULT[3],slot:slotPowerMult(winNum,loseNum),
        tie:tieMult(state.tieCharge),gold:mark?GOLD_MULT:1,ability,
        match:miracle&&card.miracleMatch?MATCH_MULT:1,ultimate:ultimate?ULTIMATE_MULT:1};
      const base=(miracle?MIRACLE_BASE:BASE_ATTACK[attack.technique])+strongBonus+miracleBonus;
      const rawAt=g=>Math.max(1,Math.round(base*mult.level*mult.slot*mult.tie*g*mult.ability*mult.match*mult.ultimate));
      let raw=rawAt(mult.gold);
      const statBonus=Math.round(base*(mult.level-LEVEL_MULT[3]));
      const hpBefore=victim.hp;
      const heavy=attack.technique==='P'||mark||miracle||raw>=HEAVY_DAMAGE;
      const pierce=mark||miracle?fx(attacker,'pierce')[0]||null:null;
      const wouldGuard=heavy&&!state.focusUsed[defender]&&victim.hp<=victim.maxHp/2;
      const focusGuard=wouldGuard&&!pierce;
      if(focusGuard)state.focusUsed[defender]=true;
      const g=fx(defender,'guard').find(e=>e.against===attack.technique||(e.against==='MARK'&&(mark||miracle)));
      const revive=fx(defender,'revive')[0]||null;
      // Resurrection: only where the battle allows it (the solo boss) or a card grants it
      const canRevive=!state.revived[defender]&&(mayRevive[defender]||Boolean(revive));
      // after Focus Guard and a guard card
      const land=r=>{
        let d=focusGuard?Math.round(r*(1-FOCUS_CUT)):r;
        const cut=g?Math.min(d-1,Math.max(g.flat,Math.round(d*g.cut))):0;
        return {damage:d-cut,cut};
      };
      let {damage,cut}=land(raw);
      // SUPER MIRACLE: a ✦ that finishes the bout hits at ×1.35
      let superMiracle=false;
      if((mark||miracle)&&victim.hp-damage<=0&&!canRevive){
        superMiracle=true;mult.gold=SUPER_MULT;raw=rawAt(SUPER_MULT);({damage,cut}=land(raw));
      }
      const cardGuard=cut>0?{name:g.source,amount:cut}:null;
      let resurrected=false;
      if(victim.hp-damage<=0&&canRevive){
        state.revived[defender]=true;resurrected=true;
        victim.hp=Math.max(1,Math.round(victim.maxHp*(revive?.share??REVIVE_SHARE)));
      }else victim.hp=Math.max(0,victim.hp-damage);
      state.winner=victim.hp===0?attacker:null;
      state.phase=state.winner===null?'RESULT':'FINISHED';
      // this exchange's modifiers are spent; arm the next ones
      const allBigUsed=[0,1].map(p=>allBigNow(p));
      const jammedUsed=[...state.jammed];
      state.jammed=[false,false];state.allBig=[false,false];
      [0,1].forEach(p=>{if(doubled[p])state.doubleUsed[p]=true;});
      const jam=fx(attacker,'jam').find(e=>e.technique===attack.technique)||null;
      if(jam&&state.winner===null)state.jammed[defender]=true;
      let surge=null;
      if(PASSIVES[victim.id]?.id==='surge'&&!state.surgeUsed[defender]&&victim.hp>0&&
        victim.hp<victim.maxHp*PASSIVES[victim.id].below){
        state.surgeUsed[defender]=true;state.allBig[defender]=true;surge=PASSIVES[victim.id].name;
      }
      state.lastEvent={
        kind:'HIT',round:state.round,attacker,defender,technique:attack.technique,
        attackName:miracle?'MIRACLE':ATTACK_NAMES[attack.technique],power:attack.power,
        damage,remainingHp:victim.hp,charge:state.tieCharge,
        // special: a film beyond the plain strike (✦ Gold Change or the Miracle)
        special:mark||miracle,miracle,winner:state.winner,
        strongBonus,miracleBonus,strongName:strongBonus?card.strongName:null,
        miracleName:miracle?card.miracleName:null,match:miracle&&card.miracleMatch,
        ultimate,ultimateName:ultimate?card.ultimateName:null,
        // every Miracle hit plays the card's phenomenon (a ✦ on a G/T/P
        // attack is the animal's Gold Change art)
        miracleFresh:miracle,
        rawDamage:raw,hpBefore,focusGuard,guarded:raw-damage,resurrected,
        statBonus,level,cardGuard,tieBreak:tieTo!==null?tw[tieTo].source||'TIE BREAK':null,
        pierced:wouldGuard&&pierce?pierce.source||'PIERCE':null,
        reviveCard:resurrected&&revive?revive.source:null,
        hits:splitHits(damage,mark||miracle?'MARK':attack.technique),
        goldChange:mark,superMiracle:superMiracle||((mark||miracle)&&state.winner!==null),
        mult,numbers:vals,doubled,zeroReversal:reversal,passive:passiveName,
        allBig:allBigUsed,jammed:jammedUsed,
        jam:jam&&state.winner===null?{name:jam.source,target:defender}:null,
        surge:surge?{name:surge,player:defender}:null
      };
      state.history.push(state.lastEvent);
      if(state.history.length>60)state.history.shift();
    }
    function nextRound(){
      assert(state.phase==='RESULT','Next round is only available after a hit');
      state.round++;
      state.phase='ATTACK';state.actor=0;
      state.tieCharge=0;
      state.selected=[{technique:null,power:null},{technique:null,power:null}];
      state.chance=rollChance();
      // healing cards at the start of the new round
      state.regen=[0,1].map(p=>{
        const e=fx(p,'regen')[0],a=state.animals[p];
        if(!e||a.hp<=0||a.hp>a.maxHp*e.below)return null;
        const heal=Math.min(e.hp,a.maxHp-a.hp);if(heal<=0)return null;
        a.hp+=heal;return {name:e.source,heal};
      });
      state.lastEvent=null;
      return getState();
    }
    reset();
    return Object.freeze({stop,nextRound,reset,getState,reel,reelInfo});
  }
  // Consecutive hits a player has landed this bout, counted back from the latest
  // exchange. A tie reroll neither adds to nor breaks it; a hit by the other side does.
  function hitStreak(history,player){
    let n=0;
    for(let i=(history?.length||0)-1;i>=0;i--){
      const e=history[i];
      if(e?.kind!=='HIT')continue;
      if(e.attacker!==player)break;
      n++;
    }
    return n;
  }
  const STREAK_GLOW=2; // from this many consecutive hits the animal glows between strikes
  // Is player p's trait in effect? hp overrides the animals' health (the HUD
  // asks with pre-hit numbers while a film still holds the drain).
  function traitOn(state,p,hp=null){
    const a=state?.animals?.[p],o=state?.animals?.[1-p],ps=a&&PASSIVES[a.id];
    if(!ps)return false;
    const h=hp?hp[p]:a.hp,oh=hp?hp[1-p]:o.hp;
    if(ps.id==='desperation')return h>0&&h<=a.maxHp*ps.below;
    if(ps.id==='bloodthirst')return oh>0&&oh<o.maxHp*ps.below;
    return Boolean(state.allBig?.[p]);
  }
  // The traits the latest hit woke up (off before it, on after): the arcade's
  // aura bursts into flame at this moment, between the film and the next round.
  function traitAwakens(state){
    const e=state?.lastEvent;
    if(e?.kind!=='HIT'||state.phase!=='RESULT'||!state.animals)return [];
    const now=state.animals.map(a=>a.hp),before=[...now];
    if(typeof e.hpBefore==='number')before[e.defender]=e.hpBefore;
    return [0,1].filter(p=>{
      if(state.animals[p].hp<=0)return false;
      const ps=PASSIVES[state.animals[p].id];
      if(ps?.id==='surge')return e.surge?.player===p;
      return traitOn(state,p)&&!traitOn(state,p,before);
    });
  }
  return Object.freeze({createBattle,hitStreak,STREAK_GLOW,traitOn,traitAwakens,TECHNIQUES,POWERS,FACES,BASE_HP,ATTACK_NAMES,
    MIRACLE,ATTACK_FACES,MIRACLE_BASE,MATCH_MULT,ULTIMATE_MULT,ANIMAL_TYPES,STAT_STEP,EFFECT_KINDS,cleanEffects,
    NUMBER_STRIP,TYPE_STRIPS,TIER_HP,MARK_CHANCE,MARK_SLOT,MARK_OFF,BASE_ATTACK,LEVEL_MULT,GOLD_MULT,SUPER_MULT,slotPowerMult,tieMult,PASSIVES,
    FOCUS_CUT,HEAVY_DAMAGE,REVIVE_SHARE,HIT_SHARES,splitHits});
});
