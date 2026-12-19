/* Noah's Arkade: the arcade flow after PLAY (DOM). Logic in arcade-flow-core.js.
   Screens follow the approved style board (2026-12-18): players, enemy strength,
   Animal / Strong / Miracle card (binder picks), loadout OK!, route, opponent,
   tutorial prompt, then NoahsCombat.start. One stage loop plays behind the whole
   flow (#akf-backdrop, outside #ui so it never restarts between steps). */
(function(){
  'use strict';
  const core=window.NoahsFlowCore;
  if(!core)return;
  const game=document.getElementById('game');
  const roster=()=>window.NoahsRoster;
  const cards=()=>window.ArkadeCardsCore;
  const store=()=>window.NoahsCards?.store;
  const audio=()=>window.NoahsAudio;
  const cue=n=>{try{audio()?.cue?.(n);}catch{}};
  let flow=null,sel=0,left=0,tick=null,auto=null,watch=false,lastStage=null;
  const picks=[null,null];

  // ── backdrop: one loop per game ──
  const back=document.createElement('div');
  back.id='akf-backdrop';back.setAttribute('aria-hidden','true');back.hidden=true;
  back.innerHTML='<video muted loop playsinline preload="auto"></video><img alt=""><span class="akf-back-dim"></span>';
  game?.appendChild(back);
  const video=back.querySelector('video'),still=back.querySelector('img');
  const reduced=()=>game?.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
  function showBackdrop(on){
    back.hidden=!on;
    if(!on){video.pause();return;}
    const src='./assets/stages/'+flow.stage;
    if(!still.src.endsWith(src+'.webp'))still.src=src+'.webp';
    if(reduced()){video.pause();video.removeAttribute('src');back.classList.add('is-still');return;}
    back.classList.remove('is-still');
    if(!video.src.endsWith(src+'.mp4')){video.src=src+'.mp4';}
    video.play().catch(()=>back.classList.add('is-still'));
  }

  // ── data ──
  const JP={PLAYERS:'プレイヤー',STRENGTH:'てきのつよさ',ANIMAL:'アニマルカード',STRONG:'ストロングカード',MIRACLE:'ミラクルカード',READY:'じゅんびOK',ROUTE:'ルート',OPPONENT:'たいせんあいて',TUTORIAL:'チュートリアル'};
  const step=()=>core.current(flow);
  const side=p=>p===1?'p2':'p1';
  function owned(type){
    const s=store(),inv=s?.getState().inventory||{};
    return (cards()?.CARDS||[]).filter(c=>c.type===type&&inv[c.id]);
  }
  const deck=p=>store()?.getDeck(side(p))||{};
  const card=id=>id?cards()?.BY_ID?.[id]||null:null;
  const animalOf=p=>picks[p]||card(deck(p).animal)?.animalId||'bear';
  const A=id=>roster()?.ANIMALS?.[id];
  const statsOf=id=>(cards()?.CARDS||[]).find(c=>c.animalId===id)?.stats||{G:3,T:3,P:3};
  const strength=id=>roster()?.strengthOf?.(statsOf(id))??'';
  const healthOf=id=>cards()?.cardStats?.(card('animal:'+id))?.health??'';
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  // ── shared pieces ──
  const STAR='<svg class="akf-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z"/></svg>';
  const timer=()=>left>0?`<div class="akf-timer" aria-hidden="true"><i></i><b data-akf-time>${left}</b><small>TIME</small></div>`:'';
  const banner=(title,jp)=>`<header class="akf-banner"><h1>${title}</h1><p class="ark-jp">${jp}</p></header>`;
  const btn=(k,label)=>`<span class="akf-key"><i class="akf-btn akf-btn-${k.toLowerCase()}">${k}</i>${label}</span>`;
  const prompts=(g,y,note='')=>`<footer class="akf-foot"><span class="akf-note">${note}</span><span class="akf-keys">${g?btn('G',g):''}${y?btn('Y',y):''}</span></footer>`;
  const emblem=(t,big)=>`<i class="akf-emb akf-emb-${t}${big?' is-big':''}" aria-hidden="true">${t}</i>`;
  function movePlates(id){
    const a=A(id)||{},st=statsOf(id);
    return `<ol class="akf-moves">${['G','T','P'].map(t=>`<li>${emblem(t)}<span class="akf-move"><small>${({G:'GUTS',T:'TECHNIQUE',P:'POWER'})[t]}<em class="akf-pips">${'<b></b>'.repeat(st[t]||0)}${'<u></u>'.repeat(5-(st[t]||0))}</em></small>${esc(a.moves?.[t]||'')}</span></li>`).join('')}</ol>`;
  }
  // count: the arcade counts Health and Strength up from 0 as the animal arrives
  function namePlate(id,count=false){
    const a=A(id)||{},n=v=>count&&!reduced()?`<em data-akf-count="${v}">0</em>`:`<em>${v}</em>`;
    return `<div class="akf-plate"><b>${esc(a.name||'')}</b><span>HEALTH ${n(healthOf(id))}</span><span>STRENGTH ${n(strength(id))}</span></div>`;
  }
  function countUp(){
    const els=[...document.querySelectorAll('[data-akf-count]')];if(!els.length)return;
    const t0=performance.now(),D=900;
    const step=now=>{const k=Math.min(1,(now-t0)/D);
      for(const el of els){const v=Number(el.dataset.akfCount)||0;el.textContent=String(Math.round(v*k/2)*2);}
      if(k<1&&els[0].isConnected)requestAnimationFrame(step);};
    requestAnimationFrame(step);
  }

  // ── screens ──
  function duo(choices){
    return `<div class="akf-duo">${choices.map((c,i)=>`<button type="button" class="akf-dome akf-dome-${i?'y':'g'}${sel===i?' is-sel':''}" data-akf-choice="${i}" aria-label="${esc(c.label)}, ${i?'Y':'G'} button">
      <span class="akf-tile" aria-hidden="true">${c.icon}</span>
      <span class="akf-cap" aria-hidden="true"><b>${i?'Y':'G'}</b></span>
      <span class="akf-beam" aria-hidden="true"></span>
      <span class="akf-label">${c.label}</span><small>${c.sub||''}</small></button>`).join('')}</div>`;
  }
  const ICON={
    one:'<svg viewBox="0 0 64 64"><circle cx="32" cy="16" r="8"/><path d="M20 28h24v22h-6v12h-5V50h-2v12h-5V50h-6z"/></svg>',
    two:'<svg viewBox="0 0 64 64"><circle cx="22" cy="18" r="7"/><path d="M12 29h20v19h-5v10h-4V48h-2v10h-4V48h-5z"/><circle cx="44" cy="20" r="6"/><path d="M35 30h18v17h-5v9h-3v-9h-2v9h-3v-9h-5z"/></svg>',
    normal:'<svg viewBox="0 0 64 64"><path d="M32 12l18 20-18 20-18-20z"/></svg>',
    strong:'<svg viewBox="0 0 64 64"><path d="M32 6l12 13-12 13-12-13zM16 32l12 13-12 13-12-13zM48 32l12 13-12 13-12-13z"/></svg>',
    skip:'<svg viewBox="0 0 64 64"><path d="M10 14l22 18-22 18zM32 14l22 18-22 18z"/></svg>',
    watch:'<svg viewBox="0 0 64 64"><path d="M4 32c8-12 18-18 28-18s20 6 28 18c-8 12-18 18-28 18S12 44 4 32z"/><circle cx="32" cy="32" r="9" fill="#0B0A09"/></svg>'
  };
  function players(){
    return `${banner('PLEASE CHOOSE<br>A GAME MODE',JP.PLAYERS)}${timer()}
      ${duo([{label:'1 PLAYER',sub:'SOLO RUN · THREE CHALLENGERS',icon:ICON.one},{label:'2 PLAYERS',sub:'VERSUS · FIRST TO TWO',icon:ICON.two}])}
      ${prompts('1 PLAYER','2 PLAYERS','ESC BACK')}`;
  }
  function strengthScreen(){
    return `${banner('SELECT ENEMY<br>STRENGTH',JP.STRENGTH)}${timer()}
      ${duo([{label:'NORMAL',sub:'FOR YOUR FIRST RUNS',icon:ICON.normal},{label:'STRONG',sub:'TOUGHER OPPONENTS',icon:ICON.strong}])}
      ${prompts('NORMAL','STRONG','ESC BACK')}`;
  }
  const BAND={animal:'CHOOSE AN<br>ANIMAL CARD.',strong:'CHOOSE A<br>STRONG CARD.',miracle:'CHOOSE A<br>MIRACLE CARD.'};
  function cardFace(c,i,type,p){
    const a=c.animalId?A(c.animalId):null;
    const art=a?`<img src="${a.portrait||a.art}" alt="">`:`<span class="akf-sym" aria-hidden="true">${esc(c.symbol||'✦')}</span>`;
    return `<button type="button" class="akf-card akf-card-${type}${sel===i?' is-sel':''}" data-akf-card="${i}" aria-label="${esc(c.name)}">
      <span class="akf-card-art">${art}</span><b>${esc(c.name)}</b><small>${esc(c.tag||'')}</small></button>`;
  }
  function cardStep(){
    const s=step(),type=core.cardType(s),p=s.player,list=owned(type);
    const id=type==='animal'?(list[sel]?.animalId||animalOf(p)):animalOf(p);
    const a=A(id)||{};
    const chosen=list[sel];
    const order=['animal','strong','miracle'],at=order.indexOf(type);
    const rail=order.map((t,i)=>`<li class="akf-rail-${t}${i===at?' is-now':''}${i<at?' is-done':''}">${({animal:'A',strong:'S',miracle:'✦'})[t]}</li>`).join('');
    const who=flow.mode==='DUEL'?`<span class="akf-who">PLAYER ${p+1}</span>`:'';
    const noCard=type==='animal'?`YELLOW KEEPS THE ${esc(A(animalOf(p))?.name||'BROWN BEAR')}`:'NO CARD? PUSH YELLOW';
    const rule=chosen&&type!=='animal'?`<p class="akf-rule">${esc(chosen.rules?.[0]||chosen.description||'')}</p>`:`<p class="akf-rule">${type==='animal'?esc(a.legend||chosen?.description||''):'PICK ONE FROM YOUR BINDER.'}</p>`;
    return `<ol class="akf-rail" aria-hidden="true">${rail}</ol>
      <section class="akf-left">${namePlate(id,type==='animal')}${model(id,'hero',{arrive:type==='animal',aura:type!=='animal'})}${movePlates(id)}</section>
      <section class="akf-band akf-band-${type}">${who}<h1>${BAND[type]}</h1><p class="ark-jp">${JP[s.id]}</p>${rule}
</section>
      <div class="akf-cards" role="listbox" aria-label="Your ${type} cards">${list.length?list.map((c,i)=>cardFace(c,i,type,p)).join(''):'<p class="akf-empty">NO CARDS OF THIS KIND YET</p>'}</div>
      ${timer()}${prompts('CHOOSE',type==='animal'?'DEFAULT':'NO CARD',noCard)}`;
  }
  function ready(){
    const d=deck(0),id=animalOf(0);
    const chip=(t,c)=>c?`<span class="akf-chip akf-chip-${t}">${t==='strong'?'S':'✦'} ${esc(c.name)}</span>`:`<span class="akf-chip is-none">${t==='strong'?'S':'✦'} NO CARD</span>`;
    const extra=flow.mode==='DUEL'?`<div class="akf-p2">PLAYER 2 · ${esc(A(animalOf(1))?.name||'')}</div>`:'';
    return `<section class="akf-left">${namePlate(id)}${model(id,'hero',{roar:true})}${movePlates(id)}
        <div class="akf-chips">${chip('strong',card(d.strong))}${chip('miracle',card(d.miracle))}</div>${extra}</section>
      <div class="akf-ok"><span class="akf-ok-band"></span><b>OK!</b><p class="ark-jp">${JP.READY}</p>${STAR}${STAR}</div>
      ${prompts('CONTINUE','','LOADOUT SET')}`;
  }
  function bigCard(id,{label,me=false}={}){
    const a=A(id)||{},st=statsOf(id),best=roster()?.bestType?.(st)||'P';
    return `<div class="akf-silver${me?' is-me':''}"><b class="akf-silver-name">${esc(a.name||'')}</b>
      <span class="akf-silver-art akf-3d" data-akf-model="${id}" data-akf-pose="${me?'hero':'opp'}"><img src="${a.portrait||a.art||''}" alt=""></span>
      <span class="akf-flame"><i>TOTAL STRENGTH</i><b>${strength(id)}</b></span>
      <span class="akf-best">${emblem(best,true)}<span><i>BEST ATTACK</i><b>${esc(a.moves?.[best]||'')}</b></span></span>${label?`<em class="akf-tag">${label}</em>`:''}</div>`;
  }
  function route(){
    const me=animalOf(0),ladder=roster()?.ladderOf?.(me)||[];
    const first=ladder[0]?.id||roster()?.opponentOf?.(me);
    return `<div class="akf-route-bands" aria-hidden="true"></div>
      <h2 class="akf-side akf-side-l">YOUR ANIMAL</h2><h2 class="akf-side akf-side-r">OPPONENT ANIMAL</h2>
      <div class="akf-route-me">${bigCard(me,{me:true})}</div>
      <div class="akf-flash" aria-hidden="true"></div>
      <div class="akf-route-next">${bigCard(first,{label:'ROUND 1'})}</div><em class="akf-route-tag">ROUND 1</em>
      <ol class="akf-rounds"><li>ROUND <b>2</b></li><li class="akf-arrow" aria-hidden="true"></li><li>FINAL <small>ROUND</small></li></ol>
      ${prompts('','','THREE WINS IN A ROW · HP CARRIES OVER')}`;
  }
  function opponent(){
    const me=animalOf(0);
    let rows;
    if(flow.mode==='DUEL'){
      const p2=animalOf(1);
      rows=`<button type="button" class="akf-opp is-sel" data-akf-choice="0">${plateArt(p2)}<span><b>${esc(A(p2)?.name||'')}</b><small>PLAYER 2</small><em class="akf-flame is-small"><i>TOTAL STRENGTH</i><b>${strength(p2)}</b></em></span></button>`;
    }else{
      const ladder=roster()?.ladderOf?.(me)||[];
      rows=ladder.map((r,i)=>i===0?`<button type="button" class="akf-opp is-sel" data-akf-choice="0">${plateArt(r.id)}<span><b>${esc(A(r.id)?.name||'')}</b><small>ROUND 1 · ${r.tier.toUpperCase()}</small><em class="akf-flame is-small"><i>TOTAL STRENGTH</i><b>${roster().strengthOf(roster().tierStats(statsOf(r.id),r.tier))}</b></em></span></button>`
        :`<div class="akf-opp is-locked"><span class="akf-opp-art">?</span><span><b>???</b><small>${i===2?'FINAL ROUND':'ROUND '+(i+1)}</small><em class="akf-flame is-small"><i>TOTAL STRENGTH</i><b>????</b></em></span></div>`).join('');
    }
    return `<div class="akf-hex akf-hex-top" aria-hidden="true"></div>
      <h2 class="akf-side akf-side-l">YOUR ANIMAL</h2><h2 class="akf-side akf-side-r">OPPONENT <span class="ark-jp">${JP.OPPONENT}</span></h2>
      <div class="akf-opp-me">${bigCard(me,{me:true})}</div><div class="akf-divider" aria-hidden="true"></div>
      <div class="akf-opp-list">${rows}</div>
      <div class="akf-hex akf-hex-bottom" aria-hidden="true"></div>
      ${timer()}${prompts('FIGHT','BACK',flow.mode==='DUEL'?'VERSUS':'ROUND 1')}`;
  }
  const plateArt=id=>`<span class="akf-opp-art akf-3d" data-akf-model="${id}" data-akf-pose="opp"><img src="${A(id)?.portrait||A(id)?.art||''}" alt=""></span>`;
  // the live 3D animal (flow-models.js); the portrait stays as the fallback
  // arrive: the scan flash, red rings and sparks the arcade plays as the animal appears;
  // aura: the white bloom behind it while Strong/Miracle cards are being picked
  const model=(id,pose,{roar=false,arrive=false,aura=false}={})=>`<div class="akf-portrait akf-3d${aura?' has-aura':''}" data-akf-model="${id}" data-akf-pose="${pose}"${roar?' data-akf-roar="1"':''}${arrive?' data-akf-arrive="1"':''}>${aura?'<i class="akf-aura" aria-hidden="true"></i>':''}${arrive?'<i class="akf-arrive" aria-hidden="true"><b></b><b></b><b></b><s></s><s></s><s></s><s></s><s></s><s></s></i>':''}<img src="${A(id)?.portrait||A(id)?.art||''}" alt=""></div>`;
  function tutorial(){
    if(watch)return `<div class="akf-guide">${banner('HOW TO PLAY',JP.TUTORIAL)}
      <ol><li>${btn('G','')} STOPS YOUR ATTACK REEL ON GUTS, TECHNIQUE OR POWER.</li>
      <li>${btn('Y','')} STOPS YOUR POWER REEL: 10 TO 50, OR ✦.</li>
      <li>THE HIGHER POWER LANDS ITS ATTACK. A TIE REROLLS.</li>
      <li>BRING YOUR OPPONENT'S HEALTH TO ZERO.</li></ol></div>${prompts('START','','ROUND 1')}`;
    return `<div class="akf-tut"><small>ROUND 1</small><h1>TUTORIAL</h1><p class="ark-jp">${JP.TUTORIAL}</p></div>${timer()}
      ${duo([{label:'SKIP TUTORIAL',sub:'STRAIGHT TO ROUND 1',icon:ICON.skip},{label:'WATCH TUTORIAL',sub:'HOW THE REELS WORK',icon:ICON.watch}])}
      ${prompts('SKIP','WATCH',esc((A(animalOf(0))?.name||'')+' VS '+(A(flow.mode==='DUEL'?animalOf(1):roster()?.opponentOf?.(animalOf(0)))?.name||'')))}`;
  }
  function render(){
    if(!flow)return '';
    const s=step();
    const body={PLAYERS:players,STRENGTH:strengthScreen,ANIMAL:cardStep,STRONG:cardStep,MIRACLE:cardStep,READY:ready,ROUTE:route,OPPONENT:opponent,TUTORIAL:tutorial}[s.id]();
    return `<section class="akf akf-${s.id.toLowerCase()}" data-akf-step="${s.id}" aria-label="${s.id.toLowerCase()}">${body}</section>`;
  }

  // ── flow control ──
  function initialSel(){
    const s=step();if(!s)return 0;
    if(s.id==='PLAYERS')return flow.mode==='DUEL'?1:0;
    if(s.id==='STRENGTH')return flow.strength==='STRONG'?1:0;
    const type=core.cardType(s);
    if(type){const list=owned(type),cur=deck(s.player)[type];const i=list.findIndex(c=>c.id===cur);return Math.max(0,i);}
    return 0;
  }
  function show(){
    clear();watch=false;sel=initialSel();left=core.seconds(step());
    window.__arkade?.openScreen('FLOW');
  }
  function clear(){clearInterval(tick);clearTimeout(auto);tick=auto=null;}
  function arm(){
    clear();
    const s=step();if(!s)return;
    if(s.id==='READY')auto=setTimeout(next,2400); // long enough for the paid Bear's roar on OK!
    if(s.id==='ROUTE')auto=setTimeout(next,2800);
    if(left>0&&!watch)tick=setInterval(()=>{
      if(document.hidden)return;
      left--;const t=document.querySelector('[data-akf-time]');if(t)t.textContent=String(left);
      if(left<=5&&left>0)cue('move');
      if(left<=0){clear();confirm(sel);}
    },1000);
  }
  function next(){
    core.advance(flow);
    if(flow.done)return fight();
    show();
  }
  function begin({mode='SOLO',withPlayers=false}={}){
    flow=core.createFlow({mode,withPlayers,previousStage:lastStage});
    lastStage=flow.stage;picks[0]=picks[1]=null;
    const me=animalOf(0);
    window.NoahsFlowModels?.preload([me,...(roster()?.ladderOf?.(me)||[]).map(r=>r.id)]);
    show();
  }
  function goBack(){
    clear();
    if(watch){watch=false;show();return;}
    if(!core.retreat(flow)){flow=null;showBackdrop(false);window.__arkade?.openScreen('MODE_MENU');return;}
    show();
  }
  function confirm(i){
    const s=step();if(!s)return;
    cue('confirm');
    switch(s.id){
      case 'PLAYERS':core.setMode(flow,i===1?'DUEL':'SOLO');return next();
      case 'STRENGTH':flow.strength=i===1?'STRONG':'NORMAL';return next();
      case 'ANIMAL':case 'STRONG':case 'MIRACLE':{
        const type=core.cardType(s),c=owned(type)[i];
        if(c)store()?.equip(side(s.player),c.id);
        if(type==='animal')picks[s.player]=c?.animalId||animalOf(s.player);
        return next();
      }
      case 'READY':case 'ROUTE':return next();
      case 'OPPONENT':return next();
      case 'TUTORIAL':return watch||i===0?fight():(watch=true,clear(),window.__arkade?.openScreen('FLOW'));
    }
  }
  // Yellow: the right-hand choice, or "no card" on a card step.
  function yellow(){
    const s=step();if(!s)return;
    if(['PLAYERS','STRENGTH'].includes(s.id))return confirm(1);
    if(s.id==='TUTORIAL')return watch?null:confirm(1);
    if(s.id==='OPPONENT')return goBack();
    const type=core.cardType(s);
    if(type==='animal'){cue('confirm');picks[s.player]=animalOf(s.player);return next();}
    if(type){cue('confirm');store()?.unequip(side(s.player),type);return next();}
    if(['READY','ROUTE'].includes(s.id))return next();
  }
  function fight(){
    clear();
    const mode=flow.mode,me=animalOf(0);
    const ps=mode==='DUEL'?[me,animalOf(1)]:[me,roster()?.opponentOf?.(me)||'moose'];
    const aim=core.cpuAim(flow);
    flow=null;showBackdrop(false);
    window.NoahsCombat?.start({mode,picks:ps,cpuAim:aim});
  }
  function count(){
    const s=step();if(!s)return 0;
    const type=core.cardType(s);
    if(type)return owned(type).length;
    return ['PLAYERS','STRENGTH','TUTORIAL'].includes(s.id)?2:1;
  }
  function move(d){
    const n=count();if(n<2)return;
    sel=(sel+d+n)%n;cue('move');
    document.querySelectorAll('[data-akf-choice],[data-akf-card]').forEach(el=>{
      const i=Number(el.dataset.akfChoice??el.dataset.akfCard);el.classList.toggle('is-sel',i===sel);
    });
    const s=step();
    if(s&&core.cardType(s)){
      const keep=left;window.__arkade?.openScreen('FLOW');left=keep;
      const t=document.querySelector('[data-akf-time]');if(t)t.textContent=String(left);
    }
  }

  // ── wiring ──
  window.addEventListener('arkade:screenchange',e=>{
    const on=e.detail?.screen==='FLOW'&&flow;
    if(!on){clear();showBackdrop(false);return;}
    showBackdrop(true);
    countUp();
    const keep=step()&&core.cardType(step())&&tick;
    if(!keep)arm();
    const el=document.querySelector('.akf .is-sel');
    if(el)requestAnimationFrame(()=>el.focus({preventScroll:true}));
  });
  document.getElementById('ui')?.addEventListener('click',e=>{
    if(!flow||game.dataset.screen!=='FLOW')return;
    const c=e.target.closest('[data-akf-choice]'),k=e.target.closest('[data-akf-card]');
    if(k){const i=Number(k.dataset.akfCard);if(i===sel)confirm(i);else{sel=i;move(0);}return;}
    if(c)confirm(Number(c.dataset.akfChoice));
    else if(e.target.closest('.akf-ok,.akf-route-me,.akf-route-next'))next();
  });
  window.addEventListener('keydown',e=>{
    if(!flow||game.dataset.screen!=='FLOW')return;
    const k=e.key;
    const take=()=>{e.preventDefault();e.stopImmediatePropagation();};
    if(['ArrowLeft','ArrowUp','a','A','w','W'].includes(k)){take();move(-1);return;}
    if(['ArrowRight','ArrowDown','d','D','s','S'].includes(k)){take();move(1);return;}
    if(k==='g'||k==='G'){take();const s=step();confirm(['PLAYERS','STRENGTH'].includes(s?.id)||s?.id==='TUTORIAL'&&!watch?0:sel);return;}
    if(k==='y'||k==='Y'){take();yellow();return;}
    if(k==='Enter'||k===' '){take();confirm(sel);return;}
  },true);
  // the page loses focus mid-countdown: hold the timer
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&video&&!back.hidden)video.pause();else if(!back.hidden&&!reduced())video.play().catch(()=>{});});

  window.NoahsFlow=Object.freeze({begin,render,back:goBack,getState:()=>flow?{...flow,steps:[...flow.steps],picks:[...picks],sel}:null});
})();
