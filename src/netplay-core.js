/* Noah's Arkade online duel, pure pieces (prototype; NOT wired into the game).
 * Design: docs/online-play.md. Deterministic lockstep: both browsers run the
 * same combat engine from the same seed and decks, and exchange only reel
 * STOP INDICES, committed hidden (commit-reveal) so neither side can wait to
 * see the other's stop. No DOM, no network, no wall clock, no Math.random.
 *
 *  - sha256(text)               sync SHA-256 (hex) for commits and seeds
 *  - makeRng(seed)              seeded PRNG (sfc32) to inject as the engine rng
 *  - seedFrom(a, b)             the match seed from both players' revealed halves
 *  - commitHash / verifyReveal  commit-reveal of one reel stop
 *  - stepKey(state)             which stop a message belongs to (bout:round:phase:tie)
 *  - valueAt / autoIndex        stop index -> face on THIS player's strip; the 5 s auto-lock index
 *  - deckModifiers              a deck snapshot (card ids) -> engine modifiers, checked against the catalogue
 *  - canonical / stateHash      rules state -> stable text / hash, for desync detection
 *  - createDuel / replay        a DUEL driven only by stop indices; replay an input log
 *  - validateMessage            room message schema
 */
(function(root,factory){
  const node=typeof module==='object'&&module.exports;
  const deps=node?{match:require('./match-session.js'),engine:require('./combat-engine.js'),
    flow:require('./engine/match-state-machine.js'),cards:require('./cards-core.js'),roster:require('./roster-core.js')}:
    {match:root?.ArkadeMatch,engine:root?.ArkadeCombatEngine,flow:root?.NoahsMatchFlow,
      cards:root?.ArkadeCardsCore,roster:root?.NoahsRoster};
  const api=factory(deps);
  if(node)module.exports=api;
  if(root)root.NoahsNetplay=api;
})(typeof window!=='undefined'?window:null,function(deps){
  'use strict';
  const {match,engine,flow,cards,roster}=deps;
  // Bump whenever combat-engine / match-session / cards-core change a rule or
  // a number: two clients with different RULES_VERSION must not be paired.
  const PROTOCOL=1;
  const RULES_VERSION='2026-12-18';

  // ── SHA-256 (FIPS 180-4), UTF-8 text in, hex out ───────────────────────
  const K=new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  function utf8(text){
    if(typeof TextEncoder!=='undefined')return new TextEncoder().encode(text);
    return Uint8Array.from(Buffer.from(text,'utf8'));
  }
  function sha256(text){
    const msg=utf8(String(text)),bits=msg.length*8;
    const len=((msg.length+9+63)>>6)<<6,buf=new Uint8Array(len);
    buf.set(msg);buf[msg.length]=0x80;
    const dv=new DataView(buf.buffer);
    dv.setUint32(len-8,Math.floor(bits/0x100000000));dv.setUint32(len-4,bits>>>0);
    const H=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
    const W=new Uint32Array(64),r=(x,n)=>(x>>>n)|(x<<(32-n));
    for(let o=0;o<len;o+=64){
      for(let i=0;i<16;i++)W[i]=dv.getUint32(o+i*4);
      for(let i=16;i<64;i++){
        const s0=r(W[i-15],7)^r(W[i-15],18)^(W[i-15]>>>3),s1=r(W[i-2],17)^r(W[i-2],19)^(W[i-2]>>>10);
        W[i]=(W[i-16]+s0+W[i-7]+s1)>>>0;
      }
      let [a,b,c,d,e,f,g,h]=H;
      for(let i=0;i<64;i++){
        const t1=(h+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+K[i]+W[i])>>>0;
        const t2=((r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c)))>>>0;
        h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
      }
      H[0]+=a;H[1]+=b;H[2]+=c;H[3]+=d;H[4]+=e;H[5]+=f;H[6]+=g;H[7]+=h;
    }
    return Array.from(H,x=>x.toString(16).padStart(8,'0')).join('');
  }

  // ── seeded rng (sfc32 on four 32-bit words of a hex seed) ──────────────
  const HEX64=/^[0-9a-f]{64}$/;
  function makeRng(seed){
    const hex=HEX64.test(seed)?seed:sha256(String(seed));
    let a=parseInt(hex.slice(0,8),16)>>>0,b=parseInt(hex.slice(8,16),16)>>>0,
      c=parseInt(hex.slice(16,24),16)>>>0,d=parseInt(hex.slice(24,32),16)>>>0;
    const next=()=>{
      const t=(((a+b)>>>0)+d)>>>0;d=(d+1)>>>0;
      a=b^(b>>>9);b=(c+(c<<3))>>>0;c=((c<<21)|(c>>>11))>>>0;c=(c+t)>>>0;
      return t/4294967296;
    };
    for(let i=0;i<12;i++)next();
    return next;
  }
  // Each player commits sha256(half) before either reveals it, so neither
  // picks the seed. Order-independent so both clients agree without seats.
  function seedFrom(halfA,halfB){
    const [x,y]=[String(halfA),String(halfB)].sort();
    return sha256('noahs-arkade-seed|'+x+'|'+y);
  }

  // ── reel stops ─────────────────────────────────────────────────────────
  function stepKey(state){
    return [state?.session?.bout??1,state.round,state.phase,state.tieCharge].join(':');
  }
  const SALT=/^[0-9a-f]{16,64}$/;
  function commitHash(key,seat,index,salt){
    return sha256(['stop',key,seat,index,salt].join('|'));
  }
  function verifyReveal(hash,key,seat,index,salt){
    return typeof hash==='string'&&SALT.test(String(salt))&&Number.isInteger(index)&&
      commitHash(key,seat,index,salt)===hash;
  }
  const phaseOf=s=>s.phase==='ATTACK'?'ATTACK':'POWER';
  // The face a stop index lands on, on that seat's OWN strip as this client
  // computes it. Never trust a face sent over the wire: the engine's stop()
  // checks only that a number is one of 0-50/✦ (combat-engine.js stop),
  // not that it is on this player's strip.
  function valueAt(duelMatch,seat,index){
    const s=duelMatch.getState(),strip=duelMatch.reel(seat,phaseOf(s));
    if(!Number.isInteger(index)||index<0||index>=strip.length)throw new RangeError('Stop index off the strip');
    return strip[index];
  }
  // The index NoahsMatchFlow's 5 s auto-lock would land on (no input needed:
  // both clients can compute a missing player's timeout stop themselves).
  function autoIndex(duelMatch,seat){
    const s=duelMatch.getState(),phase=s.phase==='ATTACK'?'TYPE_SPIN':'NUMBER_SPIN';
    const info=duelMatch.reelInfo(seat,phaseOf(s));
    const stepMs=[0,1].map(p=>flow.stepFor(phase,{tie:s.tieCharge>0,jammed:duelMatch.reelInfo(p,phaseOf(s)).jammed}));
    const f={seed:s.round*3+s.tieCharge,stepMs,lockedAt:[flow.LIMIT_MS,flow.LIMIT_MS]};
    return flow.reelIndex(f,seat,info.strip.length);
  }

  // ── decks ──────────────────────────────────────────────────────────────
  // A deck snapshot is card IDS, never modifier numbers: the receiver builds
  // the modifiers from its own catalogue (same RULES_VERSION).
  function deckModifiers(deck,animalId){
    if(!roster.ids.includes(animalId))throw new RangeError('Unknown animal');
    const card=(id,type)=>{
      if(id==null)return null;
      const c=cards.BY_ID[id];
      if(!c||c.type!==type)throw new RangeError('Unknown '+type+' card: '+id);
      return c;
    };
    const animal=card(deck?.animal,'animal');
    if(animal&&animal.animalId!==animalId)throw new RangeError('Animal card does not match the animal');
    return cards.modifiersFor(animal,card(deck?.strong??null,'strong'),card(deck?.miracle??null,'miracle'));
  }

  // ── state hash ─────────────────────────────────────────────────────────
  // Only what the rules carry forward (no history, no display-only fields).
  function canonical(state){
    const pick={bout:state.session?.bout,wins:state.session?.wins,complete:state.session?.complete,
      round:state.round,phase:state.phase,actor:state.actor,tieCharge:state.tieCharge,winner:state.winner,
      animals:state.animals.map(a=>[a.id,a.hp,a.maxHp]),selected:state.selected,
      focusUsed:state.focusUsed,revived:state.revived,jammed:state.jammed,allBig:state.allBig,
      doubleUsed:state.doubleUsed,surgeUsed:state.surgeUsed,chance:state.chance,
      last:state.lastEvent&&{kind:state.lastEvent.kind,attacker:state.lastEvent.attacker,
        damage:state.lastEvent.damage,powers:state.lastEvent.powers,power:state.lastEvent.power,
        technique:state.lastEvent.technique}};
    const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v===undefined?null:v;
    return JSON.stringify(sort(pick));
  }
  const stateHash=state=>sha256(canonical(state)).slice(0,16);

  // ── a duel driven by stop indices ──────────────────────────────────────
  // setup: {picks:[id,id], decks:[deck,deck], seed}. Rounds and bouts advance
  // with no input (RESULT -> nextRound, FINISHED -> nextBout), so the input
  // log is just one [index0, index1] pair per stop step.
  function createDuel({picks,decks=[null,null],seed,markChance=engine.MARK_CHANCE}){
    if(!Array.isArray(picks)||picks.length!==2)throw new RangeError('Two animals');
    const modifiers=[0,1].map(p=>deckModifiers(decks[p]||{animal:'animal:'+picks[p]},picks[p]));
    const m=match.createMatch({mode:'DUEL',picks,modifiers,rng:makeRng(seed),markChance});
    function play(indices){
      const s=m.getState();
      if(!['ATTACK','POWER'].includes(s.phase))throw new Error('Not a stop step');
      const values=[0,1].map(p=>valueAt(m,p,indices[p]));
      m.stop(values[0]);
      const after=m.stop(values[1]);
      return {key:stepKey(s),values,event:after.lastEvent&&after.lastEvent.round===s.round?after.lastEvent:null,state:after};
    }
    // the transitions a UI waits for (the film, the bout wipe); no input
    function advance(){
      const s=m.getState();
      if(s.phase==='RESULT')return m.nextRound();
      if(s.phase==='FINISHED'&&!s.session.complete)return m.nextBout();
      return s;
    }
    return Object.freeze({play,advance,getState:m.getState,reel:m.reel,reelInfo:m.reelInfo,
      stepKey:()=>stepKey(m.getState()),hash:()=>stateHash(m.getState()),
      valueAt:(seat,i)=>valueAt(m,seat,i),autoIndex:seat=>autoIndex(m,seat)});
  }
  function replay(setup,log){
    const d=createDuel(setup),steps=[];
    for(const entry of log){
      if(d.getState().session.complete)break;
      const key=d.stepKey();
      if(entry.key!=null&&entry.key!==key)throw new Error('Input log out of step at '+key+' (log says '+entry.key+')');
      const r=d.play(entry.stops);
      steps.push({key,values:r.values,event:r.event,hash:d.hash()});
      d.advance();
    }
    return {state:d.getState(),steps,hash:d.hash()};
  }

  // ── room messages ──────────────────────────────────────────────────────
  // The relay fans these out between the two seats; it reads only `t`,
  // `room` and `seat`. Every client validates what it receives.
  const ROOM=/^[A-HJ-NP-Z2-9]{5}$/; // no 0/O/1/I
  const HEX=/^[0-9a-f]{64}$/,KEY=/^\d{1,2}:\d{1,3}:(ATTACK|POWER):[0-5]$/;
  const SCHEMA={
    hello:{protocol:v=>v===PROTOCOL,rules:v=>typeof v==='string'&&v.length<=32},
    deck:{animal:v=>roster.ids.includes(v),
      cards:v=>v&&typeof v==='object'&&['animal','strong','miracle'].every(k=>v[k]==null||typeof cards.BY_ID[v[k]]==='object'),
      finish:v=>v==null||cards.FINISH_IDS.includes(v)},
    seedCommit:{hash:v=>HEX.test(v)},
    seedReveal:{half:v=>HEX.test(v)},
    commit:{key:v=>KEY.test(v),hash:v=>HEX.test(v)},
    reveal:{key:v=>KEY.test(v),index:v=>Number.isInteger(v)&&v>=0&&v<16,salt:v=>SALT.test(v)},
    hash:{key:v=>KEY.test(v),h:v=>/^[0-9a-f]{16}$/.test(v)},
    ready:{key:v=>KEY.test(v)},
    resume:{from:v=>Number.isInteger(v)&&v>=0&&v<10000}
  };
  function validateMessage(msg){
    if(!msg||typeof msg!=='object'||Array.isArray(msg))return {ok:false,why:'not an object'};
    const spec=SCHEMA[msg.t];
    if(!spec)return {ok:false,why:'unknown type'};
    if(!ROOM.test(msg.room))return {ok:false,why:'bad room'};
    if(msg.seat!==0&&msg.seat!==1)return {ok:false,why:'bad seat'};
    const extra=Object.keys(msg).filter(k=>!['t','room','seat',...Object.keys(spec)].includes(k));
    if(extra.length)return {ok:false,why:'unexpected field '+extra[0]};
    for(const [k,check] of Object.entries(spec))if(!check(msg[k]))return {ok:false,why:'bad '+k};
    return {ok:true};
  }

  return Object.freeze({PROTOCOL,RULES_VERSION,sha256,makeRng,seedFrom,stepKey,commitHash,verifyReveal,
    valueAt,autoIndex,deckModifiers,canonical,stateHash,createDuel,replay,validateMessage,SCHEMA});
});
