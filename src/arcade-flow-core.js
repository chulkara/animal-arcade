/* Noah's Arkade: the arcade flow after PLAY (pure, no DOM).
   Players → enemy strength → Animal / Strong / Miracle card (binder picks) →
   loadout OK → route → opponent → tutorial prompt → the fight. One menu
   backdrop loop is picked per game and held for the whole flow (user, 2026-12-18). */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NoahsFlowCore=api;
})(typeof self!=='undefined'?self:this,function(){
  'use strict';
  const STAGES=Object.freeze(['city','jungle','beach']);
  // Normal keeps today's CPU; Strong aims harder. Display/difficulty only: rules unchanged.
  const STRENGTH=Object.freeze({NORMAL:{id:'NORMAL',cpuAim:.3},STRONG:{id:'STRONG',cpuAim:.45}});
  const SECONDS=Object.freeze({PLAYERS:30,STRENGTH:30,ANIMAL:30,STRONG:30,MIRACLE:30,READY:0,ROUTE:0,OPPONENT:20,TUTORIAL:10});
  const CARD_STEPS=Object.freeze({ANIMAL:'animal',STRONG:'strong',MIRACLE:'miracle'});

  // A new game draws a stage loop at random; it never repeats the previous game's
  // loop when there is another to pick.
  function pickStage(rng=Math.random,previous=null){
    if(typeof rng!=='function')throw new TypeError('Random source must be a function');
    const pool=STAGES.filter(s=>s!==previous);
    const list=pool.length?pool:STAGES;
    const r=Number(rng());
    const i=Math.min(list.length-1,Math.max(0,Math.floor((Number.isFinite(r)?r:0)*list.length)));
    return list[i];
  }
  // The ordered steps of one game. player = 0/1 (whose binder a card step opens).
  function steps(mode,{withPlayers=false}={}){
    const out=[];
    if(withPlayers)out.push({id:'PLAYERS',player:0});
    if(mode==='DUEL'){
      for(const player of [0,1])for(const id of ['ANIMAL','STRONG','MIRACLE'])out.push({id,player});
      out.push({id:'READY',player:0},{id:'OPPONENT',player:0},{id:'TUTORIAL',player:0});
      return out;
    }
    out.push({id:'STRENGTH',player:0});
    for(const id of ['ANIMAL','STRONG','MIRACLE'])out.push({id,player:0});
    out.push({id:'READY',player:0},{id:'ROUTE',player:0},{id:'OPPONENT',player:0},{id:'TUTORIAL',player:0});
    return out;
  }
  function createFlow({mode='SOLO',withPlayers=false,rng=Math.random,previousStage=null}={}){
    const m=mode==='DUEL'?'DUEL':'SOLO';
    return {mode:m,steps:steps(m,{withPlayers}),index:0,stage:pickStage(rng,previousStage),strength:'NORMAL',done:false};
  }
  function current(flow){return flow.steps[flow.index]||null;}
  function advance(flow){
    if(flow.index<flow.steps.length-1)flow.index++;else flow.done=true;
    return current(flow);
  }
  // Back one step; returns false when already on the first step (leave the flow).
  function retreat(flow){
    if(flow.index===0)return false;
    flow.index--;
    // READY and ROUTE are passing beats: going back skips over them.
    while(flow.index>0&&['READY','ROUTE'].includes(flow.steps[flow.index].id))flow.index--;
    return true;
  }
  // Switching between 1P/2P on the players screen rebuilds the steps after it.
  function setMode(flow,mode){
    const m=mode==='DUEL'?'DUEL':'SOLO';
    if(flow.mode===m)return flow;
    const hadPlayers=flow.steps[0]?.id==='PLAYERS';
    flow.mode=m;flow.steps=steps(m,{withPlayers:hadPlayers});flow.index=0;
    return flow;
  }
  function cpuAim(flow){return flow.mode==='SOLO'?(STRENGTH[flow.strength]||STRENGTH.NORMAL).cpuAim:0;}
  function seconds(step){return step?SECONDS[step.id]||0:0;}
  // The card type a step picks (animal/strong/miracle) or null.
  function cardType(step){return step?CARD_STEPS[step.id]||null:null;}
  return Object.freeze({STAGES,STRENGTH,SECONDS,pickStage,steps,createFlow,current,advance,retreat,setMode,cpuAim,seconds,cardType});
});
