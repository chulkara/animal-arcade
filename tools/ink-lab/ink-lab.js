// Ink lab: the packed Bear + Moose on the plains under the game's light, with
// the ink post-process (ink-pass.js). Standalone; NOT loaded by the game.
// URL: ?preset=subtle|sumie|comic|off  &cam=two|bear|moose|x,y,z,tx,ty,tz
//      &fov=28 &bear=idle&bt=0.4 &moose=idle&mt=0.4 (freeze clip at t s)
//      &split=0.5 (before | after) &gui=0 &boil=N &seed=n &<any param>=value
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import {InkShader,createPrepass} from './ink-pass.js';

const Q=new URLSearchParams(location.search);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||Q.has('reduced');
const status=document.getElementById('status');
const say=t=>{status.textContent=t;};

// ── presets ── (ink colours are warm sepia-blacks, never pure black)
const BASE={strength:1,thickness:2,variation:.5,varScale:180,minWidth:.8,wobble:.8,wobbleScale:110,
  boil:0,boilEvery:4,depthThresh:.06,normalThresh:.42,creases:true,fadeStart:9,fadeEnd:22,refDist:10,
  ink:'#2b1d14',scenery:.25,dry:0,grain:0,paper:0,smaa:true,split:-1};
export const PRESETS={
  off:{...BASE,strength:0,grain:0,paper:0},
  subtle:{...BASE,strength:.85,thickness:1.8,variation:.45,minWidth:.7,wobble:.6,creases:true,normalThresh:.5,
    fadeStart:8,fadeEnd:20,ink:'#33231a',scenery:.18,grain:.04,paper:.12},
  sumie:{...BASE,strength:.95,thickness:3.6,variation:.9,varScale:140,minWidth:.6,wobble:1.6,wobbleScale:90,
    boil:1,boilEvery:6,creases:true,normalThresh:.55,fadeStart:7,fadeEnd:17,ink:'#221812',scenery:.12,
    dry:.32,grain:.09,paper:.35},
  comic:{...BASE,strength:1,thickness:2.8,variation:.18,minWidth:1.4,wobble:.25,creases:true,normalThresh:.36,
    depthThresh:.045,fadeStart:14,fadeEnd:30,ink:'#1a120d',scenery:.4,grain:0,paper:0}
};
const params={...PRESETS[Q.get('preset')]||PRESETS.subtle};
for(const [k,v] of Q){
  if(!(k in BASE))continue;
  params[k]=typeof BASE[k]==='number'?Number(v):typeof BASE[k]==='boolean'?v!=='0'&&v!=='false':v;
}
if(Q.has('split'))params.split=Number(Q.get('split'));
if(reduced)params.boil=0;

// ── renderer + scene, the game's plains light ──
const W=innerWidth,H=innerHeight;
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W,H);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(Number(Q.get('fov'))||28,W/H,.1,200);
const hemi=new THREE.HemisphereLight(0xdcecff,0x4a5a32,1.6);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffdeb0,2.7);sun.position.set(-4,8,5);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7});
scene.add(sun);
const fill=new THREE.DirectionalLight(0xe0c8a8,.45);fill.position.set(5,3,-4);scene.add(fill);
try{
  const root=window.NoahsForestArena.build(THREE,scene,{stage:'plains',shadows:true});
  if(root&&!root.parent)scene.add(root);
  const L=root?.userData?.light;
  if(L){hemi.color.setHex(L.hemi[0]);hemi.groundColor.setHex(L.hemi[1]);hemi.intensity=L.hemi[2];
    sun.color.setHex(L.sun[0]);sun.intensity=L.sun[1];fill.color.setHex(L.fill[0]);fill.intensity=L.fill[1];}
}catch(e){console.warn('arena',e);
  const g=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:0x6b6440,roughness:1}));
  g.rotation.x=-Math.PI/2;g.receiveShadow=true;scene.add(g);scene.background=new THREE.Color(0x5b86c4);}

// ── fighters (free packed rigs only; the paid private pack is never loaded) ──
window.__arkNoPremium=true;
const fighters=new Set(),mixers=[];
async function fighter(id,slot){
  say('loading '+id+'…');
  const asset=await window.NoahsArena3DLoader.loadPacked(id,say);
  const model=asset.clone(asset.model);
  const pivot=new THREE.Group(),orient=new THREE.Group();orient.add(model);pivot.add(orient);scene.add(pivot);
  const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());
  const s=Math.min(2.75/size.y,3.1/Math.max(size.x,.001),3.1/Math.max(size.z,.001));
  model.scale.multiplyScalar(s);model.updateMatrixWorld(true);
  const f=new THREE.Box3().setFromObject(model),c=f.getCenter(new THREE.Vector3());
  model.position.set(-c.x,-f.min.y,-c.z);
  pivot.position.x=slot===0?-2.02:2.02;orient.rotation.y=slot===0?Math.PI/2:-Math.PI/2;
  model.traverse(o=>{if(o.isMesh){fighters.add(o);o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;}});
  const key=Q.get(id)||'idle',clip=asset.clips[key]||asset.clips.idle;
  const mixer=new THREE.AnimationMixer(model);mixer.clipAction(clip).play();
  const t=Q.get(id==='bear'?'bt':'mt');
  if(t!==null){mixer.setTime(Number(t));mixer.frozen=true;}
  mixers.push(mixer);
  return {asset,model,pivot};
}

