/* Active roster: Brown Bear, Mountain Moose and Great White Shark.
 * Bear/Moose FBX packs load locally; the shark GLB is bundled (CC-BY 4.0,
 * Mateus Schwaab - see THIRD_PARTY_ASSETS.md). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.NoahsRoster=api;})(typeof window!=='undefined'?window:null,function(){
'use strict';
const ANIMALS=Object.freeze({
 bear:Object.freeze({id:'bear',name:'BROWN BEAR',label:'BROWN BEAR',type:'FOREST GUARDIAN',art:'./assets/bear-placeholder.svg',portrait:'./assets/portraits/bear.webp',legend:'Guardian of the old forest.',affinity:'forest',
 moves:Object.freeze({G:'FERAL CHARGE',T:'SKY POUNCE',P:'HIGH PAW STRIKE',S:'BOULDER CRASH'}),
 native:Object.freeze({idle:'Stand_Idle_01.FBX',run:'Loco_Run.FBX',G:'Attack_Run_01_AttackF.FBX',T:'Attack_StandAngry_01_Low.FBX',P:'Attack_StandAngry_01_High.FBX',S:'Attack_StandAngry_02_High.FBX',hit:'Hit_Stand_F01.FBX',knockout:'Death_Stand_R01.FBX',victory:'StandHind_Idle_01.FBX'})}),
 moose:Object.freeze({id:'moose',name:'MOUNTAIN MOOSE',label:'MOUNTAIN MOOSE',type:'HIGHLAND TITAN',art:'./assets/moose-placeholder.svg',portrait:'./assets/portraits/moose.webp',legend:'Thunder of hooves across the highland.',affinity:'highland',
 moves:Object.freeze({G:'ANTLER CHARGE',T:'CROSS-ANTLER SWEEP',P:'TWO-HOOF STOMP',S:'LEAPING ANTLER DRIVE'}),
 native:Object.freeze({idle:'Stand_Idle_01.FBX',run:'Loco_Run.FBX',hit:'Hit_Stand_L01.FBX',knockout:'Death_Stand_R01.FBX',victory:'Stand_Idle_02.FBX'})}),
 // Fights in the same forest arena, swimming ~0.9 m above the floor.
 shark:Object.freeze({id:'shark',name:'GREAT WHITE SHARK',label:'GREAT WHITE',type:'ABYSSAL HUNTER',art:'./assets/shark-placeholder.svg',portrait:'./assets/portraits/shark.webp',legend:'It swims through the air as if the forest were the sea.',affinity:'ocean',
 moves:Object.freeze({G:'RAMMING BITE',T:'TAIL LASH',P:'BREACH STRIKE',S:'DEEP-SEA FRENZY'}),
 native:Object.freeze({idle:'Swim',run:'SwimFast',hit:'Hit',knockout:'(procedural)',victory:'Swim'})})
});
const ids=Object.freeze(Object.keys(ANIMALS));
// Solo opponent: Bear and Moose keep their rivalry; the shark hunts the Bear.
const RIVAL=Object.freeze({bear:'moose',moose:'bear',shark:'bear'});
function opponentOf(id){if(!Object.hasOwn(ANIMALS,id))throw new RangeError('Invalid roster animal');return RIVAL[id];}
// Solo run ladder (2026-12-01, from the arcade's three-opponent run, Brown
// Bear y36Y_Ue2Pr0 6 s): a weaker first opponent, a full-strength second,
// and a hidden final BOSS — the rival again, stronger, in a chrome coat.
const LADDER=Object.freeze({
 bear:Object.freeze(['moose','shark','moose']),
 moose:Object.freeze(['bear','shark','bear']),
 shark:Object.freeze(['bear','moose','bear'])
});
const TIERS=Object.freeze(['rookie','rival','boss']);
function ladderOf(id){if(!Object.hasOwn(ANIMALS,id))throw new RangeError('Invalid roster animal');
 return LADDER[id].map((opp,i)=>Object.freeze({id:opp,tier:TIERS[i]}));}
// a card's G/T/P (1-5) adjusted for the ladder tier: rookie loses one point
// from its best stat, boss gains one on each (max 5)
function tierStats(stats,tier){
 const st={G:stats?.G??3,T:stats?.T??3,P:stats?.P??3};
 if(tier==='rookie'){const best=['G','T','P'].reduce((a,b)=>st[b]>st[a]?b:a,'G');st[best]=Math.max(1,st[best]-1);}
 if(tier==='boss')for(const t of ['G','T','P'])st[t]=Math.min(5,st[t]+1);
 return st;
}
// the arcade's TOTAL STRENGTH readout: G+T+P, 15 points = 10 000 (display only)
function strengthOf(stats){return Math.round(((stats?.G||0)+(stats?.T||0)+(stats?.P||0))/15*100)*100;}
// the type of an animal's best attack: its highest stat (ties: P, then T, then G)
function bestType(stats){return ['P','T','G'].reduce((a,b)=>(stats?.[b]||0)>(stats?.[a]||0)?b:a,'P');}
function motionFor(id,{technique=null,special=false,reaction=null}={}){
 const a=ANIMALS[id];if(!a)throw new RangeError('Invalid roster animal');
 if(reaction){if(!['idle','run','hit','knockout','victory'].includes(reaction))throw new RangeError('Invalid reaction');return {id:reaction,kind:'native',file:a.native[reaction]};}
 if(!['G','T','P'].includes(technique))return {id:'idle',kind:'native',file:a.native.idle};
 const key=special?'S':technique;
 if(id==='bear')return {id:key,kind:'native',file:a.native[key]};
 return {id:key,kind:'procedural',move:{G:'Guts',T:'Technique',P:'Power',S:'Special'}[key]};
}
return Object.freeze({ANIMALS,ids,opponentOf,motionFor,LADDER,ladderOf,tierStats,strengthOf,bestType});
});