/* Noah's Arkade — impact-driven secondary motion (pure parts).
 * Grass and foliage sway a little in the wind and bend away from a shockwave
 * ring that runs out from every heavy impact (blows, landings, the quake, the
 * crush stomps, a far crash); the struck animal's coat shivers in a small
 * ripple running out from the blow. Cheap vertex-shader motion (the idea of
 * the swaying leaves/ropes in Shopify's 2026 BFCM skate game), restrained.
 *
 * This module holds what can be tested without a GPU: the impact queue
 * (add / merge / expire / pack into uniforms), the strength table, and the
 * wave functions in JS that the GLSL below mirrors line for line. The
 * runtime (arena3d-runtime.js) fires impacts; forest-arena.js patches the
 * foliage materials; the coat shiver rides the aura's single onBeforeCompile.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NoahsImpactRipple=api;
})(typeof window!=='undefined'?window:null,function(){
'use strict';
// ── foliage shockwave ──
const MAX=4;                 // impacts live at once (vec4 uRip[4])
const WAVE=Object.freeze({
  speed:11,                  // m/s, the ring's front
  r0:7,                      // m, distance falloff: 1/(1+(r/r0)^2)
  damp:3.2,                  // 1/s, a tuft's wobble dies away
  omega:13,                  // rad/s, ~2 Hz spring-back wobble
  life:3,                    // s, an impact is dropped after this
  maxLean:.5,                // rad-ish, total bend clamp
  gain:.55                   // lean per unit strength at r=0
});
const WIND=Object.freeze({dir:[.8,.6],a1:.035,f1:1.6,a2:.02,f2:2.7});
// how hard each kind of impact pushes the grass (1 = a normal landing)
const STRENGTH=Object.freeze({blow:.55,landing:.85,stomp:.7,quake:1.25,crash:1.4,test:1});
const MERGE=Object.freeze({dist:.8,dt:.09});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function strengthOf(kind,scale=1){return (STRENGTH[kind]??STRENGTH.blow)*Math.max(0,Number(scale)||0);}
// the lean one impact puts on a tuft r metres away, `age` s after it fired
function wave(r,age,strength,w=WAVE){
  r=Math.max(0,r);
  const tau=age-r/w.speed;
  if(!(tau>0)||!(strength>0)||age>=w.life)return 0;
  const fall=1/(1+(r*r)/(w.r0*w.r0));
  const tail=1-smoothstep(w.life-.5,w.life,age);
  return w.gain*strength*fall*Math.exp(-tau*w.damp)*Math.sin(tau*w.omega)*tail;
}
function smoothstep(e0,e1,x){const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t);}
// the whole lean (xz vector) at a point: wind + every live impact, clamped
function lean(x,z,t,impacts,{wind=1,phase=0}={}){
  let lx=0,lz=0;
  for(const im of impacts||[]){
    if(!(im?.strength>0))continue;
    const dx=x-im.x,dz=z-im.z,r=Math.hypot(dx,dz);
    const k=wave(r,t-im.t,im.strength);
    if(!k)continue;
    const inv=r>1e-4?1/r:0;lx+=dx*inv*k;lz+=dz*inv*k;
  }
  const len=Math.hypot(lx,lz);
  if(len>WAVE.maxLean){lx*=WAVE.maxLean/len;lz*=WAVE.maxLean/len;}
  const ws=wind*(WIND.a1*Math.sin(t*WIND.f1+phase)+WIND.a2*Math.sin(t*WIND.f2+phase*1.3));
  return [lx+WIND.dir[0]*ws,lz+WIND.dir[1]*ws];
}
// remaining push of an impact (for picking which one to replace when full)
const energy=(im,t)=>im.strength*Math.exp(-Math.max(0,t-im.t)*.8)*(t-im.t<WAVE.life?1:0);

function createQueue(){return {items:[]};}
function expire(q,t){q.items=q.items.filter(im=>t-im.t<WAVE.life&&t>=im.t-1);return q;}
function add(q,{x=0,z=0,strength=1,t=0}={}){
  if(!(strength>0)||!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(t))return q;
  expire(q,t);
  // the same thud reported twice (a blow and its dust) is one impact
  const twin=q.items.find(im=>Math.hypot(im.x-x,im.z-z)<MERGE.dist&&Math.abs(im.t-t)<MERGE.dt);
  if(twin){twin.strength=Math.max(twin.strength,strength);return q;}
  const im={x,z,t,strength};
  if(q.items.length<MAX)q.items.push(im);
  else{
    let k=0;for(let i=1;i<q.items.length;i++)if(energy(q.items[i],t)<energy(q.items[k],t))k=i;
    q.items[k]=im;
  }
  return q;
}
function clear(q){q.items=[];return q;}
// vec4 uRip[4] = (x, z, start s, strength); empty slots strength 0
function pack(q,t,out=new Float32Array(MAX*4)){
  if(t!=null)expire(q,t);
  out.fill(0);
  q.items.slice(0,MAX).forEach((im,i)=>{out[i*4]=im.x;out[i*4+1]=im.z;out[i*4+2]=im.t;out[i*4+3]=im.strength;});
  return out;
}

// ── coat shiver on the struck animal ──
// A small radial ripple along the skinned normal from the contact point.
// All lengths are in body units (multiplied by the animal's size scale).
const SHIVER=Object.freeze({
  amp:.016,                  // m at the contact, ×size
  speed:6.5,                 // m/s over the body, ×size
  wavelength:.42,            // m, ×size
  reach:.95,                 // m, spatial envelope exp(-d/reach), ×size
  decay:.085,                // s, exp(-age/decay): ~250 ms visible
  life:.32,                  // s
  tilt:.8                    // normal tilt per unit slope (shading ripple)
});
// displacement (m) along the normal at body distance d, age s after the blow
function shiver(d,age,size=1,s=SHIVER){
  if(!(age>=0)||age>=s.life||!(size>0))return 0;
  d=Math.max(0,d);
  const front=s.speed*size*age;
  const edge=1-smoothstep(front-.06*size,front+.06*size,d);     // only behind the front
  const k=2*Math.PI/(s.wavelength*size);
  return s.amp*size*Math.exp(-d/(s.reach*size))*Math.exp(-age/s.decay)*edge*Math.sin(k*(front-d));
}

// GLSL. Foliage: replaces <project_vertex> (world-space bend, then view).
// uniforms: vec4 uRip[4]; float uRipTime; float uWind; float uSwayBase;
const FOLIAGE_PARS=`uniform vec4 uRip[${MAX}];
uniform float uRipTime;
uniform float uWind;
uniform float uSwayBase;
float arkWave(float r,float age,float s){
  float tau=age-r/${WAVE.speed.toFixed(3)};
  if(tau<=0.0||s<=0.0||age>=${WAVE.life.toFixed(3)})return 0.0;
  float fall=1.0/(1.0+(r*r)/${(WAVE.r0*WAVE.r0).toFixed(3)});
  float tail=1.0-smoothstep(${(WAVE.life-.5).toFixed(3)},${WAVE.life.toFixed(3)},age);
  return ${WAVE.gain.toFixed(3)}*s*fall*exp(-tau*${WAVE.damp.toFixed(3)})*sin(tau*${WAVE.omega.toFixed(3)})*tail;
}
`;
const FOLIAGE_PROJECT=`vec4 mvPosition=modelMatrix*vec4(transformed,1.0);
{
  vec3 org=vec3(modelMatrix[3]);
  float h=max(0.0,mvPosition.y-uSwayBase);
  float wgt=uv.y*uv.y;
  vec2 ln=vec2(0.0);
  for(int i=0;i<${MAX};i++){
    vec4 im=uRip[i];
    vec2 d=org.xz-im.xy;float r=length(d);
    float k=arkWave(r,uRipTime-im.z,im.w);
    ln+=(r>1e-4?d/r:vec2(0.0))*k;
  }
  float L=length(ln);if(L>${WAVE.maxLean.toFixed(3)})ln*=${WAVE.maxLean.toFixed(3)}/L;
  float ph=fract(sin(dot(org.xz,vec2(12.9898,78.233)))*43758.5453)*6.2831;
  float ws=uWind*(${WIND.a1.toFixed(4)}*sin(uRipTime*${WIND.f1.toFixed(3)}+ph)+${WIND.a2.toFixed(4)}*sin(uRipTime*${WIND.f2.toFixed(3)}+ph*1.3));
  ln+=vec2(${WIND.dir[0].toFixed(3)},${WIND.dir[1].toFixed(3)})*ws;
  float b=length(ln);
  mvPosition.xz+=ln*h*wgt;
  mvPosition.y-=0.5*b*b*h*wgt;
}
mvPosition=viewMatrix*mvPosition;
gl_Position=projectionMatrix*mvPosition;`;

// Coat: appended after <skinning_vertex> in the aura's single injection.
// uniforms: vec4 uShiv (world contact xyz, age s); vec3 uShivK (size, object
// units per metre, on 0/1)
const SHIVER_PARS=`uniform vec4 uShiv;
uniform vec3 uShivK;
`;
const SHIVER_VERTEX=`if(uShivK.z>0.5&&uShiv.w>=0.0&&uShiv.w<${SHIVER.life.toFixed(3)}){
  float sz=uShivK.x;
  vec3 wp=(modelMatrix*vec4(transformed,1.0)).xyz;
  vec3 g=wp-uShiv.xyz;float d=length(g);
  float front=${SHIVER.speed.toFixed(3)}*sz*uShiv.w;
  float edge=1.0-smoothstep(front-0.06*sz,front+0.06*sz,d);
  float kw=6.2831853/(${SHIVER.wavelength.toFixed(3)}*sz);
  float env=exp(-d/(${SHIVER.reach.toFixed(3)}*sz))*exp(-uShiv.w/${SHIVER.decay.toFixed(3)})*edge;
  float a=${SHIVER.amp.toFixed(4)}*sz*env;
  vec3 n=normalize(objectNormal);
  transformed+=n*a*sin(kw*(front-d))*uShivK.y;
  #ifndef FLAT_SHADED
  vec3 go=transpose(mat3(modelMatrix))*g;
  vec3 tg=go-dot(go,n)*n;float tl=length(tg);
  if(tl>1e-5){
    float slope=-a*kw*cos(kw*(front-d));
    vec3 nn=normalize(n-(tg/tl)*slope*${SHIVER.tilt.toFixed(3)});
    vNormal=normalize(normalMatrix*nn);
  }
  #endif
}
`;
// the one uniform set every patched foliage material shares (made once)
let foliage=null;
function foliageUniforms(){
  return foliage||(foliage={uRip:{value:new Float32Array(MAX*4)},uRipTime:{value:0},uWind:{value:1}});
}
return Object.freeze({foliageUniforms,MAX,WAVE,WIND,STRENGTH,MERGE,SHIVER,strengthOf,wave,lean,smoothstep,
  createQueue,add,expire,clear,pack,shiver,FOLIAGE_PARS,FOLIAGE_PROJECT,SHIVER_PARS,SHIVER_VERTEX});
});
