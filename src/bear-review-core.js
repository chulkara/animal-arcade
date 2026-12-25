/* Deterministic, non-scoring Bear cinematic review.
 * Three reviewed native attacks followed by the Power knockout victory edit.
 * Never writes HP, match history, inventory or live game outcomes. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.NoahsBearReviewCore=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const MOVES=Object.freeze(['G','T','P']);
 const LABELS=Object.freeze({G:'GUTS · FERAL CHARGE',T:'TECHNIQUE · SKY POUNCE',P:'POWER · HIGH PAW STRIKE + VICTORY',S:'SPECIAL · SIGNATURE'});
 function events(state){
   const animals=state?.animals;
   if(!Array.isArray(animals)||animals.length!==2)throw new RangeError('Choose a two-animal battle first');
   // dev: window.__arkReviewAs='moose' reviews the Moose's films instead
   const who=(typeof window!=='undefined'&&window.__arkReviewAs)||'bear';
   const attacker=animals.findIndex(a=>a?.id===who);
   if(attacker<0)throw new RangeError('Select Brown Bear as one of the battle animals');
   const defender=1-attacker;
   // dev: window.__arkReviewMoves='S' (any of G/T/P/S) picks the films
   const list=(typeof window!=='undefined'&&/^[GTPS]+$/.test(window.__arkReviewMoves||'')?window.__arkReviewMoves.split(''):MOVES);
   if(!['bear','moose','shark'].includes(animals[defender]?.id))throw new RangeError('Unknown opponent');
   return Object.freeze(list.map((move,index)=>Object.freeze({
     key:'bear-review:'+attacker+':'+index,
     review:true,attacker,defender,attackerId:who,
     defenderId:animals[defender].id,move,technique:move,
     // dev: window.__arkReviewGold=true makes every non-final film a ✦ Gold Change art
     special:index<list.length-1&&typeof window!=='undefined'&&Boolean(window.__arkReviewGold),miracleName:null,miracleBonus:0,
     damage:0,remainingHp:animals[defender].hp,
     // Display-only numbers so the review shows the damage pops; HP is untouched.
     previewDamage:{G:30,T:24,P:46,S:60}[move],
     finished:index===list.length-1,knockout:index===list.length-1,perfect:true,
     // dev: window.__arkReviewRevive=true makes every non-final film a Resurrection
     resurrected:index<list.length-1&&typeof window!=='undefined'&&Boolean(window.__arkReviewRevive)
   })));
 }
 function label(index){
   const list=(typeof window!=='undefined'&&/^[GTPS]+$/.test(window.__arkReviewMoves||'')?window.__arkReviewMoves.split(''):MOVES);
   if(!Number.isInteger(index)||index<0||index>=list.length)throw new RangeError('Unknown Bear review step');
   return LABELS[list[index]];
 }
 return Object.freeze({MOVES,LABELS,events,label});
});
