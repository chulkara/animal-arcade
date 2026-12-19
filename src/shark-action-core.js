/* Great White Shark: original procedural attack staging layered on the
 * bundled model's own clips (Swim, SwimFast, Bite1, Bite2, Hit). The model is
 * CC-BY 4.0 by Mateus Schwaab; every key below is this game's own motion.
 *
 * The shark fights in the forest arena, swimming ~0.9 m above the floor.
 * Each move scrubs one of its clips (clipTime, seconds) so the jaws open and
 * snap exactly on the authored beats, and adds whole-body staging:
 *   travel  m forward along its facing     lift  m up (on top of the hover)
 *   pitch   rad, + nose up                 yaw   rad, + turn to its own left
 *           (pitch may run through full turns: the Tail lash flips once)
 *   roll    rad about its length           bend  rad, S-curve through the body
 *   tail    rad, extra tail-fin whip       jaw   0..1 extra jaw opening
 *   headYaw rad                            clipTime  s into the move's clip
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NoahsSharkActionCore=api;
})(typeof window==='object'?window:null,function(){
'use strict';
const FIELDS=Object.freeze(['travel','lift','pitch','yaw','roll','bend','tail','jaw','headYaw','clipTime']);
const ZERO=Object.freeze(Object.fromEntries(FIELDS.map(k=>[k,0])));
const key=(ms,pose={})=>Object.freeze({ms,...ZERO,...pose});
const TAU=Math.PI*2;
// Height of the shark's belly above the forest floor, and its idle bob.
const HOVER=.9,BOB=.06,BOB_HZ=.32;
// clip: which of the model's clips the move scrubs (loaded under these keys).
const MOVES=Object.freeze({
 // Big, readable silhouettes (arcade Great White Shark, OOwmlvMGHi4): every
 // strike is one long arc with the body bent as a single S (bend one way,
 // tail the other), the jaws held wide on the wind-up and SNAPPED shut on
 // the contact key (extra jaw drops to 0 within ~90 ms while the clip's own
 // bite closes), and no back-and-forth jitter between the keys.
 // Ramming bite: a long coil back with the jaws gaping, a beat held wide,
 // then the whole body drives forward and the jaws slam on contact.
 Guts:Object.freeze({label:'Ramming bite',clip:'bite1',contact:840,frames:Object.freeze([
  key(0),
  key(300,{travel:-.32,lift:.06,pitch:.10,bend:.42,tail:-.38,jaw:.15,clipTime:.22}),
  key(640,{travel:-.40,lift:.10,pitch:.16,bend:.30,tail:-.30,jaw:.50,clipTime:.40}),
  key(760,{travel:.18,lift:.04,pitch:-.02,bend:-.12,tail:.30,jaw:.50,clipTime:.44}),
  key(840,{travel:.85,pitch:-.12,bend:-.30,tail:.55,clipTime:.62}),
  key(1060,{travel:.62,pitch:-.05,bend:.12,tail:-.18,clipTime:.80}),
  key(1450,{clipTime:1.04})
 ])}),
 // Tail lash (arcade Tail Slug, 40.5-42.25 s): hovers and gathers, charges
 // in low, then SOMERSAULTS up over the victim nose-first (a back flip,
 // pitch climbing through a full turn while the body arcs over its head)
 // and, past the top, brings its TAIL DOWN onto it on the contact; a
 // second, smaller slam, then it curls round level again. Pitch ends at a
 // full turn (2π = level).
 Technique:Object.freeze({label:'Tail lash',clip:'swimFast',contact:1300,frames:Object.freeze([
  // (2026-12-19, arcade tail move 183.0-185.4 s) a long LOW charge across the
  // ground first - three hard tail beats, the body driving at the victim -
  // then the back flip up and over it and the tail down on the contact
  key(0),
  key(200,{travel:-.15,lift:.05,pitch:.06,bend:.30,tail:-.30,clipTime:.12}),
  key(420,{travel:.55,lift:-.22,pitch:-.10,bend:-.30,tail:.42,clipTime:.28}),
  key(640,{travel:1.30,lift:-.28,pitch:-.12,bend:.30,tail:-.42,clipTime:.44}),
  key(860,{travel:2.20,lift:-.26,pitch:-.14,bend:-.24,tail:.42,clipTime:.60}),
  key(1000,{travel:2.95,lift:1.00,pitch:1.00,bend:.28,tail:-.35,clipTime:.74}),
  key(1100,{travel:3.55,lift:1.42,pitch:3.05,bend:.40,tail:-.20,clipTime:.88}),
  key(1200,{travel:4.05,lift:1.56,pitch:5.10,bend:.25,tail:.20,clipTime:1.02}),
  key(1300,{travel:4.45,lift:.85,pitch:7.15,bend:-.35,tail:.85,clipTime:1.16}),
  key(1370,{travel:4.47,lift:.72,pitch:7.40,bend:-.20,tail:.35,clipTime:1.22}),
  key(1470,{travel:4.40,lift:.85,pitch:6.95,bend:.30,tail:-.45,clipTime:1.32}),
  key(1560,{travel:4.35,lift:.78,pitch:7.30,bend:-.30,tail:.60,clipTime:1.40}),
  key(2200,{pitch:TAU,clipTime:1.56})
 ])}),
 // Breach strike (arcade Assault, 19-24 s): a held showcase first - it
 // surges at the lens, then hangs back on a slow tail beat with the jaws
 // opening wide - then breaches high, nose up, and crashes down jaws-first
 // onto the victim, snapping shut on the contact.
 Power:Object.freeze({label:'Breach strike',clip:'bite2',contact:1250,frames:Object.freeze([
  key(0),
  key(220,{travel:.32,lift:.04,pitch:-.10,bend:.22,tail:-.30,clipTime:.08}),
  key(520,{travel:-.22,lift:.12,pitch:.14,bend:-.26,tail:.36,jaw:.40,clipTime:.30}),
  key(800,{travel:-.30,lift:-.10,pitch:.30,bend:.26,tail:-.34,jaw:.65,clipTime:.55}),
  key(1050,{travel:.30,lift:1.40,pitch:.75,bend:-.10,tail:.30,jaw:.65,clipTime:.66}),
  key(1160,{travel:.52,lift:1.05,pitch:-.10,bend:.10,tail:-.20,jaw:.65,clipTime:.74}),
  key(1250,{travel:.70,lift:.50,pitch:-.58,bend:-.20,tail:.45,clipTime:.84}),
  key(1500,{travel:.48,lift:.08,pitch:-.14,bend:.10,tail:-.15,clipTime:1.0}),
  key(1850,{clipTime:1.25})
 ])}),
 // Deep-sea frenzy (arcade Grand Mole opening): the same held showcase -
 // surge, hang back on two slow tail beats, jaws gaping wider each beat -
 // then the lunge, one decisive bite on the contact and a full death roll
 // about its own length.
 Special:Object.freeze({label:'Deep-sea frenzy',clip:'bite1',contact:1400,frames:Object.freeze([
  key(0),
  key(250,{travel:.30,lift:.04,pitch:-.08,bend:.26,tail:-.34,clipTime:.15}),
  key(600,{travel:-.18,lift:.12,pitch:.14,bend:-.30,tail:.40,jaw:.40,clipTime:.36}),
  key(900,{travel:-.24,lift:.18,pitch:.18,bend:.30,tail:-.36,jaw:.62,clipTime:.40}),
  key(1150,{travel:-.32,lift:.14,pitch:.12,bend:-.36,tail:.44,jaw:.75,clipTime:.42}),
  key(1310,{travel:.12,lift:.06,pitch:-.02,bend:.10,tail:-.30,jaw:.68,clipTime:.45}),
  key(1400,{travel:.68,pitch:-.08,bend:-.18,tail:.40,clipTime:.62}),
  key(1850,{travel:.50,roll:TAU,bend:.2,tail:-.25,clipTime:.70}),
  key(2300,{roll:TAU,clipTime:1.04})
 ])})
});
const CODE=Object.freeze({G:'Guts',T:'Technique',P:'Power',S:'Special'});
const LENGTH=Object.freeze(Object.fromEntries(Object.entries(CODE).map(([m,c])=>[m,MOVES[c].frames.at(-1).ms])));
const CONTACT=Object.freeze(Object.fromEntries(Object.entries(CODE).map(([m,c])=>[m,MOVES[c].contact])));
function slope(frames,i,field){
 if(i<=0||i>=frames.length-1)return 0;
 const a=frames[i-1],b=frames[i+1],c=frames[i];
 const d1=c[field]-a[field],d2=b[field]-c[field];
 if(d1*d2<=0)return 0; // a turning point holds still: no overshoot
 return (b[field]-a[field])/Math.max(1,b.ms-a.ms);
}
function sampleMove(name,ms,{reducedMotion=false}={}){
 if(!Object.hasOwn(MOVES,name))throw new RangeError('Unknown shark move: '+name);
 if(!Number.isFinite(ms)||ms<0)throw new TypeError('Bad timestamp');
 const move=MOVES[name],frames=move.frames,duration=frames.at(-1).ms;
 const elapsed=Math.min(duration,ms);
 if(reducedMotion)return {name,clip:move.clip,complete:elapsed===duration,duration,pose:{...ZERO}};
 let i=0;while(i+1<frames.length-1&&frames[i+1].ms<=elapsed)i++;
 const a=frames[i],b=frames[Math.min(i+1,frames.length-1)];
 const width=b.ms-a.ms,t=width===0?1:(elapsed-a.ms)/width;
 const h00=2*t*t*t-3*t*t+1,h10=t*t*t-2*t*t+t,h01=-2*t*t*t+3*t*t,h11=t*t*t-t*t;
 const pose={};
 for(const field of FIELDS){
  const value=h00*a[field]+h10*width*slope(frames,i,field)+h01*b[field]+h11*width*slope(frames,i+1,field);
  pose[field]=Math.max(Math.min(a[field],b[field]),Math.min(Math.max(a[field],b[field]),value));
 }
 return {name,clip:move.clip,complete:elapsed===duration,duration,pose};
}
// Idle hover: belly height above the floor (m) at time t (ms).
function hover(t,{reducedMotion=false}={}){
 if(reducedMotion||!Number.isFinite(t))return HOVER;
 return HOVER+BOB*Math.sin(t/1000*TAU*BOB_HZ);
}
// Knockout (no clip of its own): rolls onto its flank, pale belly to the
// lens, and drops onto the dirt. p 0..1 along the fall; the get-up plays it
// backwards. (Belly-up, its dorsal fin propped it above the ground.)
const KO_ROLL=1.75;
function knockout(p){
 const u=Math.max(0,Math.min(1,p)),e=u*u*(3-2*u);
 return {roll:KO_ROLL*e,sink:Math.min(1,e*1.15),bend:.35*Math.sin(Math.PI*u)};
}
return Object.freeze({FIELDS,MOVES,CODE,LENGTH,CONTACT,HOVER,BOB,KO_ROLL,sampleMove,hover,knockout});
});
