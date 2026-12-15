/* Noah's Arkade Phase 4 collection + binder. Persist only to this browser.
 * Never implies cloud saves, real money, or an online account. */
(function(){
  'use strict';
  const core=window.ArkadeCardsCore,ui=document.getElementById('ui');
  if(!core||!ui)return;
  // Some private browsing contexts throw when accessing localStorage itself.
  // The collection must still work in memory rather than taking down the menu.
  let localStore=null;
  try{localStore=window.localStorage;}catch{}
  const store=core.createStore(localStore);
  const screen=()=>window.__arkade?.getScreen();
  let filter='all',side='p1',message='',showBackup=false,importText='';
  // the collection book: which spread is open, which card is held up close
  let spread=0,inspect=null,flipped=false;
  // binder order: sort key, the sort menu, folded type sections
  let sortBy='no',sortOpen=false;const folded=new Set();
  const PER_PAGE=9;
  const sfx=name=>{try{window.NoahsAudio?.cue(name);}catch{}};
  // printed-set codes per type (A01, S01, M01) and the binder stats
  const num=card=>core.code(card);
  const stat=card=>core.cardStats(card);
  const shown=(n,support)=>support?(n?'+'+n:'—'):String(n);
  // display rarity (stars) from what the card does; cosmetic only
  const rarity=card=>card.type==='animal'?3:card.type==='miracle'?(card.bonusDamage>=14?3:card.bonusDamage>=11?2:1):
    (card.bonusDamage>=10?3:card.bonusDamage>=8?2:1);
  const stars=card=>`<span class="ark-stars" aria-label="${rarity(card)} star rarity">${'★'.repeat(rarity(card))}<i>${'★'.repeat(3-rarity(card))}</i></span>`;
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
  const typeLabel=type=>type==='animal'?'ANIMAL':type==='strong'?'STRONG':'MIRACLE';
  const typeHelp=type=>type==='animal'?'Your fighter and its G / T / P levels':
    type==='strong'?'Boosts one attack (the special skill\'s makes its ULTIMATE), plus its own effect':
    'A MIRACLE face on your attack reel; on an animal of its type: MATCH x1.3 and its special effect';
  const TECH=Object.freeze({G:'GUTS',T:'TECHNIQUE',P:'POWER'});
  const animalName=id=>core.BY_ID['animal:'+id]?.name||id.toUpperCase();
  const shortName=id=>({bear:'BEAR',moose:'MOOSE',shark:'SHARK'}[id]||id.toUpperCase());
  // G/T/P levels as five pips each (Animal cards)
  function levels(card){
    return `<dl class="ark-card-levels" aria-label="Attack levels">${['G','T','P'].map(t=>
      `<div data-tech="${t}"><dt title="${TECH[t]}">${t}</dt><dd aria-label="${TECH[t]} level ${card.stats[t]} of 5">${
        Array.from({length:5},(_,i)=>`<i${i<card.stats[t]?' class="on"':''}></i>`).join('')}</dd></div>`).join('')}</dl>`;
  }
  // Miracle MATCH: the card's type against the animal in this loadout (it
  // still puts its MIRACLE face on the reel when it does not match)
  function fitLine(card,deck){
    if(card.type!=='miracle')return '';
    if(!deck)return `<p class="ark-card-fit">${card.matchType} TYPE · MATCH ON ${card.matchType} ANIMALS</p>`;
    const id=core.BY_ID[deck.animal]?.animalId;
    const ok=core.fits(card,id);
    return `<p class="ark-card-fit" data-fit="${ok}">${ok?'✓ MATCH · '+card.matchType+' · x1.3':'NO MATCH · '+shortName(id)+' is '+(core.animalTypeOf(id)||'?')+' · damage only'}</p>`;
  }
  // an Animal card's type, special skill and Ultimate
  function specialLine(card){
    if(!card.special)return '';
    return `<p class="ark-card-special"><b>${card.animalType}</b> · SPECIAL SKILL <i data-tech="${card.special}">${TECH[card.special]}</i>
      · with a ${TECH[card.special]} Strong card it becomes the ULTIMATE <b>${escape(card.ultimate)}</b></p>`;
  }
  // the animal's own trait (combat-engine PASSIVES), always on
  function traitLine(card){
    const ps=window.ArkadeCombatEngine?.PASSIVES?.[card.animalId];
    return ps?`<p class="ark-card-trait"><b>${ps.name}</b> ${ps.text}</p>`:'';
  }
  function rules(card){
    if(card.type==='animal')return levels(card)+specialLine(card)+traitLine(card);
    return `<ul class="ark-card-rules">${card.rules.map(r=>`<li>${escape(r)}</li>`).join('')}</ul>`;
  }
  function open(view='CARDS'){
    filter='all';message='';showBackup=false;importText='';spread=0;inspect=null;flipped=false;sortOpen=false;
    window.__arkade?.openScreen(view==='BINDER'?'BINDER':'CARDS');
  }
  // re-render in place, keeping the panel's scroll position
  function refresh(){
    const current=screen();if(!['CARDS','BINDER'].includes(current))return;
    const panel=ui.querySelector('.ark-collection-panel'),top=panel?.scrollTop||0;
    openScreen(current);
    const p2=ui.querySelector('.ark-collection-panel');if(p2){p2.scrollTop=top;stuck(p2);}
    if(inspect)ui.querySelector('.ark-insp-card')?.focus?.({preventScroll:true});
  }
  // once the deck has scrolled out of view, the toolbar shows it in miniature
  function stuck(panel){
    const dk=panel?.querySelector('.ark-dk');if(!dk)return;
    const on=panel.scrollTop>dk.offsetTop+dk.offsetHeight-40;
    if(panel.classList.contains('is-stuck')!==on)panel.classList.toggle('is-stuck',on);
  }
  ui.addEventListener('scroll',e=>{if(e.target?.classList?.contains('ark-collection-panel'))stuck(e.target);},true);
  function openScreen(which){window.__arkade?.openScreen(which);}
  // Rare finishes on Animal cards (cosmetic): chips to wear one, and the
  // card face drawn in it. The binder shows the finish the side wears.
  const FINISH=Object.fromEntries(core.FINISHES.map(f=>[f.id,f]));
  function finishChips(card,s,deck){
    if(card.type!=='animal')return '';
    const owned=s.finishes?.[card.id]||[];
    const worn=deck&&deck.animal===card.id?deck.finish||'standard':null;
    return `<div class="ark-finishes" role="group" aria-label="${card.name} finishes, ${owned.length} of 3 found">
      <span>FINISHES ${owned.length}/3</span>
      ${core.FINISH_IDS.map(f=>{
        const have=f==='standard'||owned.includes(f);
        const label=have?FINISH[f].name:'???';
        if(!deck||!have)return `<i data-finish-chip="${f}" data-have="${have}" title="${have?FINISH[f].note:'Not found yet'}">${label}</i>`;
        return `<button type="button" data-card-finish="${f}" data-card-for="${card.id}" aria-pressed="${worn===f}" title="${FINISH[f].note}">${label}</button>`;
      }).join('')}
    </div>`;
  }
  // The card face (our own layout, after a classic arcade card and a clean
  // travel card): a rounded shell in the type's colour, a round seal, the
  // type and the set code across the top; the picture in a rounded window
  // with a rarity pill and the name over it; STRENGTH / HEALTH tabs; and at
  // the foot the G/T/P attack bars (Animal) or the card's own words.
  const SEAL_TECH={G:'GUTS',T:'TECH',P:'POWER'};
  function faceHead(card,label,seal){
    return `<header class="ark-cf-head"><b class="ark-cf-seal" aria-hidden="true">${seal}</b>
      <span class="ark-card-ornament">${label}</span><span class="ark-card-no" aria-hidden="true">${num(card)}</span></header>`;
  }
  function faceStats(card,owned){
    const st=stat(card),sup=card.type!=='animal';
    const v=n=>owned?shown(n,sup):'???';
    return `<div class="ark-cf-stats"><span data-stat="strength"><small data-short="STR">STRENGTH</small><b>${v(st.strength)}</b></span>
      <span data-stat="health"><small data-short="HP">HEALTH</small><b>${v(st.health)}</b></span></div>`;
  }
  function faceFoot(card){
    // the special skill's bar wears the yellow frame (official: "if the frame
    // is yellow, it indicates a special skill"); the type sits under the bars
    if(card.type==='animal')return `<div class="ark-cf-foot ark-cf-bars" aria-label="Attack levels">${['G','T','P'].map(t=>
      `<span data-tech="${t}"${card.special===t?' data-special="true" title="Special skill: '+escape(card.ultimate||'')+'"':''}><b>${t}</b><em>${SEAL_TECH[t]}</em><i>${Array.from({length:5},(_,i)=>`<u${i<card.stats[t]?' class="on"':''}></u>`).join('')}</i></span>`).join('')}
      ${card.animalType?`<small class="ark-cf-type" data-type="${card.animalType}">${card.animalType} TYPE</small>`:''}</div>`;
    const mark=card.type==='strong'?(card.technique==='ALL'?'GTP':card.technique||'✺'):'M';
    const fits=card.type==='miracle'?`<div class="ark-cf-fits" aria-label="Match">${['bear','moose','shark'].map(a=>
      `<i data-on="${core.fits(card,a)}">${shortName(a)}</i>`).join('')}</div>`:'';
    return `<div class="ark-cf-foot ark-cf-text"><b class="ark-cf-tech" data-tech="${card.type==='miracle'?'M':card.technique||'MARK'}">${mark}</b>
      <ul class="ark-card-rules">${card.rules.map(r=>`<li>${escape(r)}</li>`).join('')}</ul>${fits}</div>`;
  }
  function cardFace(card,owned,finish='standard'){
    if(!owned)return `<div class="ark-card-face ark-cf ark-locked" data-type="${card.type}" aria-label="Locked card">
      <div class="ark-cf-in">${faceHead(card,typeLabel(card.type)+'<span class="ark-cf-word"> CARD</span>','?')}
      <div class="ark-cf-art"><span class="ark-card-mystery">?</span><span class="ark-cf-title"><b>UNDISCOVERED</b><small>WIN A DUEL TO FIND IT</small></span></div>
      ${faceStats(card,false)}<div class="ark-cf-foot ark-cf-lock"><b>${num(card)}</b></div></div></div>`;
    const fin=card.type==='animal'&&finish!=='standard'?finish:'';
    return `<div class="ark-card-face ark-cf ark-${card.type}" data-type="${card.type}" data-tech="${card.technique||''}" data-affinity="${card.affinity||''}"${fin?` data-finish="${fin}"`:''}>
      <i class="ark-holo" aria-hidden="true"></i>
      <div class="ark-cf-in">${faceHead(card,(fin?FINISH[fin].name+' ':'')+typeLabel(card.type)+'<span class="ark-cf-word"> CARD</span>',card.symbol)}
      <div class="ark-cf-art">${card.portrait||card.art?`<img src="${card.portrait||card.art}" alt="" loading="lazy"${card.portrait?' class="is-portrait"':''}>`:
        `<span class="ark-card-glyph" aria-hidden="true">${card.symbol}</span>`}
        <span class="ark-cf-pill">${stars(card)}</span>
        <span class="ark-cf-title"><b>${card.name}</b><small>${escape(card.tag)}</small></span></div>
      ${faceStats(card,true)}${faceFoot(card)}</div></div>`;
  }
  // a card in the binder's collection: the face (click to hold it up), then
  // what it does in this deck and the EQUIP pill
  function cardTile(card,s,deck=null){
    const count=s.inventory[card.id]||0,owned=count>0;
    const equipped=deck?.[card.type]===card.id;
    const finish=deck?(equipped?deck.finish||'standard':'standard'):(s.finishes?.[card.id]||[]).at(-1)||'standard';
    return `<article class="ark-card-tile ${owned?'ark-unlocked':'ark-unknown'}${equipped?' is-equipped':''}" data-card-id="${card.id}">
      <div class="ark-tile-face" data-bk-open="${card.id}" role="button" tabindex="0" aria-label="${owned?'Hold up '+card.name:'Undiscovered '+typeLabel(card.type)+' card '+num(card)}">
        ${cardFace(card,owned,finish)}${owned&&count>1?`<span class="ark-bk-count">×${count}</span>`:''}${equipped?'<span class="ark-tile-in">IN DECK</span>':''}</div>
      <div class="ark-card-info">
        ${owned?fitLine(card,deck)+finishChips(card,s,deck):'<p class="ark-tile-hint">Win duels to find it</p>'}
        ${owned&&deck?`<button type="button" data-card="" class="ark-cta" data-card-equip="${card.id}" ${equipped?'disabled':''}>
          ${equipped?'✓ EQUIPPED':'EQUIP · '+(side==='p1'?'P1':'P2')}</button>`:''}
      </div>
    </article>`;
  }
  // the type tabs (with how many of each are found) and the SORT BY menu
  const TYPE_ICON={all:'❖',animal:'🐾',strong:'⚔',miracle:'✦'};
  function toolbar(s){
    const count=t=>{const l=core.CARDS.filter(c=>t==='all'||c.type===t);return `${l.filter(c=>s.inventory[c.id]>0).length}/${l.length}`;};
    const cur=core.SORTS.find(o=>o.id===sortBy)||core.SORTS[0];
    const hint={no:'A01 → M06',power:'Strongest first',health:'Toughest first',az:'By name'};
    return `<div class="ark-tb">
      <div class="ark-card-controls" role="group" aria-label="Card type filter">
      ${['all',...core.TYPES].map(t=>`<button type="button" data-card="" data-card-filter="${t}" data-type="${t}"
        aria-pressed="${filter===t}"><i aria-hidden="true">${TYPE_ICON[t]}</i>${t==='all'?'ALL CARDS':typeLabel(t)}<small>${count(t)}</small></button>`).join('')}
      </div>
      <div class="ark-sort${sortOpen?' is-open':''}">
        <button type="button" data-card="" class="ark-sort-btn" data-sort-open aria-haspopup="listbox" aria-expanded="${sortOpen}">SORT BY <b>${cur.label}</b><i aria-hidden="true">▾</i></button>
        <div class="ark-sort-menu" role="listbox" aria-label="Sort cards">${core.SORTS.map(o=>
          `<button type="button" data-card="" role="option" data-sort="${o.id}" aria-selected="${o.id===sortBy}">${o.label}<small>${hint[o.id]}</small></button>`).join('')}</div>
      </div>
    </div>`;
  }
  function summary(s){
    const total=core.CARDS.length,owned=core.CARDS.filter(c=>s.inventory[c.id]>0).length;
    const fins=Object.values(s.finishes||{}).reduce((n,l)=>n+l.length,0),finTotal=core.CARDS.filter(c=>c.type==='animal').length*3;
    const pct=Math.round(owned/total*100);
    return `<div class="ark-collection-summary" role="status">
      <div class="ark-ring" style="--p:${pct}"><strong>${owned} <span>/ ${total}</span></strong><small>CARDS DISCOVERED</small></div>
      <div><strong>${fins} <span>/ ${finTotal}</span></strong><small>RARE FINISHES</small></div>
      <div><strong>${s.wins}</strong><small>DUELS COMPLETED</small></div>
      <div><strong>${s.persistence==='browser'?'LOCAL SAVE':'SESSION ONLY'}</strong>
        <small>${s.persistence==='browser'?'SAVED IN THIS BROWSER':'BROWSER STORAGE UNAVAILABLE'}</small></div>
    </div>`;
  }
  function nav(active){
    return `<nav class="ark-card-tabs" aria-label="Collection navigation">
      <button type="button" data-card-nav="CARDS" ${active==='CARDS'?'aria-current="page"':''}>MY CARDS</button>
      <button type="button" data-card-nav="BINDER" ${active==='BINDER'?'aria-current="page"':''}>BATTLE BINDER</button>
      <button type="button" data-card-back>← BACK</button>
    </nav>`;
  }
  // MY CARDS is a binder book: pages of nine sleeves, two pages to a spread,
  // every card numbered in its own sleeve (undiscovered ones wait as "?"),
  // pages turn with the arrows, the wheel, a swipe or ← / →. Click a card to
  // hold it up: tilt it, flip it, browse the rest without putting it down.
  const filtered=()=>core.sortCards(core.CARDS.filter(c=>filter==='all'||c.type===filter),sortBy);
  // the binder lists each type's found cards first, then the ones still to find
  const typeList=t=>{const inv=store.getState().inventory,l=core.sortCards(core.CARDS.filter(c=>c.type===t),sortBy);
    return [...l.filter(c=>inv[c.id]>0),...l.filter(c=>!(inv[c.id]>0))];};
  const ordered=()=>screen()==='BINDER'?(filter==='all'?core.TYPES:[filter]).flatMap(typeList):filtered();
  function pocket(card,s){
    if(!card)return '<div class="ark-bk-pocket is-empty" aria-hidden="true"></div>';
    const count=s.inventory[card.id]||0,owned=count>0;
    const finish=(s.finishes?.[card.id]||[]).at(-1)||'standard';
    return `<div class="ark-bk-pocket"><div class="ark-card-tile ${owned?'ark-unlocked':'ark-unknown'}" data-card-id="${card.id}" data-bk-open="${card.id}"
      role="button" tabindex="0" aria-label="${owned?card.name+', '+typeLabel(card.type)+' card, owned '+count:'Undiscovered '+typeLabel(card.type)+' card '+num(card)}">
      ${cardFace(card,owned,finish)}${owned&&count>1?`<span class="ark-bk-count">×${count}</span>`:''}</div></div>`;
  }
  // the book's back pages (ALL view): the rare-finish gallery and a field
  // journal of what is left to find
  function finishPage(s){
    const animals=core.CARDS.filter(c=>c.type==='animal');
    const cells=animals.flatMap(card=>core.FINISH_IDS.slice(1).map(f=>{
      const have=(s.finishes?.[card.id]||[]).includes(f),fin=FINISH[f];
      return `<div class="ark-bk-pocket"><div class="ark-bk-fin${have?' is-have':''}" ${have?`data-bk-open="${card.id}"`:''} role="${have?'button':'img'}" tabindex="${have?0:-1}"
        aria-label="${have?fin.name+' '+card.name:'Undiscovered '+fin.name+' finish, '+(fin.odds*100)+'% per won match'}">
        ${have?cardFace(card,true,f):`<div class="ark-card-face ark-cf ark-locked" data-type="animal" data-finish-ghost="${f}"><div class="ark-cf-in">${faceHead(card,fin.name+' FINISH','?')}
          <div class="ark-cf-art"><span class="ark-card-mystery">?</span><span class="ark-cf-title"><b>${card.name}</b><small>${(fin.odds*100)}% A WON MATCH</small></span></div>
          <div class="ark-cf-foot ark-cf-lock"><b>${fin.name}</b></div></div></div>`}</div></div>`;}));
    return `<div class="ark-bk-grid">${cells.join('')}</div>`;
  }
  function journalPage(s){
    const by=t=>{const all=core.CARDS.filter(c=>c.type===t),own=all.filter(c=>s.inventory[c.id]>0).length;return [own,all.length];};
    const fins=Object.values(s.finishes||{}).reduce((n,l)=>n+l.length,0),finTotal=core.CARDS.filter(c=>c.type==='animal').length*3;
    const next=core.CARDS.find(c=>!(s.inventory[c.id]>0));
    const bar=(label,[a,b])=>`<li><span>${label}</span><b>${a} / ${b}</b><i style="--p:${Math.round(a/b*100)}"></i></li>`;
    return `<div class="ark-bk-journal"><h3>FIELD JOURNAL</h3>
      <ul>${bar('ANIMAL',by('animal'))}${bar('STRONG',by('strong'))}${bar('MIRACLE',by('miracle'))}${bar('RARE FINISHES',[fins,finTotal])}</ul>
      <p class="ark-bk-tofind">${next?`NEXT TO FIND · <b>${num(next)}</b> ${typeLabel(next.type)}<br><small>Each won duel brings a new card.</small>`:
        fins<finTotal?'EVERY CARD FOUND!<br><small>Now hunt the rare finishes: Doodle, Porcelain and the 2.5% Chrome.</small>':'THE BOOK IS COMPLETE.<br><small>A true keeper of the Ark.</small>'}</p>
      <p class="ark-bk-wins"><b>${s.wins}</b> DUELS COMPLETED</p></div>`;
  }
  function inventoryScreen(s){
    const cards=filtered(),cardPages=Math.max(2,Math.ceil(cards.length/PER_PAGE)+(Math.ceil(cards.length/PER_PAGE)%2));
    const extra=filter==='all'?2:0,pages=cardPages+extra;
    const spreads=pages/2;spread=Math.min(spread,spreads-1);
    const page=i=>{
      const side2=i%2?'right':'left';
      if(i>=cardPages){const fin=i===cardPages;
        return `<div class="ark-bk-page ark-bk-page-${side2} ${fin?'is-finishes':'is-journal'}" data-page="${i+1}">
          ${fin?'<h3 class="ark-bk-pagehead">RARE FINISHES</h3>'+finishPage(s):journalPage(s)}<span class="ark-bk-folio">${i+1}</span></div>`;}
      const list=cards.slice(i*PER_PAGE,(i+1)*PER_PAGE);while(list.length<PER_PAGE)list.push(null);
      return `<div class="ark-bk-page ark-bk-page-${side2}" data-page="${i+1}">
        <div class="ark-bk-grid">${list.map(c=>pocket(c,s)).join('')}</div>
        <span class="ark-bk-folio">${i+1}</span></div>`;};
    return `${toolbar(s)}
    <div class="ark-bk" data-spreads="${spreads}" style="--spread:${spread}" aria-roledescription="binder">
      <button type="button" data-card="" class="ark-bk-turn ark-bk-prev" data-bk-turn="-1" aria-label="Previous pages" ${spread<=0?'disabled':''}>‹</button>
      <div class="ark-bk-book">
        <div class="ark-bk-track">${Array.from({length:spreads},(_,n)=>`<div class="ark-bk-spread" data-spread="${n}" ${n===spread?'':'aria-hidden="true"'}>
          ${page(n*2)}<div class="ark-bk-spine" aria-hidden="true"><i></i><i></i><i></i></div>${page(n*2+1)}</div>`).join('')}</div>
      </div>
      <button type="button" data-card="" class="ark-bk-turn ark-bk-next" data-bk-turn="1" aria-label="Next pages" ${spread>=spreads-1?'disabled':''}>›</button>
      <div class="ark-bk-dots" role="tablist" aria-label="Binder pages">${Array.from({length:spreads},(_,n)=>
        `<button type="button" data-card="" data-bk-goto="${n}" aria-label="Pages ${n*2+1} and ${n*2+2}" aria-selected="${n===spread}"></button>`).join('')}</div>
    </div>
    <p class="ark-card-footnote">Turn pages with ‹ ›, the mouse wheel or ← →. Click a card to hold it up close. New cards are earned after completing a duel; no purchases or account are required.</p>`;
  }
  // a card held up close: big, tilting with the pointer, flips to its back;
  // ‹ › (or ← →) moves to the next card in the book without closing
  function inspectView(s){
    const card=core.BY_ID[inspect];if(!card)return '';
    const list=ordered(),i=list.indexOf(card),count=s.inventory[card.id]||0,owned=count>0;
    const finish=(s.finishes?.[card.id]||[]).at(-1)||'standard';
    const prev=list[(i-1+list.length)%list.length],next=list[(i+1)%list.length];
    return `<div class="ark-insp" role="dialog" aria-modal="true" aria-label="${owned?card.name:'Undiscovered card'}">
      <button type="button" class="ark-insp-backdrop" data-insp-close aria-label="Put the card back"></button>
      <button type="button" class="ark-insp-step ark-insp-prev" data-insp-go="${prev.id}" aria-label="Previous card">‹</button>
      <div class="ark-insp-card${flipped?' is-flipped':''}" data-insp-flip title="Click to flip">
        <div class="ark-insp-front">${cardFace(card,owned,finish)}</div>
        <div class="ark-insp-back" aria-hidden="true"><span class="ark-cardback"><b>A</b><small>NOAH'S ARKADE</small></span></div>
      </div>
      <div class="ark-insp-info">
        <div class="ark-card-meta"><span>${typeLabel(card.type)} · ${num(card)}</span>${stars(card)}</div>
        <h2>${owned?card.name:'UNDISCOVERED '+typeLabel(card.type)}</h2>
        ${owned?`<p class="ark-insp-tag">${card.tag}</p>${rules(card)}${fitLine(card,null)}<p class="ark-insp-desc">${card.description}</p>
          ${card.type==='animal'?finishChips(card,s,null):''}
          <p class="ark-insp-owned">OWNED ×${count}</p>
          <div class="ark-insp-actions">
            <button type="button" data-insp-equip="p1" data-card-for="${card.id}">EQUIP · PLAYER 1</button>
            <button type="button" data-insp-equip="p2" data-card-for="${card.id}">EQUIP · PLAYER 2</button>
          </div>`:`<p class="ark-insp-desc">Win battles to discover this card. Each won duel brings a new card into the book.</p>`}
        <button type="button" class="ark-insp-close" data-insp-close>PUT BACK · ESC</button>
      </div>
      <button type="button" class="ark-insp-step ark-insp-next" data-insp-go="${next.id}" aria-label="Next card">›</button>
    </div>`;
  }
  // THE BATTLE BINDER: the current three-card deck across the top, then the
  // whole collection below in type sections, filtered and sorted
  function deckSection(s){
    const deck=s.decks[side];
    const animal=core.BY_ID[deck.animal];
    const m=animal?core.modifiersFor(animal,core.BY_ID[deck.strong],core.BY_ID[deck.miracle]):null;
    const effects=m?[
      ...(m.strongName?[`${m.strongName}: ${m.strongTechnique==='ALL'?'G · T · P':TECH[m.strongTechnique]||'MIRACLE AURA'} +${m.strongBonus}`]:[]),
      ...(m.special&&m.strongTechnique===m.special?[`ULTIMATE ON: ${TECH[m.special]} attacks become ${m.ultimateName}`]:
          m.special?[`Special skill ${TECH[m.special]}: set a ${TECH[m.special]} Strong card for the ULTIMATE`]:[]),
      ...(m.miracleName?[`${m.miracleName}: MIRACLE face +${m.miracleBonus}${m.fits?' · MATCH x1.3':' (no MATCH on '+shortName(animal.animalId)+': no special effect)'}`]:[])
    ]:[];
    const extras=[core.BY_ID[deck.strong],m?.fits?core.BY_ID[deck.miracle]:null].filter(Boolean)
      .flatMap(c=>c.rules.slice(1).map(r=>c.name+': '+r));
    const st=core.TYPES.map(t=>stat(core.BY_ID[deck[t]]));
    const plus=k=>st[1][k]+st[2][k];
    const slots=core.TYPES.map(type=>{
      const card=core.BY_ID[deck[type]];
      return `<div class="ark-deck-slot" data-slot="${type}" data-type="${type}">
        <div class="ark-deck-mini${card?'':' is-empty'}"${card?` data-bk-open="${card.id}" role="button" tabindex="0" aria-label="Hold up ${card.name}"`:''}>
          ${card?cardFace(card,true,type==='animal'?deck.finish||'standard':'standard'):`<span class="ark-deck-empty">+</span><small>PICK ${typeLabel(type)} BELOW</small>`}</div>
        <div class="ark-deck-text"><span>${typeLabel(type)}</span><strong>${card?.name||'EMPTY SLOT'}</strong>
          ${type==='animal'&&deck.finish&&deck.finish!=='standard'?`<em class="ark-deck-finish" data-finish="${deck.finish}">${FINISH[deck.finish].name} FINISH</em>`:''}
          ${card&&type!=='animal'?`<button type="button" data-card="" data-card-unequip="${type}">REMOVE</button>`:''}</div>
      </div>`;
    }).join('');
    return `<section class="ark-dk" aria-label="Current deck">
      <header class="ark-dk-head">
        <div class="ark-dk-title"><small>CURRENT DECK</small><h2>${side==='p1'?'PLAYER 1':'PLAYER 2'}</h2></div>
        <div class="ark-player-tabs" role="group" aria-label="Player loadout">
          <button type="button" data-card-side="p1" aria-pressed="${side==='p1'}">PLAYER 1</button>
          <button type="button" data-card-side="p2" aria-pressed="${side==='p2'}">PLAYER 2</button>
        </div>
        <dl class="ark-dk-totals">
          <div data-stat="strength"><dt>STRENGTH</dt><dd>${st[0].strength}${plus('strength')?`<small>+${plus('strength')}</small>`:''}</dd></div>
          <div data-stat="health"><dt>HEALTH</dt><dd>${st[0].health}${plus('health')?`<small>+${plus('health')}</small>`:''}</dd></div>
        </dl>
      </header>
      <div class="ark-dk-row">
        <div class="ark-deck" aria-label="${side==='p1'?'Player 1':'Player 2'} three-card loadout">${slots}</div>
        ${animal?`<div class="ark-deck-summary" aria-label="What this loadout does">
          <strong>IN BATTLE</strong>${levels(animal)}${traitLine(animal)}
          <p class="ark-deck-strength"><small>TOTAL STRENGTH</small><b>${window.NoahsRoster?.strengthOf?.(animal.stats)??st[0].strength}</b></p>
          <ul>${[...effects,...extras].map(t=>`<li>${escape(t)}</li>`).join('')||'<li>No Strong or Miracle card equipped.</li>'}</ul>
          <p class="ark-binder-explainer">One Animal, one Strong, one Miracle. Both local players share this browser's collection; in solo, each CPU fighter brings its own deck.</p>
        </div>`:''}
      </div>
    </section>`;
  }
  // the deck in miniature, riding with the toolbar once the deck scrolls away
  function deckChips(s){
    const deck=s.decks[side];
    return `<div class="ark-dk-chips" aria-hidden="true"><small>${side==='p1'?'P1':'P2'} DECK</small>${core.TYPES.map(t=>{const c=core.BY_ID[deck[t]];
      return `<span class="ark-dk-chip" data-chip="${t}" data-type="${t}">${c?`<img src="${c.portrait||c.art||''}" alt="">${c.portrait||c.art?'':`<b>${c.symbol}</b>`}`:'<b>+</b>'}</span>`;}).join('')}</div>`;
  }
  function binderScreen(s){
    const deck=s.decks[side];
    const sections=(filter==='all'?core.TYPES:[filter]).map(t=>{
      const list=typeList(t),own=list.filter(c=>s.inventory[c.id]>0).length,open=!folded.has(t);
      return `<section class="ark-acc" data-acc="${t}" data-type="${t}" aria-label="${typeLabel(t)} cards">
        <button type="button" data-card="" class="ark-acc-head" data-acc-toggle="${t}" aria-expanded="${open}">
          <b>${typeLabel(t)} CARDS</b><small>${typeHelp(t)}</small><span>${own} / ${list.length} FOUND</span><i aria-hidden="true"></i></button>
        <div class="ark-acc-grid"${open?'':' hidden'}>${list.map(c=>cardTile(c,s,deck)).join('')}</div>
      </section>`;
    }).join('');
    return `${deckSection(s)}
    <div class="ark-col">
      <div class="ark-col-bar">${deckChips(s)}${toolbar(s)}</div>
      <p class="ark-binder-tip">Press EQUIP to slot a card into ${side==='p1'?'Player 1':'Player 2'}'s deck. Click a card to hold it up close.</p>
      ${sections}
    </div>
    <div class="ark-card-backup">
      <button type="button" data-card-backup-toggle>${showBackup?'HIDE':'EXPORT / IMPORT'} SAVE DATA</button>
      ${showBackup?`<div class="ark-backup-grid">
      <label>YOUR BACKUP <textarea readonly rows="5" data-card-export-text>${escape(store.exportSave())}</textarea></label>
      <button type="button" data-card-copy>COPY SAVE</button>
      <label>RESTORE BACKUP <textarea rows="5" data-card-import-text placeholder="Paste your saved JSON here">${escape(importText)}</textarea></label>
      <button type="button" data-card-import>IMPORT SAVE</button>
      <button type="button" data-card-dev-finishes title="For testing the looks: adds every finish to this browser's save">DEV · UNLOCK ALL FINISHES</button>
      </div>`:''}
    </div>`;
  }
  function render(which){
    const s=store.getState(),isBinder=which==='BINDER';
    return `<section class="panel ark-collection-panel screen-copy" aria-label="${isBinder?'Digital binder':'My cards'}">
      <div class="section-eyebrow">NOAH'S ARKADE · FIELD COLLECTION</div>
      <h1 class="panel-title">${isBinder?'THE BATTLE BINDER':'MY CARDS'}</h1>
      <p class="ark-card-subhead">${isBinder?'PREPARE YOUR NEXT EXPEDITION':'EVERY WILD LEGEND STARTS SOMEWHERE'}</p>
      ${isBinder?'':summary(s)}${nav(which)}
      ${message?`<p class="ark-card-notice" role="status">${escape(message)}</p>`:''}
      ${isBinder?binderScreen(s):inventoryScreen(s)}
      <p class="ark-card-local-note">Cards are saved only in this browser, not synced online. The Cloud Binder is planned for a future phase.</p>
    </section>${inspect?inspectView(s):''}`;
  }
  function updateMessage(msg){message=msg;refresh();}
  // a won match: a card, plus maybe a rare finish for the animal P1 fought with
  function grantBattleReward(animalId){
    const reward=store.grantReward();
    const finish=animalId?store.grantFinish(animalId):null;
    if(reward)message=`DUEL REWARD: ${reward.name}`+(finish?` · NEW ${finish.name} ${core.BY_ID[finish.card].name}!`:'');
    return reward?{...reward,finish}:finish?{finish}:null;
  }
  // ── the book: turn pages in place (no re-render), with a page leaf flipping
  function turn(d){
    const bk=ui.querySelector('.ark-bk');if(!bk||!d)return;
    const n=Number(bk.dataset.spreads)||1,to=Math.max(0,Math.min(n-1,spread+d));
    if(to===spread){bk.classList.remove('is-bump');void bk.offsetWidth;bk.classList.add('is-bump');return;}
    const dir=to>spread?'next':'prev';spread=to;
    bk.style.setProperty('--spread',String(spread));
    bk.querySelectorAll('.ark-bk-spread').forEach(el=>{const on=Number(el.dataset.spread)===spread;if(on)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden','true');});
    bk.querySelectorAll('[data-bk-goto]').forEach(b=>b.setAttribute('aria-selected',String(Number(b.dataset.bkGoto)===spread)));
    bk.querySelector('.ark-bk-prev').disabled=spread<=0;bk.querySelector('.ark-bk-next').disabled=spread>=n-1;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const leaf=document.createElement('div');leaf.className='ark-bk-leaf is-'+dir;leaf.setAttribute('aria-hidden','true');
      bk.querySelector('.ark-bk-book').appendChild(leaf);setTimeout(()=>leaf.remove(),700);
    }
    sfx('pageFlip');
  }
  function showCard(id,keepSpread=false){
    if(!core.BY_ID[id])return;
    const was=inspect;inspect=id;flipped=false;sfx(was?'move':'cardPick');
    // open on the spread that holds it, so putting it back lands where it lives
    const i=filtered().findIndex(c=>c.id===id);if(i>=0&&!keepSpread)spread=Math.floor(i/(PER_PAGE*2));
    refresh();
  }
  // equip: the card face flies from its shelf into the deck slot
  function flyTo(ghost,rect,type){
    if(!ghost||!rect||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const panel=ui.querySelector('.ark-collection-panel'),chip=panel?.classList.contains('is-stuck')?ui.querySelector(`.ark-dk-chip[data-chip="${type}"]`):null;
    const slot=chip||ui.querySelector(`.ark-deck-slot[data-slot="${type}"]`),dest=(chip||slot?.querySelector('.ark-deck-mini'))?.getBoundingClientRect();
    if(!dest)return;
    ghost.classList.add('ark-fly');Object.assign(ghost.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
    document.body.appendChild(ghost);
    const dx=dest.left-rect.left,dy=dest.top-rect.top,k=dest.width/rect.width;
    ghost.animate([{transform:'translate(0,0) scale(1) rotate(0)',opacity:1},
      {transform:`translate(${dx*.5}px,${dy*.5-60}px) scale(${(1+k)/2*1.1}) rotate(-8deg)`,opacity:1,offset:.55},
      {transform:`translate(${dx}px,${dy}px) scale(${k}) rotate(0)`,opacity:.9}],{duration:520,easing:'cubic-bezier(.3,.7,.3,1)'}).onfinish=()=>{
      ghost.remove();slot.classList.remove('is-pop');void slot.offsetWidth;slot.classList.add('is-pop');};
  }
  // holographic tilt: any card face follows the pointer (light glare + foil)
  let tiltRaf=0,tiltEv=null;
  ui.addEventListener('pointermove',e=>{
    if(!['CARDS','BINDER'].includes(screen())||e.pointerType==='touch')return;
    tiltEv=e;if(tiltRaf)return;
    tiltRaf=requestAnimationFrame(()=>{tiltRaf=0;const ev=tiltEv;
      const face=ev.target.closest?.('.ark-card-face');
      ui.querySelectorAll('.ark-card-face.is-tilt').forEach(f=>{if(f!==face){f.classList.remove('is-tilt');f.style.removeProperty('--rx');f.style.removeProperty('--ry');}});
      if(!face)return;
      const r=face.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width,y=(ev.clientY-r.top)/r.height;
      if(!face.classList.contains('is-tilt')){face.classList.add('is-tilt');sfx('cardHover');}
      face.style.setProperty('--mx',(x*100).toFixed(1)+'%');face.style.setProperty('--my',(y*100).toFixed(1)+'%');
      face.style.setProperty('--rx',((.5-y)*16).toFixed(2)+'deg');face.style.setProperty('--ry',((x-.5)*20).toFixed(2)+'deg');
    });
  });
  ui.addEventListener('pointerleave',()=>ui.querySelectorAll('.ark-card-face.is-tilt').forEach(f=>f.classList.remove('is-tilt')));
  // the wheel over the book turns its pages
  let wheelLock=0;
  ui.addEventListener('wheel',e=>{
    if(screen()!=='CARDS')return;
    const bk=e.target.closest?.('.ark-bk-book');
    if(bk&&!ui.querySelector('.ark-insp')){
      const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      const n=Number(ui.querySelector('.ark-bk')?.dataset.spreads)||1;
      if(n<2)return;
      e.preventDefault();const now=performance.now();if(now-wheelLock<450||Math.abs(d)<8)return;wheelLock=now;turn(d>0?1:-1);
    }
  },{passive:false});
  // swipe the book on touch
  let drag=null;
  ui.addEventListener('pointerdown',e=>{
    if(screen()!=='CARDS'||e.button!==0)return;
    const bk=e.target.closest?.('.ark-bk-book');
    if(bk&&e.pointerType!=='mouse')drag={bk,x:e.clientX};
  });
  window.addEventListener('pointerup',e=>{
    if(!drag)return;const dx=e.clientX-drag.x;drag=null;
    if(Math.abs(dx)>50)turn(dx<0?1:-1);
  });
  // keys: ← → turn pages (or move between cards held up), Enter opens the
  // focused card, F flips it, Esc puts it back (before the app's own Esc)
  window.addEventListener('keydown',e=>{
    const where=screen();if(!['CARDS','BINDER'].includes(where))return;
    const tag=document.activeElement?.tagName;if(['INPUT','TEXTAREA'].includes(tag))return;
    const stop=()=>{e.preventDefault();e.stopImmediatePropagation();};
    if(sortOpen&&e.key==='Escape'){stop();setSort(false);return;}
    if(inspect){
      const list=ordered(),i=list.findIndex(c=>c.id===inspect);
      if(e.key==='Escape'||e.key==='Backspace'){stop();inspect=null;flipped=false;sfx('back');refresh();return;}
      if(e.key==='ArrowRight'){stop();showCard(list[(i+1)%list.length].id);return;}
      if(e.key==='ArrowLeft'){stop();showCard(list[(i-1+list.length)%list.length].id);return;}
      if(e.key==='f'||e.key==='F'){stop();flipped=!flipped;sfx('cardPick');ui.querySelector('.ark-insp-card')?.classList.toggle('is-flipped',flipped);return;}
      return;
    }
    const tile=document.activeElement?.closest?.('[data-bk-open]');
    if(where==='BINDER'){if(tile&&(e.key==='Enter'||e.key===' ')){stop();showCard(tile.dataset.bkOpen,true);}return;}
    if(e.key==='ArrowRight'||e.key==='PageDown'){stop();turn(1);return;}
    if(e.key==='ArrowLeft'||e.key==='PageUp'){stop();turn(-1);return;}
    const tile2=tile;
    if(tile2&&(e.key==='Enter'||e.key===' ')){stop();showCard(tile2.dataset.bkOpen,Boolean(tile2.closest('.ark-bk-fin')));}
  },true);
  // the SORT BY menu opens in place; a choice re-sorts the book and the binder
  function setSort(open){
    sortOpen=open;const el=ui.querySelector('.ark-sort');if(!el)return;
    el.classList.toggle('is-open',open);el.querySelector('[data-sort-open]')?.setAttribute('aria-expanded',String(open));
    if(open)el.querySelector('[aria-selected="true"]')?.focus?.({preventScroll:true});
  }
  ui.addEventListener('click',async event=>{
    const target=event.target;
    if(!['CARDS','BINDER'].includes(screen()))return;
    const t=target.closest('[data-bk-turn]');if(t){turn(Number(t.dataset.bkTurn));return;}
    const g=target.closest('[data-bk-goto]');if(g){turn(Number(g.dataset.bkGoto)-spread);return;}
    if(target.closest('[data-insp-close]')){inspect=null;flipped=false;sfx('back');refresh();return;}
    const go=target.closest('[data-insp-go]');if(go){showCard(go.dataset.inspGo);return;}
    const ie=target.closest('[data-insp-equip]');
    if(ie){const sd=ie.dataset.inspEquip,ok=store.equip(sd,ie.dataset.cardFor);sfx(ok?'confirm':'back');
      updateMessage(ok?`EQUIPPED FOR ${sd==='p1'?'PLAYER 1':'PLAYER 2'}`:'CARD NOT OWNED');return;}
    if(target.closest('[data-insp-flip]')&&!target.closest('button')){flipped=!flipped;sfx('cardPick');
      ui.querySelector('.ark-insp-card')?.classList.toggle('is-flipped',flipped);return;}
    const op=target.closest('[data-bk-open]');if(op){showCard(op.dataset.bkOpen,Boolean(op.closest('.ark-bk-fin')));return;}
    if(target.closest('[data-sort-open]')){setSort(!sortOpen);sfx('move');return;}
    const so=target.closest('[data-sort]');
    if(so){sortBy=so.dataset.sort;sortOpen=false;spread=0;sfx('confirm');refresh();return;}
    if(sortOpen&&!target.closest('.ark-sort'))setSort(false);
    const acc=target.closest('[data-acc-toggle]');
    if(acc){const t=acc.dataset.accToggle,open=folded.has(t);if(open)folded.delete(t);else folded.add(t);
      acc.setAttribute('aria-expanded',String(open));acc.nextElementSibling?.toggleAttribute('hidden',!open);sfx(open?'pageFlip':'move');return;}
    const route=target.closest('[data-card-nav]');
    if(route){open(route.dataset.cardNav);return;}
    if(target.closest('[data-card-back]')){window.__arkade?.goBack();return;}
    const f=target.closest('[data-card-filter]');
    if(f){filter=f.dataset.cardFilter;spread=0;sfx('move');refresh();return;}
    const p=target.closest('[data-card-side]');
    if(p){side=p.dataset.cardSide;refresh();return;}
    const equip=target.closest('[data-card-equip]');
    if(equip){
      const id=equip.dataset.cardEquip,from=equip.closest('.ark-card-tile')?.querySelector('.ark-card-face');
      const rect=from?.getBoundingClientRect(),ghost=from?.cloneNode(true);
      const ok=store.equip(side,id);
      updateMessage(ok?'CARD EQUIPPED':'CARD NOT OWNED');
      if(ok){sfx('cardSlot');flyTo(ghost,rect,core.BY_ID[id]?.type);}
      return;
    }
    const fin=target.closest('[data-card-finish]');
    if(fin){
      // wearing a finish equips its animal on this side first
      if(store.getDeck(side).animal!==fin.dataset.cardFor)store.equip(side,fin.dataset.cardFor);
      const ok=store.setFinish(side,fin.dataset.cardFinish);
      updateMessage(ok?(fin.dataset.cardFinish==='standard'?'STANDARD FINISH':FINISH[fin.dataset.cardFinish].name+' FINISH ON'):'FINISH NOT FOUND YET');
      return;
    }
    if(target.closest('[data-card-dev-finishes]')){
      for(const c of core.CARDS.filter(c=>c.type==='animal'))
        for(const v of [0,.03,.1])store.grantFinish(c.animalId,()=>v);
      updateMessage('DEV: EVERY FINISH ADDED TO THIS SAVE');return;
    }
    const remove=target.closest('[data-card-unequip]');
    if(remove){store.unequip(side,remove.dataset.cardUnequip);updateMessage('SLOT CLEARED');return;}
    if(target.closest('[data-card-backup-toggle]')){showBackup=!showBackup;refresh();return;}
    if(target.closest('[data-card-copy]')){
      const txt=store.exportSave();
      try{await navigator.clipboard.writeText(txt);updateMessage('SAVE COPIED TO CLIPBOARD');}
      catch{updateMessage('COPY THE BACKUP TEXT MANUALLY');}
      return;
    }
    if(target.closest('[data-card-import]')){
      importText=ui.querySelector('[data-card-import-text]')?.value||'';
      const ok=store.importSave(importText);
      if(ok)importText='';
      updateMessage(ok?'BACKUP RESTORED':'INVALID BACKUP — NO CHANGES SAVED');
    }
  });
  window.NoahsCards=Object.freeze({
    render,open,store,grantBattleReward,
    equipAnimal:(playerIndex,animalId)=>store.equip(playerIndex===1?'p2':'p1','animal:'+animalId),
    getModifiers:(playerIndex,animalId)=>store.getModifiers(playerIndex===1?'p2':'p1',animalId),
    getFinish:(playerIndex,animalId)=>store.getFinish(playerIndex===1?'p2':'p1',animalId)
  });
})();
