/* Independent Phase 3 combat screen, layered over Phase 2. Does not
 * touch the approved painted main menu or Phase 2 original portrait art. */
(function(){
  'use strict';
  const api=window.ArkadeCombatEngine;
  const matchApi=window.ArkadeMatch;
  const ui=document.getElementById('ui');
  if(!api||!matchApi||!ui)return;
  let battle=null,slotIndex=0,interval=null,matchReward=null,rewardClaimed=false;
  let reelStart=0,reelOffset=0;
  const REEL_STEP_MS=96;
  // Arcade flow: a countdown stops the reel for you, and after a hit plays out the
  // next exchange starts by itself (Enter / click skips ahead).
  // Arcade turn flow (both reels spin at once, each player locks with their
  // own button, masked until both lock, 5 s flame timer) lives in the pure
  // src/engine/match-state-machine.js; rules stay in the combat engine.
  const flowApi=window.NoahsMatchFlow;
  let flow=null,flowKey='',flowAt=0,committing=false;
  const COUNTDOWN_MS=flowApi?flowApi.LIMIT_MS:10000;
  const ADVANCE_MIN_MS=1300;   // never jump on before the hit has been seen
  const ADVANCE_MAX_MS=10500;  // safety cap if a cinematic never reports done
  let lastFilmElapsed=-1;
  // The arcade cuts from the film's return straight back to the reels.
  const RESULT_HOLD_MS=350;    // after the cinematic, the result line stays up this long
  let countdownKey='',countdownLeft=COUNTDOWN_MS,countdownAt=0,lastShownSecond=-1;
  let advanceTimer=0,advanceKey='',advanceSince=0,filmDoneAt=0;
  // Trait awakening (arcade: Brown Bear y36Y_Ue2Pr0 142.4-147 s): after the
  // film, when a hit has switched an animal's trait on, its badge burns in,
  // the trait's name slides across, a white flash, and the animal bursts into
  // a fire aura; then FIGHT! and the next round. Badge, wording and look are
  // our own (the animal's portrait in a ring of fire, the trait's own name).
  const AWAKEN_MS=1900,AWAKEN_FLASH=1200;
  let awaken=null; // {key, slots:[p…], start}
  function awakenTotal(){return awaken?awaken.slots.length*AWAKEN_MS:0;}
  // 0 → 1 as the fire takes hold (0 until its beat's flash), 1 when no beat
  function awakeLevel(p){
    // before its beat is booked (the film just ended) the fire must not show yet
    const st=current();
    if(st?.phase==='RESULT'&&!(awaken&&awaken.key===countdownStateKey(st))&&api.traitAwakens?.(st).includes(p))return 0;
    if(!awaken)return 1;const k=awaken.slots.indexOf(p);if(k<0)return 1;
    const t=performance.now()-awaken.start-k*AWAKEN_MS-AWAKEN_FLASH;
    return Math.max(0,Math.min(1,t/450));
  }
  // dev: play the beat now for side p (stills / review)
  window.__arkAwakenDemo=p=>{const st=current();if(!st)return;awaken={key:'demo',slots:[p],start:performance.now()};playAwaken(st,[p],true);};
  function playAwaken(st,slots,demo=false){
    const host=ui.querySelector('.combat-battlefield')||ui.querySelector('.ark-reference-layout');if(!host)return;
    slots.forEach((p,k)=>window.setTimeout(()=>{
      if(!demo&&current()?.phase!=='RESULT')return;
      const a=st.animals[p],ps=api.PASSIVES?.[a.id],por=window.NoahsRoster?.ANIMALS?.[a.id]?.portrait||`./assets/portraits/${a.id}.webp`;
      const el=document.createElement('div');
      el.className='ark-awaken';el.dataset.side=p?'p2':'p1';el.setAttribute('aria-hidden','true');
      el.innerHTML=`<i class="ark-awaken-dim"></i>
        <div class="ark-awaken-badge"><i class="ark-awaken-ring"></i><img src="${por}" alt=""></div>
        <div class="ark-awaken-title"><s>${ps?.name||'TRAIT'}</s><small>TRAIT AWAKENS</small><b>${ps?.name||'TRAIT'}!</b></div>
        <i class="ark-awaken-flash"></i><i class="ark-awaken-burst"></i>`;
      host.append(el);
      window.NoahsAudio?.cue('miracleRise');
      window.setTimeout(()=>window.NoahsAudio?.cue('impact'),AWAKEN_FLASH);
      window.setTimeout(()=>el.remove(),AWAKEN_MS+60);
    },k*AWAKEN_MS));
  }
  const animal=window.NoahsRoster.ANIMALS;
  const MOVES=Object.freeze(Object.fromEntries(window.NoahsRoster.ids.map(
    id=>[id,animal[id].moves])));
  function current(){return battle?.getState()||null;}
  function screen(){return window.__arkade?.getScreen();}
  function open(){window.__arkade?.openScreen('BATTLE_PLAY');}
  function stopTimer(){
    if(interval!==null){cancelAnimationFrame(interval);interval=null;}
  }
  function start({mode,picks,cpuAim=.3}){
    // the solo CPU fights with its own fitting deck (cards-core CPU_DECKS)
    const modifiers=picks.map((animalId,i)=>
      mode==='SOLO'&&i===1?(window.ArkadeCardsCore?.cpuModifiers?.(animalId)||{}):
        (window.NoahsCards?.getModifiers(i,animalId)||{}));
    // solo: a ladder of three opponents (roster-core), each with its own deck
    // and tier (rookie / rival / boss)
    const roster=window.NoahsRoster;
    const ladder=mode==='SOLO'&&roster?.ladderOf?roster.ladderOf(picks[0]):null;
    const tiered=(id,bout)=>{
      const m=window.ArkadeCardsCore?.cpuModifiers?.(id)||{};
      const tier=ladder?.[bout-1]?.tier;
      return {...m,effects:(m.effects||[]).map(e=>e.kind==='stat'?{...e,...roster.tierStats(e,tier)}:e)};
    };
    battle=matchApi.createMatch({mode,picks,modifiers,cpuAim,
      opponents:ladder?ladder.map(l=>l.id):null,modifiersFor:ladder?tiered:null});
    matchReward=null;rewardClaimed=false;
    slotIndex=0;
    open();
  }
  // A player's reel strip (a card can add faces or swap the power strip).
  function activeValues(player){
    const s=current();
    if(!s)return null;
    const phase=s.phase==='ATTACK'?'ATTACK':'POWER';
    const p=Number.isInteger(player)?player:s.actor||0;
    return battle?.reel?.(p,phase)||(phase==='ATTACK'?api.TECHNIQUES:api.POWERS);
  }
  const bothValues=()=>[activeValues(0),activeValues(1)];
  // strip + marks (All Big / Zero faces) + jammed, for painting the reel
  function reelInfo(player){
    const s=current();if(!s)return null;
    return battle?.reelInfo?.(player,s.phase==='ATTACK'?'ATTACK':'POWER')||null;
  }
  const reducedMotion=()=>Boolean(window.__arkade?.getSettings?.()?.reducedMotion||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const effectsOf=(s,i,kind)=>(s.modifiers?.[i]?.effects||[]).filter(e=>e.kind===kind);
  function levelOf(s,i,t){const st=effectsOf(s,i,'stat')[0];return st?.[t]||3;}
  function valueNow(){return activeValues()?.[slotIndex%activeValues().length];}
  function token(value){
    return value==='MARK'?'✦':String(value??'—');
  }
  function flowPhase(s){return s?.phase==='ATTACK'?'TYPE_SPIN':'NUMBER_SPIN';}
  function flowStateKey(s){return [s.session?.bout,s.round,s.phase,s.tieCharge].join(':');}
  function ensureFlow(s,now){
    const key=flowStateKey(s);
    if(flow&&flowKey===key)return flow;
    flowKey=key;flowAt=now;committing=false;
    const phase=flowPhase(s),info=[0,1].map(p=>reelInfo(p)||{});
    // per-player cadence (tiebreak reroll faster, a jammed reel faster still)
    const stepMs=[0,1].map(p=>flowApi.stepFor?flowApi.stepFor(phase,{tie:s.tieCharge>0,jammed:info[p].jammed}):flowApi.STEP_MS);
    // the stakes beat: both picked attacks shown before the first number spin
    // a tie: the plates bump and fly back out before the reroll
    // ── round flow ── a bout opens on the big ROUND n banner; the reels come up and go
    // live after it (arcade Brown Bear 10.6-12.0 s). Display + a hold: rules unchanged.
    const lead=phase!=='NUMBER_SPIN'?(s.round===1&&s.tieCharge===0&&!reducedMotion()?(flowApi.ROUND_LEAD_MS||0):0):s.tieCharge===0?(flowApi.STAKES_MS||0):
      (reducedMotion()?300:(flowApi.TIE_LEAD_MS||0));
    flow=flowApi.start({mode:s.mode,phase,seed:s.round*3+s.tieCharge,stepMs,lead});
    return flow;
  }
  // "✦ CHANCE!" over a player's power reel as its spin goes live on a chance
  // round (our own stamp, ~900 ms; reduced motion: the badge, still, briefly).
  // Driven from the flow clock so a re-render mid-flash resumes it, not replays it.
  const CHANCE_MS=900;
  let chanceSeen={key:'',at:[null,null],cued:false};
  function chanceFlash(s,i,chance,box){
    if(chanceSeen.key!==flowKey)chanceSeen={key:flowKey,at:[null,null],cued:false};
    const col=box.closest('.fight-col')||box.parentElement;
    let el=col?.querySelector(':scope > .fight-chance');
    // the first live frame of a fresh (not tiebreak) number spin
    if(chance&&chanceSeen.at[i]==null&&flow.elapsed>=0&&!(s.tieCharge>0)){
      chanceSeen.at[i]=performance.now();
      if(!chanceSeen.cued){chanceSeen.cued=true;window.NoahsAudio?.cue('chance');}
    }
    const age=chanceSeen.at[i]==null?Infinity:performance.now()-chanceSeen.at[i];
    if(!chance||age>=CHANCE_MS){el?.remove();return;}
    if(!el&&col){
      el=document.createElement('span');
      el.className='fight-chance'+(reducedMotion()?' is-static':'');
      el.setAttribute('role','status');
      el.innerHTML='<i class="fight-chance-burst" aria-hidden="true"></i><b><em aria-hidden="true">✦</em>CHANCE!</b>';
      el.style.setProperty('--age',`-${Math.round(age)}ms`);
      col.append(el);
    }
  }
  function paintFlow(){
    const s=current();
    if(!flow||!s||!activeValues(0))return;
    ui.querySelector('.combat-panel')?.toggleAttribute('data-stakes',Boolean(flowApi.inStakes?.(flow))&&!(s.tieCharge>0));
    // the tie clash: coin and its line stay away until the reroll starts
    ui.querySelector('.combat-panel')?.toggleAttribute('data-tie-lead',Boolean(flowApi.inStakes?.(flow))&&s.tieCharge>0);
    for(const i of [0,1]){
      const box=ui.querySelector('[data-reel-player="'+i+'"]')||ui.querySelector('[data-reel-cpu="'+i+'"]');
      if(!box)continue;
      // the solo CPU's reel is the same drum, painted from the same clock (no locks, no stamps)
      const cpuDrum=box.hasAttribute('data-reel-cpu');
      const values=activeValues(i),info=reelInfo(i),rawMarks=info?.marks||[];
      // a CHANCE round (the ✦ is on this power strip this round): only when the
      // engine says so; an older engine (no `chance` field) shows nothing
      const chance=s.phase==='POWER'&&info?.chance===true;
      const marks=rawMarks.map(m=>m==='chance'&&!chance?'':m);
      box.classList.toggle('is-jammed',Boolean(info?.jammed));
      if(!cpuDrum){box.classList.toggle('is-chance',chance);
        chanceFlash(s,i,chance,box);}
      const v=flowApi.view({...flow,elapsed:Math.max(0,flow.elapsed)},i,values);
      const at=v.index%values.length;
      // Drum roll: each new symbol slides down into the window from above
      // (the old one leaves below), restarted on every step of the reel.
      if(box.dataset.at!==String(at)){
        const first=box.dataset.at===undefined;box.dataset.at=String(at);
        if(!first&&v.spinning){box.classList.remove('is-rolling');void box.offsetWidth;box.classList.add('is-rolling');}
      }
      const cur=box.querySelector('[data-reel-current],[data-drum-current]');
      if(cur){cur.textContent=token(values[at]);cur.dataset.mark=values[at]==='MARK'?'true':'false';cur.dataset.v=String(values[at]);cur.dataset.face=marks[at]||'';}
      const prev=box.querySelector('[data-reel-prev],[data-drum-prev]'),nxt=box.querySelector('[data-reel-next],[data-drum-next]');
      const pi=(at+values.length-1)%values.length,ni=(at+1)%values.length;
      if(prev){prev.textContent=token(values[pi]);prev.dataset.face=marks[pi]||'';}
      if(nxt){nxt.textContent=token(values[ni]);nxt.dataset.face=marks[ni]||'';}
      const colEl=box.closest('.fight-col');
      // the drum turns DOWNWARD (arcade: the tile above is the next one), so the
      // tile over the window is the next symbol and the one under it the last
      if(colEl){const u=colEl.querySelector('[data-nb-up]'),d=colEl.querySelector('[data-nb-down]');
        if(u){u.textContent=token(values[ni]);u.dataset.v=String(values[ni]);u.dataset.face=marks[ni]||'';}
        if(d){d.textContent=token(values[pi]);d.dataset.v=String(values[pi]);d.dataset.face=marks[pi]||'';}}
      // continuous roll: where this step is in its cell (-.5 … +.5; the symbol is
      // centred mid-step, so the one nearest the middle is the one a stop takes)
      const stepMs=flow.stepMs?.[i]||flowApi.STEP_MS,live=v.spinning&&flow.elapsed>=0;
      // eased so the symbol dwells near the middle of the window and hurries across the frame
      const lin=live&&!reducedMotion()?(Math.max(0,flow.elapsed)%stepMs)/stepMs-.5:0;
      const roll=Math.sign(lin)*Math.pow(Math.abs(2*lin),1.7)/2;
      box.style.setProperty('--roll',roll.toFixed(3));
      if(colEl)colEl.style.setProperty('--roll',roll.toFixed(3));
      if(!cpuDrum)box.classList.toggle('is-shuttered',v.shutter);
      box.classList.toggle('is-spinning-live',live);
    }
  }
  function lockPlayer(player){
    if(window.NoahsArena3D?.getReviewState?.()?.active)return;
    const s=current();
    if(!flow||!s||screen()!=='BATTLE_PLAY'||!['ATTACK','POWER'].includes(s.phase))return;
    const before=flow.locks[player];
    flow=flowApi.lock(flow,player,bothValues());
    if(flow.locks[player]!=null&&before==null){
      window.NoahsAudio?.cue('arcadeStop');
      paintFlow();
      if(flow.ready)commitSoon();
    }
  }
  // ── round flow ── Both spin close-ups play before the plates meet (arcade:
  // 1.7 s on each animal from the moment the power reels start, every round:
  // Brown Bear 15.53 / 36.47 / 77.43 / 114.63 s; the player there locked
  // during the second one). A quick lock holds its stopped reels until the 3D
  // arena's second close-up has run; nothing about the pick or the result
  // changes. Not on a tie reroll, under reduced motion, or without the 3D
  // close-ups.
  let commitWait=0;
  function commitSoon(){
    if(committing||!flow?.ready)return;
    const s=current();
    const left=s?.phase==='POWER'&&!(s.tieCharge>0)&&!reducedMotion()?Number(window.NoahsArena3D?.spinLeft?.())||0:0;
    if(left>30){
      if(!commitWait){const key=flowKey;commitWait=window.setTimeout(()=>{commitWait=0;if(flowKey===key)commitFlow();},Math.min(left,3600));}
      return;
    }
    commitFlow();
  }
  // ── end round flow ──
  function commitFlow(){
    if(committing||!flow?.ready)return;
    committing=true;stopTimer();
    const s=current(),before=s.phase;
    let result=null;
    for(const c of flowApi.commits(flow))result=battle.stop(c.value);
    const event=result?.lastEvent;
    const newHit=event?.kind==='HIT'&&before==='POWER'&&result.phase!=='POWER';
    if(newHit)window.NoahsAudio?.cue('cinemaIntro');
    else if(before==='POWER'&&event?.kind==='TIE')window.NoahsAudio?.cue('tie');
    open();
    window.dispatchEvent(new CustomEvent('arkade:reelstop',{
      detail:{phase:before,value:flow.locks[0],actor:0,round:s.round,hit:newHit}
    }));
  }
  function updateReel(){
    if(flowApi&&flow){paintFlow();return;}
    const values=activeValues();
    if(!values)return;
    const index=slotIndex%values.length;
    const node=ui.querySelector('[data-combat-current]');
    const prev=ui.querySelector('[data-combat-prev]');
    const next=ui.querySelector('[data-combat-next-value]');
    if(node){
      node.textContent=token(values[index]);
      node.dataset.mark=values[index]==='MARK'?'true':'false';
      node.classList.remove('ark-reel-tick');
      if(!window.__arkade?.getSettings()?.reducedMotion &&
         !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        void node.offsetWidth;
        node.classList.add('ark-reel-tick');
      }
    }
    if(prev)prev.textContent=token(values[(index+values.length-1)%values.length]);
    if(next)next.textContent=token(values[(index+1)%values.length]);
  }
  function paused(){
    // Never run the clock or advance while the player is in a setup dialog,
    // a non-scoring film review, or the Forestfall movie.
    return Boolean(document.querySelector('.ark-fbx-dialog:not([hidden])')||
      window.NoahsArena3D?.getReviewState?.()?.active||
      window.NoahsForestfall?.getStatus?.()?.playing||document.hidden);
  }
  function countdownStateKey(s){return [s.session?.bout,s.round,s.phase,s.actor,s.tieCharge].join(':');}
  function updateCountdown(now){
    const s=current();
    const node=ui.querySelector('[data-combat-countdown]');
    if(!s||!['ATTACK','POWER'].includes(s.phase)){if(node)node.hidden=true;return false;}
    const key=countdownStateKey(s);
    if(key!==countdownKey){countdownKey=key;countdownLeft=COUNTDOWN_MS;countdownAt=now;lastShownSecond=-1;}
    if(paused()){countdownAt=now;}
    // cap each frame's share: a long main-thread stall (e.g. parsing a 3D model) never eats the clock
    else{countdownLeft-=Math.min(100,Math.max(0,now-countdownAt));countdownAt=now;}
    const secs=Math.max(0,Math.ceil(countdownLeft/1000));
    if(node){
      node.hidden=false;
      if(secs!==lastShownSecond){
        lastShownSecond=secs;
        node.querySelector('b').textContent=String(secs);
        node.dataset.urgent=secs<=3?'true':'false';
        // the coin's number pops on every second
        node.classList.remove('is-tick');void node.offsetWidth;node.classList.add('is-tick');
        node.style.setProperty('--left',String(Math.max(0,countdownLeft/COUNTDOWN_MS)));
        if(secs<=3&&secs>0)window.NoahsAudio?.cue('reelTick');
      }else node.style.setProperty('--left',String(Math.max(0,countdownLeft/COUNTDOWN_MS)));
    }
    if(countdownLeft<=0){countdownKey='';stopSlot();return true;}
    return false;
  }
  function scheduleAdvance(){
    const s=current();
    if(!s||s.phase!=='RESULT'||screen()!=='BATTLE_PLAY'){advanceKey='';return;}
    const key=countdownStateKey(s);
    if(advanceKey!==key){advanceKey=key;advanceSince=performance.now();filmDoneAt=0;}
    if(advanceTimer)return;
    const tick=()=>{
      advanceTimer=0;
      const st=current();
      if(!st||st.phase!=='RESULT'||screen()!=='BATTLE_PLAY'||countdownStateKey(st)!==advanceKey){advanceKey='';return;}
      const waited=performance.now()-advanceSince;
      const cine=window.NoahsCinematics?.getState?.();
      const filmDone=!cine||cine.done;
      if(filmDone&&!filmDoneAt){
        filmDoneAt=performance.now();
        // a trait this hit woke up gets its beat before the next round
        const wake=!reducedMotion()&&api.traitAwakens?api.traitAwakens(st):[];
        if(wake.length&&awaken?.key!==advanceKey){awaken={key:advanceKey,slots:wake,start:filmDoneAt+RESULT_HOLD_MS};
          window.setTimeout(()=>playAwaken(st,wake),RESULT_HOLD_MS);}
      }
      const held=filmDoneAt?performance.now()-filmDoneAt:0;
      if(paused()){advanceSince=performance.now()-Math.min(waited,ADVANCE_MIN_MS);if(filmDoneAt)filmDoneAt=performance.now();}
      // The safety cap is for a film that never reports done, not a slow
      // one: while the film clock is still moving, keep pushing it back.
      else if(!filmDone&&cine&&cine.elapsed!==lastFilmElapsed){lastFilmElapsed=cine.elapsed;
        if(waited>ADVANCE_MAX_MS-2000)advanceSince=performance.now()-(ADVANCE_MAX_MS-2000);}
      else if((filmDone&&held>=RESULT_HOLD_MS+(awaken?.key===advanceKey?awakenTotal():0)&&waited>=ADVANCE_MIN_MS)||waited>=ADVANCE_MAX_MS+awakenTotal()){next();return;}
      advanceTimer=window.setTimeout(tick,120);
    };
    advanceTimer=window.setTimeout(tick,120);
  }
  function frame(time){
    if(screen()!=='BATTLE_PLAY'||document.hidden){interval=null;return;}
    const values=activeValues();
    if(!values){interval=null;return;}
    if(flowApi&&flow){
      const s=current();
      // cap each frame's share: a long main-thread stall never eats the clock
      const dt=paused()?0:Math.min(100,Math.max(0,time-flowAt));flowAt=time;
      const ms=flow.stepMs?.[0]||flowApi.STEP_MS;
      const step=Math.floor(Math.max(0,flow.elapsed)/ms);
      flow=flowApi.tick(flow,dt,bothValues());
      if(Math.floor(Math.max(0,flow.elapsed)/ms)!==step&&step%3===0)window.NoahsAudio?.cue('reelTick');
      paintFlow();
      const node=ui.querySelector('[data-combat-countdown]');
      if(node){
        node.hidden=false;
        const secs=flowApi.secondsLeft({...flow,elapsed:Math.max(0,flow.elapsed)});
        if(secs!==lastShownSecond){
          lastShownSecond=secs;node.querySelector('b').textContent=String(secs);
          node.dataset.urgent=secs<=2?'true':'false';
          if(secs<=3&&secs>0)window.NoahsAudio?.cue('reelTick');
        }
        node.style.setProperty('--left',String(Math.max(0,1-Math.max(0,flow.elapsed)/flowApi.LIMIT_MS)));
      }
      if(flow.ready){commitSoon();if(committing)return;}
      if(s)interval=requestAnimationFrame(frame);
      return;
    }
    // Derive the reel from elapsed time, not frame count. An overloaded
    // phone cannot silently make the power slot run at a different speed.
    const next=reelOffset+Math.floor(Math.max(0,time-reelStart)/REEL_STEP_MS);
    if(next!==slotIndex){
      slotIndex=next;updateReel();
      // A gentle cabinet ratchet every third step, not an exhausting beep
      // on every frame. Audio still respects the user's mute/SFX settings.
      if(next%3===0)window.NoahsAudio?.cue('reelTick');
    }
    if(updateCountdown(time))return;
    interval=requestAnimationFrame(frame);
  }
  function syncTimer(){
    stopTimer();
    scheduleAdvance();
    const s=current();
    if(screen()!=='BATTLE_PLAY'||!s||!['ATTACK','POWER'].includes(s.phase)||document.hidden)return;
    if(flowApi){
      ensureFlow(s,performance.now());lastShownSecond=-1;
      paintFlow();interval=requestAnimationFrame(frame);return;
    }
    reelOffset=(s.round+s.actor*2+(s.phase==='POWER'?1:0)+s.tieCharge)%activeValues().length;
    reelStart=performance.now();
    slotIndex=reelOffset;
    updateReel();
    updateCountdown(reelStart);
    interval=requestAnimationFrame(frame);
  }
  function stopSlot(player,{skipStakes=false}={}){
    if(flowApi){
      const s=current();
      if(s&&['ATTACK','POWER'].includes(s.phase))ensureFlow(s,performance.now());
      // scripts (window.NoahsCombat.stopSlot) do not sit through the stakes beat
      if(skipStakes&&flow&&flowApi.inStakes?.(flow))flow=Object.freeze({...flow,elapsed:0});
      // No player given (stop button, scripts): the first human still spinning.
      if(!Number.isInteger(player))player=flow?.locks?.[0]==null||s?.mode!=='DUEL'?0:1;
      lockPlayer(player);return;
    }
    // Film rehearsal is intentionally separate from the scored slot battle.
    if(window.NoahsArena3D?.getReviewState?.()?.active)return;
    const s=current();
    if(!s||screen()!=='BATTLE_PLAY'||!['ATTACK','POWER'].includes(s.phase))return;
    const value=valueNow();
    if(value===undefined)return;
    stopTimer();
    const before=s.phase;
    const result=battle.stop(value);
    const event=result.lastEvent;
    const newHit=event?.kind==='HIT'&&
      (before==='POWER'&&result.phase!=='POWER');
    if(newHit)window.NoahsAudio?.cue('cinemaIntro');
    else if(before==='POWER'&&event?.kind==='TIE')window.NoahsAudio?.cue('tie');
    else window.NoahsAudio?.cue('arcadeStop');
    open();
    window.dispatchEvent(new CustomEvent('arkade:reelstop',{
      detail:{phase:before,value,actor:s.actor,round:s.round,hit:newHit}
    }));
    const snap=ui.querySelector('.combat-controls')||ui.querySelector('.combat-battlefield');
    if(snap){
      const flash=document.createElement('div');
      flash.className='ark-reel-snap';
      flash.textContent=(before==='ATTACK'?'ATTACK':'POWER')+'  '+token(value)+'  LOCKED';
      flash.setAttribute('aria-hidden','true');snap.append(flash);
      window.setTimeout(()=>flash.remove(),520);
    }
  }
  function next(){
    if(current()?.phase!=='RESULT')return;
    battle.nextRound();
    window.NoahsAudio?.cue('move');
    open();
  }
  // Between bouts the arcade wipes to white under its gold crest (Brown Bear
  // y36Y_Ue2Pr0 247 s); ours is the Arkade "A" crest in a gold sunburst.
  function boutWipe(){
    document.querySelector('.ark-bout-wipe')?.remove();
    const el=document.createElement('div');
    el.className='ark-bout-wipe'+(reducedMotion()?' is-reduced':'');el.setAttribute('aria-hidden','true');
    const rays=Array.from({length:16},(_,i)=>`<path d="M100 100 L${(100+96*Math.cos((i*22.5-4)*Math.PI/180)).toFixed(1)} ${(100+96*Math.sin((i*22.5-4)*Math.PI/180)).toFixed(1)} L${(100+96*Math.cos((i*22.5+4)*Math.PI/180)).toFixed(1)} ${(100+96*Math.sin((i*22.5+4)*Math.PI/180)).toFixed(1)}Z"/>`).join('');
    el.innerHTML=`<svg class="ark-bout-crest" viewBox="0 0 200 200">
      <defs><linearGradient id="arkWipeGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#f2b81c"/><stop offset="1" stop-color="#a8620a"/></linearGradient></defs>
      <g class="ark-bout-rays" fill="url(#arkWipeGold)" stroke="#6a3a04" stroke-width="2">${rays}</g>
      <circle cx="100" cy="100" r="50" fill="#0b1a2a" stroke="url(#arkWipeGold)" stroke-width="9"/>
      <circle cx="100" cy="100" r="40" fill="none" stroke="#d4b477" stroke-width="2"/>
      <path d="M76 124 100 74 124 124 M86 108H114" fill="none" stroke="url(#arkWipeGold)" stroke-width="11" stroke-linejoin="bevel"/>
    </svg>`;
    document.body.appendChild(el);
    setTimeout(()=>el.remove(),reducedMotion()?500:1400);
  }
  function nextBout(){
    if(current()?.phase!=='FINISHED'||current()?.session.complete)return;
    boutWipe();
    battle.nextBout();
    window.NoahsAudio?.cue('reveal');
    open();
  }
  function rematch(){
    if(!battle)return;
    matchReward=null;rewardClaimed=false;battle.reset();open();
  }
  // Developer tools (film review, 3D setup, Forestfall) live in a drawer,
  // closed by default so they never sit over the arena; remembered locally.
  // In-memory only: a drawer left open once (to load the 3D files) must not
  // keep five buttons over every later match. It also closes itself as soon
  // as one of its tools is used.
  let devOn=false;
  function devOpen(){return devOn;}
  function setDevOpen(on){devOn=Boolean(on);}
  function actorLabel(s){return s.mode==='SOLO'&&s.actor===1?'CPU':'PLAYER '+(s.actor+1);}
  function actorName(s,i){return s.mode==='SOLO'&&i===1?'CPU':'PLAYER '+(i+1);}
  // Health drains from its previous width (paused by CSS while the attack
  // film plays, so it drains when the HUD returns at the landing).
  let prevPct=[100,100],prevBattle=null;
  // Arcade-scale numbers on screen (display only; rules use the small values).
  const SHOW=n=>Math.round(n*(window.NoahsCinematicCore?.DISPLAY_SCALE||1));
  const titleCase=t=>String(t||'').toLowerCase().replace(/(^|[\s-])\p{L}/gu,c=>c.toUpperCase());
  function hud(s,i){
    const f=s.animals[i],a=animal[f.id];
    const remaining=Math.round(f.hp/f.maxHp*100);
    if(prevBattle!==battle){prevBattle=battle;prevPct=[100,100];}
    // The struck side keeps its pre-hit health (number and bar) until the
    // attack film lands; combat-cinematics then releases the drain.
    const e=s.lastEvent,struck=e?.kind==='HIT'&&e.defender===i&&['RESULT','FINISHED'].includes(s.phase);
    const before=struck?Math.min(f.maxHp,e.hpBefore??(f.hp+(e.damage||0))):f.hp;
    const held=struck?Math.round(before/f.maxHp*100):prevPct[i];prevPct[i]=remaining;
    // a Resurrection refills from 0 (the bar drains to 0 first, see data-hp-ko)
    const from=struck&&e.resurrected?0:held;
    // Arcade layout (our own drawing): a green "Health" flame tab, whose
    // animal, its name, a long bar draining toward the outer edge, and the
    // health number on an orange flame plate under it.
    const who=s.mode==='SOLO'?(i===0?'Your animal':'Opponent animal'):`Player ${i+1}`;
    return `<div class="ark-arena-hud-player ark-arena-hud-player-${i}" aria-label="${actorName(s,i)} ${a.label}, ${SHOW(f.hp)} of ${SHOW(f.maxHp)} health">
      <div class="ark-hud-nameplate">
        <span class="ark-hud-badge" aria-hidden="true">Health</span>
        <span class="ark-hud-who"><span class="ark-hud-side" data-actor="${actorName(s,i)}">${who}</span>
        <strong style="--chars:${Math.max(8,String(a.label).length)}">${titleCase(a.label)}</strong></span>${trait(s,i)}
      </div>
      <div class="ark-hud-meter${struck?' is-struck':''}" aria-hidden="true"><span style="--held:${held}%;--from:${from}%;width:${remaining}%"></span></div>
      <div class="ark-hud-plate"><span class="ark-hud-plate-label" aria-hidden="true">Total Strength</span><b class="ark-hud-strength" aria-label="Total strength ${totalStrength(s,i)}">${totalStrength(s,i)}</b>
      <span class="ark-hud-health-value${struck?' is-struck':''}">${struck?`<i class="hp-before">${SHOW(before)}</i><i class="hp-zero">0</i>`:''}<i class="hp-after">${SHOW(f.hp)}</i><s class="hp-max"> / ${SHOW(f.maxHp)}</s></span></div>
      ${s.regen?.[i]&&s.phase==='ATTACK'?`<span class="ark-hud-heal" role="status">+${SHOW(s.regen[i].heal)} ${s.regen[i].name}</span>`:''}
      ${stakes(s,i)}
      ${statRows(s,i)}
      <div class="ark-hud-techniques" aria-hidden="true">
        ${['G','T','P'].map(t=>`<span${s.selected[i].technique===t?' class="is-picked"':''}>${t} ${s.selected[i].technique===t?'◆':'·'}</span>`).join('')}
        <span>${s.selected[i].power==='MARK'?'✦':token(s.selected[i].power)}</span>
      </div>
    </div>`;
  }
  // The arcade calls the deciding bout FINAL ROUND (TiedAKanimation): the
  // last bout of a solo run, or a duel at one win each.
  function finalBout(s){
    const se=s.session;if(!se||!se.goal)return false;
    return se.mode==='SOLO'?se.bout>=se.goal:se.wins?.every(n=>n===se.goal-1);
  }
  // The arcade's orange plate shows the animal's TOTAL STRENGTH (its card's
  // Guts + Technique + Power, 15 = 10 000), display only; health is the bar.
  function totalStrength(s,i){
    const st=s.modifiers?.[i]?.effects?.find(e=>e.kind==='stat')||
      window.ArkadeCardsCore?.CARDS?.find(c=>c.animalId===s.animals[i].id)?.stats;
    if(!st)return '????';
    return String(window.NoahsRoster?.strengthOf?.(st)??Math.round((st.G+st.T+st.P)/15*100)*100);
  }
  // The arcade's three strength rows: an emblem per attack type and a blue
  // segment bar for how strong this animal is at it (its card's stats, 1-5).
  function statRows(s,i){
    if(!['ATTACK','POWER'].includes(s.phase))return '';
    const st=s.modifiers?.[i]?.effects?.find(e=>e.kind==='stat')||
      window.ArkadeCardsCore?.CARDS?.find(c=>c.animalId===s.animals[i].id)?.stats;
    if(!st)return '';
    const name={G:'Guts',T:'Technique',P:'Power'};
    return `<div class="ark-hud-stats" aria-label="${['G','T','P'].map(t=>name[t]+' '+st[t]+' of 5').join(', ')}">
      ${['G','T','P'].map(t=>`<div class="ark-stat ark-stat-${t}"${s.modifiers?.[i]?.special===t?' data-special="true" title="Special skill"':''}><i class="ark-stat-icon" aria-hidden="true">${t}</i><b aria-hidden="true">${
        Array.from({length:5},(_,k)=>`<u${k<st[t]?' class="on"':''}></u>`).join('')}</b></div>`).join('')}
    </div>`;
  }
  // Each animal's trait, lit while it is in effect (or armed).
  function trait(s,i){
    const f=s.animals[i],o=s.animals[1-i],ps=api.PASSIVES?.[f.id];if(!ps)return '';
    const lit=(hp,ohp,big)=>ps.id==='desperation'?hp>0&&hp<=f.maxHp*ps.below:
      ps.id==='bloodthirst'?ohp>0&&ohp<o.maxHp*ps.below:Boolean(big);
    const on=lit(f.hp,o.hp,s.allBig?.[i]);
    // Before the hit's film lands the HUD still shows pre-hit health, so a
    // trait this hit switches on waits for the drain (is-on-after, CSS).
    const e=s.lastEvent,hit=e?.kind==='HIT'&&['RESULT','FINISHED'].includes(s.phase);
    const pre=hit?lit(e.defender===i?e.hpBefore:f.hp,e.defender===1-i?e.hpBefore:o.hp,
      ps.id==='surge'?!(e.surge?.player===i)&&s.allBig?.[i]:null):on;
    const cls=on&&pre?' is-on':on?' is-on-after':'';
    return `<em class="ark-hud-trait${cls}" title="${ps.text}">${ps.name}</em>`;
  }
  // The stakes: once both attacks are locked, each side's move and level.
  function stakes(s,i){
    const t=s.selected[i].technique;
    if(!t||!['POWER','RESULT','FINISHED'].includes(s.phase))return '';
    // the Miracle card's name on the M face; the special skill with its own
    // Strong card is the ULTIMATE
    const m=s.modifiers?.[i]||{};
    const ult=t!=='M'&&m.special===t&&m.strongTechnique===t;
    const move=t==='M'?(m.miracleName||'MIRACLE'):ult?(m.ultimateName||MOVES[s.animals[i].id]?.S):MOVES[s.animals[i].id]?.[t]||TECH_LABEL[t];
    return `<div class="ark-hud-stakes" data-tech="${t}"${ult?' data-ultimate="true"':''} role="status"><b>${t==='M'?'MIRACLE':ult?'ULTIMATE':'LV.'+levelOf(s,i,t)}</b> ${move}</div>`;
  }
  // Slot modifiers on this side's number reel, as pills above it.
  function pills(s,i){
    const out=[],power=s.phase==='POWER',t=s.selected[i].technique;
    if(s.jammed?.[i])out.push(['jam','SLOT JAMMER']);
    if(s.allBig?.[i]||(power&&s.tieCharge>0&&effectsOf(s,i,'bigOnTie').length))out.push(['big','ALL BIG']);
    if(power&&!s.doubleUsed?.[i]&&effectsOf(s,i,'double').some(e=>e.technique===t))out.push(['double','ALL DOUBLING ×2']);
    if(power&&effectsOf(s,i,'zero').length)out.push(['zero','ZERO REVERSAL']);
    if(!out.length||!['ATTACK','POWER'].includes(s.phase))return '';
    // a zero-size anchor beside the reels carries them (the P2 side box is unpositioned)
    return `<span class="fight-pill-anchor"><span class="fight-pills" role="status" aria-label="Slot modifiers">${out.map(([k,l])=>`<span class="fight-pill" data-pill="${k}">${l}</span>`).join('')}</span></span>`;
  }
  function arenaHUD(s){
    return `<header class="ark-arena-hud" aria-label="Battle status">
      ${hud(s,0)}
      <div class="ark-arena-hud-center" aria-label="Bout ${s.session.bout}, exchange ${s.round}">
        <span>NOAH'S ARKADE</span>
        <b>${finalBout(s)?'FINAL ROUND':'ROUND\u00a0'+s.session.bout}</b>
      </div>
      ${hud(s,1)}
    </header>`;
  }
  function fighter(s,i){
    const f=s.animals[i];
    const a=animal[f.id];
    const selected=s.selected[i];
    const hit=s.lastEvent?.kind==='HIT'&&['RESULT','FINISHED'].includes(s.phase)?
      s.lastEvent:null;
    const feedback=hit?(hit.attacker===i?'combat-striker':'combat-struck'):'';
    const motion=window.NoahsRoster.motionFor(f.id,
      !hit?{reaction:'idle'}:hit.attacker===i?
        {technique:hit.technique,special:hit.special}:
        {reaction:f.hp===0?'knockout':'hit'});
    return `<div class="combat-fighter ${feedback}" data-animal-id="${f.id}"
      data-motion="${motion.id}" data-motion-kind="${motion.kind}"
      data-motion-source="${motion.file||motion.move}">
      <div class="combat-fighter-head"><span>${actorName(s,i)}</span><strong>${SHOW(f.hp)} / ${SHOW(f.maxHp)}</strong></div>
      <div class="combat-hp" role="progressbar" aria-label="${a.label} health" aria-valuemin="0" aria-valuemax="${f.maxHp}" aria-valuenow="${f.hp}">
        <span style="width:${Math.round(100*f.hp/f.maxHp)}%"></span>
      </div>
      <img class="combat-fighter-art" src="${a.art}" alt="" loading="eager">
      <strong class="combat-animal-name">${a.label}</strong>
      <div class="combat-selections"><span>ATTACK <b>${selected.technique||'?'}</b></span><span>POWER <b>${token(selected.power)}</b></span></div>
      <div class="combat-card-loadout">
        <span>STRONG: ${s.modifiers?.[i]?.strongName||'NONE'}</span>
        <span>MIRACLE: ${s.modifiers?.[i]?.miracleName||'NONE'}</span>
      </div>
    </div>`;
  }
  function results(s){
    const e=s.lastEvent;
    if(!e)return '';
    if(e.kind==='TIE')return `<div class="combat-message" role="status"><strong>POWER TIE</strong>
      <span>Reroll the yellow power slot. Tiebreak charge +${e.charge}; no health lost.</span></div>`;
    const move=e.miracle?(e.miracleName||'MIRACLE'):e.ultimate?(e.ultimateName||MOVES[s.animals[e.attacker].id]?.S):MOVES[s.animals[e.attacker].id]?.[e.special?'S':e.technique]||e.attackName;
    return `<div class="combat-message" role="status">
      <strong>${actorName(s,e.attacker)} — ${move}${e.miracle?' · MIRACLE':e.special?' ✦ SPECIAL':''}</strong>
      <span>${SHOW(e.damage)} damage dealt to ${actorName(s,e.defender)} · ${SHOW(e.remainingHp)} HP remains
      ${e.charge?' · TIE CHARGE '+e.charge:''}</span>
      ${e.strongBonus||e.miracleBonus?`<span class="combat-card-bonus">CARD BOOST ${e.strongBonus?'+ '+e.strongBonus+' STRONG':''}
        ${e.miracleBonus?'+ '+e.miracleBonus+' MIRACLE':''}</span>`:''}</div>`;
  }
  // ── Fight deck: both players' attack + power slots, always on screen ──
  const TECH_LABEL={G:'GUTS',T:'TECHNIQUE',P:'POWER',M:'MIRACLE'};
  function slot(s,i,type){
    const sel=s.selected[i],val=type==='ATTACK'?sel.technique:sel.power;
    const live=flowApi?s.phase===type&&val===null&&!(s.mode==='SOLO'&&i===1):
      s.phase===type&&s.actor===i&&val===null&&!(s.mode==='SOLO'&&i===1);
    const kind=type==='ATTACK'?'attack':'power';
    const cap=type==='ATTACK'?'ATTACK':'POWER';
    if(live&&flowApi)return `<button type="button" class="combat-reel fight-slot fight-slot-${kind} is-live" aria-label="${actorName(s,i)} ${type==='ATTACK'?'attack':'power'} reel: tap to lock" data-reel-type="${s.phase}" data-reel-player="${i}">
        <span class="combat-reel-neighbor" data-reel-prev aria-hidden="true">—</span>
        <span data-reel-current aria-live="off">—</span>
        <span class="combat-reel-neighbor" data-reel-next aria-hidden="true">—</span>
        <span class="fight-shutter" aria-hidden="true">LOCKED</span>
        <em class="fight-slot-cap">${cap}</em></button>`;
    if(live)return `<div class="combat-reel fight-slot fight-slot-${kind} is-live" aria-label="${type==='ATTACK'?'Attack':'Power'} slot" data-reel-type="${s.phase}">
        <span class="combat-reel-neighbor" data-combat-prev aria-hidden="true">—</span>
        <span data-combat-current aria-live="off">${token(valueNow())}</span>
        <span class="combat-reel-neighbor" data-combat-next-value aria-hidden="true">—</span>
        <div class="ark-reel-lamps" aria-hidden="true">${Array.from({length:8},(_,k)=>'<i style="--lamp:'+k+'"></i>').join('')}</div>
        <em class="fight-slot-cap">${cap}</em></div>`;
    if(val!==null&&val!==undefined)return `<div class="fight-slot fight-slot-${kind} is-locked" data-value="${val}">
        <b>${token(val)}</b><em class="fight-slot-cap">${type==='ATTACK'?TECH_LABEL[val]:cap}</em></div>`;
    // The other side's reel is spinning while this phase is open (CPU or the waiting player).
    if(s.phase===type){
      const strip=(battle?.reel?.(i,type)||(type==='ATTACK'?api.TECHNIQUES:api.POWERS)).map(token);
      // the solo CPU's reel: the same drum as the player's, under its own names
      // (.combat-reel / [data-reel-current] stay unique to the player's control)
      if(flowApi)return `<div class="fight-drum fight-slot fight-slot-${kind} is-live is-cpu${type==='POWER'&&s.jammed?.[i]?' is-jammed':''}" aria-hidden="true" data-reel-cpu="${i}">
        <span class="fight-drum-cell" data-drum-prev>—</span>
        <span class="fight-drum-cell" data-drum-current>—</span>
        <span class="fight-drum-cell" data-drum-next>—</span>
        <span class="fight-shutter"></span><em class="fight-slot-cap">${cap}</em></div>`;
      return `<div class="fight-slot fight-slot-${kind} is-spinning${type==='POWER'&&s.jammed?.[i]?' is-jammed':''}" aria-hidden="true">
        <span class="fight-strip">${[...strip,...strip].map(v=>`<i>${v}</i>`).join('')}</span><em class="fight-slot-cap">${cap}</em></div>`;
    }
    return `<div class="fight-slot fight-slot-${kind} is-empty" aria-hidden="true"><em class="fight-slot-cap">${cap}</em></div>`;
  }
  // The arcade's reels are drums seen through a window: the symbols above and
  // below the current one show as cut-off tiles (TiedAKanimation 6.8-12 s).
  function neighbours(s,i,type){
    const sel=s.selected[i],val=type==='ATTACK'?sel.technique:sel.power;
    if(val===null||val===undefined)return ['',''];
    const strip=battle?.reel?.(i,type)||(type==='ATTACK'?api.TECHNIQUES:api.POWERS);
    const at=strip.indexOf(val);if(at<0)return ['',''];
    return [token(strip[(at+1)%strip.length]),token(strip[(at+strip.length-1)%strip.length])];
  }
  // A locked attack is an emblem that bursts out of its frame (arcade: the tile
  // turns into a big bolt / star / ring, Don Bison pyfDUI6MCqE 8.28-8.55 s).
  // Our own shapes, the HUD's: G ember, T star, P bolt, M orb.
  const EMBLEM_SHAPE={
    G:'<path d="M50 4c7 9 5 15 13 16 9 1 9-7 16-6-2 9 3 14 9 18 6 5 9 12 8 21-2 22-21 40-46 40S5 76 4 53c0-9 3-16 9-21 5-4 9-8 8-17 7 0 8 7 15 6 9-1 6-8 14-17z"/>',
    T:'<path d="M50 2l11 23 24-9-9 24 23 10-23 10 9 24-24-9-11 23-11-23-24 9 9-24L1 50l23-10-9-24 24 9z"/>',
    P:'<path d="M66 2L14 54h27L30 98l56-58H57z"/>',
    M:'<circle cx="50" cy="50" r="45"/>'};
  function emblem(val){
    const shape=EMBLEM_SHAPE[val];if(!shape)return '';
    return `<i class="fight-emblem" data-emblem="${val}" aria-hidden="true"><svg viewBox="-8 -8 116 116" focusable="false">
      <g class="fight-emblem-edge">${shape}</g><g class="fight-emblem-fill">${shape}</g>${val==='M'?'<circle class="fight-emblem-ring" cx="50" cy="50" r="33"/>':''}</svg><b>${val}</b></i>`;
  }
  function col(s,i,type){
    const kind=type==='ATTACK'?'attack':'power';
    const [up,down]=neighbours(s,i,type);
    const locked=type==='ATTACK'?emblem(s.selected[i].technique):'';
    return `<span class="fight-col fight-col-${kind}${locked?' has-emblem':''}" data-col-player="${i}" data-col-type="${type}">
      <i class="fight-nb fight-nb-up" data-nb-up aria-hidden="true" data-v="${up}">${up}</i>${slot(s,i,type)}<i class="fight-nb fight-nb-down" data-nb-down aria-hidden="true" data-v="${down}">${down}</i>${locked}</span>`;
  }
  function side(s,i){
    return `<div class="fight-side fight-side-${i}${i===1?' ark-reel-opponent':''}${(flowApi?!(s.mode==='SOLO'&&i===1):s.actor===i)&&['ATTACK','POWER'].includes(s.phase)?' is-active':''}" aria-label="${actorName(s,i)} slots">
      <span class="fight-side-name">${actorName(s,i)}</span>${pills(s,i)}
      ${col(s,i,'ATTACK')}${col(s,i,'POWER')}</div>`;
  }
  function controls(s){
    if(s.phase==='FINISHED'){
      const complete=s.session.complete;
      const winLabel=complete?
        (s.session.result==='CLEARED'?'THREE-VICTORY RUN COMPLETE':
          s.session.result==='DEFEATED'?'ARCADE RUN OVER':'MATCH WINNER'):
        'BOUT COMPLETE';
      // a cleared solo run: our champion ending (from the arcade's flow, Brown
      // Bear y36Y_Ue2Pr0 512–540 s: praise over the winner, then the world)
      const champion=complete&&s.session.result==='CLEARED'?`<div class="ark-champion" aria-hidden="true">
          <div class="ark-champ-lines"><b>Great job!</b><b>Champion of the Ark!</b></div>
          <div class="ark-champ-world"><i class="ark-champ-globe"></i>
            <b>RUN CLEAR!</b><small>All ${s.session.goal} challengers beaten</small></div>
        </div>`:'';
      return `${champion}<div class="combat-finish${champion?' is-after-champion':''}" role="status">
        <strong>${winLabel}</strong>
        <span>${actorName(s,s.winner)} — ${animal[s.animals[s.winner].id].label} is victorious.</span>
        ${complete?
          `${matchReward?.name?`<p class="combat-card-reward">${matchReward.runClear?'RUN CLEAR REWARD':'MATCH REWARD'} — ${matchReward.newCard?'NEW CARD':'DUPLICATE'}:
          <strong>${matchReward.name}</strong> ${matchReward.newCard?'UNLOCKED':'×'+matchReward.count}</p>`:''}
          ${matchReward?.finish?`<p class="combat-card-reward combat-finish-reward" data-finish="${matchReward.finish.finish}">RARE FINISH —
          <strong>${matchReward.finish.name} ${window.ArkadeCardsCore?.BY_ID?.[matchReward.finish.card]?.name||''}</strong> FOUND</p>`:''}
          <button type="button" data-combat-rematch data-initial-focus>REMATCH</button>
          <button type="button" data-combat-mode-select>MODE SELECT · 1P / 2P</button>
          <button type="button" data-combat-view-cards>VIEW MY CARDS</button>`:
          `<p class="combat-intermission">${s.mode==='SOLO'?
             'Your remaining health carries into the next challenger.':
             'Both fighters recover fully before the next bout.'}</p>
           <button type="button" data-combat-next-bout data-initial-focus>NEXT BOUT →</button>`}
      </div>`;
    }
    const isAttack=s.phase==='ATTACK',isPower=s.phase==='POWER',result=s.phase==='RESULT';
    // a tiebreak reroll: the arcade's coin reads "Tiebreaker Charge ×N" (TiedAKanimation 9.5 s)
    const tieLabel=isPower&&s.tieCharge>0?`TIEBREAKER CHARGE ×${s.tieCharge}`:'';
    const phaseLabel=result?'THE STRIKE LANDS':isAttack?'SET YOUR ATTACK!':tieLabel||'ATTACK!';
    const keysHelp=s.mode==='DUEL'?'P1: Left Shift / Space / F · P2: Right Shift / Enter / J':'Space, Shift or F to stop · or tap your reel';
    const help=result?'The next exchange starts automatically. Press Enter to skip ahead.':
      isAttack?'Lock G (Guts), T (Technique) or P (Power). '+keysHelp:
      'Lock 10–50 or ✦. Higher number strikes; equal numbers reroll. '+keysHelp;
    const center=result?
      `<button type="button" data-combat-next data-initial-focus class="fight-skip">NEXT ▶</button>`:
      `<div class="fight-countdown" data-combat-countdown aria-label="Time left"><b>${Math.ceil(COUNTDOWN_MS/1000)}</b></div>
       <button type="button" data-combat-stop data-initial-focus class="combat-stop ${isAttack?'combat-green':'combat-yellow'}">
        <span aria-hidden="true" class="combat-light"></span>${isAttack?'GREEN — STOP ATTACK SLOT':'YELLOW — STOP POWER SLOT'}</button>`;
    return `<div class="combat-controls fight-deck" data-phase="${s.phase}"${tieLabel?' data-tie="1"':''}>
      <div class="combat-reel-label">${result||flowApi?phaseLabel:actorLabel(s)+' · '+phaseLabel}</div>
      ${side(s,0)}
      <div class="fight-center">${center}</div>
      ${side(s,1)}
      <p class="combat-instruction" role="status">${help}</p></div>`;
  }
  // ── Big arcade callouts over the arena ──
  function callouts(s){
    const e=s.lastEvent;
    const out=[];
    if(s.phase==='ATTACK'&&s.selected.every(x=>x.technique===null)){
      // FIGHT! opens every round, as in the arcade (Brown Bear 147 s, 198.6 s);
      // the bout tag only on the first
      if(s.round===1)out.push(`<div class="fight-callout ark-round-banner" aria-hidden="true"><b>${typeof finalBout==='function'&&finalBout(s)?'FINAL ROUND':`ROUND ${s.session.bout}`}</b></div>`);
      out.push(`<div class="fight-callout fight-callout-fight${s.round===1?' is-bout-start':''}" aria-hidden="true"><b>FIGHT!</b></div>`);
    }
    // a doubled number shows its own ×2 before the plates meet
    const face=(ev,k)=>{const v=token(ev.powers?.[k]??s.selected[k].power);
      return ev.doubled?.[k]?`<i class="is-doubled"><s>${v}</s>${ev.numbers[k]}<em>×2!</em></i>`:`<i>${v}</i>`;};
    if(s.phase==='POWER'&&e?.kind==='TIE'){
      const [a,b]=(e.powers||[]).map(token);
      if(a!==undefined)out.push(`<div class="fight-clash is-tie" aria-hidden="true"><span class="fight-clash-l">${face(e,0)}</span><span class="fight-clash-r">${face(e,1)}</span></div>`);
      // (no big TIEBREAKER banner: in the arcade the plates bump in silence and
      // the coin's own line says it once the reroll starts)
    }else if(s.phase==='POWER'&&s.selected.every(x=>x.power===null)){
      out.push(`<div class="fight-callout fight-callout-small" aria-hidden="true"><b>POWER UP!</b></div>`);
    }
    if(['RESULT','FINISHED'].includes(s.phase)&&e?.kind==='HIT'){
      // Reference clash: both octagons slam in, hold, the winner swells and
      // slams across, the loser shatters into spinning shards.
      const shards=Array.from({length:8},(_,k)=>`<em class="fight-shard" style="--k:${k}"></em>`).join('');
      const hit={...e,powers:s.selected.map(x=>x.power)};
      out.push(`<div class="fight-clash${e.zeroReversal!=null?' is-reversal':''}" data-winner="${e.attacker}" style="--clash-delay:${window.NoahsCinematicCore?.CLASH_MS?.plates??1000}ms" aria-hidden="true"><span class="fight-clash-l">${face(hit,0)}${e.attacker===1?shards:''}</span><span class="fight-clash-r">${face(hit,1)}${e.attacker===0?shards:''}</span></div>`);
      if(e.zeroReversal!=null)out.push(`<div class="fight-callout fight-callout-zero" aria-hidden="true"><b>ZERO REVERSAL!</b></div>`);
    }
    return out.join('');
  }
  function render(){
    const s=current();
    if(!s)return `<section class="panel combat-panel"><h1>BATTLE UNAVAILABLE</h1>
      <button type="button" data-combat-quit>← RETURN TO ARENA</button></section>`;
    if(s.phase==='FINISHED'&&s.session.complete&&!rewardClaimed){
      rewardClaimed=true;
      // a rare finish can drop for the WINNING side's animal (none on a solo defeat)
      const ses=s.session,champ=ses.mode==='SOLO'?(ses.result==='CLEARED'?0:null):(ses.wins[0]>=ses.wins[1]?0:1);
      // SOLO: a card only for clearing the whole run (all three opponents); a lost run gets none
      // (user, 2026-12-18). grantReward prefers a card the player doesn't own yet.
      const earned=ses.mode!=='SOLO'||ses.result==='CLEARED';
      matchReward=earned?window.NoahsCards?.grantBattleReward(champ===null?null:s.animals[champ]?.id)||null:null;
      if(matchReward)matchReward.runClear=ses.mode==='SOLO';
    }
    const filmedHit=['RESULT','FINISHED'].includes(s.phase)&&s.lastEvent?.kind==='HIT'&&Boolean(window.NoahsCinematics);
    const hitKey=filmedHit?window.NoahsArena3DCore?.battleEvent?.(s)?.key:null;
    const hold=filmedHit&&hitKey!=null&&window.__arkHpReleased!==hitKey;
    return `<section class="panel combat-panel ark-reference-layout screen-copy" aria-label="Interactive animal battle"${filmedHit?' data-hit-film="1"':''}${hold?' data-hp-hold="1"':''}>
      <div class="section-eyebrow">NOAH'S ARKADE · COMBAT LAB</div>
      <div class="combat-heading"><h1 class="panel-title">WILD DUEL</h1>
        <span>${s.mode==='SOLO'?
          `BOUT ${s.session.bout} / ${s.session.goal}`:
          `BOUT ${s.session.bout} · FIRST TO ${s.session.goal}`}
          · EXCHANGE ${s.round}</span></div>
      ${arenaHUD(s)}
      <div class="combat-series" aria-label="Arcade match score">
        <span>${s.mode==='SOLO'?'EXPEDITION WINS':'PLAYER 1 WINS'}:
          <b>${s.session.wins[0]} / ${s.session.goal}</b></span>
        <span>${s.mode==='SOLO'?'CPU CHALLENGES':'PLAYER 2 WINS'}:
          <b>${s.session.wins[1]}${s.mode==='DUEL'?' / '+s.session.goal:''}</b></span>
      </div>
      <div class="combat-battlefield ${s.lastEvent?.kind==='HIT'?'battlefield-impact':''} ${s.lastEvent?.special?'battlefield-special':''}" aria-label="Illustrated wild arena">
        <div class="battlefield-sun" aria-hidden="true"></div>
        <div class="battlefield-ridge battlefield-ridge-far" aria-hidden="true"></div>
        <div class="battlefield-ridge battlefield-ridge-near" aria-hidden="true"></div>
        <div class="battlefield-ground" aria-hidden="true"></div>
        <div class="combat-match">
          ${fighter(s,0)}
          <div class="combat-versus" aria-hidden="true">VS</div>
          ${fighter(s,1)}
        </div>
        ${callouts(s)}
        ${s.lastEvent?.kind==='HIT'?
          `<div class="battlefield-impact-flash" aria-hidden="true"></div>
           <div class="battlefield-damage battlefield-damage-${s.lastEvent.defender}" aria-hidden="true">
             −${SHOW(s.lastEvent.damage)}</div>`:''}
      </div>
      ${results(s)}
      ${controls(s)}
      <p class="combat-disclaimer">Original prototype combat tuning. Private FBX creatures render only after local import; battles remain playable with the illustrated fallback.</p>
      <div class="combat-footer" data-dev-open="${devOpen()?'true':'false'}">
        <span>${s.mode==='DUEL'?'P1: L-SHIFT / SPACE / F · P2: R-SHIFT / ENTER / J':'STOP: SPACE / SHIFT / F'} · ESC = BACK</span>
        <button type="button" data-dev-toggle aria-expanded="${devOpen()?'true':'false'}">DEV ${devOpen()?'▾':'▸'}</button>
        <div class="ark-dev-drawer">
        <button type="button" data-combat-quit>← BACK TO ARENA</button>
        <button type="button" data-bear-review-quick>BEAR CINEMATIC REVIEW</button>
        <div class="ark-forestfall-import" aria-label="Forestfall special move video">
          <button type="button" data-forestfall-choose>LOAD FORESTFALL VIDEO</button>
          <input type="file" data-forestfall-file accept=".mp4,.webm,video/mp4,video/webm" hidden>
          <button type="button" data-forestfall-preview disabled>PREVIEW FORESTFALL</button>
          <small data-forestfall-status>Choose the 1080p Forestfall MP4. Stored only for this session.</small>
        </div>
        <button type="button" data-ark3d-open>3D ARENA SETUP</button>
        </div>
      </div>
    </section>`;
  }
  ui.addEventListener('click',event=>{
    const target=event.target;
    if(target.closest('[data-dev-toggle]')){
      const footer=target.closest('.combat-footer'),on=footer?.dataset.devOpen!=='true';
      setDevOpen(on);
      if(footer){footer.dataset.devOpen=on?'true':'false';
        const t=footer.querySelector('[data-dev-toggle]');t.setAttribute('aria-expanded',String(on));t.textContent='DEV '+(on?'▾':'▸');}
      return;
    }
    if(target.closest('.ark-dev-drawer button:not([data-forestfall-choose])')){
      setDevOpen(false);const footer=target.closest('.combat-footer');
      if(footer){footer.dataset.devOpen='false';const t=footer.querySelector('[data-dev-toggle]');if(t){t.setAttribute('aria-expanded','false');t.textContent='DEV ▸';}}
    }
    const reel=target.closest('[data-reel-player]');
    if(reel){stopSlot(Number(reel.dataset.reelPlayer));return;}
    if(target.closest('[data-combat-stop]')){stopSlot();return;}
    if(target.closest('[data-combat-next]')){next();return;}
    if(target.closest('[data-combat-next-bout]')){nextBout();return;}
    if(target.closest('[data-combat-rematch]')){rematch();return;}
    if(target.closest('[data-combat-view-cards]')){
      stopTimer();window.NoahsCards?.open('CARDS');return;
    }
    if(target.closest('[data-combat-quit]')){stopTimer();window.__arkade?.openScreen('BATTLE_STAGE');}
    // straight to the 1P vs CPU / 2P LOCAL choice
    if(target.closest('[data-combat-mode-select]')){stopTimer();if(window.NoahsFlow&&!window.__arkClassicFlow)window.NoahsFlow.begin({withPlayers:true});else window.__arkade?.openScreen('MODE_MENU');}
  });
  window.addEventListener('keydown',event=>{
    if(screen()!=='BATTLE_PLAY'||event.altKey||event.metaKey||event.ctrlKey||
      window.NoahsArena3D?.getReviewState?.()?.active)return;
    const tag=event.target?.tagName;
    if(tag==='INPUT'||tag==='TEXTAREA')return;
    const state=current();
    // Mashing the stop button must not skip the attack film: while a film
    // plays, Space (and Shift) do nothing; Enter or a click still skips.
    if(['RESULT','FINISHED'].includes(state?.phase)&&
       ['Space','ShiftLeft','ShiftRight'].includes(event.code)&&
       !(window.NoahsCinematics?.getState?.()?.done??true)){
      event.preventDefault();event.stopImmediatePropagation();return;
    }
    const isAttack=state?.phase==='ATTACK';
    const isPower=state?.phase==='POWER';
    if(flowApi&&(isAttack||isPower)){
      const player=flowApi.playerForKey(event.code,state.mode);
      if(player>=0){event.preventDefault();event.stopImmediatePropagation();stopSlot(player);}
      return;
    }
    if((isAttack&&event.key.toLowerCase()==='g')||
       (isPower&&event.key.toLowerCase()==='y')||
       ((isAttack||isPower)&&event.key===' ')){
      event.preventDefault();event.stopImmediatePropagation();stopSlot();
    }
  },true);
  window.addEventListener('arkade:screenchange',syncTimer);
  document.addEventListener('visibilitychange',syncTimer);
  window.NoahsCombat={start,render,getState:current,awakeLevel,stopSlot:player=>stopSlot(player,{skipStakes:true}),next,nextBout,rematch,boutWipe};
})();
