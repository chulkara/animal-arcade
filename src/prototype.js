/* Noah's Arkade Phase 2: honest presentation prototype, not a combat engine. */
(function(){
  'use strict';
  const animals=window.NoahsRoster.ANIMALS;
  const state={mode:'SOLO',picks:[],phase:'INTRO'};
  const ui=document.getElementById('ui');
  function open(screen){window.__arkade?.openScreen(screen);}
  function start(mode){
    state.mode=mode==='DUEL'?'DUEL':'SOLO';
    state.picks=[];
    state.phase='INTRO';
    open('ANIMAL_SELECT');
  }
  function choose(id){
    if(!Object.prototype.hasOwnProperty.call(animals,id))return;
    if(state.mode==='SOLO'){
      window.NoahsCards?.equipAnimal(0,id);
      state.picks=[id,window.NoahsRoster.opponentOf(id)];
      state.phase='INTRO';
      open('BATTLE_STAGE');return;
    }
    if(state.picks.length>=2)return;
    window.NoahsCards?.equipAnimal(state.picks.length,id);
    state.picks.push(id);
    if(state.picks.length===2){state.phase='INTRO';open('BATTLE_STAGE');}
    else open('ANIMAL_SELECT');
  }
  function resetToSelect(){state.picks=[];state.phase='INTRO';open('ANIMAL_SELECT');}
  function showIntro(){if(state.picks.length!==2)return;state.phase='READY';open('BATTLE_STAGE');}
  const titleCase=t=>String(t||'').toLowerCase().replace(/(^|[\s-])\p{L}/gu,c=>c.toUpperCase());
  const pic=a=>a.portrait||a.art;
  function selectScreen(){
    const turn=state.mode==='DUEL'?state.picks.length+1:1;
    return `<section class="panel animal-select-panel screen-copy" aria-label="Choose your animal">
      <div class="section-eyebrow">THE WILD CHOOSES ITS CHAMPION</div>
      <h1 class="panel-title">SELECT YOUR ANIMAL</h1>
      <p class="prototype-status">${state.mode==='SOLO'?'1 PLAYER · OPPONENT ASSIGNED AUTOMATICALLY':'2 PLAYERS · PLAYER '+turn+' SELECTS'}</p>
      <div class="animal-grid">
        ${Object.entries(animals).map(([id,animal],i)=>`<button type="button" data-animal="${id}" class="animal-choice" ${i===0?'data-initial-focus':''}>
          <strong class="ark-pick-name">${titleCase(animal.name)}</strong>
          <span class="animal-art"><img src="${pic(animal)}" alt="" loading="eager"></span>
          <span class="ark-pick-best"><i>Best attack</i><b>${titleCase(animal.moves?.S||animal.moves?.P||'')}</b></span>
          <small>${animal.type}</small>
          <span class="animal-legend">${animal.legend}</span>
        </button>`).join('')}
      </div>
      <p class="prototype-note">Active roster: Bear, Moose and Great White Shark. Portraits are rendered from the game's own 3D animals. Equipped Strong and Miracle cards still apply. Shark model: Mateus Schwaab, CC BY 4.0.</p>
      <button type="button" class="arcade-back" data-prototype-mode>← BACK TO PLAY MENU</button>
    </section>`;
  }
  // the arcade's solo run screen (Brown Bear y36Y_Ue2Pr0 6 s): your animal's
  // big card on the left, the three opponents of the run on the right, the last
  // one hidden. Layout only; every word, emblem and picture here is our own.
  const TYPE={G:'Guts',T:'Technique',P:'Power'};
  const statsOf=id=>window.ArkadeCardsCore?.CARDS?.find(c=>c.animalId===id)?.stats||{G:3,T:3,P:3};
  const emblem=(t,big)=>`<i class="ark-ladder-emblem ark-ladder-emblem-${t}${big?' is-big':''}" aria-hidden="true">${t}</i>`;
  function ladderScreen(){
    const roster=window.NoahsRoster;
    const me=animals[state.picks[0]],mine=statsOf(state.picks[0]),best=roster.bestType(mine);
    const rows=roster.ladderOf(state.picks[0]).map((rung,i)=>{
      const a=animals[rung.id],st=roster.tierStats(statsOf(rung.id),rung.tier),t=roster.bestType(st);
      const hidden=rung.tier==='boss';
      return `<li class="ark-ladder-row${hidden?' is-hidden':''}" data-ladder-tier="${rung.tier}">
        <span class="ark-ladder-step">${i+1}</span>
        <span class="ark-ladder-thumb">${hidden?'':`<img src="${pic(a)}" alt="">`}</span>
        <span class="ark-ladder-who"><b>${hidden?'???':titleCase(a.name)}</b>
          <small>Total Strength <em>${hidden?'????':roster.strengthOf(st)}</em></small></span>
        <span class="ark-ladder-best">${hidden?'<i class="ark-ladder-emblem" aria-hidden="true">?</i>':emblem(t)}<small>${hidden?'Final':TYPE[t]}</small></span>
      </li>`;
    }).join('');
    return `<div class="arena ark-ladder" aria-label="Your three-challenger run">
        <div class="ark-ladder-me">
          <span class="ark-ladder-label">Your animal</span>
          <div class="ark-ladder-card">
            <strong>${titleCase(me.name)}</strong>
            <span class="ark-ladder-portrait"><img src="${pic(me)}" alt="" class="arena-animal"></span>
            <span class="ark-ladder-strength"><i>Total Strength</i><b>${roster.strengthOf(mine)}</b></span>
            <span class="ark-ladder-move">${emblem(best,true)}<span><i>Best attack</i><b>${titleCase(me.moves?.[best]||'')}</b></span></span>
          </div>
        </div>
        <div class="ark-ladder-run">
          <span class="ark-ladder-label">Challengers</span>
          <ol class="ark-ladder-rows">${rows}</ol>
        </div>
      </div>`;
  }
  function stageScreen(){
    if(state.picks.length!==2)return selectScreen();
    if(state.mode==='SOLO'&&window.NoahsRoster?.ladderOf)return ladderStage();
    const [left,right]=state.picks.map(id=>animals[id]);
    return `<section class="panel battle-stage-panel screen-copy ${state.phase==='READY'?'battle-ready':''}" aria-label="Battle stage prototype">
      <div class="section-eyebrow">THE ARENA AWAITS</div>
      <h1 class="panel-title">BATTLE STAGE</h1>
      <p class="prototype-status">${state.mode==='SOLO'?'SINGLE PLAYER · THREE-CHALLENGER RUN':'LOCAL TWO-PLAYER · FIRST TO TWO BOUTS'}</p>
      <div class="arena" aria-label="Animal matchup">
        <div class="arena-fighter ark-vs-side ark-vs-left">
          <div class="arena-health"><span>${state.mode==='SOLO'?'Your animal':'Player 1'}</span><div aria-hidden="true"><i></i></div></div>
          <strong>${titleCase(left.name)}</strong>
          <span class="ark-vs-portrait"><img src="${pic(left)}" alt="" class="arena-animal"></span>
          <span class="ark-pick-best"><i>Best attack</i><b>${titleCase(left.moves?.S||'')}</b></span>
        </div>
        <div class="arena-versus" aria-hidden="true">VS</div>
        <div class="arena-fighter ark-vs-side ark-vs-right">
          <div class="arena-health"><span>${state.mode==='SOLO'?'Opponent animal':'Player 2'}</span><div aria-hidden="true"><i></i></div></div>
          <strong>${titleCase(right.name)}</strong>
          <span class="ark-vs-portrait"><img src="${pic(right)}" alt="" class="arena-animal"></span>
          <span class="ark-pick-best"><i>Best attack</i><b>${titleCase(right.moves?.S||'')}</b></span>
        </div>
      </div>
      <p class="prototype-announcer" role="status">${state.phase==='READY'?'THE STAGE IS SET!':'TWO LEGENDS ENTER THE WILD'}</p>
      <p class="prototype-note">This is the illustrated staging preview. Select START BATTLE for green/yellow reel combat and your equipped cards. The solo challenge runs up to three battles with HP carried over; local two-player ends after two bout wins. Exact historical damage formulas are still being researched.</p>
      <div class="prototype-actions">
        ${state.phase!=='READY'?'<button type="button" data-prototype-intro data-initial-focus>BEGIN INTRO</button>':'<button type="button" data-prototype-fight data-initial-focus>START BATTLE · BETA</button>'}
        <button type="button" data-prototype-restart ${state.phase==='READY'?'data-initial-focus':''}>CHOOSE AGAIN</button>
        <button type="button" data-prototype-menu>MAIN MENU</button>
      </div>
    </section>`;
  }
  function ladderStage(){
    return `<section class="panel battle-stage-panel ark-ladder-panel screen-copy ${state.phase==='READY'?'battle-ready':''}" aria-label="Battle stage prototype">
      <div class="section-eyebrow">SINGLE PLAYER · THREE-CHALLENGER RUN</div>
      <h1 class="panel-title">THE RUN</h1>
      ${ladderScreen()}
      <p class="prototype-announcer" role="status">${state.phase==='READY'?'THE STAGE IS SET!':'BEAT ALL THREE TO CLEAR THE RUN'}</p>
      <p class="prototype-note">HP carries over between battles; the last challenger is stronger. Select START BATTLE for green/yellow reel combat and your equipped cards. Exact historical damage formulas are still being researched.</p>
      <div class="prototype-actions">
        ${state.phase!=='READY'?'<button type="button" data-prototype-intro data-initial-focus>BEGIN INTRO</button>':'<button type="button" data-prototype-fight data-initial-focus>START BATTLE · BETA</button>'}
        <button type="button" data-prototype-restart ${state.phase==='READY'?'data-initial-focus':''}>CHOOSE AGAIN</button>
        <button type="button" data-prototype-menu>MAIN MENU</button>
      </div>
    </section>`;
  }
  function render(screen){return screen==='ANIMAL_SELECT'?selectScreen():stageScreen();}
  ui.addEventListener('click',event=>{
    const target=event.target;
    const card=target.closest('[data-animal]');
    if(card){choose(card.dataset.animal);return;}
    if(target.closest('[data-prototype-intro]')){showIntro();return;}
    if(target.closest('[data-prototype-fight]')&&state.phase==='READY'&&state.picks.length===2){
      window.NoahsCombat?.start({mode:state.mode,picks:[...state.picks]});
      return;
    }
    if(target.closest('[data-prototype-restart]')){resetToSelect();return;}
    if(target.closest('[data-prototype-menu]')){state.picks=[];open('MAIN_MENU');return;}
    if(target.closest('[data-prototype-mode]')){state.picks=[];open('MODE_MENU');}
  });
  window.NoahsPrototype={start,render,resetToSelect,getState:()=>({...state,picks:[...state.picks]})};
})();
