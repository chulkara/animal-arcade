/* Phase 4.5 match coordinator.
 * Verified flow from Animal Kaiser Plus 2024 operation manual sections
 * 5-2-2 and 5-2-3: three consecutive solo victories with player HP carry,
 * local two-player versus until one side wins twice.
 * Damage, animal roster, and CPU probability remain original prototypes. */
(function(root,factory){
  const engine=typeof module==='object'&&module.exports?
    require('./combat-engine.js'):root?.ArkadeCombatEngine;
  const api=factory(engine);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.ArkadeMatch=api;
})(typeof window!=='undefined'?window:null,function(engine){
  'use strict';
  if(!engine?.createBattle)throw Error('Combat engine must load before match coordinator');
  // opponents: solo only, the CPU animal for each bout (a ladder); modifiersFor(id,bout)
  // gives that bout's CPU modifiers. Without them every bout replays picks[1].
  // Pacing (2026-12-18, see the engine's TIER_HP / MARK_CHANCE): only the solo
  // BOSS resurrects (or a card grants it), the solo CPU never lands a Gold
  // Change art, ✦ is on a power reel only after a CHANCE SPIN, and the solo
  // CPU's max health follows its ladder tier (bout 1/2/3 = rookie/rival/boss).
  const TIERS=Object.freeze(['rookie','rival','boss']);
  const AIM_RAMP=Object.freeze([0,1/6,1/3]);
  function createMatch({mode='SOLO',picks=['bear','moose'],modifiers=[],rng=Math.random,cpuAim=0,opponents=null,modifiersFor=null,
    markChance=engine.MARK_CHANCE}={}){
    if(!['SOLO','DUEL'].includes(mode))throw Error('Invalid match mode');
    if(!Array.isArray(picks)||picks.length!==2)throw Error('Match requires two animals');
    const target=mode==='SOLO'?3:2;
    const originalPicks=[...picks],originalModifiers=[...modifiers];
    let battle,bout,wins,complete,processed;
    const ladder=mode==='SOLO'&&Array.isArray(opponents)&&opponents.length?[...opponents]:null;
    function newBout(startingHp=[engine.BASE_HP,engine.BASE_HP]){
      // (the solo CPU always starts a bout on its own max health)
      const opp=ladder?.[bout-1]??originalPicks[1];
      const boutPicks=[originalPicks[0],opp];
      const boutMods=[originalModifiers[0],ladder&&modifiersFor?modifiersFor(opp,bout):originalModifiers[1]];
      const solo=mode==='SOLO';
      const cpuMax=solo&&ladder?engine.TIER_HP[TIERS[Math.min(bout,TIERS.length)-1]]:engine.BASE_HP;
      battle=engine.createBattle({
        mode,picks:boutPicks,modifiers:boutMods,
        rng,initialHp:[startingHp[0],solo?cpuMax:startingHp[1]],
        maxHp:[engine.BASE_HP,cpuMax],
        // Resurrection: the solo boss only; in a duel only from a card
        resurrect:solo?[false,bout>=target]:[false,false],
        cpuMark:!solo,markChance,
        // the solo CPU lands its best number a little more often each bout:
        // never on the rookie, then a sixth and a third of cpuAim (pace sim
        // 2026-12-18: with no player Resurrection the old .3/.4/.5 ramp let a
        // skilled player clear one run in five)
        cpuAim:mode==='SOLO'&&cpuAim>0?Math.min(.55,cpuAim*(AIM_RAMP[bout-1]??AIM_RAMP[AIM_RAMP.length-1])):0
      });
      processed=false;
    }
    function reset(){
      wins=[0,0];bout=1;complete=false;
      newBout();
      return getState();
    }
    function getState(){
      const battleState=battle.getState();
      const winner=battleState.phase==='FINISHED'?battleState.winner:null;
      return {...battleState,session:{
        mode,bout,goal:target,wins:[...wins],complete,
        opponents:ladder?[...ladder]:null,boss:Boolean(ladder)&&bout>=target,
        result:complete?
          (mode==='SOLO'?(wins[0]>=target?'CLEARED':'DEFEATED'):'SET_COMPLETE'):
          (winner!==null?'BOUT_COMPLETE':'IN_PROGRESS')
      }};
    }
    function stop(value){
      const before=battle.getState();
      const result=battle.stop(value);
      if(!processed&&before.phase!=='FINISHED'&&result.phase==='FINISHED'){
        processed=true;
        wins[result.winner]++;
        complete=mode==='SOLO'?
          (result.winner===1||wins[0]>=target):
          wins.some(n=>n>=target);
      }
      return getState();
    }
    function nextRound(){battle.nextRound();return getState();}
    function nextBout(){
      const current=battle.getState();
      if(current.phase!=='FINISHED'||!processed||complete)
        throw new Error('Cannot advance until a non-final bout finishes');
      const hp=mode==='SOLO'?
        [current.animals[0].hp,engine.BASE_HP]:
        [engine.BASE_HP,engine.BASE_HP];
      if(hp[0]<=0)throw new Error('Cannot continue from a defeated animal');
      bout++;newBout(hp);
      return getState();
    }
    reset();
    // a player's reel strip right now (card effects can add faces)
    function reel(player,phase){return battle.reel(player,phase);}
    function reelInfo(player,phase){return battle.reelInfo(player,phase);}
    return Object.freeze({stop,nextRound,nextBout,reset,getState,reel,reelInfo});
  }
  return Object.freeze({createMatch,TIERS,AIM_RAMP});
});