// ── cameras ──
const CAMS={
  two:[3.4,2.35,10.4, -.1,1.15,0],
  bear:[1.5,1.6,3.4, -1.25,1.25,0],
  moose:[-.3,1.9,4.4, 1.5,1.6,0],
  wide:[0,2.35,10.6, 0,1.18,0]
};
const camSpec=(Q.get('cam')||'two');
const cv=CAMS[camSpec]||camSpec.split(',').map(Number);
camera.position.set(cv[0],cv[1],cv[2]);
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(cv[3],cv[4],cv[5]);controls.update();

// ── post chain: scene → tone map/sRGB → ink (display space) → SMAA ──
const prepass=createPrepass(renderer,W,H);
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
composer.addPass(new OutputPass());
const ink=new ShaderPass(InkShader);composer.addPass(ink);
const smaa=new SMAAPass();composer.addPass(smaa);
composer.setSize(W,H);
const U=ink.uniforms;
U.tNormal.value=prepass.target.texture;U.tDepth.value=prepass.target.depthTexture;
U.resolution.value.set(W,H);U.debug.value=Number(Q.get('debug'))||0;U.cameraNear.value=camera.near;U.cameraFar.value=camera.far;
let frame=0,seed=Number(Q.get('seed'))||0;
function apply(){
  for(const k of ['strength','thickness','variation','varScale','minWidth','wobble','wobbleScale',
    'depthThresh','normalThresh','fadeStart','fadeEnd','refDist','scenery','dry','grain','paper','split'])
    U[k].value=params[k];
  U.creases.value=params.creases?1:0;U.inkColor.value.set(params.ink);
  smaa.enabled=params.smaa;
  // "Off" with no split: skip the ink pass entirely (pure game look + SMAA)
  ink.enabled=params.strength>0||params.grain>0||params.paper>0||params.split>=0;
}
apply();

// ── controls ──
if(Q.get('gui')!=='0'){
  const gui=new GUI({title:'Ink lab'});
  const pick={preset:Q.get('preset')||'subtle'};
  gui.add(pick,'preset',Object.keys(PRESETS)).onChange(p=>{Object.assign(params,PRESETS[p]);if(reduced)params.boil=0;gui.controllersRecursive().forEach(c=>c.updateDisplay());apply();});
  const line=gui.addFolder('Line');
  line.add(params,'strength',0,1,.01);line.add(params,'thickness',.5,6,.05);
  line.add(params,'variation',0,1,.01).name('thickness variation');line.add(params,'varScale',40,500,1).name('variation scale px');
  line.add(params,'minWidth',0,3,.05).name('width floor px');line.addColor(params,'ink').name('ink colour');
  line.add(params,'creases').name('inner creases');line.add(params,'normalThresh',.1,1,.01).name('crease threshold');
  line.add(params,'depthThresh',.01,.3,.005).name('silhouette threshold');line.add(params,'dry',0,.8,.01).name('dry brush');
  const wob=gui.addFolder('Wobble');
  wob.add(params,'wobble',0,4,.05).name('amount px');wob.add(params,'wobbleScale',20,300,1).name('scale px');
  if(!reduced){wob.add(params,'boil',0,1,1).name('boil (0 off / 1 on)');wob.add(params,'boilEvery',1,12,1).name('boil every N frames');}
  const fade=gui.addFolder('Distance');
  fade.add(params,'fadeStart',1,40,.5);fade.add(params,'fadeEnd',2,80,.5);fade.add(params,'refDist',3,20,.5).name('width ref dist');
  fade.add(params,'scenery',0,1,.01).name('scenery ink');
  const pap=gui.addFolder('Paper');pap.add(params,'grain',0,.3,.005);pap.add(params,'paper',0,1,.01).name('paper tint');
  gui.add(params,'smaa').name('SMAA');gui.add(params,'split',-1,1,.01).name('split (−1 off)');
  gui.onChange(apply);
  gui.add({copy(){const u=new URL(location.href);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);
    u.searchParams.set('cam',[...camera.position.toArray(),...controls.target.toArray()].map(n=>n.toFixed(2)).join(','));
    navigator.clipboard?.writeText(u.href);history.replaceState(null,'',u);}},'copy').name('copy URL (params + camera)');
}

// ── loop ──
const clock=new THREE.Clock();
function render(dt){
  for(const m of mixers)if(!m.frozen)m.update(dt);
  if(params.boil&&!reduced){if(frame%Math.max(1,params.boilEvery|0)===0)seed=(seed+1)%97;}
  U.seed.value=seed;
  prepass.render(scene,camera,o=>fighters.has(o));
  composer.render(dt);
  frame++;
}
function loop(){requestAnimationFrame(loop);controls.update();render(Math.min(clock.getDelta(),.05));}
window.__ink={params,apply,render,PRESETS,camera,controls,setPreset(p){Object.assign(params,PRESETS[p]);apply();}};
try{
  await fighter('bear',0);await fighter('moose',1);
  say('');status.hidden=Q.get('gui')==='0';
}catch(e){say('load failed: '+e.message);console.error(e);}
render(0);render(0);
window.__inkReady=true;
if(!Q.has('still'))loop();
