#!/usr/bin/env node
/* Solo-run pacing simulator (balance tool, not shipped to the browser).
 * Plays N full solo runs (Bear vs its ladder) through the real match session
 * and prints rounds per bout, how far runs get, the clear rate, how often hits
 * are Gold Change arts / Miracles, who lands the Gold arts and how many
 * Resurrections each side gets per bout.
 *   node scripts/pace-sim.cjs [style] [runs] [seed]
 * style: aim50   - aims at 50 (55%), 40 (20%), ✦ (15%, when on the strip), else random
 *        skilled - aims at ✦ whenever the CHANCE spin put it on the strip (lands it
 *                  60% of the time, otherwise a random face), otherwise at 50
 *        all     - both styles (default) */
'use strict';
const path=require('path');
const src=f=>path.join(__dirname,'..','src',f);
const cards=require(src('cards-core.js'));
const roster=require(src('roster-core.js'));
const {createMatch}=require(src('match-session.js'));

function mulberry32(seed){
  let a=seed>>>0;
  return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}

function pickPower(style,s,strip,rand){
  const any=()=>strip[Math.floor(rand()*strip.length)];
  if(style==='skilled'){
    const info=s.reelInfo(0,'POWER');
    if((info.chance??true)&&strip.includes('MARK'))return rand()<.6?'MARK':any();
    return strip.includes(50)?(rand()<.6?50:any()):any();
  }
  const r=rand();
  const v=r<.55?50:r<.75?40:r<.9?'MARK':any();
  return strip.includes(v)?v:any();
}

function run(style,rand,stats){
  const ladder=roster.ladderOf('bear');
  const tiered=(id,bout)=>{const m=cards.cpuModifiers?.(id)||{};const tier=ladder[bout-1]?.tier;
    return {...m,effects:(m.effects||[]).map(e=>e.kind==='stat'?{...e,...roster.tierStats(e,tier)}:e)};};
  const s=createMatch({mode:'SOLO',picks:['bear',ladder[0].id],modifiers:[cards.cpuModifiers('bear'),{}],
    cpuAim:.3,opponents:ladder.map(l=>l.id),modifiersFor:tiered,rng:rand});
  let rounds=0,bout=0;
  for(let g=0;g<800;g++){
    const st=s.getState();
    if(st.phase==='FINISHED'){
      stats.rounds[bout]+=rounds;stats.reached[bout]++;rounds=0;
      if(st.session.complete||st.winner!==0){if(st.session.result==='CLEARED')stats.clear++;break;}
      s.nextBout();bout++;continue;
    }
    if(st.phase==='RESULT'){s.nextRound();continue;}
    const strip=s.reel(0,st.phase);
    const v=st.phase==='ATTACK'?strip[Math.floor(rand()*strip.length)]:pickPower(style,s,strip,rand);
    const a=s.stop(v),e=a.lastEvent;
    if(e&&e.kind==='HIT'&&(a.phase==='RESULT'||a.phase==='FINISHED')){
      rounds++;stats.hits++;
      if(e.miracle)stats.miracle++;
      else if(e.goldChange){stats.gold++;if(e.attacker===1)stats.cpuGold++;}
      if(e.resurrected)stats.revive[bout][e.defender]++;
    }
  }
}

function sim(style,N,seed){
  const rand=mulberry32(seed);
  const stats={rounds:[0,0,0],reached:[0,0,0],clear:0,hits:0,gold:0,cpuGold:0,miracle:0,
    revive:[[0,0],[0,0],[0,0]]};
  for(let i=0;i<N;i++)run(style,rand,stats);
  const per=(n,d)=>d?(n/d).toFixed(2):'-';
  const pct=(n,d)=>d?(n/d*100).toFixed(1)+'%':'-';
  console.log(`\n${style} (${N} runs, seed ${seed})`);
  console.log('  rounds per bout 1/2/3 :',[0,1,2].map(b=>per(stats.rounds[b],stats.reached[b])).join(' / '));
  console.log('  runs reaching bout    :',stats.reached.join(' / '));
  console.log('  solo clear rate       :',pct(stats.clear,N));
  console.log('  Gold art % of hits    :',pct(stats.gold,stats.hits),' (by the CPU:',stats.cpuGold+')');
  console.log('  Miracle % of hits     :',pct(stats.miracle,stats.hits));
  console.log('  Resurrections/bout P/CPU:',[0,1,2].map(b=>per(stats.revive[b][0],stats.reached[b])+'/'+
    per(stats.revive[b][1],stats.reached[b])).join('  '));
  return stats;
}

if(require.main===module){
  const style=process.argv[2]||'all',N=Number(process.argv[3])||3000,seed=Number(process.argv[4])||1;
  for(const st of style==='all'?['aim50','skilled']:[style])sim(st,N,seed);
}
module.exports={sim,mulberry32};
