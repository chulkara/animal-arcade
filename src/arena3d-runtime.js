/* Local-only, rigged 3D battle stage. No private FBX or texture bytes are
 * fetched from this public site or transmitted to a server. */
(function(){
  'use strict';
// Moose strikes keyed in Blender (arena3d-core OPTIONAL): which clip plays a
// move, and how much of the procedural score's body staging stays on top of it
// (the clip already carries the rest: the rear-up's pitch, the leap's flight).
const MOOSE_AUTHORED={
  G:{clip:'charge',scale:{lateral:1,lift:1,pitch:.5,yaw:1,roll:1}},
  T:{clip:'sweep',scale:{lateral:1,lift:1,pitch:1,yaw:.5,roll:.5}},
  P:{clip:'stomp',scale:{lateral:1,lift:0,pitch:0,yaw:1,roll:1}},
  S:{clip:'leap',scale:{lateral:1,lift:0,pitch:0,yaw:1,roll:1}}
};
  const core=window.NoahsArena3DCore,loader=window.NoahsArena3DLoader;
  const cinematics=window.NoahsCinematicCore;
  // seconds of the pack's Trans_Lying_to_Stand that carry the get-up (the
  // rest is the animal settling on all fours)
  const GETUP_CLIP=2.9;
  const TUCK=window.__arkTuck??.6;
  // the victim's held reaction clips: no additive flinch / hit twitch / look-up
  // bone layers on top of them (they read as flailing limbs)
  const HELD_POSES=['brace','braceUp','recoil','stagger','splay','tumble','down','knockout','groundHit','rise','getup'];
  const bearReviewCore=window.NoahsBearReviewCore;
  const game=document.getElementById('game'),ui=document.getElementById('ui');
  if(!core||!loader||!game||!ui)return;
  const selected={bear:null,moose:null,shark:null},loaded={bear:null,moose:null,shark:null};
  const yaw={bear:0,moose:0,shark:0};
  let panel=null,stage=null,layer=null,THREE=null,renderer=null,scene=null,camera=null,filmCamera=null,layout=null;
  let actors=[null,null],running=0,lastFrame=0,shownEvent=null,sequence=null,loading=false;
  let cameraLook=null,lastCameraShot=null,focusLight=null,
    fxGroup=null,fxParticles=[],fxGeometry=null,fxMaterials=[],
    shockRing=null,shockGeometry=null,shockMaterial=null;
  let bearReview=null,reviewToolbar=null,forestfallOverlayOpen=false;
  let message='Choose an extracted private Motion Lab folder. The files stay on this device.';
  const screen=()=>window.__arkade?.getScreen();
  const state=()=>window.NoahsCombat?.getState();
  const reduced=()=>Boolean(window.__arkade?.getSettings()?.reducedMotion)||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const label=id=>window.NoahsRoster?.ANIMALS?.[id]?.name||(id==='bear'?'BROWN BEAR':id==='moose'?'MOUNTAIN MOOSE':'GREAT WHITE SHARK');
  function status(msg){
    message=msg;
    const node=panel?.querySelector('[data-ark3d-status]');
    if(node)node.textContent=msg;
  }
  function openPanel(){
    if(screen()!=='BATTLE_PLAY')return;
    if(panel){panel.querySelector('[data-ark3d-close]')?.focus();return;}
    panel=document.createElement('section');
    panel.className='ark-fbx-dialog';panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','ark-fbx-title');
    panel.innerHTML='<div class="ark-fbx-dialog-head"><h2 id="ark-fbx-title">BEAR + MOOSE · 3D ARENA</h2>'+
      '<button type="button" data-ark3d-close aria-label="Close 3D arena setup">✕</button></div>'+
      '<p>Import your <b>extracted, private Motion Lab V2</b> folders. The model, native motions, and brown-coat textures are read locally, not uploaded. The title painting remains unchanged.</p>'+
      '<div class="ark-fbx-review"><strong>BEAR · CINEMATIC REVIEW</strong>'+
      '<p>Replay Guts, Technique and Power, then four victory camera angles. This is a non-scoring test with a 3-second countdown so you can start a screen recording.</p>'+
      '<button type="button" data-bear-review-start>START BEAR G/T/P + VICTORY REVIEW</button>'+
      '<small>Requires Bear 3D loaded and Brown Bear selected in this battle; Moose 3D is optional for the victim reaction.</small></div>'+

      ['bear','moose'].map(id=>'<div class="ark-fbx-import" data-ark3d-species="'+id+'">'+
        '<strong>'+label(id)+'</strong><small data-ark3d-loaded="'+id+'">'+
        (loaded[id]?'3D assets loaded':'Waiting for private model + motion files')+'</small>'+
        '<label>CHOOSE EXTRACTED FOLDER <input type="file" data-ark3d-folder="'+id+'" webkitdirectory multiple></label>'+
        '<label>OR SELECT ALL MODEL / MOTION / TEXTURE FILES <input type="file" data-ark3d-files="'+id+'" accept=".fbx,.FBX,.png,.PNG,.jpg,.jpeg,.webp" multiple></label>'+
        '<div class="ark-fbx-import-actions"><button type="button" data-ark3d-load="'+id+'">LOAD '+id.toUpperCase()+'</button>'+
        '<button type="button" data-ark3d-turn="'+id+'">TURN '+id.toUpperCase()+' 90°</button>'+
        '<button type="button" data-ark3d-unload="'+id+'">REMOVE</button></div></div>').join('')+
      '<div class="ark-fbx-import" data-ark3d-species="shark"><strong>'+label('shark')+'</strong><small data-ark3d-loaded="shark">'+
        (loaded.shark?'READY · BUNDLED':'Bundled with the game · loads automatically')+'</small>'+
        '<small>"Great White Shark" by Mateus Schwaab, CC BY 4.0.</small></div>'+
      '<p class="ark-fbx-status" data-ark3d-status role="status"></p>'+
      '<p class="ark-fbx-legal">Choose the extracted Bear and Moose folders. Models load locally in this browser session.</p>';
    game.append(panel);
    status(message);
    panel.querySelector('[data-ark3d-close]')?.focus();
  }
  function closePanel(){panel?.remove();panel=null;}
  function resetApplied(actor){
    for(const [bone,quaternion] of actor.additive)bone.quaternion.copy(quaternion);
    actor.additive.clear();
  }
  // ---- Rare card finishes (Doodle / Porcelain / Chrome) on the 3D coat ----
  // Each finish swaps a fighter's coat for its own materials (cached per
  // slot + source material, so a mirror match never shares a coat and a
  // rematch reuses compiled shaders). The source materials stay untouched.
  const finishCache=new Map(),finishTex=new Map();
  let chromeEnv=null,glazeEnv=null,toonRamp=null;
  function envTexture(kind){
    const c=document.createElement('canvas');c.width=512;c.height=256;
    const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,256);
    if(kind==='chrome'){
      // a dark studio sky, one thin bright horizon band and a near-black
      // floor: high-contrast reflections are what read as polished metal
      grad.addColorStop(0,'#16181c');grad.addColorStop(.3,'#3a4048');grad.addColorStop(.45,'#9aa2ab');
      grad.addColorStop(.49,'#ffffff');grad.addColorStop(.52,'#5a4a3c');grad.addColorStop(.7,'#2b221b');grad.addColorStop(1,'#120e0b');
    }else{
      grad.addColorStop(0,'#e9eef6');grad.addColorStop(.5,'#ffffff');grad.addColorStop(.56,'#c9c4bb');grad.addColorStop(1,'#8d8780');
    }
    g.fillStyle=grad;g.fillRect(0,0,512,256);
    if(kind==='chrome'){
      // a few soft window streaks so highlights travel across the body
      g.globalAlpha=.3;g.fillStyle='#ffffff';
      for(const x of [40,170,300,420])g.fillRect(x,58,18,52);
      g.globalAlpha=1;
    }
    const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;
    t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  function rampTexture(){
    const data=new Uint8Array([70,70,70,255,165,165,165,255,255,255,255,255]);
    const t=new THREE.DataTexture(data,3,1,THREE.RGBAFormat);
    t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;
  }
  // Repaint a coat texture for a finish (canvas, ≤1024 px, keeps alpha).
  function finishMap(src,finish){
    if(!src?.image)return null;
    const key=src.uuid+'|'+finish;if(finishTex.has(key))return finishTex.get(key);
    let out=null;
    try{
      const img=src.image,w0=img.width||img.videoWidth||0,h0=img.height||img.videoHeight||0;
      if(!w0||!h0)throw Error('texture not ready');
      const k=Math.min(1,1024/Math.max(w0,h0)),w=Math.max(1,Math.round(w0*k)),h=Math.max(1,Math.round(h0*k));
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,w,h);
      const px=g.getImageData(0,0,w,h),d=px.data;
      // normalise to this coat's own range (a grey shark and a brown bear
      // both get their full light-to-dark spread of glaze/steel/crayon)
      const hist=new Uint32Array(256);let n=0;
      for(let i=0;i<d.length;i+=4)if(d[i+3]>8){hist[(d[i]*.299+d[i+1]*.587+d[i+2]*.114)|0]++;n++;}
      const pct=q=>{let acc=0;for(let v=0;v<256;v++){acc+=hist[v];if(acc>=q*n)return v/255;}return 1;};
      const lo=pct(.08),hi=Math.max(lo+.05,pct(.92));
      for(let i=0;i<d.length;i+=4){
        const lum=Math.max(0,Math.min(1,((d[i]*.299+d[i+1]*.587+d[i+2]*.114)/255-lo)/(hi-lo)));
        if(finish==='chrome'){
          // grey steel that keeps the fur's light/dark grain
          const v=Math.round(255*(.16+lum*.72));d[i]=v;d[i+1]=Math.min(255,v+2);d[i+2]=Math.min(255,v+5);
        }else if(finish==='porcelain'){
          // blue-and-white glaze: dark fur becomes cobalt brushwork
          const ink=Math.max(0,Math.min(1,(.62-lum)*1.7));
          d[i]=Math.round(246-ink*214);d[i+1]=Math.round(246-ink*186);d[i+2]=Math.round(250-ink*92);
        }else{
          // doodle: crayon on warm paper, three flat tones of the coat's own hue
          const p=(i>>2),x=p%w,y=(p/w)|0,q=lum<.28?.38:lum<.55?.68:.95;
          const r=d[i]/255,gg=d[i+1]/255,b=d[i+2]/255,m=Math.max(r,gg,b,.001);
          const hatch=((x+y)%7===0)&&lum<.55?.84:1;
          d[i]=Math.round(255*Math.min(1,(r/m*.68+.32)*q*hatch*1.02));
          d[i+1]=Math.round(255*Math.min(1,(gg/m*.68+.32)*q*hatch*.98));
          d[i+2]=Math.round(255*Math.min(1,(b/m*.68+.32)*q*hatch*.9));
        }
      }
      g.putImageData(px,0,0);
      out=new THREE.CanvasTexture(c);
      for(const p of ['flipY','wrapS','wrapT','colorSpace','channel'])if(p in src)out[p]=src[p];
      out.repeat.copy(src.repeat);out.offset.copy(src.offset);out.anisotropy=4;out.needsUpdate=true;
    }catch(err){console.warn('[arena3d] finish texture skipped',err);out=null;}
    finishTex.set(key,out);return out;
  }
  function finishMaterial(src,finish,slot){
    if(src.userData?.arkLip)return src;   // the bear's lip-curtain stand-ins stay as they are
    const key=slot+'|'+finish+'|'+src.uuid;if(finishCache.has(key))return finishCache.get(key);
    const base={name:src.name+'·'+finish,map:finishMap(src.map,finish),normalMap:src.normalMap||null,
      transparent:!!src.transparent,alphaTest:src.alphaTest||0,alphaMap:src.alphaMap||null,side:src.side,
      emissive:src.emissive?src.emissive.clone():new THREE.Color(0)};
    if(src.emissiveMap){base.emissiveMap=finishMap(src.emissiveMap,finish);base.emissiveIntensity=src.emissiveIntensity*.6;}
    let m;
    if(finish==='chrome'){
      chromeEnv||=envTexture('chrome');
      // a solid steel body: mostly its own darkened coat, the reflection only
      // a sheen (at .66 the blue studio sky read as glass: "a translucent moose")
      m=new THREE.MeshPhongMaterial({...base,color:0xaeb3b8,specular:0xffffff,shininess:120,
        envMap:chromeEnv,combine:THREE.MixOperation,reflectivity:.38});
    }else if(finish==='porcelain'){
      glazeEnv||=envTexture('glaze');
      m=new THREE.MeshPhongMaterial({...base,color:0xffffff,specular:0x9aa3b0,shininess:70,
        envMap:glazeEnv,combine:THREE.MixOperation,reflectivity:.12});
    }else{
      toonRamp||=rampTexture();
      m=new THREE.MeshToonMaterial({...base,color:0xffffff,gradientMap:toonRamp});
    }
    if(src.normalScale&&m.normalScale)m.normalScale.copy(src.normalScale);
    if(!base.map)m.color.copy(src.color||new THREE.Color(1,1,1));
    finishCache.set(key,m);return m;
  }
  // Doodle ink line: an inverted hull that shares the skin's geometry and
  // skeleton, pushed out along the skinned normal (object space).
  function inkOutline(mesh){
    const s=mesh.getWorldScale(new THREE.Vector3()).x||1;
    const mat=new THREE.MeshBasicMaterial({color:0x241a12,side:THREE.BackSide});
    const width={value:.024/s};
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uInk=width;
      shader.vertexShader='uniform float uInk;\n'+shader.vertexShader.replace('#include <skinning_vertex>',
        '#include <skinning_vertex>\n#ifdef USE_SKINNING\ntransformed+=normalize(objectNormal)*uInk;\n#else\ntransformed+=normalize(normal)*uInk;\n#endif');
    };
    mat.customProgramCacheKey=()=>'ark-ink';
    const geo=mesh.geometry.userData.arkShell||mesh.geometry;   // premium bear: body triangles only (no fur cards)
    const hull=mesh.isSkinnedMesh?new THREE.SkinnedMesh(geo,mat):new THREE.Mesh(geo,mat);
    if(mesh.isSkinnedMesh){hull.bindMode=mesh.bindMode;hull.bind(mesh.skeleton,mesh.bindMatrix);}
    hull.name='ArkInk';hull.castShadow=false;hull.receiveShadow=false;hull.frustumCulled=false;
    hull.position.copy(mesh.position);hull.quaternion.copy(mesh.quaternion);hull.scale.copy(mesh.scale);
    return hull;
  }
  // Streak halo: a soft additive shell pushed out along the skinned normal,
  // brightest against the body and fading to nothing at its outer edge, so the
  // glow stands off the silhouette like the arcade's aura (a Fresnel rim alone
  // only lit the inside of the outline).
  function haloHull(mesh,material){
    const geo=mesh.geometry.userData.arkShell||mesh.geometry;   // premium bear: body triangles only (no fur cards)
    const hull=mesh.isSkinnedMesh?new THREE.SkinnedMesh(geo,material):new THREE.Mesh(geo,material);
    if(mesh.isSkinnedMesh){hull.bindMode=mesh.bindMode;hull.bind(mesh.skeleton,mesh.bindMatrix);}
    hull.name='ArkGlow';hull.castShadow=false;hull.receiveShadow=false;hull.frustumCulled=false;hull.renderOrder=4;
    hull.position.copy(mesh.position);hull.quaternion.copy(mesh.quaternion);hull.scale.copy(mesh.scale);
    return hull;
  }
  function haloMaterial(width){
    return new THREE.ShaderMaterial({
      // uFire (0..1) turns the soft halo into a fire aura (a trait awake):
      // the shell licks outward in rising tongues and burns red at the edge,
      // yellow against the body (arcade: Brown Bear y36Y_Ue2Pr0 145-150 s)
      uniforms:{uW:{value:width},uGlow:{value:0},uColor:{value:new THREE.Color(1.0,.66,.2)},uFire:{value:0},uTime:{value:0}},
      vertexShader:`#include <common>
#include <skinning_pars_vertex>
uniform float uW;uniform float uFire;uniform float uTime;varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){
#include <skinbase_vertex>
#include <begin_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec3 wp=(modelMatrix*vec4(transformed,1.0)).xyz;
float lick=.5+.5*sin(wp.y*7.0-uTime*6.5+sin(wp.x*5.0+uTime*2.1)*1.8+wp.z*4.0);
transformed+=normalize(objectNormal)*uW*(1.0+uFire*(.25+.75*lick*lick));
vec4 mv=modelViewMatrix*vec4(transformed,1.0);
vN=normalize(normalMatrix*objectNormal);vV=-mv.xyz;vW=wp;
gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float uGlow;uniform vec3 uColor;uniform float uFire;uniform float uTime;varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){float d=abs(dot(normalize(vN),normalize(vV)));
float a=smoothstep(.0,.75,d);
float n=.5+.5*sin(vW.y*8.0-uTime*8.0+sin(vW.x*6.0+uTime*3.7)*2.2+vW.z*4.0);
float n2=.5+.5*sin(vW.y*7.0-uTime*6.0+vW.x*3.0);
a*=mix(1.0,.35+.9*n*n2+.25*n,uFire);
vec3 fire=mix(vec3(1.0,.22,.04),vec3(1.0,.86,.38),smoothstep(.25,.95,d));
gl_FragColor=vec4(mix(uColor,fire,uFire)*a*uGlow,1.0);}`,
      side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
  }
  function applyFinish(actor,finish){
    finish=['doodle','porcelain','chrome'].includes(finish)?finish:'standard';
    if(actor.finish===finish)return;
    actor.finish=finish;
    for(const ink of actor.inks||[]){ink.parent?.remove(ink);ink.material.dispose();}
    actor.inks=[];
    actor.model.updateMatrixWorld(true);
    const meshes=[];
    actor.model.traverse(o=>{if(o.isMesh&&o.name!=='MouthBag'&&o.name!=='ArkInk'&&o.name!=='ArkGlow')meshes.push(o);});
    for(const o of meshes){
      o.userData.arkBaseMaterial??=o.material;
      const src=o.userData.arkBaseMaterial;
      o.material=finish==='standard'?src:Array.isArray(src)?src.map(m=>finishMaterial(m,finish,actor.slot)):finishMaterial(src,finish,actor.slot);
      if(finish==='doodle'&&o.isSkinnedMesh&&o.parent){const ink=inkOutline(o);o.parent.add(ink);actor.inks.push(ink);}
    }
    actor.tintMats=null;
  }
  function finishFor(slot,id){
    const s=state();
    // the solo run's final boss wears chrome; other CPU opponents stay standard
    if(slot===1&&s?.session?.mode==='SOLO')return s.session.boss?'chrome':'standard';
    try{return window.NoahsCards?.getFinish?.(slot,id)||'standard';}catch{return 'standard';}
  }
  function makeActor(id,slot){
    const asset=loaded[id];
    if(!asset||!THREE||!layout)return null;
    const model=asset.clone(asset.model);
    const geometry=new THREE.Group(),pivot=new THREE.Group(),orientation=new THREE.Group();
    // Shark: an extra "swim" group between orientation and the model holds
    // its hover height and its pitch/roll about the BODY CENTRE (orientation
    // turns about the floor under it, which would swing a hovering body wide).
    const swim=id==='shark'?new THREE.Group():null;
    geometry.add(model);
    if(swim){swim.add(geometry);orientation.add(swim);}else orientation.add(geometry);
    pivot.add(orientation);layout.add(pivot);
    if(asset.bundled){
      // A cloned glTF skin measures from stale bone matrices (and caches the
      // result): the shark came out ~100x too big and was scaled to a speck.
      model.updateMatrixWorld(true);
      model.traverse(o=>{if(o.isSkinnedMesh)o.boundingBox=null;});
    }
    const box=new THREE.Box3().setFromObject(model);
    const size=box.getSize(new THREE.Vector3());
    if(!Number.isFinite(size.y)||size.y<.0001)throw Error('Cannot fit '+id+' skeleton to the 3D stage');
    const reach=asset.fitLength||3.1;
    const scale=Math.min(2.75/size.y,reach/Math.max(size.x,.001),reach/Math.max(size.z,.001));
    model.scale.multiplyScalar(scale);
    model.updateMatrixWorld(true);
    const fitted=new THREE.Box3().setFromObject(model);
    const center=fitted.getCenter(new THREE.Vector3());
    model.position.set(-center.x,-fitted.min.y,-center.z);
    // body centre height above its own belly line (the swim group's pivot)
    const bodyMid=(fitted.max.y-fitted.min.y)/2;
    if(swim)geometry.position.y=-bodyMid;
    // Keep a stable stage anchor for authored clip playback. Some motion
    // files include local root translation that can otherwise accumulate
    // into a disappearing fighter during the long victory montage.
    const restX=model.position.x,restZ=model.position.z;
    pivot.position.x=slot===0?-2.02:2.02;
    orientation.rotation.y=(slot===0?Math.PI/2:-Math.PI/2)+yaw[id];
    const mixer=new THREE.AnimationMixer(model),joint=new Map();
    const rootAnchors=[];
    model.traverse(node=>{
      if(!node.isBone)return;
      joint.set(node.name,node);
      // Keep the local-root baseline but preserve pelvis, shoulders, paws
      // and vertical jump/root bobbing. Native root X/Z are often measured
      // in source-FBX meters and can move the entire animal out of camera.
      if(/^RigRoot$/i.test(node.name)||(!node.parent?.isBone&&/^root$/i.test(node.name)))
        rootAnchors.push({bone:node,x:node.position.x,z:node.position.z});
    });
    // Rig* names the shared layers (roar, flinch, hit react) address, mapped
    // to this model's own bones. Absent limbs are simply skipped.
    for(const [alias,name] of Object.entries(asset.aliases||{})){
      const bone=joint.get(name);if(bone&&!joint.has(alias))joint.set(alias,bone);
    }
    const hindFeet=['RigLBLeg3','RigRBLeg3','RigLBLegAnkle','RigRBLegAnkle']
      .map(name=>joint.get(name)).filter(Boolean);
    const footTemp=new THREE.Vector3();
    const soleHeight=()=>{
      if(!hindFeet.length)return null;
      model.updateMatrixWorld(true);
      let min=Infinity;
      for(const bone of hindFeet){
        bone.getWorldPosition(footTemp);
        min=Math.min(min,footTemp.y);
      }
      return Number.isFinite(min)?min:null;
    };
    const actor={id,slot,asset,model,pivot,orientation,mixer,joint,rootAnchors,additive:new Map(),
      current:null,currentKey:null,proc:null,procElapsed:0,baseX:pivot.position.x,
      soleRest:null,soleHeight,swim,bodyMid};
    if(swim){
      // Extents/contact from the deforming bones only: Rigify's control and
      // mechanism bones can sit off the body.
      actor.extentBones=[...new Set(joint.values())].filter(b=>/^DEF-/.test(b.name));
      // launches tumble about the body centre: hover + half the body height
      actor.spinCentre=window.NoahsSharkActionCore.HOVER+bodyMid;
      actor.strikeBone=move=>move==='T'?joint.get('DEF-spine001_0143')||null:null;
      actor.sharkClock=0;
      // lying on its flank: centre at about half the torso's thickness
      actor.lieHeight=.4*(asset.fitLength||3.1)/3.7;
    }
    // Find when each native strike actually lands: sample the clip offline
    // and take the frame where the striking bones reach furthest forward
    // (in the actor's own facing frame, root travel anchored like at runtime).
    // Bone transforms are restored afterwards, so nothing visible changes.
    // the paid Bear's own films (cinematics PREMIUM_FILMS) switch on when its
    // takes are loaded; the free Bear (Pages, CI, __arkNoPremium) keeps its films
    if(id==='bear')cinematics?.setPremium?.('bear',asset.premium&&!window.__arkNoPremium?Object.keys(asset.clips):null);
    if(id==='bear'&&cinematics?.setMeasuredContact){
      const paws=['RigLFLegDigit11','RigRFLegDigit11','RigLFLegAnkle','RigRFLegAnkle'];
      const strikers={G:['RigHead'],T:paws,P:paws,S:[...paws,'RigHead']};
      const saved=[...joint.values()].map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
      const probe=new THREE.AnimationMixer(model),v=new THREE.Vector3();
      for(const move of Object.keys(strikers)){
        const clip=asset.clips[move];const bones=strikers[move].map(n=>joint.get(n)).filter(Boolean);
        if(!clip||!bones.length||!(clip.duration>.2))continue;
        const action=probe.clipAction(clip);action.reset().play();
        let best=-Infinity,bestT=null;
        for(let t=0;t<=clip.duration;t+=1/60){
          probe.setTime(t);
          for(const a of rootAnchors){a.bone.position.x=a.x;a.bone.position.z=a.z;}
          orientation.updateMatrixWorld(true);
          for(const bone of bones){
            orientation.worldToLocal(bone.getWorldPosition(v));
            const reach=v.z;
            if(reach>best){best=reach;bestT=t;}
          }
        }
        action.stop();probe.uncacheAction(clip);
        const frac=bestT/clip.duration;
        if(!(frac>.12&&frac<.97))console.info('[arena3d] bear',move,'reach peak at',Math.round(bestT*1000),'ms rejected; keeping estimate');
        if(bestT!=null&&frac>.12&&frac<.97){
          cinematics.setMeasuredContact('bear',move,bestT*1000);
          console.info('[arena3d] bear',move,'contact measured at',Math.round(bestT*1000),'ms of',Math.round(clip.duration*1000));
        }
      }
      for(const [b,p,q,sc] of saved){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(sc);}
      model.updateMatrixWorld(true);
    }
    // Many death clips open with a slow stagger before the body drops, which
    // read as the loser ignoring the knockout blow. Measure when the pelvis
    // starts to fall and begin the clip shortly before that.
    actor.knockoutLead=0;
    if(asset.clips.knockout&&joint.get('RigPelvis')){
      const pelvis=joint.get('RigPelvis'),clip=asset.clips.knockout;
      const saved=[...joint.values()].map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
      const probe=new THREE.AnimationMixer(model),v=new THREE.Vector3(),action=probe.clipAction(clip);
      action.reset().play();probe.setTime(0);orientation.updateMatrixWorld(true);
      const stand=orientation.worldToLocal(pelvis.getWorldPosition(v)).y;
      let drop=null;
      for(let t=0;t<=clip.duration;t+=1/60){
        probe.setTime(t);orientation.updateMatrixWorld(true);
        if(orientation.worldToLocal(pelvis.getWorldPosition(v)).y<stand*.93){drop=t;break;}
      }
      action.stop();probe.uncacheAction(clip);
      for(const [b,p,q,sc] of saved){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(sc);}
      model.updateMatrixWorld(true);
      if(drop!=null)actor.knockoutLead=Math.max(0,Math.min(clip.duration*.6,drop-.18));
      console.info('[arena3d]',id,'knockout drop at',drop==null?'none':Math.round(drop*1000),'ms; lead',Math.round(actor.knockoutLead*1000));
    }
    // Power aura for solo attacks, in the arcade's style: the animal's fur
    // takes a deep ember tint (multiplied, so fur detail stays) and soft
    // flame sprites lick upward off its body, born at random bones. No
    // outline shells: they read as a cheap neon sticker.
    actor.aura=[];actor.tintMats=null;
    // Upper body only: embers born at the legs read as flames between them.
    const flameBones=[...joint.values()].filter(b=>/Spine|Chest|Neck|Head|Pelvis|Hips/i.test(b.name)&&
      !/Jaw|Tongue|Eye|Lid|Ear|Tail|Digit|Leg/i.test(b.name));
    actor.auraUniform={value:0};
    actor.setAura=(level,time=0,gold=0,rim=gold)=>{
      if(!actor.tintMats){
        // Add the roar's mouth light now (switched off): adding a light later
        // recompiles every lit material mid-film, which dropped the rim-lit
        // body from the frame at the roar (and caused a hitch).
        if(!actor.mouthLight&&pivot.parent){
          actor.mouthLight=new THREE.PointLight(0xff9f8a,0,.55,2);
          actor.mouthLight.castShadow=false;pivot.parent.add(actor.mouthLight);
        }
        actor.tintMats=[];
        model.traverse(o=>{
          if(!o.isMesh||o.name==='MouthBag'||o.name==='ArkInk'||o.name==='ArkGlow')return;
          for(const m of [].concat(o.material))
            if(m?.color&&!m.userData.arkLip&&!actor.tintMats.includes(m)){
              if(!m.userData.baseColor)m.userData.baseColor=m.color.clone();
              actor.tintMats.push(m);
              // Warm Fresnel rim: the aura hugs the silhouette (reference's
              // orange combat aura) instead of cards standing off the body.
              // Materials are cached and outlive actors: inject ONCE per
              // material (a second injection redefines uAura and the shader
              // fails to compile, dropping the body from the frame).
              if(!m.userData.arkAuraUniform&&!window.__arkNoRim){
                const uniform=m.userData.arkAuraUniform={value:0};
                // rim colour: fire orange, or gold for a ✦ Gold Change
                const hue=m.userData.arkAuraColor={value:new THREE.Color(1.0,0.40,0.04)};
                const prior=m.onBeforeCompile;
                m.onBeforeCompile=(shader,r)=>{
                  prior?.call(m,shader,r);
                  if(shader.fragmentShader.includes('uniform float uAura;'))return;
                  shader.uniforms.uAura=uniform;shader.uniforms.uAuraColor=hue;
                  shader.fragmentShader='uniform float uAura;\nuniform vec3 uAuraColor;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',
                    `float arkRim=pow(1.0-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.0,1.0),3.2);
                    gl_FragColor.rgb+=uAuraColor*arkRim*uAura*0.85;
                    #include <dithering_fragment>`);
                  // ── impact ripple ── the coat shiver rides this same single
                  // injection (a second onBeforeCompile chain would break the
                  // inject-once rule); offset after the skin is applied.
                  const R=window.NoahsImpactRipple;
                  if(R&&m.userData.arkShiv&&shader.vertexShader.includes('#include <skinning_vertex>')){
                    shader.uniforms.uShiv=m.userData.arkShiv;shader.uniforms.uShivK=m.userData.arkShivK;
                    shader.vertexShader=R.SHIVER_PARS+shader.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\n'+R.SHIVER_VERTEX);
                  }
                  // ── /impact ripple ──
                };
                // ── impact ripple ── (uniforms made with the aura's, once per material)
                if(window.NoahsImpactRipple){m.userData.arkShiv={value:new THREE.Vector4(0,0,0,-1)};m.userData.arkShivK={value:new THREE.Vector3(1,1,0)};}
                m.customProgramCacheKey=()=>'ark-aura';
                m.needsUpdate=true;
              }
            }
        });
      }
      for(const m of actor.tintMats)if(m.userData.arkAuraUniform)m.userData.arkAuraUniform.value=Math.max(0,level);
      const g=Math.max(0,Math.min(1,gold));
      for(const m of actor.tintMats){
        m.color.copy(m.userData.baseColor);
        // (the shark's combat aura is cool white-blue light, as the arcade
        // shark's: the fire-orange rim turned its pale belly goldfish orange)
        if(level>0.001)m.color.multiply(swim?new THREE.Color(1-.05*level,1-.01*level,1):new THREE.Color(1,1-.08*level,1-.18*level));
        // Gold Change: the coat turns burnished gold (lifted, then tinted)
        // keep the fur's own light/dark (texture × colour), just pushed to gold
        if(g>0.001)m.color.lerp(new THREE.Color(1.0,.74,.32),g*.62);
        // rim hue: fire orange → gold (a Gold Change, or a hit streak's golden rim)
        const rg=Math.max(0,Math.min(1,rim));
        if(swim)m.userData.arkAuraColor?.value.setRGB(.42+.58*rg,.68+.14*rg,.9-.56*rg);
        else m.userData.arkAuraColor?.value.setRGB(1.0,.40+.42*rg,.04+.30*rg);
        // burnished-metal read: gold specular highlights + a faint gold glow
        // (Phong from FBX; PBR metalness would go black with no env map)
        if(m.specular){
          if(!m.userData.baseSpec){m.userData.baseSpec=m.specular.clone();m.userData.baseShine=m.shininess;}
          m.specular.copy(m.userData.baseSpec).lerp(new THREE.Color(.75,.6,.3),g);
          m.shininess=m.userData.baseShine+(48-m.userData.baseShine)*g;
        }else if('metalness' in m){
          if(m.userData.baseMetal===undefined){m.userData.baseMetal=m.metalness;m.userData.baseRough=m.roughness;}
          m.metalness=m.userData.baseMetal+(.5-m.userData.baseMetal)*g;m.roughness=m.userData.baseRough+(.3-m.userData.baseRough)*g;
        }
        if(m.emissive){if(!m.userData.baseEmissive)m.userData.baseEmissive=m.emissive.clone();
          m.emissive.copy(m.userData.baseEmissive).lerp(new THREE.Color(.09,.055,.0),g);}
      }
      // Ember sprites are off: on the real rigs they read as pale "teardrops"
      // floating over the backs. The Fresnel rim alone carries the aura.
      if(window.__arkEmbers&&!actor.aura.length&&level>0&&flameBones.length&&scene){
        const tex=flameSpriteTexture();
        model.updateMatrixWorld(true);
        const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());
        actor.flameScale=Math.max(.2,size.y*.18);
        for(let i=0;i<22;i++){
          const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,color:0xffa040,
            blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:0}));
          sp.userData={bone:flameBones[(i*7)%flameBones.length],phase:(i*.6180339)%1,
            jx:(((i*37)%17)/17-.5),jz:(((i*53)%13)/13-.5),speed:.7+((i*29)%11)/22};
          sp.renderOrder=5;scene.add(sp);actor.aura.push(sp);
        }
      }
      const v=new THREE.Vector3(),fs=actor.flameScale||.3;
      for(const sp of actor.aura){
        const d=sp.userData;
        if(level<=0.001||!actor.pivot.visible){sp.visible=false;continue;}
        const life=((time*.0010*d.speed)+d.phase)%1;
        d.bone.getWorldPosition(v);
        // embers drift up off the back and fade; small, never a wall of cards
        sp.position.set(v.x+d.jx*fs*1.4,v.y+fs*(.6+life*3.2),v.z+d.jz*fs*1.4);
        const sc=fs*(.45+.35*Math.sin(life*Math.PI))*(1-.5*life);
        sp.scale.set(sc*.6,sc,1);
        sp.material.opacity=level*.55*Math.sin(life*Math.PI);
        sp.material.rotation=d.jx*.6;
        sp.visible=true;
      }
    };
    actor.setHalo=(level,fire=0,time=0)=>{
      if(!(level>0.001)&&!actor.halos)return;
      if(!actor.halos){
        model.updateMatrixWorld(true);
        const meshes=[];
        model.traverse(o=>{if(o.isMesh&&!['MouthBag','ArkInk','ArkGlow'].includes(o.name))meshes.push(o);});
        const s0=meshes[0]?.getWorldScale(new THREE.Vector3()).x||1;
        // three nested shells, fainter as they widen: a soft falloff, not a band
        const w=(window.__arkHaloW??.2)/s0;
        actor.haloMats=[[.35,.55],[.7,.3],[1.15,.16]].map(([k,i])=>Object.assign(haloMaterial(w*k),{userData:{gain:i}}));
        actor.halos=[];
        for(const o of meshes.filter(o=>o.parent))for(const m of actor.haloMats){const h=haloHull(o,m);o.parent.add(h);actor.halos.push(h);}
      }
      for(const m of actor.haloMats){m.uniforms.uGlow.value=Math.max(0,level)*m.userData.gain;m.uniforms.uFire.value=fire;m.uniforms.uTime.value=time/1000;}
      for(const h of actor.halos)h.visible=level>0.001;
    };
    actor.native=(key,fadeSeconds=.15)=>{
      if(key!=='victory'&&key!=='roar'&&key!=='roarQuad')actor.resetHowlFace?.();
      resetApplied(actor);actor.proc=null;actor.procElapsed=0;actor.procRate=1;actor.sproc=null;actor.procClip=null;
      // a thrown victim is ONE rigid held pose (our Splay): the pack's tuck
      // blended over the hit pose only where there is no Splay (2026-12-18)
      if(key==='tumble'&&asset.clips.splay)key='splay';
      const name=asset.clips[key]?key:'idle',clip=asset.clips[name];
      if(!clip)return;
      if(actor.currentKey===name&&actor.current?.isRunning())return;
      const next=mixer.clipAction(clip,model);
      const previous=actor.current;
      if(actor.tumbleMate&&actor.tumbleMate!==next){actor.tumbleMate.fadeOut(fadeSeconds);actor.tumbleMate=null;}
      if(previous&&previous!==next){
        // the tumble is a part tuck laid over the hit pose (not over the
        // bind pose: that stretched the legs into stilts, Dec 10 review)
        if(name==='tumble'){previous.clampWhenFinished=true;previous.setEffectiveWeight(1-TUCK);actor.tumbleMate=previous;}
        else previous.fadeOut(fadeSeconds);
      }
      // the tumble is only part tuck: at full weight the body read as a
      // shapeless ball (Dec 10 bout); 60% keeps the legs visible, curled
      next.reset();next.enabled=true;next.setEffectiveWeight(name==='tumble'?TUCK:1);next.timeScale=1;
      actor.staged=null;actor.stagedAction=null;
      if(name==='knockout'&&actor.knockoutLead)next.time=actor.knockoutLead;
      const oneShot=!['idle','run','walk','breathing','jump','victory','angry','swimFast','tumble','brace','splay'].includes(name);
      next.setLoop(oneShot?THREE.LoopOnce:THREE.LoopRepeat,oneShot?1:Infinity);
      next.clampWhenFinished=['knockout','roar','groundHit','getup','stagger','recoil','down','rise'].includes(name);
      next.fadeIn(fadeSeconds).play();
      actor.current=next;actor.currentKey=name;
    };
    actor.move=(move)=>{
      if(!['G','T','P','S'].includes(move))return;
      if(id==='bear'){
        actor.native(move);
        // Restage timing only for moves the director lists (wind-up / snap /
        // linger / recover). Same table drives the cinematic timeline.
        const clip=asset.clips[move];
        actor.staged=clip&&cinematics?.staging?cinematics.staging('bear',move,
          cinematics.measuredContact('bear',move),clip.duration*1000):null;
        actor.stagedAction=actor.staged?actor.current:null;actor.stagedMove=move;
        return;
      }
      const code={G:'Guts',T:'Technique',P:'Power',S:'Special'}[move];
      if(swim){
        // Scrub the move's own clip (jaws snap on the authored beat) under
        // our body staging; tick() drives both from procElapsed.
        const clipKey=window.NoahsSharkActionCore.MOVES[code].clip;
        actor.native(clipKey,.1);
        if(actor.current){actor.current.setLoop(THREE.LoopRepeat,Infinity);actor.current.timeScale=0;}
        actor.sproc=code;actor.procElapsed=0;
        return;
      }
      const base=window.NoahsMooseActionCore.MOVES[code].base.toLowerCase();
      // An authored strike (Blender-keyed on this rig) replaces the base clip
      // and the bone layers; the procedural score still carries the body
      // (travel, lift, pitch) and its clock scrubs the clip so contact lands
      // on the director's beat.
      const want=MOOSE_AUTHORED[move];
      const authored=want&&asset.clips[want.clip]?want.clip:null;
      actor.procScale=authored?want.scale:null;
      actor.native(authored||base);actor.proc=code;actor.procElapsed=0;
      if(authored&&actor.current){actor.current.setLoop(THREE.LoopOnce,1);actor.current.clampWhenFinished=true;actor.current.timeScale=0;actor.procClip=actor.current;}
      // Same wind-up / snap / linger / recover timing as the director uses.
      actor.procStaging=cinematics?.staging?cinematics.staging('moose',move,
        cinematics.MOOSE_CONTACT[move],window.NoahsMooseActionCore.MOVES[code].frames.at(-1).ms):null;
    };
    actor.pose=(pose)=>{
      const set=(name,axis,value)=>{
        const bone=joint.get(name);
        if(!bone||!Number.isFinite(value)||Math.abs(value)<.0001)return;
        if(!actor.additive.has(bone))actor.additive.set(bone,bone.quaternion.clone());
        const q=new THREE.Quaternion().setFromAxisAngle(axis,value);
        bone.quaternion.multiply(q);
      };
      const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
      set('RigPelvis',X,pose.pelvis*.7);
      set('RigSpine1',X,pose.chest*.6);
      set('RigChest',X,pose.chest*.6);
      set('RigNeck',X,pose.neck*.6);
      set('RigHead',X,pose.headPitch*.7);
      set('RigHead',Y,pose.headYaw*.6);
      set('RigTail',X,pose.tail*.6);
      set('RigLFLeg1',X,pose.leftHoof*.56);
      set('RigRFLeg1',X,pose.rightHoof*.56);
      set('RigLFLeg2',X,(pose.leftFrontKnee||0)*.8);
      set('RigRFLeg2',X,(pose.rightFrontKnee||0)*.8);
      set('RigLBLeg1',X,pose.leftHindHip*.85);
      set('RigRBLeg1',X,pose.rightHindHip*.85);
      set('RigLBLeg2',X,pose.leftHindKnee*.8);
      set('RigRBLeg2',X,pose.rightHindKnee*.8);
      set('RigLBLeg3',X,pose.leftHindHock*.8);
      set('RigRBLeg3',X,pose.rightHindHock*.8);
      set('RigLBLegAnkle',X,pose.leftHindAnkle*.7);
      set('RigRBLegAnkle',X,pose.rightHindAnkle*.7);
      orientation.rotation.y=(slot===0?Math.PI/2:-Math.PI/2)+yaw[id]+pose.yaw*.3;
      orientation.rotation.z=pose.roll*.5;
      orientation.rotation.x=pose.pitch*.55;
      pivot.position.x=actor.baseX+(slot===0?1:-1)*pose.travel*.55;
      pivot.position.z=pose.lateral*.35*(slot===0?1:-1);
      // Bounded ankle support correction for the reviewed V2 hind-leg stomp;
      // this is still experimental, not full-body IK/foot locking.
      pivot.position.y=pose.lift*.5-Math.max(0,pose.lift)*pose.hindPlant*.16;
    };
    // Distinct muscle accents sit on top of the native source FBX. These
    // are small, reversible offsets; the imported source still determines
    // the true move and limb anatomy. Opponents keep their own reactions.
    actor.actionAccent=(move,windup,strike)=>{
      if(id!=='bear'||!Number.isFinite(windup)||!Number.isFinite(strike))return;
      const set=(name,axis,radians)=>{
        const bone=joint.get(name);
        if(!bone||Math.abs(radians)<.0001)return;
        if(!actor.additive.has(bone))actor.additive.set(bone,bone.quaternion.clone());
        bone.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,radians));
      };
      const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0);
      if(move==='G'){
        // Charge: lower head/shoulders, then drive forward on contact.
        set('RigHead',X,.09*windup-.06*strike);
        set('RigNeck',X,.07*windup);
        set('RigSpine1',X,.06*windup-.05*strike);
      }else if(move==='T'){
        // Low swipe: draw the lead paw back, then sweep across.
        set('RigLFLeg1',X,.09*windup-.11*strike);
        set('RigHead',Y,-.055*windup+.04*strike);
        set('RigSpine1',X,.045*windup);
      }else if(move==='P'){
        // Power: chest and front paws load before a heavier downward blow.
        set('RigSpine1',X,-.09*windup+.085*strike);
        set('RigLFLeg1',X,.075*windup-.105*strike);
        set('RigRFLeg1',X,.035*windup-.055*strike);
        set('RigHead',X,-.065*windup+.055*strike);
      }else if(move==='S'){
        set('RigSpine1',X,-.10*windup+.10*strike);
        set('RigLFLeg1',X,.09*windup-.11*strike);
        set('RigRFLeg1',X,.07*windup-.075*strike);
      }
    };
    // Discover actual facial articulation rather than assuming the FBX
    // has a fixed jaw name. If it has either jaw bones or mouth-open morph
    // targets, the howl visibly opens the mouth. All changes are reversible.
    const jawBone=(asset.aliases?.RigJaw&&joint.get('RigJaw'))||[...joint.entries()].find(([name])=>
      /(?:^|rig)(?:lower)?jaw|mandible/i.test(name))?.[1]||null;
    actor.jawBone=jawBone;
    // The source Bear has no modelled mouth interior: opening the jaw only
    // stretches lip skin around an empty hole, which reads as a black box.
    // Build a back-faced "mouth bag" from the muzzle's own triangles, inset a
    // hair along the normals and skinned to the same skeleton. It is only
    // visible through the opening, where it shows as gums/palate.
    // (the premium WildMesh bear models its own palate, tongue and teeth: no bag)
    if(id==='bear'&&jawBone&&asset.mouth!=='native')buildMouthBag(model,jawBone);
    const jawRest=jawBone?jawBone.quaternion.clone():null;
    const openMorphs=[];
    model.traverse(node=>{
      if(!node.isMesh||!node.morphTargetDictionary||!node.morphTargetInfluences)return;
      for(const [name,index] of Object.entries(node.morphTargetDictionary)){
        if(!/(?:jaw|mouth).*(?:open|wide)|(?:open|wide).*(?:jaw|mouth)|roar/i.test(name))continue;
        openMorphs.push({mesh:node,index,base:node.morphTargetInfluences[index]||0});
      }
    });
    // Report whether the optional vocal motion actually touches head/jaw
    // articulation. "A roar FBX exists" alone doesn't prove a moving mouth.
    const vocalTracks=asset.clips.roar?.tracks||[];
    const jawTracks=vocalTracks.filter(track=>
      /(?:lower)?jaw|mandible|mouth/i.test(track.name)).length;
    const headTracks=vocalTracks.filter(track=>
      /(?:rig)?head|(?:rig)?neck/i.test(track.name)).length;
    actor.howlCapabilities=Object.freeze({
      head:joint.has('RigHead'),neck:joint.has('RigNeck'),
      jaw:!!jawBone,morphs:openMorphs.length,
      nativeRoar:Boolean(asset.clips.roar),
      roarHeadTracks:headTracks,roarJawTracks:jawTracks
    });
    actor.resetHowlFace=()=>{
      for(const entry of openMorphs)entry.mesh.morphTargetInfluences[entry.index]=entry.base;
    };
    // Add subtle original gesture accents to the native upright victory
    // loop. They are deliberately small so the source FBX still owns the
    // Bear's anatomy and foot planting. Missing optional joints are skipped.
    actor.victoryGesture=(elapsed,nativeRoar=false)=>{
      if(id!=='bear'||!Number.isFinite(elapsed)||elapsed<0)return;
      const t=Math.max(0,elapsed);
      const pulse=(start,end)=>{
        const p=Math.max(0,Math.min(1,(t-start)/(end-start)));
        return Math.sin(Math.PI*p);
      };
      const set=(name,axis,angle)=>{
        const bone=joint.get(name);
        if(!bone||!Number.isFinite(angle)||Math.abs(angle)<.0001)return;
        if(!actor.additive.has(bone))actor.additive.set(bone,bone.quaternion.clone());
        bone.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,angle));
      };
      const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),
        Z=new THREE.Vector3(0,0,1);
      // FBX local X is not a reliable "raise the muzzle" hinge. A bear
      // stands facing across the stage (+X in left slot, -X in right slot).
      // Convert that world-space pitch/yaw into each bone's local frame,
      // so the movement stays anatomically legible on mirrored fighters.
      const yawWorld=new THREE.Vector3(0,1,0);
      // The four-paw approach turns the winner a little toward the lens.
      // Fold that turn into the pitch axis so head lift never reads as roll.
      const approachTurn=-(slot===0?1:-1)*cinematics.victoryApproach(t).turn;
      const baseYaw=(slot===0?Math.PI/2:-Math.PI/2)+yaw[id];
      // Respect the optional TURN 90° control too: the correct head-up
      // axis follows the animal's current facing, not merely its slot.
      const facingWorld=new THREE.Vector3(0,0,1)
        .applyAxisAngle(yawWorld,baseYaw+approachTurn);
      const pitchWorld=facingWorld.clone().cross(yawWorld).normalize();
      // Orientation sits inside the turned pivot, so its lean axis ignores the turn.
      const pivotPitch=new THREE.Vector3(0,0,1).applyAxisAngle(yawWorld,baseYaw)
        .cross(yawWorld).normalize();
      const localWorldAxis=(bone,axis)=>{
        bone.updateWorldMatrix(true,false);
        const q=new THREE.Quaternion();
        bone.getWorldQuaternion(q);
        return axis.clone().applyQuaternion(q.invert()).normalize();
      };
      const setWorld=(name,worldAxis,angle)=>{
        const bone=joint.get(name);
        if(!bone||!Number.isFinite(angle)||Math.abs(angle)<.0001)return;
        if(!actor.additive.has(bone))actor.additive.set(bone,bone.quaternion.clone());
        bone.quaternion.multiply(
          new THREE.Quaternion().setFromAxisAngle(localWorldAxis(bone,worldAxis),angle));
        bone.updateWorldMatrix(false,true);
      };
      // Shot one gives the Bear a proud rise, the reverse shot turns its
      // face toward camera, and the high shot gathers breath.
      const front=pulse(0,900),reverse=pulse(900,1820),
        overhead=pulse(1820,2700);
      void front;void reverse;void overhead;
      const howl=cinematics.bearHowl(t);
      if(!howl.active||window.__arkNoHowl){
        actor.resetHowlFace();
        return;
      }
      // Native roar FBX is authoritative if selected locally. If none is
      // available, a more pronounced authored multi-bone choreography is
      // the fallback. We never fake facial joint support.
      const strength=nativeRoar ? 0.32 : 1;
      // Curve defines negative pitch for a raised head. PitchWorld is a
      // real left/right-mirrored sideways stage axis, not a guessed RigHead
      // bone axis. This is the critical fix for a previously static-looking
      // "howl" where bone rotations often read as twist instead of lift.
      setWorld('RigHead',pitchWorld,-howl.headPitch*strength);
      setWorld('RigHead',yawWorld,howl.headYaw*strength);
      setWorld('RigNeck',pitchWorld,-howl.neckPitch*strength);
      setWorld('RigSpine1',pitchWorld,-howl.chestPitch*strength);
      setWorld('RigChest',pitchWorld,-howl.chestPitch*.65*strength);
      setWorld('RigLFLeg1',pitchWorld,-howl.forePaw*.55*strength);
      setWorld('RigRFLeg1',pitchWorld,-howl.forePaw*.47*strength);
      // Keep the standing hind paws grounded. Lean in the animal's facing
      // plane, not around orientation.rotation.x (that rolled the torso).
      orientation.rotation.set(0,baseYaw,0);
      orientation.quaternion.premultiply(new THREE.Quaternion()
        .setFromAxisAngle(pivotPitch,-howl.bodyLean*.38*strength));
      pivot.position.y=howl.bodyDrop*.50*strength;
      if(jawBone&&!nativeRoar)
        setWorld(jawBone.name,pitchWorld,-.52*howl.jawOpen); // ~30°: open, not unhinged
      actor.howlJaw=howl.jawOpen;
      // The textured gums, tongue and palate exist but sit in the head's own
      // shadow, so an open mouth read as a black slot. A small warm fill
      // light in front of the jaw (radius < 1 unit, no shadows) lights the
      // inside of the mouth only while it is open.
      if(jawBone){
        if(!actor.mouthLight&&pivot.parent){
          actor.mouthLight=new THREE.PointLight(0xff9f8a,0,.55,2);
          actor.mouthLight.castShadow=false;pivot.parent.add(actor.mouthLight);
        }
        if(actor.mouthLight){
          const at=jawBone.getWorldPosition(new THREE.Vector3())
            .addScaledVector(facingWorld,.06).addScaledVector(yawWorld,.04);
          actor.mouthLight.position.copy(at);
          actor.mouthLight.intensity=reduced()?0:2.2*howl.jawOpen;
        }
      }
      for(const morph of openMorphs)
        morph.mesh.morphTargetInfluences[morph.index]=
          morph.base+(1-morph.base)*howl.jawOpen;
    };
    const strikePitch=new THREE.Vector3(),strikeFacing=new THREE.Vector3(),strikeQ=new THREE.Quaternion();
    const addRot=(name,worldAxis,angle)=>{
      // 'RigJaw' means whichever jaw the rig has (the Moose's is RigJaw1)
      const bone=joint.get(name)||(name==='RigJaw'?jawBone:null);
      if(!bone||!Number.isFinite(angle)||Math.abs(angle)<.0001)return;
      if(!actor.additive.has(bone))actor.additive.set(bone,bone.quaternion.clone());
      bone.updateWorldMatrix(true,false);
      const local=worldAxis.clone().applyQuaternion(bone.getWorldQuaternion(strikeQ).invert()).normalize();
      bone.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(local,angle));
      bone.updateWorldMatrix(false,true);
    };
    const addPitch=(name,angle)=>addRot(name,strikePitch,angle);
    const UP=new THREE.Vector3(0,1,0);
    const neckBones=['RigNeck','RigNeck1','RigNeck2','RigNeck3'].filter(n=>joint.has(n));
    const addNeck=(axis,angle)=>{for(const n of neckBones)addRot(n,axis,angle/Math.max(1,neckBones.length));};
    const updateFacing=()=>{
      orientation.updateMatrixWorld(true);
      strikeFacing.set(0,0,1).applyQuaternion(orientation.getWorldQuaternion(strikeQ));
      strikeFacing.y=0;strikeFacing.normalize();
      strikePitch.copy(strikeFacing).cross(UP).normalize();
    };
    // Moose win (it has no roar or rear-up clip of its own): it bugles with
    // its head thrown up as it walks in (same beat as the Bear's howl), then
    // plants and rears up on its hind legs with its own Power rear-up,
    // bellowing again at the top. Absolute in victory time; no drift.
    actor.mooseVictory=(t)=>{
      if(id!=='moose')return;
      const R0=2300,ms=t-R0;
      if(ms>=0&&!actor.vicPlanted){actor.vicPlanted=true;actor.native('idle',.3);}
      if(ms<0)actor.vicPlanted=false;
      actor.victoryLift=0;actor.victoryRear=0;
      if(reduced())return;
      let rearPeak=0;
      if(ms>=0){
        // Legs from its own Power stomp (crouch → forehooves up → down),
        // held at the top while it bellows. The body pitch itself is applied
        // in applyBlocking about the hind feet (victoryRear); the pose's own
        // pitch/roll turn about the wrong axis on a 90°-yawed rig.
        const m=ms<850?ms:ms<1500?850:Math.min(1440,850+(ms-1500)*.75);
        const pose={...window.NoahsMooseActionCore.sampleMove('Power',m).pose,travel:0,lateral:0,pitch:0,roll:0,yaw:0,lift:0};
        const keepX=pivot.position.x,keepZ=pivot.position.z;
        actor.pose(pose);pivot.position.x=keepX;pivot.position.z=keepZ;
        const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
        rearPeak=ease((ms-380)/420)*(1-ease((ms-1500)/420));
        actor.victoryRear=.7*rearPeak;
      }
      const howl=ms<0?cinematics.bearHowl(t):null;
      const up=Math.max(howl?.active?-howl.headPitch*1.5:0,.5*rearPeak);
      const jaw=Math.max(howl?.active?howl.jawOpen:0,rearPeak);
      if(up>.001||jaw>.001){
        updateFacing();
        addNeck(strikePitch,.45*up);addPitch('RigHead',.55*up);addPitch('RigJaw',-.32*jaw);
      }
    };
    // Defender hit reactions layered on the single stock hit clip, shaped by
    // the blow: a head-on charge throws the head back, a swipe snaps it
    // sideways, an overhead strike drives head and chest down and buckles the
    // forelegs. A fast impulse (peak ~70 ms) then a short settle.
    actor.react=null;
    actor.hitReact=(move,strength)=>{actor.react={age:0,move,strength};};
    const reactAccent=delta=>{
      const r=actor.react;
      // a victim in one of its held reaction poses never twitches on top of it
      // (the arcade victim never moves its limbs: 2026-12-18 reference pass)
      if(r&&HELD_POSES.includes(actor.currentKey)){actor.react=null;orientation.position.y=0;return;}
      if(!r||reduced()){orientation.position.y=0;return;}
      r.age+=delta*1000;
      if(r.age>900){actor.react=null;orientation.position.y=0;return;}
      const a=r.age/70,k=a*Math.exp(1-a)*r.strength;           // impulse 0→1→0
      const settle=Math.sin(Math.min(1,r.age/520)*Math.PI)*Math.exp(-r.age/420)*r.strength*.35;
      updateFacing();
      if(r.move==='T'){
        addRot('RigHead',UP,.42*k-.12*settle);addNeck(UP,.26*k);
        addRot('RigHead',strikeFacing,.18*k);
        addPitch('RigChest',.06*k);
      }else if(r.move==='P'||r.move==='S'){
        addPitch('RigHead',-.34*k+.1*settle);addNeck(strikePitch,-.28*k);
        addPitch('RigChest',-.12*k);addPitch('RigSpine1',-.06*k);
        addPitch('RigLFLeg1',.16*k);addPitch('RigRFLeg1',.16*k);
        orientation.position.y=-.11*k;
        return;
      }else{
        addPitch('RigHead',.38*k-.1*settle);addNeck(strikePitch,.26*k);
        addPitch('RigChest',.12*k);addPitch('RigSpine1',.07*k);
      }
      orientation.position.y=-.04*k;
    };
    // Exaggeration layered on the restaged source clip: gather weight back
    // in the wind-up, drive the chest and head down through the blow, then a
    // chest heave as it lands. Positive = lean back / nose up.
    const strikeAccent=()=>{
      const st=actor.staged,action=actor.stagedAction;
      if(!st||action!==actor.current||reduced())return;
      const tc=action.time*1000,c=st.contact;
      const kp=cinematics.keyPose(id,actor.stagedMove,tc,st);
      // Small chest heave as the blow lands, on top of the key poses.
      const heave=tc>c?Math.sin(Math.min(1,(tc-c)/420)*Math.PI)*Math.exp(-(tc-c)/600):0;
      updateFacing();
      addPitch('RigSpine1',kp.spine1);addPitch('RigSpine2',kp.spine2);
      addPitch('RigChest',kp.chest+.07*heave);
      addRot('RigChest',UP,kp.chestYaw);
      addNeck(strikePitch,kp.neck+.06*heave);
      addPitch('RigHead',kp.head+.03*heave);addRot('RigHead',UP,kp.headYaw);
      addPitch('RigLFLeg1',kp.shoulderL);addPitch('RigRFLeg1',kp.shoulderR);
      // arm thrown out to the side (about the body's forward axis) and elbows
      // +θ about forward pulls a right-side paw IN (see the guard below), so
      // throwing an arm OUT is −θ for the right, +θ for the left.
      if(kp.armOutL)addRot('RigLFLeg1',strikeFacing,kp.armOutL);
      if(kp.armOutR)addRot('RigRFLeg1',strikeFacing,-kp.armOutR);
      if(kp.elbowL)addPitch('RigLFLeg2',kp.elbowL);
      if(kp.elbowR)addPitch('RigRFLeg2',kp.elbowR);
      // T-pose guard: a source swipe can fling a foreleg straight out
      // sideways like a plank. Pull any paw that swings past the body's
      // side back in, rotating that shoulder about the forward axis
      // (+θ about forward lowers a paw on the right side, so sign = side).
      model.updateMatrixWorld(true);
      const centre=joint.get('RigChest')||joint.get('RigSpine2');
      if(centre){
        const c=centre.getWorldPosition(new THREE.Vector3()),pw=new THREE.Vector3();
        for(const [paw,shoulder] of [['RigLFLegDigit11','RigLFLeg1'],['RigRFLegDigit11','RigRFLeg1']]){
          const b=joint.get(paw)||joint.get(paw.replace('Digit11','Ankle'));
          if(!b||!joint.get(shoulder))continue;
          b.getWorldPosition(pw);
          const side=pw.sub(c).dot(strikePitch),limit=.42*(actor.scale||1);
          if(Math.abs(side)>limit)addRot(shoulder,strikeFacing,Math.sign(side)*Math.min(.85,(Math.abs(side)-limit)*1.6));
        }
      }
    };
    // Shark body layer: hover + bob, move staging (lift/pitch/roll/yaw),
    // an S-bend through the body and tail, head yaw, extra jaw, the
    // procedural knockout roll and the victory gape. Absolute each frame.
    const sharkLayer=(delta)=>{
      const S=window.NoahsSharkActionCore,still=reduced();
      actor.sharkClock+=still?0:delta*1000;
      const pose=actor.sproc&&actor.sharkSample?actor.sharkSample.pose:null;
      let koP=0;
      if(actor.currentKey==='knockout'&&actor.current){
        const d=actor.current.getClip().duration||1;koP=actor.current.time/d;
      }
      const ko=S.knockout(still?(koP>.5?1:0):koP);
      const vic=actor.sharkVic||null;actor.sharkVic=null;
      // + = toward the lens, mirrored for either slot
      const lens=slot===0?-1:1;
      const lift=(pose?.lift||0)+(vic?.lift||0);
      // down: on its flank ON the dirt (centre at half its body thickness);
      // belly-up at bodyMid left the dorsal fin propping it above the ground
      const swimY=bodyMid+S.hover(actor.sharkClock,{reducedMotion:still})+lift;
      swim.position.y=swimY*(1-ko.sink)+actor.lieHeight*ko.sink;
      swim.rotation.set(-((pose?.pitch||0)+(vic?.pitch||0)),0,(pose?.roll||0)+ko.roll*lens);
      if(pose){
        orientation.rotation.y=(slot===0?Math.PI/2:-Math.PI/2)+yaw[id]+lens*pose.yaw;
        pivot.position.x=actor.baseX+(slot===0?1:-1)*pose.travel;
      }
      swim.updateMatrixWorld(true);
      const q=swim.getWorldQuaternion(new THREE.Quaternion());
      const dorsal=new THREE.Vector3(0,1,0).applyQuaternion(q),left=new THREE.Vector3(1,0,0).applyQuaternion(q);
      // idle swim: a slow travelling S-wave through the body on top of the
      // Swim clip (it barely moves the tail), fading out while it attacks,
      // is knocked down or reduced motion is on; a faint tail twitch when down
      const calm=pose||still?0:1-ko.sink,ph=actor.sharkClock/1000*Math.PI*2*.55;
      // (no tail twitch when down: the arcade's victims lie still, 2026-12-18)
      const twitch=0;
      const bend=(pose?.bend||0)+ko.bend+twitch,tail=(pose?.tail||0)+(vic?.tail||0)+(actor.sharkRoarTail||0);
      actor.sharkRoarTail=0;
      const chain=asset.body||[];
      chain.forEach((pair,i)=>{
        const wave=calm*.07*(.5+i/chain.length)*Math.sin(ph-i*.9);
        const angle=lens*(bend/Math.max(1,chain.length)+(i>=chain.length-2?tail*.5:0))+wave;
        for(const name of pair)addRot(name,dorsal,angle);
      });
      const headYaw=(pose?.headYaw||0)+(vic?.headYaw||0);
      if(Math.abs(headYaw)>.0001)addRot('RigNeck',dorsal,lens*headYaw);
      if(vic?.headUp)addRot('RigNeck',left,-.5*vic.headUp);
      const jaw=(pose?.jaw||0)+(vic?.jaw||0);
      if(jaw>.0001)addRot('RigJaw',left,.55*jaw);
      // victory: pectoral fins swept back along the body (spread down and
      // out head-on, they read as a stiff airplane)
      if(vic?.fins){addRot('DEF-side_finL_0122',dorsal,.55*vic.fins);addRot('DEF-side_finR_0133',dorsal,-.55*vic.fins);}
    };
    actor.sharkVictory=(t)=>{
      if(!swim)return;
      if(reduced()){actor.sharkVic=null;return;}
      const howl=cinematics.bearHowl(t),s=t/1000;
      // circles its spot with a lazy bob and tail swish; on the howl beat it
      // throws its head up and gapes, thrashing side to side
      // the jaws SNAP (gape, clamp, gape) through the roar beat instead of
      // hanging open; tail sweeps and head thrash keep it swimming
      const snap=howl.active?howl.jawOpen*(.25+.75*Math.pow(Math.abs(Math.sin(s*Math.PI*1.6)),.6)):0;
      actor.sharkVic={lift:.12*Math.sin(s*Math.PI*2*.45),tail:.45*Math.sin(s*Math.PI*2*.9),
        pitch:howl.active?-howl.headPitch*.35:0,headUp:howl.active?-howl.headPitch:0,
        jaw:snap,headYaw:.12*Math.sin(s*Math.PI*2*.9+1.2)+(howl.active?.18*Math.sin(s*15)*howl.jawOpen:0),
        fins:Math.min(1,s/.4)};
    };
    actor.tick=(delta)=>{
      resetApplied(actor);
      if(actor.staged&&actor.stagedAction===actor.current)
        actor.current.timeScale=actor.staged.speedAt(actor.current.time*1000);
      if(swim&&actor.sproc&&actor.current){
        // scrub the move's clip to the authored beat (frozen in hit-stop)
        actor.procElapsed+=reduced()?0:delta*1000*(actor.procRate??1);
        actor.sharkSample=window.NoahsSharkActionCore.sampleMove(actor.sproc,actor.procElapsed,{reducedMotion:reduced()});
        const d=actor.current.getClip().duration,ct=actor.sharkSample.pose.clipTime;
        actor.current.time=actor.currentKey==='swimFast'?((ct%d)+d)%d:Math.max(0,Math.min(d-.001,ct));
      }
      mixer.update(reduced()?0:delta);
      // Root travel is staged explicitly on pivot, not by imported FBX.
      // Preserve vertical lift and all bone articulation for the strike.
      model.position.x=restX;model.position.z=restZ;
      for(const entry of rootAnchors){
        entry.bone.position.x=entry.x;
        entry.bone.position.z=entry.z;
      }
      // ── procedural layer (grounding IK) ── the clip's own feet, before any additive layer
      captureClipFeet(actor);
      strikeAccent();
      reactAccent(reduced()?0:delta);
      // Title-card roar: head up, jaw open (warm light inside the mouth).
      const lvl=reduced()?0:(actor.roarLevel||0);
      if(lvl>0.001){
        updateFacing();
        // the spin close-up roars at the lens: head nearly level, jaws wide
        const sp=actor.spinRoar?1:0;
        addPitch('RigNeck1',(.16-.1*sp)*lvl);addPitch('RigHead',(.26-.2*sp)*lvl);addPitch('RigChest',.07*lvl);
        addPitch('RigJaw',-(window.__arkJawRoar??(.2+.35*sp))*lvl);
        if(swim){
          // The shark thrashes its head and lashes its tail, jaws agape.
          actor.roarClock=(actor.roarClock||0)+delta;const w=actor.roarClock;
          addRot('RigNeck',UP,.3*lvl*Math.sin(w*8));addPitch('RigJaw',-.3*lvl);
          actor.sharkRoarTail=.55*lvl*Math.sin(w*6.5);
        }
        if(id==='moose'&&actor.spinRoar){
          // spin close-up: a bellow at the lens, head raised, mouth wide
          // (the arcade's Moose close-up), no antler toss turning it away
          addPitch('RigHead',.16*lvl);addPitch('RigNeck1',.12*lvl);
          actor.roarClock=(actor.roarClock||0)+delta;
          addPitch('RigHead',.04*lvl*Math.sin(actor.roarClock*9));
        }else if(id==='moose'){
          // The Moose is not a statue under its title: it tosses its antlers
          // side to side and rakes the ground with a forehoof.
          actor.roarClock=(actor.roarClock||0)+delta;const w=actor.roarClock;
          addRot('RigHead',UP,.3*lvl*Math.sin(w*7.2));addNeck(UP,.2*lvl*Math.sin(w*7.2-.5));
          addPitch('RigHead',-.12*lvl*Math.max(0,Math.sin(w*14.4)));
          const rake=Math.max(0,Math.sin(w*8.5));
          addPitch('RigRFLeg1',.32*rake*lvl);addPitch('RigRFLeg2',-.55*rake*lvl);
        }
      }else actor.roarClock=0;
      // contact flinch (set by applyBlocking): head thrown back, forelegs up
      const fl=actor.flinchLevel||0;
      if(fl>.001&&!reduced()&&!HELD_POSES.includes(actor.currentKey)){
        updateFacing();addPitch('RigHead',.38*fl);addNeck(strikePitch,.24*fl);
        addPitch('RigLFLeg1',.42*fl);addPitch('RigRFLeg1',.34*fl);
      }
      // Miracle film: the victim lifts its head to the changed sky
      const lu=actor.lookUpLevel||0;
      if(lu>.001&&!reduced()&&!HELD_POSES.includes(actor.currentKey)){
        updateFacing();addPitch('RigNeck1',.22*lu);addPitch('RigHead',.34*lu);addPitch('RigChest',.06*lu);
      }
      // The title roar's mouth light must sit in the mouth: it was never
      // positioned, so it lit a pale disc on the ground at the world origin
      // in every title shot. Leave it to the victory howl while that runs.
      if(actor.mouthLight&&!(actor.howlJaw>0.01)){
        // (dimmer in the spin close-up: lit from the front, the muzzle washed grey)
        actor.mouthLight.intensity=(actor.spinRoar?.7:2.0)*lvl;
        if(lvl>0.001&&jawBone)actor.mouthLight.position.copy(jawBone.getWorldPosition(new THREE.Vector3())
          .addScaledVector(strikeFacing,.06).addScaledVector(UP,.04));
        else if(lvl<=0.001)actor.mouthLight.intensity=0;
      }
      // The inner-mouth bag only exists for an open jaw; closed, it can poke
      // out under the chin when the head is lifted (seen in the strike lunge).
      if(actor.mouthBag===undefined){const bags=[];model.traverse(o=>{if(o.name==='MouthBag')bags.push(o);});actor.mouthBag=bags.length?bags:null;}
      // A source clip may open the jaw far wider than the lip mesh can stretch
      // (striped lip panel in the strike lunge): cap it at ~29°, and show the
      // mouth interior whenever the jaw is actually open, whatever opened it.
      let jawAngle=0;
      if(jawBone&&jawRest){
        jawAngle=2*Math.acos(Math.min(1,Math.abs(jawBone.quaternion.dot(jawRest))));
        // the roar (our own jaw rig + mouth interior) may open ~29°; a source
        // clip only ~12°, past which its lips stretch into a striped panel
        // (the shark's mouth is modelled for its bites: no cap)
        // the spin close-up roar opens to ~31° (the lip mesh tears past ~40°)
        // (the Moose's muzzle is weighted to its jaw and has no mouth inside:
        //  past ~7° the whole snout bends and tears, so it only parts its lips)
        // (our Blender-keyed Roar_Quad opens to ~30°, inside the same limit)
        // ── procedural layer (grounding IK) ── one jaw-cap table (procedural-pose-core)
        // (the paid bear has a real mouth interior: its own clips open freely, ~40°)
        const max=actor.asset?.mouth==='native'&&!swim?.75:window.NoahsProceduralPose?window.NoahsProceduralPose.jawCap(swim?'shark':id,{spinRoar:actor.spinRoar,
          roarLevel:lvl,roarClip:actor.currentKey==='roar',howlJaw:actor.howlJaw,override:window.__arkJawCap}):
          swim?Infinity:id==='moose'?.12:(actor.spinRoar&&lvl>.02)||actor.currentKey==='roar'?(window.__arkJawCap??.55):
          (actor.howlJaw||0)>.02||lvl>.02?.34:.21;
        if(jawAngle>max){jawBone.quaternion.copy(jawRest).slerp(jawBone.quaternion,max/jawAngle);jawAngle=max;}
      }
      if(actor.mouthBag){const on=Math.max(lvl*.5,actor.howlJaw||0,jawAngle)>.05;for(const b of actor.mouthBag)b.visible=on;}
      actor.howlJaw=0;
      if(swim)sharkLayer(delta);
      // Hind-foot correction runs AFTER victoryGesture and applyBlocking
      // so the animated roar's weight shift does not overwrite grounding.
      if(actor.proc){
        actor.procElapsed+=reduced()?0:delta*1000*(actor.procRate??1);
        const clipMs=actor.procStaging?actor.procStaging.clipAt(actor.procElapsed):actor.procElapsed;
        const sample=window.NoahsMooseActionCore.sampleMove(actor.proc,
          clipMs,{reducedMotion:reduced()});
        if(actor.procClip){
          const d=actor.procClip.getClip().duration;actor.procClip.time=Math.min(d-.001,Math.max(0,clipMs/1000));
          const p=sample.pose,k=actor.procScale||MOOSE_AUTHORED.G.scale;actor.pose({...Object.fromEntries(Object.keys(p).map(f=>[f,0])),travel:p.travel,lateral:p.lateral*k.lateral,lift:p.lift*k.lift,pitch:p.pitch*k.pitch,yaw:p.yaw*k.yaw,roll:p.roll*k.roll});
        }else actor.pose(sample.pose);
      }
    };
    actor.groundHindFeet=()=>{
      if(id!=='bear'||!hindFeet.length)return;
      const sole=soleHeight();
      if(sole===null)return;
      if(actor.soleRest===null){actor.soleRest=sole;return;}
      const delta=actor.soleRest-sole;
      // We only compensate for small shifts; this isn't a substitute for
      // full IK and must not haul the whole bear upward after a big pose.
      pivot.position.y+=Math.max(-.055,Math.min(.055,delta*.55));
    };
    actor.idle=(fade=.15)=>{
      actor.resetHowlFace?.();
      resetApplied(actor);actor.proc=null;actor.procElapsed=0;actor.sproc=null;
      actor.soleRest=null;
      actor.react=null;orientation.position.y=0;
      pivot.position.set(actor.baseX,0,0);pivot.rotation.set(0,0,0,'XYZ');if(actor.mouthLight)actor.mouthLight.intensity=0;
      orientation.rotation.set(0,(slot===0?Math.PI/2:-Math.PI/2)+yaw[id],0);
      actor.native('idle',fade);
    };
    // flung through the air: splayed limbs (our Splay clip), else the pack's tuck
    actor.fly=(fade=.08)=>{actor.native(asset.clips.splay?'splay':'tumble',asset.clips.splay?fade:.1);};
    actor.destroy=()=>{resetApplied(actor);mixer.stopAllAction();for(const ink of actor.inks||[])ink.material.dispose();layout.remove(pivot);};
    // ── procedural layer (grounding IK) ── legs + neck measured once per actor
    actor.jawRest=jawRest;actor.ik=setupProcedural(actor);
    actor.idle();
    return actor;
  }
  // ── procedural layer (grounding IK) ──────────────────────────────────────
  // Runs after the mixer, the gestures and applyBlocking, before the camera
  // (frame()). Pure math in src/procedural-pose-core.js. Everything it does to
  // a bone is recorded in actor.additive, so tick()'s resetApplied restores the
  // clip pose next frame (no drift). Dev: __arkNoIK, __arkNoLook, __arkIKDebug,
  // __arkIKTrace (an array: per-frame foot samples for slide measurements).
  const PP=window.NoahsProceduralPose||null;
  // clips whose poses own the feet (airborne / lying) or the head
  const IK_OFF_KEYS=new Set(['splay','tumble','knockout','down','groundHit','getup','rise','jump']);
  const LOOK_OFF_KEYS=new Set(['roar','recoil','stagger','splay','tumble','knockout','down','groundHit','getup','rise','victory','jump',
    // the paid Bear's roars own its head
    'roarQuad','roarStand']);
  const LOOK_STRIKE_KEYS=new Set(['G','T','P','S','charge','sweep','stomp','leap','run']);
  const ikTmp={};
  function setupProcedural(actor){
    if(!PP||actor.swim||!PP.LEGS[actor.id])return null;
    const {model,joint}=actor,V=()=>new THREE.Vector3();
    const legs=PP.LEGS[actor.id].map(names=>{
      const bones=names.map(n=>joint.get(n));
      return bones.every(Boolean)?{names,bones,state:PP.footState(),rest:null,L:0}:null;
    }).filter(Boolean);
    if(!legs.length)return null;
    // rest tip heights from the idle clip itself (bind pose feet differ), sampled
    // offline with the same probe pattern as the contact measurement
    const saved=[...joint.values()].map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
    const clip=actor.asset.clips.idle,probe=clip?new THREE.AnimationMixer(model):null,p=V();
    const action=probe?.clipAction(clip);action?.reset().play();
    for(const leg of legs)leg.rest=Infinity;
    for(const f of clip?[0,.25,.5,.75]:[0]){
      if(probe)probe.setTime(f*clip.duration);
      for(const a of actor.rootAnchors){a.bone.position.x=a.x;a.bone.position.z=a.z;}
      actor.pivot.updateMatrixWorld(true);
      const base=actor.pivot.getWorldPosition(V()).y;
      for(const leg of legs){
        leg.rest=Math.min(leg.rest,leg.bones[3].getWorldPosition(p).y-base);
        const w=leg.bones.map(b=>b.getWorldPosition(V()));
        leg.L=w[0].distanceTo(w[1])+w[1].distanceTo(w[2])+w[2].distanceTo(w[3]);
      }
    }
    if(probe){action.stop();probe.uncacheAction(clip);}
    for(const [b,ps,q,sc] of saved){b.position.copy(ps);b.quaternion.copy(q);b.scale.copy(sc);}
    model.updateMatrixWorld(true);
    const neck=(PP.NECKS[actor.id]||[]).map(([n,s])=>[joint.get(n),s]).filter(([b])=>b);
    const Lm=legs.reduce((s,l)=>s+l.L,0)/legs.length;
    console.info('[arena3d] procedural layer',actor.id,legs.length,'legs, L',Lm.toFixed(2),
      'rest',legs.map(l=>l.rest.toFixed(3)).join('/'),'neck',neck.length);
    return {legs,neck,L:Lm,gate:0,look:PP.lookState(),lastPivot:null,markers:null};
  }
  // rotate a bone about its own joint by a WORLD-space rotation. Conjugating by
  // the parent's world matrix handles the rigs' mirrored RigRoot (scale −1,1,1).
  function worldRotate(actor,bone,q){
    const t=ikTmp;t.m1||=new THREE.Matrix4();t.m2||=new THREE.Matrix4();t.q||=new THREE.Quaternion();
    if(!actor.additive.has(bone))actor.additive.set(bone,bone.quaternion.clone());
    const P=bone.parent.matrixWorld;
    t.m2.makeRotationFromQuaternion(q);
    t.m1.copy(P).invert().multiply(t.m2).multiply(P);
    t.q.setFromRotationMatrix(t.m1);
    bone.quaternion.premultiply(t.q);
    bone.updateWorldMatrix(false,true);
  }
  const toV=o=>({x:o.x,y:o.y,z:o.z});
  // tick(): right after the mixer + root anchors, before the strike / react /
  // roar / flinch accents. Each leg tip, clip only, in the MODEL frame (stance
  // speed, followed lift) and in its GIRDLE frame (pelvis / collarbone): the
  // layer compares the final tip in the girdle frame against it, so a leg that
  // an accent is posing (flinch forelegs, swat, rake) is left alone, while
  // spine / body motion still counts as body motion and is undone.
  function captureClipFeet(actor){
    const ik=actor.ik;if(!ik)return;
    actor.model.updateMatrixWorld(true);
    const m=ikTmp.cm||(ikTmp.cm=new THREE.Matrix4()),ws=Math.abs(actor.model.matrixWorld.getMaxScaleOnAxis())||1;
    m.copy(actor.model.matrixWorld).invert();
    for(const leg of ik.legs){
      const tip=leg.bones[3].getWorldPosition(new THREE.Vector3());
      leg.clipModel=toV(tip.clone().applyMatrix4(m).multiplyScalar(ws));
      leg.clipGirdle=girdleLocal(leg,tip);
    }
  }
  // a world point in the leg's girdle frame, world-scaled
  function girdleLocal(leg,p){
    const G=leg.bones[0].parent.matrixWorld,sc=Math.abs(G.getMaxScaleOnAxis())||1;
    const inv=ikTmp.gi||(ikTmp.gi=new THREE.Matrix4());inv.copy(G).invert();
    return toV(p.clone().applyMatrix4(inv).multiplyScalar(sc));
  }
  function ikAllowed(actor,ik){
    if(IK_OFF_KEYS.has(actor.currentKey))return 0;
    if(actor.victoryRear>.03)return 0;
    const up=ikTmp.up||(ikTmp.up=new THREE.Vector3());
    up.set(0,1,0).applyQuaternion(actor.orientation.getWorldQuaternion(ikTmp.wq||(ikTmp.wq=new THREE.Quaternion())));
    if(up.y<Math.cos(.32))return 0;                       // tilted body: launch, rear, roll
    const py=actor.pivot.position.y+actor.orientation.position.y;
    if(py>.12*ik.L||py<-.3*ik.L)return 0;                 // lifted off the ground / sunk
    return 1;
  }
  function lookPlan(actor,other){
    if(window.__arkNoLook||!actor.ik?.neck.length)return null;
    if(LOOK_OFF_KEYS.has(actor.currentKey))return null;
    if((actor.roarLevel||0)>.02||(actor.flinchLevel||0)>.02||(actor.lookUpLevel||0)>.02||actor.react)return null;
    if(actor.ik.gate<.5)return null;
    let to=null,weight=0;
    const seq=sequence,ev=seq?.event;
    if(ev&&seq.finished&&ev.finished){
      const t=seq.elapsed-cinematics.duration(ev,nativeLength(ev)).victoryStart;
      if(t<0||actor!==actors[ev.attacker])return null;
      // the winner finds the lens, then the authored roar takes the head
      if(cinematics.bearHowl(t).active)return {to:null,weight:0};
      to=(filmCamera||camera).position.clone();weight=.55;
    }else{
      const head=other?.joint.get('RigHead');
      if(!head||!other.pivot.visible)return {to:null,weight:0};
      // From the strike's approach to the return the authored clips own both heads: a victim
      // turned toward its attacker put its head in the contact guard's zone and stopped the
      // Bear's Technique short (paw gap .65 -> 1.05 m). Merge fix, 2026-12-18.
      if(ev&&!ev.finished){
        const T=cinematics.duration(ev,nativeLength(ev));
        const from=T.actionLead+(T.contact??0)-(T.victim||0)-250,to=T.returnAt??(T.launchAt+2500);
        if(seq.elapsed>=from&&seq.elapsed<to)return {to:null,weight:0};
      }
      to=head.getWorldPosition(new THREE.Vector3());
      weight=ev?.6:.35;   // in a film: the fight; between rounds: idle tracking
    }
    if(LOOK_STRIKE_KEYS.has(actor.currentKey)||actor.proc)weight*=.4;  // the strike swings the head
    return {to,weight};
  }
  function proceduralLayer(dt){
    if(!PP||!THREE)return;
    // ── moose rebuild ── (a Moose film scrubs whole-body clips shot by shot: no foot latches, no look-at)
    if(sequence?.mfView&&!sequence.finished)return;
    const dtMs=dt*1000,trace=Array.isArray(window.__arkIKTrace)?window.__arkIKTrace:null;
    const debug=Boolean(window.__arkIKDebug),noIK=Boolean(window.__arkNoIK);
    const fast=[false,false];
    const moved=actors.map((a,i)=>{
      if(!a?.ik)return false;
      const p=a.pivot.getWorldPosition(new THREE.Vector3());
      const d=a.ik.lastPivot?p.distanceTo(a.ik.lastPivot):Infinity;
      a.ik.lastPivot=p;
      fast[i]=dt>0&&d/dt>PP.IK.fast*a.ik.L;
      return d>PP.IK.teleport*a.ik.L;
    });
    actors.forEach((actor,i)=>{
      const ik=actor?.ik;if(!ik)return;
      // a dash / slide-in: let go at once (dragging latched feet reads worse)
      ik.gate=fast[i]&&!moved[i]?0:PP.ramp(ik.gate,ikAllowed(actor,ik),PP.IK.gateMs,dtMs);
      actor.model.updateMatrixWorld(true);
      const inv=ikTmp.inv||(ikTmp.inv=new THREE.Matrix4());
      const ground=layout.getWorldPosition(ikTmp.g||(ikTmp.g=new THREE.Vector3())).y;
      const rec=trace?{t:sequence?Math.round(sequence.elapsed):null,ev:sequence?.event?.key??null,id:actor.id,key:actor.currentKey,gate:+ik.gate.toFixed(2),piv:actor.pivot.position.toArray().map(x=>+x.toFixed(3)),feet:[]}:null;
      for(const leg of ik.legs){
        const [ub,mb,eb,tb]=leg.bones;
        const tip=tb.getWorldPosition(new THREE.Vector3());
        // the clip's own foot (model frame): stance speed; its motion since the
        // latch, carried into world space (the core follows its lift)
        const M=actor.model.matrixWorld,ws=Math.abs(M.getMaxScaleOnAxis())||1;
        const local=leg.clipModel||toV(tip.clone().applyMatrix4(inv.copy(M).invert()).multiplyScalar(ws));
        const ll=leg.state.latchLocal,authored=ll?toV(new THREE.Vector3(local.x/ws,local.y/ws,local.z/ws).applyMatrix4(M)
          .sub(new THREE.Vector3(ll.x/ws,ll.y/ws,ll.z/ws).applyMatrix4(M))):null;
        // an accent posing this leg (flinch, swat, rake): hands off
        const cg=leg.clipGirdle,fg=cg?girdleLocal(leg,tip):null;
        const posed=cg?Math.hypot(fg.x-cg.x,fg.y-cg.y,fg.z-cg.z)>PP.IK.posed*leg.L:false;
        const out=PP.footStep(leg.state,{anim:toV(tip),local,ground:ground+leg.rest,L:leg.L,dt:dtMs,
          allow:ik.gate,reset:moved[i],authored,free:posed},PP.IK);
        let final=tip;
        const off=Math.hypot(out.target.x-tip.x,out.target.y-tip.y,out.target.z-tip.z);
        if(!noIK&&off>1e-5){
          const a=ub.getWorldPosition(new THREE.Vector3()),b=mb.getWorldPosition(new THREE.Vector3()),
            c=eb.getWorldPosition(new THREE.Vector3());
          // end target: keep the end→tip offset (the end bone keeps its world angle)
          const ct={x:c.x+out.target.x-tip.x,y:c.y+out.target.y-tip.y,z:c.z+out.target.z-tip.z};
          const s=PP.twoBone(toV(a),toV(b),toV(c),ct);
          const q1=new THREE.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),
            new THREE.Vector3(s.b.x,s.b.y,s.b.z).sub(a).normalize());
          worldRotate(actor,ub,q1);
          const b1=mb.getWorldPosition(new THREE.Vector3()),c1=eb.getWorldPosition(new THREE.Vector3());
          const q2=new THREE.Quaternion().setFromUnitVectors(c1.sub(b1).normalize(),
            new THREE.Vector3(s.c.x,s.c.y,s.c.z).sub(b1).normalize());
          worldRotate(actor,mb,q2);
          // undo both on the end bone: its world angle (paw/cannon) stays the clip's
          worldRotate(actor,eb,q2.clone().multiply(q1).invert());
          final=tb.getWorldPosition(new THREE.Vector3());
        }
        if(rec)rec.feet.push({n:leg.names[3],a:[tip.x,tip.y,tip.z].map(x=>+x.toFixed(4)),
          o:[final.x,final.y,final.z].map(x=>+x.toFixed(4)),c:out.contact,w:+out.weight.toFixed(2),s:out.stepping});
        // debug: a small marker on each latch (red planted, yellow stepping)
        if(debug){
          ik.markers||=ik.legs.map(()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),
            new THREE.MeshBasicMaterial({color:0xff2a2a,depthTest:false}));m.renderOrder=20;scene.add(m);return m;});
          const m=ik.markers[ik.legs.indexOf(leg)];
          m.visible=Boolean(leg.state.latched);
          if(m.visible){m.position.set(out.target.x,out.target.y,out.target.z);m.material.color.set(out.stepping?0xffd23a:0xff2a2a);}
        }else if(ik.markers)for(const m of ik.markers)m.visible=false;
      }
      if(rec)trace.push(rec);
      // head look-at: bounded, damped, split down the neck (additive on the clip)
      const plan=lookPlan(actor,actors[1-i]);
      const lim=PP.LOOK_LIMITS[actor.id];
      if(lim&&ik.neck.length){
        const head=ik.neck.at(-1)[0];
        actor.orientation.updateMatrixWorld(true);
        const f=new THREE.Vector3(0,0,1).applyQuaternion(actor.orientation.getWorldQuaternion(new THREE.Quaternion()));
        let want={yaw:ik.look.yaw,pitch:ik.look.pitch,weight:0};
        if(plan?.to){
          const h=head.getWorldPosition(new THREE.Vector3());
          const ang=PP.lookAngles(toV(f),toV(h),toV(plan.to),lim);
          want={yaw:ang.yaw,pitch:ang.pitch,weight:plan.weight};
        }
        const snap=moved[0]||moved[1];
        const got=PP.lookStep(ik.look,want,dtMs,lim.omega,snap);
        if(!window.__arkNoLook&&(Math.abs(got.yaw)>1e-4||Math.abs(got.pitch)>1e-4)){
          const side=new THREE.Vector3(f.x,0,f.z).normalize().cross(new THREE.Vector3(0,1,0)).normalize();
          const shares=PP.splitChain(1,ik.neck.map(([,s])=>s));
          ik.neck.forEach(([bone],k)=>{
            const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),got.yaw*shares[k])
              .multiply(new THREE.Quaternion().setFromAxisAngle(side,got.pitch*shares[k]));
            worldRotate(actor,bone,q);
          });
        }
      }
    });
    // one jaw path: whatever drove it this frame (clip, roar, victory gesture,
    // procedural), never past the species' hard cap (CLAUDE.md jaw caps)
    for(const actor of actors){
      const jaw=actor?.jawBone,rest=actor?.jawRest;
      if(!jaw||!rest||actor.swim)continue;
      const angle=2*Math.acos(Math.min(1,Math.abs(jaw.quaternion.dot(rest))));
      const k=PP.jawClamp(angle,PP.jawHardCap(actor.id,window.__arkJawCap));
      if(k<1){
        if(!actor.additive.has(jaw))actor.additive.set(jaw,jaw.quaternion.clone());
        const cur=jaw.quaternion.clone();jaw.quaternion.copy(rest).slerp(cur,k);jaw.updateWorldMatrix(false,true);
      }
    }
  }
  // ── end procedural layer ─────────────────────────────────────────────────
  async function createScene(){
    if(renderer)return;
    const deps=await loader.getDeps();
    THREE=deps.THREE;
    scene=new THREE.Scene();
    camera=new THREE.OrthographicCamera(-4,4,2.5,-2.5,.1,100);
    // The flat orthographic camera keeps the default reel arena legible.
    // As soon as a cinematic runs, a real perspective lens provides
    // foreground scale, strong animal volume and purposeful camera angles.
    filmCamera=new THREE.PerspectiveCamera(28,1,.1,100);
    camera.position.set(0,3,12);cameraLook=new THREE.Vector3(0,1.18,0);
    camera.lookAt(cameraLook);
    filmCamera.position.copy(camera.position);
    filmCamera.lookAt(cameraLook);
    layout=new THREE.Group();scene.add(layout);
    const forest=Boolean(window.NoahsForestArena);
    // plains light toned down (Dec 10 bout): the fur tops washed out to cream/white
    hemiLight=forest?new THREE.HemisphereLight(0xdcecff,0x4a5a32,1.9):new THREE.HemisphereLight(0xf6e4c0,0x344b4c,1.6);
    scene.add(hemiLight);
    const sun=new THREE.DirectionalLight(0xffdeb0,forest?3.4:2.6);sunLight=sun;
    sun.position.set(-4,8,5);sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024);
    sun.shadow.camera.left=-7;sun.shadow.camera.right=7;
    sun.shadow.camera.top=7;sun.shadow.camera.bottom=-7;
    scene.add(sun);
    const fill=new THREE.DirectionalLight(0xb9d7d6,forest?1.4:1.1);fillLight=fill;
    fill.position.set(5,3,-4);scene.add(fill);
    // ── round flow ── THE WIDE'S KEY: in the arcade's side shot the animals are
    // brightly lit from the lens side (Brown Bear flank RGB ~(93,53,22) at
    // 9.8 s); ours measured (31,24,17) / the Moose (24,11,4), dark shapes on
    // the plain. A warm light from the lens, on only in the wide side shot,
    // the spin close-ups, the attacker-alone clash shot and the watch shot:
    // the film's own shots keep their light. Dev: window.__arkWideKey.
    wideKey=new THREE.DirectionalLight(0xffe6c8,0);wideKey.position.set(0,5,9);scene.add(wideKey);
    // ── end round flow ──
    lightBase={hemi:[hemiLight.color.getHex(),hemiLight.groundColor.getHex(),hemiLight.intensity],
      sun:[sun.color.getHex(),sun.intensity],fill:[fill.color.getHex(),fill.intensity]};
    // Warm procedural key light for charged attacks and the winner.
    // Short reach: it lights the attacker's face, not the downed loser, whose
    // pale belly fur turned white under sun + hemisphere + this light.
    focusLight=new THREE.PointLight(0xffbb72,0,5.5,1.9);
    focusLight.position.set(0,2.0,2);scene.add(focusLight);
    // PS2-era forest arena (sky dome, tree-line panorama, billboard trees,
    // grass with a worn clearing). Scenery stays behind the fighters and off to
    // the sides so no cinematic camera is ever blocked. See forest-arena.js.
    if(forest){
      arenaStage=window.NoahsForestArena.stageFor?.(state()?.session?.bout)||null;
      forestRoot=window.NoahsForestArena.build(THREE,scene,{shadows:true,stage:arenaStage});
      forestFog=scene.fog;applyArenaLight();
    }
    else{
      // Real ground geometry gives the animals a shared shadow plane
      // that changes perspective with each movie cut. Previously both
      // animals floated over a static CSS mountain painting.
      const groundGeometry=new THREE.PlaneGeometry(64,64,24,24);
      const groundColor=new Float32Array(groundGeometry.attributes.position.count*3);
      const vertex=groundGeometry.attributes.position;
      for(let i=0;i<vertex.count;i++){
        const x=vertex.getX(i),y=vertex.getY(i);
        const wave=Math.sin(x*1.3+y*.85)*.035+Math.sin(x*.53-y*1.2)*.027;
        const edge=Math.max(0,Math.min(1,Math.hypot(x,y)/25));
        groundColor[i*3]=.20+wave*.32+edge*.06;
        groundColor[i*3+1]=.31+wave*.55+edge*.05;
        groundColor[i*3+2]=.24+wave*.28+edge*.06;
      }
      groundGeometry.setAttribute('color',new THREE.BufferAttribute(groundColor,3));
      const ground=new THREE.Mesh(groundGeometry,new THREE.MeshStandardMaterial({
        vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide
      }));
      ground.rotation.x=-Math.PI/2;
      ground.position.y=-.035;ground.receiveShadow=true;
      scene.add(ground);
      // A restrained scattering of procedural grass adds depth cues,
      // without downloading a game texture or replacing the painted sky.
      const grassGeometry=new THREE.ConeGeometry(.038,.17,3);
      const grassMaterial=new THREE.MeshStandardMaterial({
        color:0x6c8760,roughness:1,side:THREE.DoubleSide
      });
      const grass=new THREE.InstancedMesh(grassGeometry,grassMaterial,75);
      const grassMatrix=new THREE.Matrix4(),grassPosition=new THREE.Vector3();
      let seed=0x57494c44;
      const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
      for(let i=0;i<75;i++){
        let x=(rand()-.5)*13,z=(rand()-.5)*9;
        if(Math.abs(x)<2.8&&Math.abs(z)<1.1)z+=(z<0?-1:1)*1.3;
        grassPosition.set(x,.05+rand()*.08,z);
        grassMatrix.makeTranslation(grassPosition.x,grassPosition.y,grassPosition.z);
        grass.setMatrixAt(i,grassMatrix);
      }
      grass.instanceMatrix.needsUpdate=true;
      scene.add(grass);
    }
    // Preserve the cleaner 9:13 AM ground treatment. The additional
    // geometric trees and rocks from the later pass occupied the foreground
    // and made the 3D stage less readable; ground and soft grass remain.
    createEffects();
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.06;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-hidden','true');
    renderer.domElement.addEventListener('webglcontextlost',event=>{
      event.preventDefault();status('WebGL context lost. Use the illustrated arena until it recovers.');
      stopLoop();clearCanvas();
    });
    layer=document.createElement('div');layer.className='ark-fbx-layer';
    layer.append(renderer.domElement);
  }
  function createEffects(){
    fxGroup=new THREE.Group();layout.add(fxGroup);
    fxGeometry=new THREE.IcosahedronGeometry(.085,0);
    for(let i=0;i<24;i++){
      const material=new THREE.MeshBasicMaterial({
        color:0xf5d8a3,transparent:true,opacity:0,depthWrite:false,
        blending:THREE.AdditiveBlending
      });
      const point=new THREE.Mesh(fxGeometry,material);
      point.scale.setScalar(.5);
      fxGroup.add(point);fxMaterials.push(material);fxParticles.push(point);
    }
    fxGroup.visible=false;
    shockGeometry=new THREE.RingGeometry(.55,.68,48);
    shockMaterial=new THREE.MeshBasicMaterial({color:0xf1cf9d,
      transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
    shockRing=new THREE.Mesh(shockGeometry,shockMaterial);
    shockRing.rotation.x=-Math.PI/2;
    shockRing.position.y=.025;
    shockRing.visible=false;
    fxGroup.add(shockRing);
  }
  function paintEffects(){
    if(!fxGroup||reduced()){
      if(fxGroup)fxGroup.visible=false;
      if(shockRing)shockRing.visible=false;
      return;
    }
    const live=window.NoahsCinematics?.getState();
    if(!live?.event){
      fxGroup.visible=false;
      if(shockRing)shockRing.visible=false;
      return;
    }
    const {event,elapsed}=live;
    const timing=cinematics?.duration(event,nativeLength(event));
    const actionTime=elapsed-(timing?.actionLead||0);
    const contact=timing?.contact||900;
    const focusPhase=elapsed>=(timing?.solo?(timing.miracleAt+timing.miracleLead):(timing?.miracleLead||0))&&elapsed<(timing?.actionLead||0);
    const miracle=cinematics?.miracle(event.miracleName);
    const mAt=timing?.miracleAt||0;
    const miraclePhase=miracle&&elapsed>=mAt&&elapsed<mAt+(timing?.miracleLead||0);
    const soloT=timing?.solo?timing:null;
    const hitPhase=soloT?elapsed>=soloT.landAt&&elapsed<soloT.landAt+650:
      actionTime>=contact&&actionTime<contact+650;
    const victor=event.finished&&elapsed>=(timing?.victoryStart||Infinity);
    const heroTime=victor?elapsed-timing.victoryStart:0;
    // Hold a clean winning portrait instead of floating white bubbles
    // cluttering Bear's face throughout the final roar.
    // Solo attack films carry their own flame aura; the floating charge
    // bubbles on top read as cheap, so they only appear for the landing dust.
    const cleanPortrait=(victor&&heroTime>=cinematics.VICTORY_HOWL_START_MS)||
      Boolean(timing?.solo&&!hitPhase);
    if(!miraclePhase&&!focusPhase&&!hitPhase&&!victor){
      fxGroup.visible=false;
      if(shockRing)shockRing.visible=false;
      return;
    }
    fxGroup.visible=true;
    const home=event.attacker===0?-2.02:2.02;
    const target=event.defender===0?-2.02:2.02;
    const kind=miraclePhase?miracle.type:focusPhase?'charge':
      hitPhase?'dust':'triumph';
    const t=miraclePhase?(elapsed-mAt)/Math.max(1,timing.miracleLead):
      focusPhase?(elapsed-timing.miracleLead)/Math.max(1,timing.focusLead):
      hitPhase?(soloT?(elapsed-soloT.landAt):(actionTime-contact))/650:
      (elapsed-timing.victoryStart)/4000;
    const colors={starfall:0xffd28d,storm:0xb9d6ff,tide:0x78e8da,
      eclipse:0xd7a4ff,dawn:0xffce85,charge:0xffb968,
      dust:0xded0b0,triumph:0xf8e5a7};
    if(shockRing){
      shockRing.visible=false;
      if(hitPhase){
        const age=Math.max(0,soloT?elapsed-soloT.landAt:actionTime-contact);
        const size=.65+age/245;
        shockRing.position.x=soloT?(actors[event.defender]?.pivot.position.x??target):target;
        shockRing.position.z=0;
        shockRing.scale.setScalar(size);
        shockMaterial.opacity=.68*Math.exp(-age/190);
      }
    }
    for(let i=0;i<fxParticles.length;i++){
      const point=fxParticles[i],material=fxMaterials[i];
      const a=(i/24)*Math.PI*2,ring=i%4;
      const pulse=Math.sin((i*19.7+elapsed*.004))*0.5+0.5;
      let x=0,y=0,z=0,radius=.4,alpha=.5;
      if(kind==='charge'){
        // Guts throws low dust, Technique draws a jade paw-level spiral,
        // and Power carries embers upward. Same animator, different move.
        radius=.30+ring*.14+(1-t)*.22;
        x=home+Math.cos(a+elapsed*.0042)*radius;
        z=Math.sin(a+elapsed*.0042)*radius;
        const height=event.move==='G'?.65:event.move==='T'?1.12:2.75;
        y=.12+((t*1.35+i*.16)%1)*height;
        alpha=.15+.62*Math.sin(Math.PI*Math.min(1,t));
      }else if(kind==='starfall'){
        radius=.5+(i%5)*.15;
        x=home+Math.cos(a)*radius;
        y=.25+((1-t+i*.073)%1+1)%1*4.3;
        z=Math.sin(a)*radius;alpha=.3+.7*(1-t);
      }else if(kind==='storm'){
        x=home+Math.cos(a)*(.4+ring*.24);
        z=Math.sin(a)*(.4+ring*.24);
        y=.35+2.7*(1-((i*.17+t*1.4)%1));
        point.scale.set(.18,2.2,.18);alpha=.22+.48*pulse;
      }else if(kind==='tide'){
        radius=.6+2*t+ring*.08;x=home+Math.cos(a)*radius;
        z=Math.sin(a)*radius;y=.12+Math.sin(a*4+t*8)*.15;
        alpha=.72*(1-t);
      }else if(kind==='eclipse'){
        radius=1.14+Math.sin(elapsed*.004)*.12;
        x=home+Math.cos(a)*radius;
        y=2.5+Math.sin(a)*radius;
        z=.0;alpha=.24+.55*pulse;
      }else if(kind==='dawn'){
        radius=.35+1.8*t;x=home+Math.cos(a)*radius;
        y=2.5+Math.sin(a)*radius+1.1*t;z=Math.sin(a*2)*.25;
        alpha=.65*(1-t*.6);
      }else if(kind==='dust'){
        radius=.18+2.2*t*(.5+i%7/9);
        x=(soloT?(actors[event.defender]?.pivot.position.x??target):target)+Math.cos(a)*radius;
        z=Math.sin(a)*radius;
        y=.08+.42*t+ring*.035;alpha=.74*(1-t);
      }else{
        radius=.5+(i%6)*.16;
        x=home+Math.cos(a+elapsed*.001)*radius;
        z=Math.sin(a+elapsed*.001)*radius;
        y=.35+((t+i*.11)%1)*2.6;alpha=.4+.35*pulse;
      }
      point.position.set(x,y,z);
      if(kind!=='storm')point.scale.setScalar(kind==='dust'?(.6+t*1.2):
        kind==='triumph' ? .38+.36*pulse : .4+.42*pulse);
      const chargeColor=event.move==='G'?0xc4a077:
        event.move==='T'?0x87efbd:event.move==='P'?0xffad71:0xffcd7d;
      material.color.setHex(kind==='charge'?chargeColor:(colors[kind]||colors.triumph));
      material.opacity=cleanPortrait||kind==='dust'||kind==='triumph'?0:Math.max(0,Math.min(.85,alpha));
    }
  }
  // Fire void behind the attacker during a solo strike: a camera-facing
  // plane placed just beyond the animal, so the forest disappears and only
  // the burning animal remains (as in the reference footage).
  let flameTex=null;
  function flameSpriteTexture(){
    if(flameTex)return flameTex;
    const c=document.createElement('canvas');c.width=64;c.height=128;
    const g=c.getContext('2d'),img=g.createImageData(64,128),d=img.data;
    for(let y=0;y<128;y++)for(let x=0;x<64;x++){
      const u=(x-32)/32,v=y/128;                     // v: 0 top, 1 base
      const width=.18+.82*Math.pow(v,.7);             // teardrop: narrow tip, round base
      const r=Math.abs(u)/width,core=Math.max(0,1-r)*Math.min(1,(1-v)*6)*Math.min(1,v*2.4);
      const flick=.85+.15*Math.sin(x*.7+y*.31);
      const a=Math.pow(core,1.4)*flick;
      const k=(y*64+x)*4,hot=Math.pow(core,2.2);
      d[k]=255;d[k+1]=Math.min(255,90+165*hot);d[k+2]=Math.min(255,20+140*hot*hot);d[k+3]=Math.min(255,a*255);
    }
    g.putImageData(img,0,0);
    flameTex=new THREE.CanvasTexture(c);
    if(THREE.SRGBColorSpace)flameTex.colorSpace=THREE.SRGBColorSpace;
    return flameTex;
  }
  // Tileable value-noise fBm painted through a fire palette: rolling
  // flame and smoke, like the arcade's burning backdrop.
  function fireCanvas(){
    const S=512,c=document.createElement('canvas');c.width=c.height=S;
    const g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data;
    let seed=97;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const lattices=[4,8,16,32,64,128].map(p=>({p,v:Float32Array.from({length:p*p},rnd)}));
    const sm=t=>t*t*(3-2*t);
    const vn=(L,x,y)=>{const p=L.p,xi=Math.floor(x),yi=Math.floor(y),fx=sm(x-xi),fy=sm(y-yi);
      const at=(a,b)=>L.v[((b%p+p)%p)*p+((a%p+p)%p)];
      const A=at(xi,yi),B=at(xi+1,yi),C=at(xi,yi+1),D=at(xi+1,yi+1);
      return A+(B-A)*fx+(C-A)*fy+(A-B-C+D)*fx*fy;};
    const pal=[[0,[18,2,0]],[.32,[96,12,2]],[.5,[196,46,6]],[.66,[246,120,22]],[.8,[255,196,70]],[1,[255,246,196]]];
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){
      let f=0,amp=.55,tot=0;
      for(const L of lattices){f+=vn(L,x/S*L.p,y/S*L.p)*amp;tot+=amp;amp*=.52;}
      f/=tot;
      // warp the field upward into tongues
      const t=Math.max(0,Math.min(1,(f-.16)*2.0));
      let i=0;while(i<pal.length-2&&t>pal[i+1][0])i++;
      const [t0,c0]=pal[i],[t1,c1]=pal[i+1],k=(t-t0)/(t1-t0),o=(y*S+x)*4;
      for(let ch=0;ch<3;ch++)d[o+ch]=c0[ch]+(c1[ch]-c0[ch])*k;
      d[o+3]=255;
    }
    g.putImageData(img,0,0);return c;
  }
  let fireVoid=null;const backdropTex={};
  let forestRoot=null,forestFog=null,arenaStage=null,hemiLight=null,sunLight=null,fillLight=null,lightBase=null;
  // Per-bout arenas (forest-arena.js stageFor): the grassland, the city
  // street, the ruins. Swapped only between bouts, never during a film.
  function applyArenaLight(){
    if(!lightBase||!hemiLight)return;
    const L=forestRoot?.userData?.light||{};
    const h=L.hemi||lightBase.hemi,su=L.sun||lightBase.sun,f=L.fill||lightBase.fill;
    hemiLight.color.setHex(h[0]);hemiLight.groundColor.setHex(h[1]);hemiLight.intensity=h[2];
    sunLight.color.setHex(su[0]);sunLight.intensity=su[1];
    fillLight.color.setHex(f[0]);fillLight.intensity=f[1];
  }
  function setArena(stageName){
    if(!scene||!window.NoahsForestArena||!stageName||stageName===arenaStage)return false;
    if(forestRoot){
      // put the old stage's tint back first, then drop it whole
      if(stageMats)for(const m of stageMats)if(m.userData.stageBase)m.color.copy(m.userData.stageBase);
      scene.remove(forestRoot);
      const seen=new Set();
      forestRoot.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose();}
        for(const m of [].concat(o.material||[]))if(m&&!seen.has(m)){seen.add(m);if(m.map&&!seen.has(m.map)){seen.add(m.map);m.map.dispose();}m.dispose();}});
    }
    if(redSkyMesh){redSkyMesh.parent?.remove(redSkyMesh);redSkyMesh.material.dispose();redSkyMesh=null;}
    stageMats=null;stageRed=0;skyMesh=null;skyMap=null;fogBase=null;stageKind='red';
    forestRoot=window.NoahsForestArena.build(THREE,scene,{shadows:true,stage:stageName});
    forestFog=scene.fog;arenaStage=stageName;applyArenaLight();
    return true;
  }
  // The film never leaves the arena (the reference's plains *is* its arena).
  // Only the victim's launch is re-lit: a red sky and a red-washed stage.
  let stageMats=null,stageRed=0,skyMesh=null,skyMap=null,redSkyTex=null,fogBase=null;
  function redSkyCanvas(){
    const W=256,H=256,c=document.createElement('canvas');c.width=W;c.height=H;
    const g=c.getContext('2d'),img=g.createImageData(W,H),d=img.data;
    // (2026-12-25: brick red all the way up, arcade throw frames ~(170,57,35); the upper sky was crimson-violet)
    const stops=[[0,[92,22,14]],[.28,[150,40,24]],[.42,[184,58,36]],[.5,[236,110,70]],[.56,[196,60,40]],[1,[120,30,22]]];
    let seed=41;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const P=16,lat=Float32Array.from({length:P*P},rnd);
    const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,
      at=(a,b)=>lat[((b%P+P)%P)*P+((a%P+P)%P)],sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
      const A=at(xi,yi),B=at(xi+1,yi),C=at(xi,yi+1),D=at(xi+1,yi+1);
      return A+(B-A)*sx+(C-A)*sy+(A-B-C+D)*sx*sy;};
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const v=y/H;let i=0;while(i<stops.length-2&&v>stops[i+1][0])i++;
      const [v0,c0]=stops[i],[v1,c1]=stops[i+1],k=(v-v0)/(v1-v0);
      const cloud=v<.5?Math.max(0,vn(x/W*P,y/H*P*.5)*.9+vn(x/W*P*2,y/H*P)*.5-.62)*(1-Math.abs(v-.36)*2.4):0;
      const o=(y*W+x)*4;
      for(let ch=0;ch<3;ch++)d[o+ch]=Math.min(255,c0[ch]+(c1[ch]-c0[ch])*k+cloud*[150,90,90][ch]);
      d[o+3]=255;
    }
    g.putImageData(img,0,0);
    const t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
    return t;
  }
  // Graded 0..1 (not on/off): the red launch light fades back to daylight
  // over the landing shot instead of hard-cutting orange → green.
  let redSkyMesh=null,stageKind='red',cosmicSkyTex=null;
  function cosmicSkyCanvas(){
    const W=256,H=256,c=document.createElement('canvas');c.width=W;c.height=H;
    const g=c.getContext('2d');
    const grad=g.createLinearGradient(0,0,0,H);
    grad.addColorStop(0,'#07031a');grad.addColorStop(.35,'#1d0b4a');grad.addColorStop(.48,'#5a2a9c');
    grad.addColorStop(.53,'#f0c060');grad.addColorStop(.6,'#3a1660');grad.addColorStop(1,'#12062a');
    g.fillStyle=grad;g.fillRect(0,0,W,H);
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let i=0;i<260;i++){const x=rnd()*W,y=rnd()*H*.5,r=rnd()<.08?1.4:.6;
      g.fillStyle=`rgba(255,${235+rnd()*20|0},${200+rnd()*55|0},${.5+rnd()*.5})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
    const t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
    return t;
  }
  // Sky/tint per stage kind: the launch's red wash, the Super Miracle's
  // cosmic sky, or a Miracle phenomenon's own sky (miracle-stage.js).
  const skyTexByKind={};
  function stageSkyTex(kind){
    if(skyTexByKind[kind])return skyTexByKind[kind];
    const t=kind==='red'?(redSkyTex||(redSkyTex=redSkyCanvas())):kind==='cosmic'?(cosmicSkyTex||(cosmicSkyTex=cosmicSkyCanvas())):
      (miracleStage()?.skyTexture(kind)||redSkyTex||(redSkyTex=redSkyCanvas()));
    return skyTexByKind[kind]=t;
  }
  function stageTint(kind){
    if(kind==='red')return [new THREE.Color(1,.34,.26),0xb8463a];
    if(kind==='cosmic')return [new THREE.Color(.42,.34,.78),0x2a1650];
    const L=window.NoahsMiracleStage?.look(kind);
    return L?[new THREE.Color(...L.tint),L.fog]:[new THREE.Color(1,.34,.26),0xb8463a];
  }
  // the lights follow a full red wash so the animals turn red with the arena
  let stageLight=0;
  function stageLights(k){
    if(!hemiLight||Math.abs(k-stageLight)<.01&&!(k===0&&stageLight!==0))return;
    stageLight=k;applyArenaLight();if(k<=0)return;
    const red=new THREE.Color(1,.36,.24);
    hemiLight.color.lerp(red,.85*k);hemiLight.groundColor.lerp(new THREE.Color(.45,.12,.08),.7*k);
    sunLight.color.lerp(new THREE.Color(1,.42,.28),.8*k);fillLight.color.lerp(red,.8*k);
  }
  function setStage(level,kind='red',lights=false){
    if(!forestRoot)return;
    stageLights(lights&&kind==='red'?Math.max(0,Math.min(1,Number(level)||0)):0);
    if(!stageMats){
      stageMats=[];
      skyMesh=forestRoot.getObjectByName('forest-sky');skyMap=skyMesh?.material.map||null;
      forestRoot.traverse(o=>{if(!o.isMesh||o===skyMesh)return;
        for(const m of [].concat(o.material))
          if(m?.color&&!stageMats.includes(m)){m.userData.stageBase=m.color.clone();stageMats.push(m);}});
      fogBase=scene.fog?.color?.clone()||null;
    }
    const k=Math.max(0,Math.min(1,Number(level)||0));
    if(kind!==stageKind&&k>0){stageKind=kind;stageRed=-1;
      if(redSkyMesh){redSkyMesh.material.map=stageSkyTex(kind);redSkyMesh.material.needsUpdate=true;}}
    if(Math.abs(k-stageRed)<.015&&!(k===0&&stageRed!==0)&&!(k===1&&stageRed!==1))return;
    stageRed=k;
    const key='stage_'+stageKind,[tint,fog]=stageTint(stageKind);
    for(const m of stageMats){if(!m.userData[key])m.userData[key]=m.userData.stageBase.clone().multiply(tint);
      m.color.copy(m.userData.stageBase).lerp(m.userData[key],k);}
    if(skyMesh&&k>0&&!redSkyMesh){
      // A second dome just inside the sky carries the red sky; its opacity
      // is the cross-fade (swapping the one texture could only cut).
      redSkyMesh=new THREE.Mesh(skyMesh.geometry,new THREE.MeshBasicMaterial({map:stageSkyTex(stageKind),transparent:true,
        opacity:0,depthWrite:false,fog:false,side:skyMesh.material.side}));
      redSkyMesh.position.copy(skyMesh.position);redSkyMesh.quaternion.copy(skyMesh.quaternion);
      redSkyMesh.scale.copy(skyMesh.scale).multiplyScalar(.995);
      redSkyMesh.renderOrder=(skyMesh.renderOrder||0)+1;skyMesh.parent.add(redSkyMesh);
    }
    if(redSkyMesh){redSkyMesh.material.opacity=k;redSkyMesh.visible=k>0;}
    if(scene.fog&&fogBase)scene.fog.color.copy(fogBase).lerp(new THREE.Color(fog),k);
  }
  // Miracle films: the phenomenon set piece (its own scene and camera), the
  // pillar of light from the attacker, and the phenomenon looming in the
  // arena sky over the victim. Built on first use (and in prewarm).
  let mirStage=null,mirPillar=null,mirLoom=null,mirBlast=null,goldOrbs=null;
  // The volley stage (art-stage.js): sculpted golden boulders, thunder
  // crescents and schools of our own shark model across a streak band.
  let volStage=null,artStrike=null,artBlades=null,artComet=null;
  function artStage(){
    if(!volStage&&THREE&&window.NoahsArtStage){
      try{volStage=window.NoahsArtStage.create(THREE,{model:id=>loaded[id]});}
      catch(err){console.warn('[arena3d] volley stage unavailable',err);volStage=false;}
    }
    return volStage||null;
  }
  // the champion ending's world (art-stage makeEarthShow), timed off the
  // DOM ending's own clock: its black dip covers the cut both ways
  let champShow=null,champT0=0;
  const CHAMP_WORLD=[2.75,5.45];
  function earthShow(){
    if(champShow===null&&THREE&&window.NoahsArtStage?.makeEarthShow){
      try{champShow=window.NoahsArtStage.makeEarthShow(THREE);}catch(err){console.warn('[arena3d] earth unavailable',err);champShow=false;}
    }
    return champShow||null;
  }
  function championK(){
    const el=document.querySelector('.ark-reference-layout[data-vic-controls="1"] .ark-champion');
    if(!el){champT0=0;return null;}
    const now=performance.now();if(!champT0)champT0=now;
    const t=(now-champT0)/1000;
    return t>=CHAMP_WORLD[0]&&t<CHAMP_WORLD[1]?(t-CHAMP_WORLD[0])/(CHAMP_WORLD[1]-CHAMP_WORLD[0]):null;
  }
  function volleyOf(view){
    if(!view||!sequence?.event)return null;
    const dir=sequence.event.attacker===0?1:-1;
    if(view.gold?.phase==='wave'&&view.gold.wave)return {kind:view.gold.wave,k:view.gold.k,dir};
    if(view.barrage>0&&view.barrage<1)return {kind:'barrage',k:view.barrage,dir};
    return null;
  }
  function miracleStage(){
    if(!mirStage&&THREE&&window.NoahsMiracleStage){
      try{mirStage=window.NoahsMiracleStage.create(THREE);}catch(err){console.warn('[arena3d] miracle stage unavailable',err);mirStage=false;}
    }
    return mirStage||null;
  }
  // The far crash (Lv.2 moves; arcade Brown Bear y36Y_Ue2Pr0 95.4-99.5 s):
  // a rock outcrop far past the victim's mark that it streaks into; the
  // rocks burst (fireball, flying chunks, the big ones slump into rubble)
  // and a column of smoke rises while the attacker watches. Ours, in code.
  let crashFx=null;
  function glowTex(){
    const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
    const gr=g.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'rgba(255,255,240,1)');gr.addColorStop(.25,'rgba(255,230,140,.95)');
    gr.addColorStop(.55,'rgba(255,130,40,.6)');gr.addColorStop(1,'rgba(180,40,0,0)');
    g.fillStyle=gr;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);
    if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  function makeCrashFx(){
    const art=window.NoahsArtStage;if(!art?.rockGeometry)return null;
    const group=new THREE.Group();group.name='ArkCrash';group.visible=false;
    // the same dark weathered stone as the arena's boulders, with a grit skin
    const grit=document.createElement('canvas');grit.width=grit.height=128;
    {const g=grit.getContext('2d'),im=g.createImageData(128,128);
     let r=1234567;const rnd=()=>((r=(r*1103515245+12345)>>>0)/4294967296);
     for(let i=0;i<128*128;i++){const n=150+rnd()*70-(rnd()<.08?45:0);
       im.data[i*4]=n;im.data[i*4+1]=n*.96;im.data[i*4+2]=n*.9;im.data[i*4+3]=255;}
     g.putImageData(im,0,0);}
    const gritTex=new THREE.CanvasTexture(grit);gritTex.wrapS=gritTex.wrapT=THREE.RepeatWrapping;gritTex.repeat.set(2,2);
    gritTex.colorSpace=THREE.SRGBColorSpace;
    const stone=new THREE.MeshLambertMaterial({color:0x6a5e52,map:gritTex,vertexColors:true,flatShading:true});
    // the outcrop: a tall stack with a shoulder and a few around it (local metres)
    const big=[[0,0,0,2.0,3.1,1.8,11],[-1.9,0,.5,1.5,1.9,1.3,23],[1.7,0,-.3,1.4,2.3,1.3,37],[.5,0,1.5,1.0,.9,.9,41],[-.9,0,-1.5,1.1,1.2,1.0,53],[2.9,0,.9,.8,.7,.8,67]]
      .map(([x,y,z,sx,sy,sz,sd])=>{const m=new THREE.Mesh(art.rockGeometry(THREE,sd,2),stone);
        m.userData={x,z,sx,sy,sz};m.castShadow=false;m.receiveShadow=true;group.add(m);return m;});
    const chipGeo=[art.rockGeometry(THREE,61,1),art.rockGeometry(THREE,79,1)];
    const chips=[...Array(18)].map((_,i)=>{const m=new THREE.Mesh(chipGeo[i%2],stone);
      const a=i*2.399963;m.userData={a,up:3.2+((i*37)%11)/11*4.5,out:2+((i*53)%13)/13*4.5,size:.18+((i*29)%7)/7*.32,spin:(i%5)-2};
      m.visible=false;group.add(m);return m;});
    const fireT=glowTex(),puffT=puffTexture();
    const fire=[...Array(5)].map((_,i)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:fireT,transparent:true,
      blending:THREE.AdditiveBlending,depthWrite:false,fog:false,color:[0xffe2a0,0xffb050,0xff8a2a,0xffa040,0xff6a18][i]}));
      sp.userData={dx:(i-2)*.6,dy:.4+((i*3)%4)*.35,grow:4+i*.9,col:[0xffe2a0,0xffb050,0xff8a2a,0xffa040,0xff6a18][i],
        deep:[0xffa040,0xff6a18,0xd84a10,0xff8a2a,0xb8380a][i]};sp.visible=false;sp.renderOrder=7;group.add(sp);return sp;});
    const smoke=[...Array(16)].map((_,i)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:puffT,transparent:true,depthWrite:false,
      color:[0x9c9284,0x7e7468,0xb3a898,0x8a8072][i%4]}));
      sp.userData={a:i*2.399963,r:(i%6)/6,up:.6+((i*41)%9)/9,born:i*.11};sp.visible=false;sp.renderOrder=6;group.add(sp);return sp;});
    scene.add(group);
    return {group,big,chips,fire,smoke};
  }
  function paintCrash(view,event,defender){
    const c=view?.crash;
    if(!c||!defender||reduced()){if(crashFx)crashFx.group.visible=false;return;}
    if(!crashFx)crashFx=makeCrashFx();
    if(!crashFx)return;
    const away=event.attacker===0?1:-1,fit=layout?.scale?.x||1;
    const g=crashFx.group;g.visible=true;
    g.position.set((defender.baseX+away*c.far)*fit,0,c.side);g.rotation.y=away>0?0:Math.PI;
    // the distant explosion is bigger (cinematics BOOM_AT.big)
    g.scale.setScalar(c.big||1);
    const age=c.age,t=Math.max(0,age)/1000,hit=age>=0;
    // the big rocks: whole until the hit, then they slump and spread into rubble
    const slump=hit?1-Math.exp(-t*7):0;
    for(const m of crashFx.big){const d=m.userData;
      // the quake: no outcrop, just the ground erupting
      m.visible=c.rocks!==false;
      const sy=d.sy*(1-.55*slump),spread=1+.35*slump;
      m.scale.set(d.sx*(1+.15*slump),sy,d.sz*(1+.15*slump));m.position.set(d.x*spread,sy*.42,d.z*spread);}
    // chunks thrown out and up, falling back under gravity
    for(const m of crashFx.chips){const d=m.userData;
      if(!hit||t>2.2||c.chips===false){m.visible=false;continue;}
      const y=1.2+d.up*t-6.5*t*t;
      m.position.set(Math.cos(d.a)*d.out*t,Math.max(d.size*.4,y),Math.sin(d.a)*d.out*.7*t);
      m.rotation.set(d.spin*t*3,d.a+t*4,d.spin*t*2);m.scale.setScalar(d.size);m.visible=true;}
    // the fireball: a white-hot core blooming out to orange and gone in ~0.7 s
    // (the distant explosion's fireball swells slowly and HOLDS for c.hold ms,
    // boiling as it rises, before it dies into the smoke: arcade 46.5-49.75 s)
    const fireLen=c.hold||800;
    for(const [i,sp] of crashFx.fire.entries()){const d=sp.userData;
      if(!hit||age>fireLen){sp.visible=false;continue;}
      const k=age/fireLen;
      if(c.hold){
        // (deeper oranges, spread into lumps and thinner: five white-hot
        // discs stacked additively read as a sun, not a fireball)
        sp.material.color.setHex(d.deep);
        // (normal blending: additive orange over the blue sky turned pink-white)
        if(sp.material.blending!==THREE.NormalBlending){sp.material.blending=THREE.NormalBlending;sp.material.needsUpdate=true;}
        const grow=1-Math.exp(-age/320),boil=1+.08*Math.sin(age*.011+i*1.7);
        sp.position.set(d.dx*grow*1.9,.8+d.dy*grow*2.8+.9*k,.3);sp.scale.setScalar((.5+d.grow*grow*.72)*boil);
        sp.material.opacity=(i===0?.95:.8)*Math.min(1,age/40)*(k<.5?1:Math.pow(1-(k-.5)/.5,1.4));
      }else{
        sp.material.color.setHex(d.col);
        if(sp.material.blending!==THREE.AdditiveBlending){sp.material.blending=THREE.AdditiveBlending;sp.material.needsUpdate=true;}
        const grow=1-Math.exp(-age/140);
        sp.position.set(d.dx*grow,1+d.dy*grow*2.2,.3);sp.scale.setScalar(.6+d.grow*grow);
        sp.material.opacity=.85*Math.min(1,age/40)*Math.pow(1-k,1.6);
      }
      sp.visible=true;}
    // the smoke: a column rising and spreading, lasting through the watch shot
    for(const sp of crashFx.smoke){const d=sp.userData;
      // puffs are born one after another at the rubble and climb, then are
      // reborn there: the column stays rooted in the rocks through the watch
      const life=1.9,first=t-d.born,end=c.smokeEnd||3.6;
      if(!hit||first<0||t>end){sp.visible=false;continue;}
      const lt=first%life,u=lt/life;
      const h=(.3+4.6*d.up)*(1-Math.exp(-lt*1.3));
      sp.position.set(Math.cos(d.a)*(.35+.2*h)*(.4+d.r),.8+h,Math.sin(d.a)*.5*Math.min(1,lt*2));
      sp.scale.setScalar(1.7+(1.5+.6*h)*(.7+.5*d.r));
      sp.material.rotation=d.a+t*.25*(d.r-.5);
      // (drifting downwind a little over the boom's long hold)
      if(c.hold)sp.position.x+=.35*t;
      sp.material.opacity=.88*Math.min(1,lt/.18)*(u>.7?(1-u)/.3:1)*Math.max(0,1-Math.max(0,t-(end-1))/1);sp.visible=true;}
  }
  function paintMiracle(view,attacker,defender,time){
    const m=view?.mir;
    const st=m||view?.blast?miracleStage():null;
    if(st&&!mirPillar){mirPillar=st.makePillar();scene.add(mirPillar.group);mirLoom=st.makeLoom();scene.add(mirLoom.sprite);
      mirBlast=st.makeBlast();scene.add(mirBlast.group);}
    const fit=layout?.scale?.x||1;
    if(mirPillar){
      const on=m&&attacker&&(view.pillar>0||m.phase==='flash');
      if(on){const p=attacker.pivot.getWorldPosition(new THREE.Vector3()),sc=(cinematics.SOLO_SCALE?.[attacker.id]||1)*fit;
        mirPillar.set(view.pillar,p.x,p.z,sc,m.type,time,m.phase==='flash'?Math.sin(Math.PI*Math.min(1,m.k/.8)):0);}
      else mirPillar.set(0,0,0,1,'starfall',time,0);
    }
    if(mirLoom){
      const cam=filmCamera||camera;
      if(m?.phase==='victim'&&defender&&cam){
        // high in the sky the victim is looking at, on the camera's own line
        const dir=new THREE.Vector3();cam.getWorldDirection(dir);dir.y=0;dir.normalize();
        const side=new THREE.Vector3(-dir.z,0,dir.x).multiplyScalar(sequence.event.attacker===0?-1:1);
        const at=cam.position.clone().addScaledVector(dir,44).addScaledVector(side,9);at.y=cam.position.y+10+2*m.k;
        mirLoom.set(Math.min(1,m.local/200),m.type,at,20+5*m.k);
      }else mirLoom.set(0);
    }
    // Gold Change art: two orbs of golden light gather at the front of the
    // attacker (paws / antler tips / jaws) as it builds its power
    const ob=view?.gold?view.orbs||0:0;
    if(ob>0&&attacker){
      const st2=miracleStage();
      if(st2&&!goldOrbs){goldOrbs=st2.makeOrbs();scene.add(goldOrbs.group);}
      if(goldOrbs){
        const dir=attacker.slot===0?1:-1,sc=(cinematics.SOLO_SCALE?.[attacker.id]||1)*fit;
        const lead=leadPoint(attacker,dir,'max'),pv=attacker.pivot.getWorldPosition(new THREE.Vector3());
        const at=lead.clone().lerp(pv,.25);at.y=Math.max(at.y,.6*sc);
        goldOrbs.set(ob,at.clone().add(new THREE.Vector3(0,.15*sc,.55*sc)),at.clone().add(new THREE.Vector3(0,.15*sc,-.55*sc)),sc,time);
      }
    }else goldOrbs?.set(0);
    // the art striking the victim in the arena (Gold art hit + cross beats)
    const gp=view?.gold?.phase;
    if((gp==='hit'||gp==='cross')&&defender){
      const vs=artStage();
      if(vs&&!artStrike){artStrike=vs.makeStrike();scene.add(artStrike.group);}
      if(artStrike){
        const c=defender.joint?.get('RigSpine2')||defender.joint?.get('RigChest');
        const sc=(cinematics.SOLO_SCALE?.[defender.id]||1)*fit;
        const tgt=c?c.getWorldPosition(new THREE.Vector3()):defender.pivot.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,1*sc,0));
        artStrike.set({kind:view.gold.wave,k:view.gold.k,target:tgt,camera:filmCamera||camera,sc,wave:gp==='cross'?1:0,time});
      }
    }else artStrike?.set({});
    // the X of light (Gold art cross beat; Super Miracle's cyan X-slash) and
    // the Super Miracle's falling star, in 3D on the victim
    const xk=gp==='cross'?view.gold.k:(view?.xslash>0?1-view.xslash:0),starU=view?.star||0;
    if((xk>0||starU>0)&&defender){
      const vs=artStage();
      if(vs&&!artBlades){artBlades=vs.makeBlades();artComet=vs.makeComet();scene.add(artBlades.group,artComet.group);}
      if(artBlades){
        const c=defender.joint?.get('RigSpine2')||defender.joint?.get('RigChest');
        const sc=(cinematics.SOLO_SCALE?.[defender.id]||1)*fit;
        const tgt=c?c.getWorldPosition(new THREE.Vector3()):defender.pivot.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,1*sc,0));
        const cam=filmCamera||camera;
        artBlades.set({k:xk,target:tgt,camera:cam,sc,color:gp==='cross'?0xffd25a:0x6ff0ff});
        artComet.set({u:starU,target:tgt,camera:cam,sc});
      }
    }else{artBlades?.set({});artComet?.set({});}
    if(mirBlast){
      const b=view?.blast||0,type=sequence?cinematics.duration(sequence.event,nativeLength(sequence.event)).miracleType:null;
      if(b>0&&type&&defender){
        const p=defender.pivot.getWorldPosition(new THREE.Vector3());
        const sc=(cinematics.SOLO_SCALE?.[defender.id]||1)*fit;
        // behind the victim (away from the lens), where it is blown from
        const away=sequence.event.attacker===0?1:-1;
        p.x+=away*.6*sc;p.y+=1.1*sc;p.z-=1.4;
        mirBlast.set(b,p,1.6*sc,type,time);
      }else mirBlast.set(0);
    }
  }
  // Super Miracle backdrop: a deep indigo/violet vortex with gold and cyan
  // star dust (original procedural texture, same plane as the fire void).
  function cosmicCanvas(){
    const W=512,H=512,c=document.createElement('canvas');c.width=W;c.height=H;
    const g=c.getContext('2d');
    const bg=g.createRadialGradient(W/2,H/2,8,W/2,H/2,W*.72);
    bg.addColorStop(0,'#d9c4ff');bg.addColorStop(.05,'#7a4fd0');bg.addColorStop(.25,'#33157a');bg.addColorStop(.6,'#140840');bg.addColorStop(1,'#05021a');
    g.fillStyle=bg;g.fillRect(0,0,W,H);
    let seed=19;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    g.globalCompositeOperation='lighter';
    for(let arm=0;arm<4;arm++)for(let i=0;i<220;i++){
      const u=i/220,a=arm*Math.PI/2+u*5.2,r=u*W*.62;
      const x=W/2+Math.cos(a)*r+(rnd()-.5)*26*u,y=H/2+Math.sin(a)*r+(rnd()-.5)*26*u;
      g.fillStyle=`rgba(${120+rnd()*70|0},${90+rnd()*80|0},235,${.025+.05*(1-u)})`;
      g.beginPath();g.arc(x,y,3+7*(1-u),0,7);g.fill();
    }
    for(let i=0;i<420;i++){const x=rnd()*W,y=rnd()*H,r=rnd()<.06?1.8:.7,gold=rnd()<.35;
      g.fillStyle=gold?`rgba(255,226,140,${.6+rnd()*.4})`:`rgba(170,240,255,${.5+rnd()*.5})`;
      g.beginPath();g.arc(x,y,r,0,7);g.fill();}
    g.globalCompositeOperation='source-over';
    return c;
  }
  function makeBackdropTexture(kind){
    const c=kind==='cosmic'?cosmicCanvas():fireCanvas();
    const t=new THREE.CanvasTexture(c);
    // the fire tiles; the vortex is one centred image (tiling cut it into crescents)
    if(kind==='cosmic'){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;}
    else{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.2,.8);}
    if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
    return t;
  }
  // Four-point star glint on the striking paw at the top of the backswing.
  let glint=null,blob=null;
  function starTexture(){
    const S=128,c=document.createElement('canvas');c.width=c.height=S;
    const g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data;
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){
      const u=(x-S/2)/(S/2),v=(y-S/2)/(S/2),r=Math.hypot(u,v);
      const ray=Math.max(Math.exp(-Math.abs(v)*26)*(1-Math.abs(u)),Math.exp(-Math.abs(u)*26)*(1-Math.abs(v)));
      const diag=.35*Math.max(Math.exp(-Math.abs(u-v)*30),Math.exp(-Math.abs(u+v)*30))*Math.max(0,1-r*1.6);
      const core=Math.exp(-r*r*40),a=Math.min(1,ray+diag+core);
      const o=(y*S+x)*4;d[o]=255;d[o+1]=255;d[o+2]=Math.min(255,225+30*core);d[o+3]=a*255;
    }
    g.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);
    if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  function paintGlint(view,attacker,time){
    if(!scene)return;
    if(!glint){
      glint=new THREE.Sprite(new THREE.SpriteMaterial({map:starTexture(),transparent:true,
        blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,fog:false}));
      glint.renderOrder=30;glint.visible=false;scene.add(glint);
    }
    const k=view?.glint||0;
    if(k<=.01||!attacker?.joint?.size||!attacker.pivot.visible){glint.visible=false;return;}
    // The striking paw: whichever front foot is highest right now. The Moose
    // strikes with its antlers: the glint sits above its head on the tines.
    const v=new THREE.Vector3();let best=null,bestY=-Infinity;
    attacker.model.updateMatrixWorld(true);
    if(attacker.id==='moose'){
      const head=attacker.joint.get('RigHead');
      if(head){best=head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.75*(cinematics.SOLO_SCALE?.moose||1),0));}
    }
    if(!best)for(const b of attacker.joint.values()){
      if(!/F.*Leg.*(Digit|Ankle)|Hoof|Hand/i.test(b.name))continue;
      b.getWorldPosition(v);if(v.y>bestY){bestY=v.y;best=v.clone();}
    }
    if(!best){glint.visible=false;return;}
    const sc=(cinematics.SOLO_SCALE?.[attacker.id]||1)*(.5+1.5*k);
    glint.position.copy(best);glint.scale.set(sc,sc,1);
    glint.material.rotation=time*.0012;glint.material.opacity=Math.min(1,k*1.2);
    glint.visible=true;
  }
  // The blow lands on the victim: a white-hot star burst on its body for the
  // first quarter-second of the launch.
  let impactStar=null,impactRing=null;
  function paintImpact(view,defender){
    if(!scene)return;
    if(!impactStar){
      impactStar=new THREE.Sprite(new THREE.SpriteMaterial({map:starTexture(),transparent:true,color:0xfff0c8,
        blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,fog:false}));
      impactStar.renderOrder=31;impactStar.visible=false;scene.add(impactStar);
    }
    if(!impactRing){
      const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
      const gr=g.createRadialGradient(64,64,30,64,64,62);
      gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.55,'rgba(255,250,220,.9)');gr.addColorStop(.75,'rgba(160,235,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=gr;g.fillRect(0,0,128,128);
      impactRing=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,
        blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,fog:false}));
      impactRing.renderOrder=32;impactRing.visible=false;scene.add(impactRing);
    }
    const k=view?.impact||0;
    if(k<=.01||!defender||reduced()){impactStar.visible=false;impactRing.visible=false;return;}
    const sc=(cinematics.SOLO_SCALE?.[defender.id]||1);
    const c=defender.joint?.get('RigSpine2')||defender.joint?.get('RigChest')||defender.joint?.get('RigSpine1');
    // ── authored contact targets ── (combo blows land on their solved spot)
    const v=view.combo&&sequence?.ctComboPoint?sequence.ctComboPoint.clone():
    // ── end authored contact targets ──
    view.contact&&sequence?.contactPoint?sequence.contactPoint.clone():
      c?c.getWorldPosition(new THREE.Vector3()):defender.pivot.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.9*sc,0));
    const r=view.ring||0;
    if(r>.01){const u=1-r;impactRing.position.copy(v);impactRing.scale.setScalar(sc*(.6+4.2*u));
      impactRing.material.opacity=Math.min(1,r*1.4);impactRing.visible=true;}else impactRing.visible=false;
    const grow=1-k;
    impactStar.position.copy(v);impactStar.scale.setScalar(sc*(1.4+2.6*grow));
    impactStar.material.opacity=Math.min(1,k*1.6);impactStar.material.rotation=grow*.6;
    impactStar.visible=true;
  }
  // Dark oval under the tumbling victim, shrinking as it rises.
  function paintLaunchShadow(view,defender){
    if(!scene)return;
    if(!blob){
      const c=document.createElement('canvas');c.width=c.height=64;
      const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,31);
      gr.addColorStop(0,'rgba(0,0,0,.85)');gr.addColorStop(.6,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.fillRect(0,0,64,64);
      blob=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
        map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
      blob.rotation.x=-Math.PI/2;blob.position.y=.03;blob.renderOrder=2;blob.visible=false;scene.add(blob);
    }
    const l=view?.launch;
    if(!l||l.landed||!defender){blob.visible=false;return;}
    const s=(cinematics.SOLO_SCALE?.[defender.id]||1)*Math.max(.9,2.4-.35*l.y);
    blob.position.x=defender.pivot.position.x;blob.position.z=0;
    blob.scale.set(s*1.3,s*.75,1);blob.material.opacity=Math.max(.3,.7-.08*l.y);
    blob.visible=true;
  }
  // A camera-facing backdrop placed just beyond the animal on screen:
  // a fire void behind the striking attacker, open blue sky behind the
  // launched victim (the reference's two solo-shot backgrounds).
  let lastSoloView=null;
  function paintSolo(time){
    const view=sequence?.solo&&!reduced()?
      cinematics.soloView(sequence.event,sequence.elapsed,nativeLength(sequence.event)):null;
    const attacker=sequence?actors[sequence.event.attacker]:null;
    const defender=sequence?actors[sequence.event.defender]:null;
    for(const actor of actors){if(actor)actor.pivot.visible=true;}
    if(attacker)attacker.pivot.visible=view?view.showAttacker:true;
    if(defender)defender.pivot.visible=view?view.showDefender:true;
    const timing=sequence?cinematics.duration(sequence.event,nativeLength(sequence.event)):null;
    const victor=Boolean(sequence?.event?.finished&&timing&&sequence.elapsed>=timing.victoryStart&&!reduced());
    // ── round flow ── the victory is the winner's alone (the arcade never shows
    // the loser in it; ours lay beside the winner, its legs a dark shape at the
    // frame edge)
    if(victor&&defender)defender.pivot.visible=false;
    const victimBurn=sequence?.solo&&view?.active?cinematics.victimReaction?.(sequence.event,sequence.elapsed,nativeLength(sequence.event))?.burn||0:0;
    // Streak aura (user, 2026-11-30): an animal that has landed two or more hits
    // in a row glows between its strikes, a steady golden rim as in the real
    // arcade clip (TiedAKanimation), brighter from three. No tie-only glow.
    const stNow=!sequence?window.NoahsCombat?.getState?.():null;
    const eng=window.ArkadeCombatEngine;
    const streakGlow=[0,1].map(p=>{
      if(!stNow||reduced()||!eng?.hitStreak)return 0;
      const n=eng.hitStreak(stNow.history,p);
      if(n<(eng.STREAK_GLOW||2))return 0;
      return (n>=3?.72:.55)*(.88+.12*Math.sin((time||0)*.004+p*1.7));
    });
    // A trait that is awake (desperation, bloodthirst, an armed surge) burns
    // between strikes; it ignites at the awakening beat's flash.
    const fireAura=[0,1].map(p=>{
      if(window.__arkFireAura)return window.__arkFireAura[p]||0;// dev stills
      if(!stNow||reduced()||!eng?.traitOn?.(stNow,p))return 0;
      return Math.max(0,Math.min(1,window.NoahsCombat?.awakeLevel?.(p)??1));
    });
    for(const actor of actors){
      // the coat turns gold with the title (after the clash and any splash)
      // (a Gold Change art turns gold after its ink splash card)
      const goldFrom=(timing?.titleIn??0)+(timing?.gold?(cinematics.GOLD_FILM?.[0]?.[1]||800):0);
      const gold=actor===attacker&&sequence?.event?.goldChange&&(victor||view?.active&&sequence.elapsed>=goldFrom)?1:0;
      const slot=actors.indexOf(actor),streak=streakGlow[slot]||0,fire=fireAura[slot]||0;
      // a trait that is awake burns as a fire aura (it outranks the streak glow)
      // (Dec 11 bout: at .72 the three additive shells blew the moose out to
      // a white blob and banded its body in the spin close-up; the close-up
      // animal now burns at a third)
      const near=spinFeature?.actor===actor?.35:1;
      if(fire>0)actor?.setHalo?.(Math.max(streak,.4*fire*near)*(window.__arkHaloK??1.25),fire,time||0);
      else actor?.setHalo?.(streak*(window.__arkHaloK??1.25));
      // the victim burns at every blow (the arcade's orange flare over its
      // body), smouldering while it is flung (cinematics victimReaction)
      const burn=actor===defender&&view?.active&&!view.phenomenon?(victimBurn||0):0;
      if(burn>.01)actor?.setHalo?.(Math.max(streak,.26*burn*(window.__arkBurnK??1)),1,time||0);
      // (flames only: the orange rim on the Moose's pale legs read as bare pink bones)
      const glow=Math.max(streak,fire*.8);
      actor?.setAura?.(actor===attacker&&(view?.active||victor)?(victor?1:Math.max(view.aura,gold*.6)):glow,time||0,gold,glow>0?.7:gold);
      if(actor){actor.roarLevel=actor===attacker&&view?view.roar:0;actor.spinRoar=false;}
    }
    // the animal in the spin close-up growls (head up, jaw parted / antler toss)
    if(!sequence&&spinFeature&&!reduced()){
      const a=spinFeature.age,act=spinFeature.actor;
      // the paid Bear roars its own roar (real mouth) in its close-up, then back
      // to its idle when the lens moves on; the other one stops roaring
      const prem=act.id==='bear'&&act.asset?.premium&&act.asset.clips?.roarQuad&&!window.__arkNoPremium;
      for(const o of actors)if(o&&o!==act&&o.spinClip){o.spinClip=false;o.native('idle',.3);}
      if(prem){
        if(a<400&&!act.spinClip){act.spinClip=true;act.native('roarQuad',.15);
          if(act.current&&act.currentKey==='roarQuad'){act.current.setLoop(THREE.LoopOnce,1);act.current.clampWhenFinished=true;act.current.timeScale=.85;}}
        act.roarLevel=0;act.spinRoar=false;
      }else{
      // a full open-mouthed roar at the lens (arcade spin close-ups)
      act.roarLevel=Math.min(1,a/180)*(a>1150?Math.max(0,1-(a-1150)/300):1);
      act.spinRoar=true;
      }
    }else if(!spinFeature)for(const o of actors)if(o?.spinClip){o.spinClip=false;if(!sequence)o.native('idle',.3);}
    // Super Miracle keeps its full cosmic sky; the ordinary launch is a warm
    // half-strength wash so the forest still reads as the same daylight place.
    // (measured 2026-12-16: the arcade's throw is FULLY red - frame means ~(170,57,35),
    // the animal too - so the one-shot throw (`through`) takes the whole wash and
    // reddens the lights; other launches keep the half wash)
    const sup=Boolean(sequence?.event?.superMiracle);
    const skyKind=view?.skyKind||(sup?'cosmic':'red');
    // (2026-12-18: every red launch takes the full wash - the half wash read pink-violet
    //  behind the new distant-explosion throws; the arcade's are all fully red)
    const full=skyKind==='red';
    setStage(view?.stage==='red'?view.redSky*(skyKind==='red'&&!full?.5:1):0,skyKind,full);
    lastSoloView=view;
    paintMiracle(view,attacker,defender,time||0);
    paintCrash(view,sequence?.event,defender);
    if(defender)defender.lookUpLevel=view?.lookUp||0;
    // the cosmic void is opaque from its first frame (the fire one fades in):
    // hide the forest with it, or a strip of ground and grass shows under it
    if(forestRoot)forestRoot.visible=!(view?.fire>(view?.fireKind==='cosmic'?0:.55));
    paintGlint(view,attacker,time||0);
    paintLaunchShadow(view,defender);
    paintImpact(view,defender);
    ctDebugMarks(); // ── authored contact targets ── (dev markers)
    const cam=filmCamera||camera;
    const kind=view?.fire?(view.fireKind||'fire'):null;
    const subject=kind?attacker:defender;
    if(!kind||!cam||!subject){if(fireVoid)fireVoid.visible=false;return;}
    if(!fireVoid){
      fireVoid=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
        transparent:true,opacity:0,depthWrite:true,fog:false}));
      scene.add(fireVoid);
    }
    const tex=backdropTex[kind]||(backdropTex[kind]=makeBackdropTexture(kind));
    if(fireVoid.material.map!==tex){fireVoid.material.map=tex;fireVoid.material.needsUpdate=true;}
    const at=subject.pivot.getWorldPosition(new THREE.Vector3());
    const dist=cam.position.distanceTo(at)+3.2;
    const dir=new THREE.Vector3();cam.getWorldDirection(dir);
    fireVoid.position.copy(cam.position).addScaledVector(dir,dist);
    fireVoid.quaternion.copy(cam.quaternion);
    // Square and oversized: never stretched, always covers any aspect ratio.
    const h=2*dist*Math.tan(THREE.MathUtils.degToRad(cam.fov/2))/(cam.zoom||1);
    const side=h*Math.max(1,cam.aspect||1,16/9)*1.6;
    fireVoid.scale.set(side,side,1);
    if(kind==='fire'){
      tex.offset.set(Math.sin(time*.0003)*.04,((time*.00042)%1));
      fireVoid.material.color.setScalar(.92+.08*Math.sin(time*.02));
      fireVoid.material.opacity=view.fire;
    }else{
      tex.offset.set((time*.00004)%1,0);
      fireVoid.material.color.setScalar(1);
      fireVoid.material.opacity=1;
    }
    fireVoid.visible=true;
  }
  function paintFocusLight(){
    if(!focusLight||!sequence||reduced()){
      if(focusLight)focusLight.intensity=0;
      return;
    }
    const {event}=sequence;
    const beat=cinematics.shot(event,sequence.elapsed,nativeLength(event));
    // the light sits by the ATTACKER: with the attacker off screen (the victim
    // shot, the victim's own beats) it washed the victim standing right by it
    // a pale mint/white (Technique's colour) - "the moose was translucent"
    const atk=actors[event.attacker];
    const off=atk&&!atk.pivot.visible||beat.beat==='COMBO'||beat.beat==='CONTACT';
    const target=off?0:beat.beat==='FOCUS'?
      ({G:1.85,T:2.20,P:3.45,S:3.90}[event.move]||2.5):
      beat.solo&&(beat.beat==='TITLE'||beat.beat==='ATTACK')?2.4:
      beat.beat==='VICTORY'?1.1:
      // (the shark's stand shot: its dark back faces the lens, key its face)
      beat.shot==='stand'&&atk?.swim?2.2:0;
    const colors={G:0xe0c19b,T:0x9ff0d1,P:0xffaa70,S:0xffd680};
    const fit=layout?.scale?.x||1;
    // POV (2026-12-18): from high above the victim's face, turned up at the lens, sat in
    // its own shadow (a dark silhouette). Key it from the lens side, warm white.
    const pov=lastSoloView?.pov||0,vic=actors[event.defender];
    const cam=filmCamera||camera;
    if(pov>0&&vic&&cam){
      const v=new THREE.Vector3();vic.pivot.getWorldPosition(v);
      const d=new THREE.Vector3().subVectors(cam.position,v);d.y=0;
      if(d.lengthSq()<1e-6)d.set(0,0,1);
      d.normalize().multiplyScalar(1.6*fit);
      focusLight.position.set(v.x+d.x,v.y+2.6*fit,v.z+d.z);
      focusLight.color.setHex(0xfff0dc);
      focusLight.distance=0;
      focusLight.intensity+=(22*pov-focusLight.intensity)*.5;
      return;
    }
    if(focusLight.distance!==5.5){focusLight.distance=5.5;focusLight.intensity=0;}
    // (the shark is lit cool white: the warm keys turned its pale skin orange)
    focusLight.color.setHex(atk?.swim?0xd6e8ff:(colors[event.move]||0xffbb72));
    focusLight.intensity+=(target-focusLight.intensity)*.14;
    const actor=atk;
    focusLight.position.set((actor?.pivot.position.x??0)*fit,2.05*fit,1.0);
  }
  function clearCanvas(){
    document.querySelectorAll('.combat-fighter[data-animal-id]').forEach(node=>{
      node.removeAttribute('data-3d-visible');
    });
    layer?.remove();stage=null;
  }
  function clearActors(){
    mfRT?.dispose?.(); // ── moose rebuild ──
    for(const actor of actors)actor?.destroy();
    actors=[null,null];
  }
  function fitStage(){
    if(!renderer||!camera||!stage)return;
    const box=stage.getBoundingClientRect();
    if(box.width<1||box.height<1)return;
    // PS2-era image: render at roughly console resolution (≈600 lines) and
    // let the browser scale it up, which gives the soft, slightly smeared
    // look of a 2000s TV picture instead of razor-sharp modern WebGL.
    const PS2_LINES=600;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6,PS2_LINES/box.height));
    renderer.setSize(Math.round(box.width),Math.round(box.height),false);
    const viewHeight=5.15,ratio=box.width/box.height;
    camera.left=-viewHeight*ratio/2;camera.right=viewHeight*ratio/2;
    camera.top=viewHeight/2;camera.bottom=-viewHeight/2;
    camera.updateProjectionMatrix();
    if(filmCamera){
      filmCamera.aspect=ratio;
      filmCamera.updateProjectionMatrix();
    }
    layout.scale.setScalar(Math.min(1,Math.max(.27,(viewHeight*ratio-.25)/6.6)));
  }
  function stopLoop(){if(running)cancelAnimationFrame(running);running=0;lastFrame=0;}
  function startLoop(){
    if(running||!renderer||screen()!=='BATTLE_PLAY'||document.hidden)return;
    running=requestAnimationFrame(frame);
  }
  function reviewChange(){
    window.dispatchEvent(new CustomEvent('arkade:bearreviewchange'));
  }
  function bearMouthStatus(){
    const caps=actors.find(actor=>actor?.id==='bear')?.howlCapabilities;
    if(!caps?.head)return 'HEAD BONE NOT FOUND · RIG CHECK NEEDED';
    if(caps?.nativeRoar&&caps?.roarJawTracks)return 'NATIVE ROAR + JAW KEYS';
    if(caps?.nativeRoar)return 'NATIVE ROAR LOADED · VERIFY MOUTH';
    if(caps?.jaw||caps?.morphs)return 'MOUTH RIG AVAILABLE';
    return 'BODY HOWL ONLY · NO MOUTH CONTROL';
  }
  function updateReviewToolbar(){
    if(!bearReview||!reviewToolbar)return;
    const line=reviewToolbar.querySelector('[data-bear-review-step]');
    const detail=reviewToolbar.querySelector('[data-bear-review-detail]');
    if(!line||!detail)return;
    if(bearReview.countdown>0){
      line.textContent='RECORDING COUNTDOWN · '+Math.ceil(bearReview.countdown/1000);
      detail.textContent='GUTS → TECHNIQUE → POWER → VICTORY';
    }else if(bearReview.done){
      line.textContent='BEAR REVIEW COMPLETE';
      detail.textContent='Replay or stop. The real match has not changed.';
    }else{
      line.textContent='BEAR · '+bearReviewCore.label(bearReview.index);
      const angles={lowHero:'01 / 04 · LOW FRONT-QUARTER',
        sideHero:'02 / 04 · REVERSE QUARTER',
        highHero:'03 / 04 · HIGH OVERHEAD',
        finale:'04 / 04 · WINNER CLOSE-UP'};
      detail.textContent=bearReview.cameraShot==='finale'&&
        ['roar','hold'].includes(bearReview.howlStage)?
        'BEAR HOWL · '+bearMouthStatus():
        angles[bearReview.cameraShot]||
        'ATTACK '+(bearReview.index+1)+' OF 3 · MATCH UNCHANGED';
    }
  }
  function stopBearReview(sync=true){
    if(!bearReview)return false;
    bearReview=null;
    reviewToolbar?.remove();
    reviewToolbar=null;
    ui.querySelector('.ark-reference-layout')?.classList.remove('ark-bear-reviewing');
    sequence=null;
    shownEvent=null;
    actors.forEach(actor=>actor?.idle());
    reviewChange();
    if(sync&&screen()==='BATTLE_PLAY')syncScene(true);
    return true;
  }
  function startBearReview(){
    if(screen()!=='BATTLE_PLAY'){
      status('Open a battle with Brown Bear selected to start its cinematic review.');
      return false;
    }
    if(!loaded.bear||!renderer||!bearReviewCore){
      status('Load the Brown Bear Motion Lab V2 3D files before starting Bear review.');
      return false;
    }
    let events;
    try{events=bearReviewCore.events(state());}
    catch(error){status(error.message);return false;}
    stopBearReview(false);
    bearReview={active:true,events,index:-1,event:null,countdown:3000,done:false};
    shownEvent=null;sequence=null;
    actors.forEach(actor=>actor?.idle());
    closePanel();
    const root=ui.querySelector('.ark-reference-layout');
    root?.classList.add('ark-bear-reviewing');
    reviewToolbar=document.createElement('div');
    reviewToolbar.className='ark-bear-review-toolbar';
    reviewToolbar.setAttribute('role','group');
    reviewToolbar.setAttribute('aria-label','Bear cinematic review');
    reviewToolbar.innerHTML='<div class="ark-bear-review-info">'+
      '<strong data-bear-review-step></strong>'+
      '<span data-bear-review-detail></span></div>'+
      '<button type="button" data-bear-review-howl>REPLAY HOWL ONLY</button>'+
      '<button type="button" data-bear-review-replay>REPLAY FROM GUTS</button>'+
      '<button type="button" data-bear-review-stop>STOP REVIEW</button>';
    root?.append(reviewToolbar);
    updateReviewToolbar();
    reviewChange();
    startLoop();
    return true;
  }
  function startBearReviewStep(index){
    if(!bearReview)return;
    bearReview.index=index;
    bearReview.cameraShot=null;
    bearReview.howlStage=null;
    bearReview.event=bearReview.events[index];
    bearReview.countdown=0;
    bearReview.done=false;
    actors.forEach(actor=>actor?.idle());
    shownEvent=bearReview.event.key;
    beginEvent(bearReview.event);
    updateReviewToolbar();
    reviewChange();
  }
  function replayBearHowl(){
    if(!bearReview?.events?.[2]||!cinematics)return false;
    const event=bearReview.events[2];
    bearReview.index=2;bearReview.event=event;
    bearReview.cameraShot=null;bearReview.howlStage=null;
    bearReview.countdown=0;bearReview.done=false;
    actors.forEach(actor=>actor?.idle());
    shownEvent=event.key;beginEvent(event);
    const timeline=cinematics.duration(event,nativeLength(event));
    // This is a non-scoring film rehearsal, not a shortcut through a real
    // fight. Start with the same winner/victim poses as the longer review.
    sequence.elapsed=timeline.victoryStart;
    sequence.attackStarted=true;sequence.contact=true;
    sequence.finished=true;sequence.victoryPlayed=true;
    actors[event.attacker]?.native(actors[event.attacker].asset?.clips?.walk?'walk':'idle');
    actors[event.defender]?.native('knockout');
    updateReviewToolbar();
    reviewChange();
    startLoop();
    return true;
  }
  function advanceBearReview(delta){
    if(!bearReview||document.hidden)return;
    if(bearReview.countdown>0){
      bearReview.countdown=Math.max(0,bearReview.countdown+(-delta*1000));
      if(!bearReview.countdown)startBearReviewStep(0);
      else updateReviewToolbar();
      return;
    }
    if(bearReview.done||!bearReview.event||!sequence)return;
    const length=nativeLength(bearReview.event);
    const total=cinematics.duration(bearReview.event,length).total;
    if(bearReview.event.finished){
      const current=cinematics.shot(bearReview.event,sequence.elapsed,length);
      const shot=current.beat==='VICTORY'?current.shot:null;
      const howlStage=current.beat==='VICTORY'&&current.shot==='finale'?
        cinematics.bearHowl(current.local).phase:null;
      if(shot!==bearReview.cameraShot||howlStage!==bearReview.howlStage){
        bearReview.cameraShot=shot;
        bearReview.howlStage=howlStage;
        updateReviewToolbar();
      }
    }
    if(sequence.elapsed>=total+(bearReview.index===2?0:500)){
      if(bearReview.index===2){
        bearReview.done=true;
        updateReviewToolbar();
      }else startBearReviewStep(bearReview.index+1);
    }
  }
  function nativeLength(event){
    const actor=actors[event?.attacker];
    const seconds=actor?.asset?.clips?.[event?.move]?.duration;
    return Number.isFinite(seconds)&&seconds>0?seconds*1000:undefined;
  }
  function beginEvent(event){
    sequence={event,elapsed:0,contact:false,finished:false,attackStarted:false,
      victoryRearAt:null,victoryPlayed:false,roarPlayed:false,
      victoryLowered:false,victoryMoved:false,victoryWalkStopped:false,
      victoryPosition:'upright'};
    const attacker=actors[event.attacker];
    sequence.solo=Boolean(cinematics?.soloSpec?.(event));
    sequence.closeDist=sequence.solo?0:closingDistance(event);
    if(attacker?.asset?.clips?.angry)attacker.native('angry');
  }
  // How far the attacker's pivot must additionally travel so its strike
  // actually reaches the defender. Measured once per exchange from the live
  // idle skeletons (relative to each pivot), so it is an absolute bound,
  // never accumulated per frame.
  function buildMouthBag(model,jawBone){
    let skin=null;model.traverse(o=>{if(!skin&&o.isSkinnedMesh&&o.skeleton?.bones.includes(jawBone))skin=o;});
    if(!skin)return;
    // Clones of the same imported model share geometry: build once, reuse.
    if(skin.geometry.userData.mouthBag){
      if(Array.isArray(skin.material))for(const [i,m] of skin.geometry.userData.lipMats||[])skin.material[i]=m;
      attachMouthBag(skin,skin.geometry.userData.mouthBag);return;}
    const g=skin.geometry,P=g.attributes.position,N=g.attributes.normal,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
    const ji=skin.skeleton.bones.indexOf(jawBone);
    const at=i=>g.index?g.index.getX(i):i; // FBXLoader output is usually non-indexed
    // Muzzle region from the jaw's own vertices (bind/mesh space), so the
    // bag follows this rig's proportions instead of hard-coded numbers.
    const box=new THREE.Box3(),v=new THREE.Vector3();
    for(let i=0;i<P.count;i++){let w=0;for(let c=0;c<4;c++)if(SI.getComponent(i,c)===ji)w+=SW.getComponent(i,c);
      if(w>.5)box.expandByPoint(v.fromBufferAttribute(P,i));}
    if(box.isEmpty()){console.info('[arena3d] bear mouth bag skipped: no jaw vertices');return;}
    const size=box.getSize(new THREE.Vector3()),region=box.clone();
    region.expandByVector(new THREE.Vector3(size.x*.15,size.y*.25,size.z*1.1));
    // Stop below the nose leather: thin nostril folds z-fight with an inset bag.
    region.max.z=box.max.z+size.z*.2;
    const head=g.groups.find(gr=>gr.materialIndex===1)||g.groups[0];
    const keep=[];
    for(let t=head.start;t<head.start+head.count;t+=3){
      let inside=true;
      for(let k=0;k<3;k++)if(!region.containsPoint(v.fromBufferAttribute(P,at(t+k)))){inside=false;break;}
      if(inside)keep.push(at(t),at(t+1),at(t+2));
    }
    if(keep.length<30)return;
    paintInnerLips(skin,jawBone,box,at,i=>{let w=0;for(let c=0;c<4;c++)if(SI.getComponent(i,c)===ji)w+=SW.getComponent(i,c);return w;});
    const inset=Math.max(size.x,size.y,size.z)*.012;
    const pos=new Float32Array(P.count*3);
    for(let i=0;i<P.count;i++){
      pos[i*3]=P.getX(i)-(N?N.getX(i)*inset:0);pos[i*3+1]=P.getY(i)-(N?N.getY(i)*inset:0);pos[i*3+2]=P.getZ(i)-(N?N.getZ(i)*inset:0);
    }
    const bag=new THREE.BufferGeometry();
    bag.setAttribute('position',new THREE.BufferAttribute(pos,3));
    if(N)bag.setAttribute('normal',N);
    bag.setAttribute('skinIndex',SI);bag.setAttribute('skinWeight',SW);
    bag.setIndex(keep);
    g.userData.mouthBag=bag;
    g.userData.mouthTeeth=buildTeeth(skin,jawBone,box);
    attachMouthBag(skin,bag);
    console.info('[arena3d] bear mouth bag',keep.length/3,'triangles');
  }
  function attachMouthBag(skin,bag){
    const mat=new THREE.MeshStandardMaterial({color:0x34100f,roughness:.7,metalness:0,side:THREE.BackSide,
      emissive:new THREE.Color(0x0e0303),emissiveIntensity:1});
    const mesh=new THREE.SkinnedMesh(bag,mat);
    mesh.name='MouthBag';mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
    mesh.position.copy(skin.position);mesh.quaternion.copy(skin.quaternion);mesh.scale.copy(skin.scale);
    skin.parent.add(mesh);mesh.bind(skin.skeleton,skin.bindMatrix);
    // our own teeth and tongue (the pack's teeth are a sliver hidden in the
    // upper lip): shown with the bag only while the jaw is open
    const teeth=skin.geometry.userData.mouthTeeth;
    if(teeth)for(const [geo,color,rough] of teeth){
      const t=new THREE.SkinnedMesh(geo,new THREE.MeshStandardMaterial({color,roughness:rough,metalness:0}));
      t.name='MouthBag';t.frustumCulled=false;t.castShadow=false;t.receiveShadow=false;
      t.position.copy(skin.position);t.quaternion.copy(skin.quaternion);t.scale.copy(skin.scale);
      skin.parent.add(t);t.bind(skin.skeleton,skin.bindMatrix);
    }
  }
  // Canines (upper hang down from the head, lower rise with the jaw), a row of
  // small incisors on each, and a tongue on the jaw floor - built in the mesh's
  // own space (Z up) from the jaw's vertex box, each fully weighted to its bone.
  function buildTeeth(skin,jawBone,box){
    const bones=skin.skeleton.bones,ji=bones.indexOf(jawBone);
    const hi=bones.findIndex(b=>/^RigHead$/i.test(b.name));
    if(ji<0||hi<0)return null;
    const P=skin.geometry.attributes.position,all=new THREE.Box3();
    for(let i=0;i<P.count;i+=7)all.expandByPoint(new THREE.Vector3().fromBufferAttribute(P,i));
    const front=(box.min.y+box.max.y)/2<all.getCenter(new THREE.Vector3()).y?-1:1;   // muzzle side along Y
    // sized and placed from the lip curtain (the opening), not the whole jaw
    const mb=skin.geometry.userData.mouthBox||box;
    const size=mb.getSize(new THREE.Vector3()),cx=(mb.min.x+mb.max.x)/2;
    const yF=front<0?mb.min.y:mb.max.y,lip=(mb.min.z+mb.max.z)/2,s=Math.min(size.x,size.y);
    console.info('[arena3d] bear teeth from',skin.geometry.userData.mouthBox?'lip curtain':'jaw box',size.toArray().map(n=>+n.toFixed(2)));
    const back=y=>yF-front*y*size.y;
    const parts=[];const ivory=[],tongue=[];
    const cone=(x,y,z0,z1,r,bone,list)=>{
      const g=new THREE.ConeGeometry(r,Math.abs(z1-z0),7,1);g.rotateX(z1>z0?Math.PI/2:-Math.PI/2); // cone axis Y -> Z
      g.translate(x,y,(z0+z1)/2);list.push([g,bone]);};
    const W=size.x;   // mouth width (lip corner to lip corner) sets every size
    for(const sx of [-1,1]){
      // bear-sized, not sabre: a canine shows about an eighth of the mouth's
      // width below the gum; the root sits hidden inside the lip
      cone(cx+sx*.27*W,back(.11),lip+.04*W,lip-.2*W,.048*W,hi,ivory);   // upper canine (down)
      cone(cx+sx*.24*W,back(.17),lip-.08*W,lip+.13*W,.042*W,ji,ivory);   // lower canine (up)
      for(const k of [.07,.16]){
        cone(cx+sx*k*W,back(.03),lip+.03*W,lip-.055*W,.022*W,hi,ivory);   // upper incisors
        cone(cx+sx*k*W,back(.06),lip-.05*W,lip+.035*W,.02*W,ji,ivory);    // lower incisors
      }
    }
    const tg=new THREE.SphereGeometry(1,12,8);tg.scale(.26*W,.5*W,.07*W);
    tg.translate(cx,back(.45),lip-.16*W);tongue.push([tg,ji]);
    const merge=list=>{
      let n=0;for(const [g] of list)n+=g.attributes.position.count;
      const pos=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4),idx=[];let o=0;
      for(const [g,bone] of list){
        const gp=g.attributes.position,gi=g.index;
        for(let i=0;i<gp.count;i++){pos.set([gp.getX(i),gp.getY(i),gp.getZ(i)],(o+i)*3);si[(o+i)*4]=bone;sw[(o+i)*4]=1;}
        for(let i=0;i<gi.count;i++)idx.push(o+gi.getX(i));o+=gp.count;
      }
      const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(pos,3));
      m.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));m.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
      m.setIndex(idx);m.computeVertexNormals();return m;};
    // a dark throat behind it all: looking in at the lip corners the line of
    // sight ran past the mouth bag and out through the back of the head (sky)
    const throat=[];const th=new THREE.SphereGeometry(1,14,10);th.scale(.42*W,.55*W,.3*W);
    th.translate(cx,back(.62),lip-.02*W);throat.push([th,hi]);
    return [[merge(ivory),0xe9dfc6,.45],[merge(tongue),0x7a2c34,.6],[merge(throat),0x140505,1]];
  }
  // The inner lip faces are mapped to the dark lip-line texels of the head
  // atlas. Closed, they are folded away; open, they stretch into a big black
  // box. Re-assign exactly those triangles (dark texel + inside the jaw's
  // own region) to a gum material via extra draw groups. Nothing else in the
  // texture or the closed face changes.
  function paintInnerLips(skin,jawBone,jawBox,at,jawWeight){
    const g=skin.geometry,P=g.attributes.position,UV=g.attributes.uv;
    const mats=Array.isArray(skin.material)?skin.material:null;
    if(!mats||!UV||g.userData.innerLipsDone)return;
    const pad=jawBox.getSize(new THREE.Vector3()).multiplyScalar(.18);
    const inner=jawBox.clone().expandByVector(pad);
    // No upward padding: the black nose leather sits just above the jaw.
    // (The FBX mesh is Z-up in its own space; the jaw box's top is the lip line.)
    inner.max.z=jawBox.max.z;
    const v=new THREE.Vector3(),c=new THREE.Vector3();
    let headGroup=null;
    for(const gr of g.groups){
      for(let t=gr.start;t<gr.start+gr.count;t+=3){
        if(inner.containsPoint(v.fromBufferAttribute(P,at(t)))){headGroup=gr;break;}
      }
      if(headGroup)break;
    }
    const image=mats[headGroup?.materialIndex]?.map?.image;
    if(!headGroup||!image?.width)return;
    const canvas=document.createElement('canvas');
    canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    const px=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const lum=(u,w)=>{const x=Math.min(canvas.width-1,Math.max(0,Math.floor(u*canvas.width)));
      const y=Math.min(canvas.height-1,Math.max(0,Math.floor((1-w)*canvas.height)));
      const i=(y*canvas.width+x)*4;return (px[i]*.3+px[i+1]*.59+px[i+2]*.11)/255;};
    const pick=[];
    for(let t=headGroup.start;t<headGroup.start+headGroup.count;t+=3){
      c.set(0,0,0);let u=0,w=0;
      for(let k=0;k<3;k++){c.add(v.fromBufferAttribute(P,at(t+k)));u+=UV.getX(at(t+k));w+=UV.getY(at(t+k));}
      // Only faces that move with the jaw stretch open; the (head-only) nose
      // leather is dark too but must stay untouched.
      const jawy=Math.max(jawWeight(at(t)),jawWeight(at(t+1)),jawWeight(at(t+2)));
      pick.push(jawy>.1&&inner.containsPoint(c.multiplyScalar(1/3))&&lum(u/3,w/3)<.1);
    }
    // The lip CURTAIN: faces that join the upper and lower lip. Open the jaw
    // to roar width and every face that stretches past 2.2x is curtain - the
    // dark-texel test above missed the red lip-texel ones, which streaked into
    // a striped red panel. They are not drawn; the mouth bag and the model's
    // own teeth behind them show through.
    // Front-facing curtain faces are not drawn (the teeth and the mouth bag
    // show through); side-facing ones, at the lip corners where nothing sits
    // behind them (the sky showed through), are drawn a flat unlit throat
    // colour - flat, so the stretched facets can't shade into stripes.
    const stretched=lipCurtain(skin,jawBone,at,inner);
    for(let k=0;k<pick.length;k++){const kind=stretched.get(headGroup.start+k*3);pick[k]=kind==='front'?1:kind==='cheek'?3:(kind||pick[k])?2:0;}
    const count=pick.filter(Boolean).length;
    if(count<8||count>900)return;
    const dbg=/lipdebug/.test(location.search);
    const hideMat=dbg?new THREE.MeshBasicMaterial({color:0xff00ff,side:THREE.DoubleSide}):new THREE.MeshBasicMaterial({visible:false});
    const darkMat=new THREE.MeshBasicMaterial({color:dbg?0x00ff00:0x1e0909,side:THREE.DoubleSide});
    // stretched cheek skin: the head atlas's average fur colour, lit, untextured
    // (the texture is what streaked); smooth normals keep the facets soft
    let fr=0,fg=0,fb=0,fn=0;for(let i=0;i<px.length;i+=4*97){if(px[i+3]<200)continue;fr+=px[i];fg+=px[i+1];fb+=px[i+2];fn++;}
    const fur=new THREE.Color().setRGB(fr/fn/255,fg/fn/255,fb/fn/255,THREE.SRGBColorSpace);
    const cheekMat=new THREE.MeshStandardMaterial({color:dbg?0x0088ff:fur,roughness:1,metalness:0,side:THREE.DoubleSide});
    hideMat.userData.arkLip=darkMat.userData.arkLip=cheekMat.userData.arkLip=true;
    mats.push(hideMat);const hideIndex=mats.length-1;
    mats.push(darkMat);const darkIndex=mats.length-1;
    mats.push(cheekMat);const cheekIndex=mats.length-1;
    // the geometry is shared by every clone of the model, but each clone
    // copies the material ARRAY: later actors must get these two appended,
    // or their curtain groups point past the array and simply aren't drawn
    g.userData.lipMats=[[hideIndex,hideMat],[darkIndex,darkMat],[cheekIndex,cheekMat]];
    const rebuilt=[];
    for(const gr of g.groups){
      if(gr!==headGroup){rebuilt.push(gr);continue;}
      let runStart=gr.start,run=pick[0];
      for(let k=1;k<=pick.length;k++){
        if(k===pick.length||pick[k]!==run){
          const start=gr.start+k*3;
          rebuilt.push({start:runStart,count:start-runStart,materialIndex:run===1?hideIndex:run===2?darkIndex:run===3?cheekIndex:gr.materialIndex});
          runStart=start;run=pick[k];
        }
      }
    }
    g.clearGroups();for(const gr of rebuilt)g.addGroup(gr.start,gr.count,gr.materialIndex);
    g.userData.innerLipsDone=true;
    console.info('[arena3d] bear inner lips',count,'triangles,',rebuilt.length,'draw groups');
  }
  // Triangles (by first index position) that stretch > 2.2x when the jaw
  // opens ~32°, inside the muzzle region. The open direction is whichever way
  // drops the jaw's tip below the lip line.
  function lipCurtain(skin,jawBone,at,region){
    const g=skin.geometry,P=g.attributes.position,out=new Map();
    const rest=jawBone.quaternion.clone(),model=skin;let root=skin;while(root.parent)root=root.parent;
    const n=g.index?g.index.count:P.count,v=new THREE.Vector3(),w=new THREE.Vector3();
    const sample=()=>{root.updateMatrixWorld(true);const pts=new Float32Array(P.count*3);
      for(let i=0;i<P.count;i++){skin.getVertexPosition(i,v);pts[i*3]=v.x;pts[i*3+1]=v.y;pts[i*3+2]=v.z;}return pts;};
    const closed=sample();
    const tip=new THREE.Vector3();jawBone.children.length;
    let best=null,bestDrop=-Infinity;
    for(const sign of [1,-1]){
      jawBone.quaternion.copy(rest).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),sign*.56));
      const open=sample();
      // drop = mean world-Y fall of the vertices that moved
      let drop=0,m=0;for(let i=0;i<P.count;i++){const dy=closed[i*3+1]-open[i*3+1];const d=Math.hypot(closed[i*3]-open[i*3],dy,closed[i*3+2]-open[i*3+2]);if(d>1e-4){drop+=dy;m++;}}
      drop=m?drop/m:0;if(drop>bestDrop){bestDrop=drop;best=open;}
    }
    jawBone.quaternion.copy(rest);root.updateMatrixWorld(true);
    if(!best)return out;
    const d=(a,i,j)=>Math.hypot(a[i*3]-a[j*3],a[i*3+1]-a[j*3+1],a[i*3+2]-a[j*3+2]);
    for(let t=0;t<n;t+=3){
      const i0=at(t),i1=at(t+1),i2=at(t+2);
      if(!region.containsPoint(v.fromBufferAttribute(P,i0))&&!region.containsPoint(w.fromBufferAttribute(P,i1)))continue;
      let worst=0;for(const [a,b] of [[i0,i1],[i1,i2],[i2,i0]])worst=Math.max(worst,d(best,a,b)/(d(closed,a,b)+1e-6));
      if(worst>2.2){
        // closed-pose face normal: mostly along Y (the muzzle axis) = front
        const a=new THREE.Vector3().fromBufferAttribute(P,i0),b=new THREE.Vector3().fromBufferAttribute(P,i1),c=new THREE.Vector3().fromBufferAttribute(P,i2);
        const nn=b.sub(a).cross(c.sub(a));
        out.set(t,Math.abs(nn.y)>=Math.abs(nn.x)?'front':'side');
      }
    }
    // the mouth opening itself, for the teeth: the curtain's closed box
    const mouth=new THREE.Box3();for(const t of out.keys())for(let k=0;k<3;k++)mouth.expandByPoint(v.fromBufferAttribute(P,at(t+k)));
    if(!mouth.isEmpty())g.userData.mouthBox=mouth;
    // only the middle of the opening is see-through (where the teeth are):
    // toward the corners nothing sits behind the lips and the sky showed
    // Measured about the jaw's own centre line: see-through in the middle, a
    // dark throat rim around it. (`?lipd=` sets a distance past which the
    // stretched skin is drawn as plain fur instead; off by default - through
    // the opening that read as a grey panel.)
    if(!mouth.isEmpty()){const cx=(region.min.x+region.max.x)/2,W=region.max.x-region.min.x;
      const q=new URLSearchParams(location.search),FR=+(q.get('lipf')||.2),DK=+(q.get('lipd')||1);
      for(const [t,kind] of out){let x=0;for(let k=0;k<3;k++)x+=P.getX(at(t+k))/3;const d=Math.abs(x-cx)/W;
        out.set(t,d>DK?'cheek':kind==='front'&&d<=FR?'front':'side');}}
    console.info('[arena3d] bear lip curtain',out.size,'triangles,',[...out.values()].filter(k=>k==='front').length,'front');
    return out;
  }
  function closingDistance(event){
    const attacker=actors[event.attacker],defender=actors[event.defender];
    if(!THREE||!attacker?.joint?.size||!defender?.joint?.size)return 0;
    const dir=event.attacker===0?1:-1,v=new THREE.Vector3();
    const extent=(actor,sign)=>{
      actor.model.updateMatrixWorld(true);let best=0;
      for(const bone of actor.joint.values()){bone.getWorldPosition(v);
        best=Math.max(best,sign*(v.x-actor.pivot.position.x));}
      return best;
    };
    const front=extent(attacker,dir),near=extent(defender,-dir);
    const gap=Math.abs(defender.baseX-attacker.baseX)-front-near;
    const close=gap-cinematics.contactKeep(event.attackerId,event.move);
    return Number.isFinite(close)?Math.max(0,Math.min(1.7,close)):0;
  }
  // ── moose rebuild ── the Moose's replicated films (src/moose-film-runtime.js):
  // one staging module, made on first use; the hooks below hand it the film's frames
  let mfRT=null;
  function mfilms(){
    if(mfRT===null)mfRT=window.NoahsMooseFilmRuntime?.create({THREE,cinematics,layout:()=>layout,scene:()=>scene,seq:()=>sequence,
      camera:()=>filmCamera||camera,makeActor,puffTexture,glowTex,reduced})||false;
    return mfRT||null;
  }
  // ── end moose rebuild ──
  function advanceEvent(delta){
    if(!sequence)return;
    sequence.elapsed+=delta*1000;
    const {event}=sequence,attacker=actors[event.attacker],defender=actors[event.defender];
    const length=nativeLength(event);
    const timing=cinematics?.duration(event,length);
    const lead=timing?.actionLead||0;
    // ── moose rebuild ── (a Moose film stages itself from its shot table until it hands back)
    if(timing?.mfilm&&mfilms()?.advance(event,timing,attacker,defender))return;
    // The Lv.3 showcase (cinematics BOOM_MS note): after the title's white
    // the attacker does one big readable thing, slowly, before its move: the
    // Bear's four-paw roar (Roar_Quad), the Moose swinging its rack through
    // its keyed antler sweep in place. The Shark's P/S moves open on their own
    // surge-and-gape showcase, so it holds here as before.
    if(timing?.showcase&&!sequence.showcased&&sequence.elapsed>=timing.titleEnd&&sequence.elapsed<lead&&attacker&&!reduced()){
      sequence.showcased=true;
      // (the paid Bear: its own roars - roarStand rears up on its hind legs, roarQuad on all fours)
      const own=timing.showcaseClip&&attacker.asset?.clips?.[timing.showcaseClip]?timing.showcaseClip:null;
      const key=own||(attacker.id==='bear'?'roar':attacker.id==='moose'?'sweep':null),clip=key&&attacker.asset?.clips?.[key];
      if(clip){
        attacker.native(key,.25);
        if(attacker.current&&attacker.currentKey===key){attacker.current.setLoop(THREE.LoopOnce,1);attacker.current.clampWhenFinished=true;
          attacker.current.timeScale=clip.duration/(timing.showcase/1000+(own?.15:key==='roar'?.1:.35));
          // ── bear rebuild ── a take may open partway in, at its own rate (Batting Bear's rear-up)
          if(own&&timing.premium?.showcaseFrom!=null){attacker.current.time=timing.premium.showcaseFrom/1000;attacker.current.timeScale=timing.premium.showcaseRate||1;}}
        if(!window.NoahsForestfall?.getStatus?.().playing)window.NoahsAudio?.cue(attacker.id==='moose'?'mooseBellow':'bearHowl');
      }
    }
    // A charger's rush at the lens (cinematics SOLO `rush`, arcade bison
    // pyfDUI6MCqE 18.5-19.0 s): through the coil it gallops in place at the
    // lens (its run clip) while the camera closes on its face. (The Shark
    // hovers and gapes through its own.)
    if(timing?.rush&&!sequence.rushed&&sequence.elapsed>=timing.titleEnd&&sequence.elapsed<lead&&attacker&&!attacker.swim&&
       attacker.asset?.clips?.run&&!reduced()){
      sequence.rushed=true;attacker.native('run',.1);
    }
    if(!sequence.attackStarted&&sequence.elapsed>=lead){
      sequence.attackStarted=true;
      // In the Guts film the Bear charges the lens on all fours: its source
      // attack clip rears upright mid-pounce, which read as a biped stand.
      // (our keyed Bull Rush runs on all fours itself, so it plays as the move)
      // (the paid Bear plays its own take from its own start: PREMIUM_FILMS; the
      // leap opens on its spring, jumpStart)
      const pm=timing?.premium,pk=pm?(timing.leap?'jumpStart':pm.clip):null;
      // ── bear rebuild ── (a script film's beats play their own clips)
      if(timing?.script){}
      else if(pm&&attacker?.asset?.clips?.[pk]){
        attacker.native(pk,.12);
        if(attacker.current&&attacker.currentKey===pk){attacker.current.setLoop(THREE.LoopOnce,1);attacker.current.clampWhenFinished=true;
          attacker.current.time=timing.leap?0:(pm.from||0)/1000;attacker.current.timeScale=timing.leap?1:(pm.rate||1);}
      }
      else if(timing?.solo&&timing.strike==='charge'&&attacker?.id==='bear'&&attacker.asset?.clips?.run&&
         !/Bull_Rush/i.test(attacker.asset?.motionFiles?.G||''))
        attacker.native('run',.12);
      else attacker?.move(event.move);
    }
    // the leap's dive: out of the sky in jumpDown's pounce, its contact on the blow
    if(timing?.leap&&timing.premium&&sequence.attackStarted&&!sequence.leapDived&&attacker&&
       sequence.elapsed>=lead+timing.leap.diveAt&&attacker.asset?.clips?.[timing.premium.clip]){
      sequence.leapDived=true;
      const pm=timing.premium;attacker.native(pm.clip,.04);
      if(attacker.current&&attacker.currentKey===pm.clip){attacker.current.setLoop(THREE.LoopOnce,1);attacker.current.clampWhenFinished=true;
        attacker.current.time=pm.from/1000;attacker.current.timeScale=pm.rate;}
    }
    const actionTime=sequence.elapsed-lead;
    // One source of truth: the director's contact (measured from the clip
    // when available) drives both the 3D reaction and the DOM cinematic.
    const contact=timing?.contact??core.contactMs(event.attackerId,event.move,length);
    // ── bear rebuild ── (a script film has no opening blow)
    if(sequence.attackStarted&&!sequence.contact&&actionTime>=contact&&timing?.script){sequence.contact=true;}
    if(sequence.attackStarted&&!sequence.contact&&actionTime>=contact){
      sequence.contact=true;
      // In an attack film the victim is off screen at contact; it flails
      // through the launch and takes its real reaction (or its knockout)
      // when it lands in the arena wide.
      // in a film the contact two-shot is a hard cut, so the victim snaps
      // straight into our keyed recoil (the hit-stop holds its first frame)
      const react=sequence.solo&&defender?.asset?.clips?.recoil?'recoil':'hit';
      defender?.native(sequence.solo||!event.knockout?react:'knockout',react==='recoil'?0:.15);
      defender?.hitReact?.(event.move,({G:.85,T:.7,P:1,S:1.15}[event.move]||.8)*(event.knockout?1.2:1));
      const pelvis=defender?.joint?.get('RigPelvis');
      if(event.knockout&&pelvis&&THREE)
        sequence.pelvisStand=pelvis.getWorldPosition(new THREE.Vector3()).y;
    }
    // The combo (cinematics COMBO_MS): the attacker's second swipe knocks the
    // victim up, it gathers itself rearing in the fire void, then its second
    // blow as the victim drops back in. The Bear plays its own T then P clips.
    const cph=sequence.solo&&timing?.combo?cinematics.comboPhase?.(sequence.elapsed,timing):null;
    if(cph&&attacker){
      const C=cinematics.COMBO_MS,kind=attacker.id==='bear'?'bear':attacker.swim?'shark':'moose';
      // each animal strikes again with its own moves: T for the knock-up, P
      // for the gather and the second blow (contact ms in the move's clock)
      const contactOf=(move,role)=>{
        // (the paid Bear's takes carry their own contacts: timing.comboContacts)
        const own=role&&timing.comboContacts?.[role];if(Number.isFinite(own)&&own>0)return own;
        if(kind==='bear'){const c=cinematics.measuredContact?.('bear',move);
          return Number.isFinite(c)&&c>0?c:(attacker.asset?.clips?.[move]?.duration||1)*450;}
        return (kind==='shark'?cinematics.SHARK_CONTACT:cinematics.MOOSE_CONTACT)?.[move]||700;
      };
      const strike=(move,atMs,rate)=>{
        if(kind==='bear'){
          if(!attacker.asset?.clips?.[move])return;
          attacker.native(move,.06);
          if(attacker.current){attacker.current.time=Math.max(0,atMs/1000);attacker.current.timeScale=rate;
            if(timing.premium){attacker.current.setLoop(THREE.LoopOnce,1);attacker.current.clampWhenFinished=true;}}
        }else{attacker.move(move);attacker.procElapsed=Math.max(0,atMs);attacker.procRate=rate;}
      };
      const rate=r=>{if(kind==='bear'){if(attacker.current)attacker.current.timeScale=r;}else attacker.procRate=r;};
      const M=timing.comboMoves||{up:'T',blow:'P',pass:'S'};
      if(cph.name!==sequence.comboPhase){
        sequence.comboPhase=cph.name;
        if(cph.act==='up')strike(M.up,contactOf(M.up,'up')-cph.hit,1);
        // rear up slowly through the wind-up while the fire burns...
        // (bear rebuild: `windFrom` opens the wind-up partway in)
        else if(cph.act==='windup'){const wf=cph.beat?.windFrom||0;strike(M.blow,contactOf(M.blow,'blow')*wf,contactOf(M.blow,'blow')*(.62-wf)/cph.ms);}
        // ...then the rest of the swing lands on the strike beat
        else if(cph.act==='swing'){
          if(kind==='bear'&&attacker.current&&attacker.currentKey===M.blow)attacker.current.time=contactOf(M.blow,'blow')*.62/1000;
          else if(kind!=='bear')attacker.procElapsed=contactOf(M.blow,'blow')*.62;
          rate(contactOf(M.blow,'blow')*.38/cph.hit);
        }
        else if(cph.act==='blowHit')strike(M.blow,contactOf(M.blow,'blow')-cph.hit,1);
        else if(cph.act==='pass')strike(M.pass,0,1);
        else if(cph.act==='passHit')strike(M.pass,Math.max(0,contactOf(M.pass,'pass')-cph.hit),1);
        // ── bear rebuild ── 'hold' = the wind-up's last frame held (Nadare's wait)
        else if(cph.act==='hold')rate(0);
        // a script beat names its own clip: the first of [paid, free] this animal has
        else if(cph.beat?.script){
          const pick=(cph.beat.clip||[]).find(c=>attacker.asset?.clips?.[c.key]);
          if(pick){
            attacker.currentKey=null;attacker.native(pick.key,.08);
            if(attacker.current){
              const dur=attacker.asset.clips[pick.key].duration*1000;
              // `lead` = start so that the clip's own contact lands `lead` ms into the beat
              const from=pick.lead!=null?Math.max(0,(cinematics.measuredContact?.('bear',pick.key)||dur*.5)-pick.lead*(pick.rate||1)):pick.from||0;
              if(pick.loop)attacker.current.setLoop(THREE.LoopRepeat,Infinity);
              else{attacker.current.setLoop(THREE.LoopOnce,1);attacker.current.clampWhenFinished=true;}
              attacker.current.time=Math.min(from,dur-1)/1000;attacker.current.timeScale=pick.rate??1;attacker.current.paused=false;
            }
          }
        }
        // ── end bear rebuild ──
        else rate(1);
        if((cph.name==='sky'||cph.name==='toss'||cph.name==='rise')&&!reduced())window.NoahsAudio?.cue('cinemaRush');
      }
      const key='comboHit_'+cph.name;
      if(cph.hit!=null&&cph.local>=cph.hit&&!sequence[key]){
        sequence[key]=true;
        if(!reduced())window.NoahsAudio?.cue('impact');
        if(!cph.beat?.script)defender?.hitReact?.(cph.name==='hit2'?'T':'P',cph.react==='recoil'?.9:1.2);
        // ── bear rebuild ── (script beats: a dirt plume at the attacker's or the victim's feet)
        if(cph.beat?.dust){sequence.thumpAt=sequence.elapsed;sequence.thumpX=cph.beat.dust==='attacker'?attacker.baseX:(defender?.pivot?.position?.x??0);sequence.noDirt=false;}
        if(cph.react==='recoil'&&defender?.asset?.clips?.recoil&&!sequence.tumbled){
          defender.native('recoil',0);if(defender.current)defender.current.time=0;
        }else if(cph.react==='tumble'&&(defender?.asset?.clips?.splay||defender?.asset?.clips?.tumble)&&!sequence.tumbled){
          sequence.tumbled=true;defender.fly(.06);
        }
        if(cph.act==='swing')rate(.45);
        // the rush's last blow and the passes' slams throw up the dust
        if(cph.name==='final'||cph.name==='slam1'||cph.name==='slam2'){
          sequence.thumpAt=sequence.elapsed;sequence.thumpX=defender?.pivot?.position?.x??0;
        }
      }
    }else if(attacker&&sequence.comboPhase){sequence.comboPhase=null;attacker.procRate=1;}
    // the pose ending: the attacker drops onto its mark and roars (its own roar clip if it has one)
    // (and a Resurrection's cut-away: the attacker roars at the lens, no drop)
    if(sequence.solo&&timing?.poseAt!=null&&attacker&&sequence.elapsed>=timing.poseAt&&sequence.elapsed<timing.returnAt){
      const L=sequence.elapsed-timing.poseAt,P=cinematics.POSE_MS;
      if(!sequence.poseStarted){sequence.poseStarted=true;attacker.procRate=1;
        if(attacker.proc||attacker.sproc||attacker.procClip){resetApplied(attacker);attacker.proc=null;attacker.procElapsed=0;attacker.sproc=null;attacker.procClip=null;}
        // (the paid Bear roars its own roar, with its real mouth, slowed to the hold)
        const pr=timing.premium&&attacker.asset?.clips?.roarQuad?'roarQuad':null;
        attacker.currentKey=null;attacker.native(pr||(attacker.asset?.clips?.roar?'roar':'idle'),.1);
        if(pr&&attacker.current){attacker.current.setLoop(THREE.LoopOnce,1);attacker.current.clampWhenFinished=true;attacker.current.timeScale=.62;}}
      if(timing.ending==='pose'&&L>=P.land&&!sequence.poseThumped){sequence.poseThumped=true;
        sequence.thumpAt=sequence.elapsed;sequence.thumpX=attacker.pivot.position.x;sequence.noDirt=false;
        if(!reduced())window.NoahsAudio?.cue('impact');}
    }
    // The knockout lands when the loser's pelvis actually reaches the
    // ground in the native death clip — read from the live skeleton, so the
    // thud/dust/shake match whatever clip and rig are loaded.
    // the launch: the victim splays (limbs flung wide) while it flies
    // (not in a quake's dread: it stands braced on the ground there, inside the
    // launch window; replaying the Splay over the brace stood the Moose on end)
    if(sequence.solo&&timing?.solo&&!sequence.tumbled&&sequence.elapsed>=timing.launchAt&&
       !(timing.dreadAt!=null&&sequence.elapsed>=timing.dreadAt)&&
       sequence.elapsed<timing.landAt&&(defender?.asset?.clips?.splay||defender?.asset?.clips?.tumble)&&!reduced()){
      sequence.tumbled=true;defender.fly(.1);
    }
    // the victim's own reactions between the blows (cinematics victimReaction):
    // braced alone before the blow, staggering back from one it stays up for
    if(sequence.solo&&timing?.solo&&defender&&!reduced()){
      const vr=cinematics.victimReaction?.(event,sequence.elapsed,length);
      const pose=vr?.pose||null;
      if(pose!==sequence.vpose){
        sequence.vpose=pose;
        if(pose==='brace'&&defender.asset?.clips?.brace){defender.native('brace',.1);if(defender.current)defender.current.time=Math.random()*1.5;sequence.tumbled=false;}
        // the POV beats: the same cower, face turned UP at the lens above (falls back to the Brace;
        // looped like it - a 2 s held pose with one slow breath)
        else if(pose==='braceUp'&&(defender.asset?.clips?.braceUp||defender.asset?.clips?.brace)){
          const k=defender.asset.clips.braceUp?'braceUp':'brace';
          if(defender.currentKey!==k){defender.native(k,.1);if(defender.current){defender.current.setLoop(THREE.LoopRepeat,Infinity);defender.current.time=Math.random()*1.5;}}
          sequence.tumbled=false;}
        // squashed low under a blow, held (2026-12-18: no stagger in any reference)
        else if(pose==='recoil'&&defender.asset?.clips?.recoil){if(defender.currentKey!=='recoil'){defender.native('recoil',0);if(defender.current)defender.current.time=0;}sequence.tumbled=false;}
        else if(pose==='splay'&&!sequence.tumbled&&(defender.asset?.clips?.splay||defender.asset?.clips?.tumble)){sequence.tumbled=true;defender.fly(.06);}
        else if(pose==='stagger'&&defender.asset?.clips?.stagger){defender.native('stagger',.05);sequence.tumbled=false;}
        // pinned under the Gold art's boulder: lying, as at a landing
        else if(pose==='down'&&sequence.elapsed<(timing.landAt??0)){if(defender.asset?.clips?.down)defender.native('down',.08);else defender.native?.('knockout',0);}
        // (the loser's shy after the clash eases back to its idle before the title)
        else if(!pose&&sequence.elapsed<(timing.titleIn??0)&&defender.idle)defender.idle(.3);
      }
    }
    // (a combo's slams throw their own dust earlier, so the landing has its own flag)
    if(sequence.solo&&timing?.solo&&!sequence.landed&&sequence.elapsed>=timing.landAt){
      sequence.landed=true;
      sequence.thumpAt=sequence.elapsed;
      sequence.thumpX=defender?.pivot.position.x??0;
      sequence.noDirt=timing.crashAt!=null||timing.ending==='pose';
      if((timing.crashAt!=null||timing.ending==='quake')&&!reduced())window.NoahsAudio?.cue('miracleBoom');
      if(!reduced())window.NoahsAudio?.cue('thud');
    }
    // it lies where it comes down: at the landing, or (quake) in the crater once
    // the eruption's throw is over - flung up, it holds the rigid Splay
    if(sequence.solo&&timing?.solo&&sequence.landed&&!sequence.lain&&
       (timing.ending!=='quake'||sequence.elapsed>=timing.landAt+(cinematics.QUAKE_MS?.throw??0))){
      sequence.lain=true;
      if(defender){
        // Body-first: a survivor lands lying and flinches on the ground (the
        // pack's own Hit_Lying), a knockout straight into the death pose.
        defender.currentKey=null;
        // (our Down clip: on its side like the knockout, the slam settling,
        // breathing, a kick, the head lifting once - not the pack's belly flop)
        if(!event.knockout&&defender.asset?.clips?.down){
          defender.native('down',0);
        }else if(!event.knockout&&defender.asset?.clips?.groundHit&&defender.asset?.clips?.getup){
          defender.native('groundHit',0);
        }else{
          defender.native('knockout',0);
          if(defender.current){const d=defender.current.getClip().duration;defender.current.time=Math.max(0,d-.04);}
        }
      }
      // (the landing's own thud played above; the crater gets one when it comes down)
      if(timing.ending==='quake'&&!reduced())window.NoahsAudio?.cue('thud');
    }
    if(!sequence.solo&&event.knockout&&sequence.pelvisStand&&sequence.thumpAt==null&&defender){
      const pelvis=defender.joint.get('RigPelvis');
      const y=pelvis.getWorldPosition(new THREE.Vector3()).y;
      if(y<sequence.pelvisStand*.5||actionTime>contact+2600){
        sequence.thumpAt=sequence.elapsed;
        sequence.thumpX=pelvis.getWorldPosition(new THREE.Vector3()).x;
        if(!reduced())window.NoahsAudio?.cue('thud');
      }
    }
    // A survivor holds the downed pose, then scrambles back up.
    // (only if a film ever asks for an on-screen get-up again: the arcade never shows one)
    if(sequence.solo&&timing?.solo&&timing.reviveRise&&!event.knockout&&event.resurrected&&!sequence.gotUp&&
       sequence.elapsed>=timing.landAt+cinematics.SOLO_MS.downHold+(sequence.event.resurrected?cinematics.SOLO_MS.reviveHold:0)){
      sequence.gotUp=true;
      // Get up by playing the knockout fall backwards (a crossfade from the
      // lying pose to idle squashed the body flat), then settle into idle.
      // from our Down pose (the knockout's last frame) it rises by playing the
      // knockout fall backwards
      // our species Rise clip: a moose gets up hind end first (on its front
      // knees), a bear front end first (sitting up like a dog)
      if(defender?.currentKey==='down'&&defender.asset?.clips?.rise){
        defender.native('rise',0);
        if(defender.current){const d=defender.current.getClip().duration;
          defender.current.timeScale=d/(cinematics.SOLO_MS.getUp/1000);sequence.risingUp=defender.current;sequence.riseEnd=d;}
      }else if(defender?.currentKey==='down'&&defender.asset?.clips?.knockout){
        defender.currentKey=null;defender.native('knockout',0);
        if(defender.current){defender.current.time=Math.max(0,defender.current.getClip().duration-.04);}
      }
      const ko=defender?.currentKey==='knockout'?defender.current:null;
      if(sequence.risingUp){}
      else if(defender?.currentKey==='groundHit'&&defender.asset?.clips?.getup){
        // the pack's real get-up (lying on its side → on all fours), its
        // first GETUP_CLIP seconds played over SOLO_MS.getUp
        defender.native('getup',.12);
        if(defender.current){defender.current.timeScale=GETUP_CLIP/(cinematics.SOLO_MS.getUp/1000);sequence.risingUp=defender.current;}
      }else if(ko){ko.paused=false;ko.enabled=true;ko.clampWhenFinished=true;ko.setLoop(THREE.LoopOnce,1);
        ko.timeScale=-Math.max(1,ko.getClip().duration/(cinematics.SOLO_MS.getUp/1000));ko.play();sequence.rising=ko;}
      else defender?.native('idle',.25);
    }
    if(sequence.risingUp&&sequence.risingUp.time>=(sequence.riseEnd??GETUP_CLIP)-.02){
      sequence.risingUp=null;defender?.native('idle',.25);
    }
    if(sequence.rising&&sequence.rising.time<=.03){
      sequence.rising=null;defender?.native('idle',.12);
    }
    const settle=sequence.solo&&timing?.solo?
      (event.finished?timing.victoryStart:timing.returnAt)-lead:
      core.settleMs(event.attackerId,event.move,length);
    if(sequence.attackStarted&&!sequence.finished&&actionTime>=settle){
      sequence.finished=true;
      if(event.finished){
        // The winner stays on all fours and walks at the lens (reference),
        // never the old upright hind-leg idle.
        if(attacker){
          attacker.pivot.position.y=0;attacker.orientation.rotation.z=0;
          // planted facing the lens (no walk-in): breathing idle under the roar
          attacker.native('idle',.2);
        }
        sequence.victoryPlayed=true;sequence.victoryMoved=true;sequence.victoryLowered=true;
        sequence.victoryPosition='quadruped';
      }else{
        // the return two-shot is a hard cut: a victim still lying from the
        // landing is back on its mark at once (a crossfade squashed it flat)
        attacker?.idle();defender?.idle(sequence.solo&&!sequence.gotUp?0:.15);
      }
    }
    if(sequence.finished&&event.finished&&!sequence.victoryPlayed&&attacker){
      const seconds=attacker.asset?.clips?.rear?.duration||0;
      const transition=Math.max(420,Math.min(950,seconds*1000));
      if(sequence.elapsed>=sequence.victoryRearAt+transition){
        attacker.native('victory');
        sequence.victoryPlayed=true;
      }
    }
    if(sequence.finished&&event.finished&&attacker?.id==='bear'&&timing){
      const v=sequence.elapsed-timing.victoryStart;
      // The original victor lowers to four paws *before* walking into
      // the camera-facing roar. Source motion wins when provided. If not,
      // the required quad Stand_Idle_01 crossfades over a longer interval.
      if(sequence.victoryMoved&&!sequence.victoryWalkStopped&&
         v>=cinematics.VICTORY_APPROACH_END_MS){
        attacker.native('idle',.26);
        sequence.victoryWalkStopped=true;
      }
      // An upright StandHind_Roar clip would pull the character back
      // onto two feet and undo the reference-matched four-paw celebration.
      // Only use native vocals authored for a quadrupedal posture.
      const source=attacker.asset.motionFiles?.roar||'';
      const quadRoar=Boolean(attacker.asset.clips.roar)&&
        !/(?:standhind|hindstand|rear|upright)/i.test(source);
      // (the paid Bear roars its own four-paw roar with its real mouth, slowed
      // to the howl: 1.3 s → ~2.3 s)
      const premRoar=Boolean(attacker.asset.premium&&attacker.asset.clips.roarQuad&&!window.__arkNoPremium);
      if(!sequence.roarPlayed&&(quadRoar||premRoar)&&sequence.victoryMoved&&
         v>=cinematics.VICTORY_HOWL_CUE_MS-160){
        if(premRoar)attacker.native('roarQuad',.26);else attacker.native('roar',.26);
        if(premRoar&&attacker.current&&attacker.currentKey==='roarQuad'){attacker.current.setLoop(THREE.LoopOnce,1);
          attacker.current.clampWhenFinished=true;attacker.current.timeScale=.55;}
        sequence.roarPlayed=true;
      }
    }
  }
  // Blocking is separate from each native/model animation: a repeatable
  // signature strike brings the attacker to the contact point, then lets the
  // victim react on its own rig, whatever animal is defending.
  // ---- Number clash (CLASH_MS): the animals hold their marks in the wide
  // shot while the DOM number plates fly in and smash together; the arena
  // only takes the jolt (clashImpact → camera shake). A hit plays it in the
  // film's first titleIn ms; a tie plays it on its own before the reroll.
  let tieClash=null,tieClashKey='',clashImpact=0;
  function clashPose(state,u,tie){
    if(!actors[0]?.model||!actors[1]?.model||!cinematics?.powerClash)return false;
    const P=cinematics.powerClash(u,{tie});
    if(!state.placed){for(const a of actors)if(a)a.pivot.position.x=a.baseX;state.placed=true;}
    clashImpact=P.impact;
    return !P.done;
  }
  function endClash(state){
    for(const a of actors){if(!a)continue;a.pivot.position.x=a.baseX;}
    clashImpact=0;if(state)state.over=true;
  }
  function applyTieClash(dt){
    const st=window.NoahsCombat?.getState?.(),e=st?.lastEvent;
    if(sequence||reduced()||!st){if(tieClash&&!tieClash.over)endClash(tieClash);tieClash=null;return;}
    if(st.phase==='POWER'&&e?.kind==='TIE'){
      const key=[st.session?.bout,e.round,e.charge].join(':');
      if(key!==tieClashKey){tieClashKey=key;tieClash={u:0,over:false};}
    }
    if(!tieClash||tieClash.over)return;
    // game time (frame dt), like the film clock: in step on a slow machine
    tieClash.u+=dt*1000;
    if(st.phase!=='POWER'||!clashPose(tieClash,tieClash.u,true))endClash(tieClash);
  }
  function applyBlocking(){
    if(!sequence||reduced())return;
    const {event}=sequence,attacker=actors[event.attacker],defender=actors[event.defender];
    const timing=cinematics.duration(event,nativeLength(event));
    const actionElapsed=sequence.elapsed-timing.actionLead;
    // The film opens on the power clash (after any Miracle beat).
    if(sequence.solo&&timing.titleIn!=null){
      // the clash opens the film; a Miracle card's splash follows it
      const u=sequence.elapsed;
      if(u<(timing.miracleAt??timing.titleIn)&&!sequence.clash?.over){
        sequence.clash||={over:false};
        clashPose(sequence.clash,u,false);
        return;
      }
      if(sequence.clash&&!sequence.clash.over)endClash(sequence.clash);
    }
    // ── moose rebuild ── (a Moose film: both animals are placed by its shot table)
    if(timing.mfilm&&!sequence.finished&&actionElapsed>=0&&sequence.mfView){
      mfilms()?.stage(event,timing,attacker,defender,performance.now());
      paintCracks(cinematics.soloView(event,sequence.elapsed,nativeLength(event)),defender);return;
    }
    // Before a signature hit, hold weight low and settle into the pose.
    if(actionElapsed<0){
      if(attacker)bodyHalf(attacker);if(defender)bodyHalf(defender); // measured standing
      // (a Gold art plays before actionLead: the crush's boulder + pounding live here)
      if(timing.goldEnding==='crush'){
        const gv=cinematics.soloView(event,sequence.elapsed,nativeLength(event));
        paintPound(gv,attacker,defender,event.attacker===0?1:-1);
        if(gv?.gold?.phase==='pound')return;
      }
      const progress=Math.max(0,Math.min(1,
        (sequence.elapsed-timing.miracleLead)/Math.max(1,timing.focusLead)));
      if(attacker?.id==='bear'){
        const direction=event.attacker===0?1:-1;
        attacker.pivot.position.y=-.065*progress;
        attacker.orientation.rotation.z=direction*-.048*progress;
      }
      return;
    }
    // Keep planted victory footing. Do not overwrite its root position
    // after the native rear/victory clip has started.
    if(sequence.finished&&event.finished&&sequence.elapsed>=timing.victoryStart){
      if(attacker){
        // Absolute, bounded transform from timeline progress (no per-frame
        // drift): the winner really walks toward centre and the lens, so the
        // camera target that tracks victoryApproach() has a body to follow.
        const approach=cinematics.victoryApproach(sequence.elapsed-timing.victoryStart);
        const facing=event.attacker===0?1:-1;
        attacker.pivot.position.x=attacker.baseX+facing*approach.travel;
        attacker.pivot.position.z=approach.depth;
        // (orientation is left to victoryGesture: zeroing one Euler axis of
        // its leaned 90°-yaw quaternion is gimbal-locked and rolled the Bear.)
        attacker.pivot.position.y=attacker.victoryLift||0;
        attacker.pivot.rotation.set(0,-facing*approach.turn,0);
        // Moose rear-up: pitch the whole body nose-up about its hind feet.
        if(attacker.victoryRear>.001){
          const hindLocal=new THREE.Vector3(-facing*bodyHalf(attacker)*.8,0,0);
          attacker.pivot.updateMatrixWorld(true);
          const before=attacker.pivot.localToWorld(hindLocal.clone());
          attacker.pivot.rotateOnAxis(new THREE.Vector3(0,0,1),facing*attacker.victoryRear);
          attacker.pivot.updateMatrixWorld(true);
          const after=attacker.pivot.localToWorld(hindLocal.clone());
          attacker.pivot.position.add(before.sub(after));
        }
      }
      return;
    }
    const choreo=cinematics.blocking(event,sequence.elapsed,nativeLength(event));
    const direction=event.attacker===0?1:-1;
    const opposite=event.defender===0?-1:1;
    // Use a bounded offset from the beginning of each frame, never '+='.
    // Accumulating frame-by-frame movement caused visible skating/teleports.
    if(attacker){
      // keyframed animals (Moose, Shark) already placed their own travel in tick()
      const keyed=(attacker.id==='moose'&&attacker.proc)||(attacker.swim&&attacker.sproc);
      const source=keyed?attacker.pivot.position.x:attacker.baseX;
      attacker.pivot.position.x=source+direction*(choreo.attackerTravel*
        (attacker.id==='moose'||attacker.swim?.27:1)+(sequence.closeDist||0)*choreo.closing);
      if(attacker.id==='bear'){
        attacker.pivot.position.y=choreo.attackerLift;
        attacker.orientation.rotation.z=direction*choreo.attackerLean;
      }
    }
    const view=sequence.solo?cinematics.soloView(event,sequence.elapsed,nativeLength(event)):null;
    // the paid Bear's leap (cinematics LEAP_MS): up into the sky from its mark,
    // then down out of it onto the victim (the contact two-shot then places it)
    if(view?.leap&&attacker&&defender){
      const spot=defender.pivot.position.x-direction*(bodyHalf(attacker)+bodyHalf(defender));
      attacker.pivot.position.set(attacker.baseX+(spot-attacker.baseX)*view.leap.reach,view.leap.y,0);
      attacker.orientation.rotation.z=0;
    }
    // far crash watch: the attacker stands back on its own mark, on all fours,
    // looking out at the smoke (the camera frames it from its shoulder)
    if(view?.crash&&view.showAttacker&&attacker){
      attacker.pivot.position.set(attacker.baseX,0,0);attacker.orientation.rotation.z=0;
      // the distant explosion's stand shot: on all fours, turned toward the
      // lens with the smoke behind it (a cut, so the turn is never seen)
      if(view.crash.turn){
        if(!sequence.standing){sequence.standing=true;
          if(attacker.proc||attacker.sproc||attacker.procClip){resetApplied(attacker);attacker.proc=null;attacker.procElapsed=0;attacker.sproc=null;attacker.procClip=null;}
          attacker.currentKey=null;attacker.native('idle',0);}
        attacker.pivot.rotation.set(0,-direction*view.crash.turn,0);
      }
    }else if(sequence.standing&&attacker){sequence.standing=false;attacker.pivot.rotation.set(0,0,0);}
    // Contact two-shot: put the attacker's strike against the victim (a cut,
    // so the jump in position is never seen), for the hit-stop only.
    if(view?.contact&&attacker&&defender){
      // Place by the live skeletons, not body length: the attacker's leading
      // bone (+ snout/antler margin) stops at the victim's nearest bone
      // (+ its margin), so heads and antlers never sink into each other.
      const sa=cinematics.SOLO_SCALE?.[attacker.id]||1,sd=cinematics.SOLO_SCALE?.[defender.id]||1;
      // ── contact gap fix ── the victim first, ABSOLUTE from the film clock: its
      // mark + the blow's shove + the rake's push (soloView `driven`), the same
      // spot the combo's first beat starts from (comboView `base`), so it never
      // jumps into the knock-up. Set before the attacker is placed against it;
      // the defender reset at the end of applyBlocking leaves it alone now.
      defender.pivot.position.x=defender.baseX+direction*(view.driven||0)*sd;
      // ── end contact gap fix ──
      attacker.pivot.position.x=defender.pivot.position.x-direction*(bodyHalf(attacker)+bodyHalf(defender));
      attacker.pivot.position.z=0;
      // ── authored contact targets ── (fix) measure from THIS frame's pivot: the
      // bones' world matrices still held last frame's pivot, so the placement fed
      // back on itself one frame late (the attacker trailed its own placement)
      // (__arkNoTargets keeps the old placement exactly, lag included)
      if(ctOn()){attacker.pivot.updateWorldMatrix(true,true);defender.pivot.updateWorldMatrix(true,true);}
      // ── end authored contact targets ──
      // world x of the attacker's leading tip and the victim's nearest tip;
      // margins point along the attack direction (sign matters for slot 1)
      const front=extent(attacker,direction,'max')+direction*REACH[attacker.id]*sa;
      const near=extent(defender,direction,'min')-direction*REACH_D[defender.id]*sd;
      // the Shark's Tail Lash is a back flip that brings its TAIL down on the
      // victim (shark-action-core T: tail-down at contact), so its body centre
      // goes just PAST the victim's middle instead of its snout to the face
      const tailLash=attacker.swim&&sequence.event?.move==='T';
      attacker.pivot.position.x+=near-front;
      const frontX=attacker.pivot.position.x;
      if(tailLash)attacker.pivot.position.x=defender.pivot.position.x+direction*.5*sd;
      // ── authored contact targets ── (offset on top of the extent placement; the
      // Tail Lash keeps its own over-the-back placement)
      else ctApplyContact(event,attacker,defender,direction);
      // ── end authored contact targets ──
      // the victim snaps into a flinch: nose-up about its hind feet, shoved back
      // entering the victim shot: it closes the last stretch from the lens side
      if(view.enter!=null&&view.enter<1){const u=1-view.enter;attacker.pivot.position.x-=direction*(1.4*sa)*u*u;}
      // (bone-level flinch only: the pivot's nose-up tilt + shove that used to be
      // here were always undone by the defender reset, never rendered; the shove
      // and the rake's push are the absolute `driven` placement above, and the
      // attacker, placed against the victim, keeps on it as it is driven back)
      const fl=view.flinch||0;defender.flinchLevel=fl;
      // ── authored contact targets ── (keeps its solved spot on the victim instead of the blind push)
      if(ctOn()&&sequence.ct?.applied&&sequence.ct.keep!=null)attacker.pivot.position.x=sequence.ct.keep;
      // ── end authored contact targets ──
      // where the blow lands: between the leading bone and the victim's nearest bone, chest high
      const ca=leadPoint(attacker,direction,'max'),cd=leadPoint(defender,direction,'min');
      const back=tailLash?(defender.joint?.get('RigSpine2')||defender.joint?.get('RigChest')):null;
      sequence.contactPoint=back?back.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.35*sd,0)):ca.add(cd).multiplyScalar(.5);
      // ── authored contact targets ── the spark on the solved landing spot
      if(!tailLash&&ctOn()&&sequence.ct?.applied&&sequence.ct.point)sequence.contactPoint=sequence.ct.point.clone();
      // ── end authored contact targets ──
      // (the combo's blows land from the same spot)
      // (after a Tail Lash the rush's next blows come from in front of it again)
      sequence.contactX=tailLash?frontX:attacker.pivot.position.x;
    }else{if(defender)defender.flinchLevel=view?.combo?view.flinch||0:0;if(sequence)sequence.contactPoint=null;}
    // the combo: the attacker strikes again from where the first blow
    // landed; it gathers itself on its own mark in the fire void
    if(view?.pose&&attacker){
      attacker.pivot.position.set(attacker.baseX,view.pose.aY*(cinematics.SOLO_SCALE?.[attacker.id]||1),0);
      attacker.orientation.rotation.z=0;
    }
    if(view?.combo&&attacker){
      const c=view.combo,sc=(cinematics.SOLO_SCALE?.[attacker.id]||1);
      let ax=c.aAt==='mark'||sequence.contactX==null?attacker.baseX:sequence.contactX;
      // carried up: directly under the victim, which rides on top of it
      if(c.aAt==='under'&&defender&&view.launch)ax=defender.baseX+(view.launch.drift||0)-direction*.15;
      attacker.pivot.position.set(ax,(c.aY||0)*sc,0);
      attacker.orientation.rotation.z=0;
      // ── bear rebuild ── script films place the attacker themselves
      if(c.kind==='script'){attacker.pivot.position.set(attacker.baseX+direction*(c.aX||0),(c.aY||0)*sc,c.aZ||0);
        attacker.pivot.rotation.set(0,-direction*(c.aYaw||0),0);sequence.scriptPlaced=true;}
    }else if(sequence?.scriptPlaced&&attacker&&!view?.crash){sequence.scriptPlaced=false;attacker.pivot.rotation.set(0,0,0);}
    paintScriptRock(view); // (bear rebuild)
    // ── authored contact targets ── combo blows: the spark on the landing spot
    if(view?.combo&&attacker&&defender)ctComboBlow(event,view,timing,attacker,defender,direction);
    // ── end authored contact targets ──
    // Gold Change art: the victim jolts under each wave of the art
    if(view?.gold&&defender)defender.flinchLevel=view.flinch||0;
    paintCracks(view,defender);
    paintPound(view,attacker,defender,direction);
    if(defender&&view?.launch){
      const l=view.launch;
      if(!l.landed){
        // Thrown into the sky, tumbling about its body centre.
        const h=defender.spinCentre??.95*(cinematics.SOLO_SCALE?.[defender.id]||1),th=l.spin;
        // a swimmer is knocked out of its hover: the launch arc carries its
        // body, not body + hover (the Power blast threw the shark out of frame)
        const sink=defender.swim?window.NoahsSharkActionCore.HOVER:0;
        if(defender.swim){
          // A long body turned end over end stood the shark on its tail
          // (Nov 27 recordings): it spins about its own length instead, the
          // swim group's roll (centred on the body), nose dipping as it flies.
          defender.pivot.position.set(defender.baseX+l.drift,l.y-sink,l.z||0);
          defender.pivot.rotation.set(0,l.yaw||0,0);
          defender.swim.rotation.z+=th*(defender.slot===0?-1:1);
          defender.swim.rotation.x+=.22*Math.sin(Math.min(Math.PI,th));
        }else if(l.axis==='x'){
          // Roll about the body's OWN length, then turn the rolled body flat
          // (Euler 'YXZ': yaw outermost). With the default order the roll was
          // about the world X axis, which the yaw spin carried across the
          // body: Technique/Power launches ended sitting upright on the rump
          // or on the neck, then snapped flat at the landing (Nov 27 clips).
          const yw=l.yaw||0,s=h*Math.sin(th);
          defender.pivot.position.x=defender.baseX+l.drift-s*Math.sin(yw);
          defender.pivot.position.y=l.y-sink+h*(1-Math.cos(th));
          defender.pivot.position.z=-s*Math.cos(yw)+(l.z||0);defender.crashed=Boolean(l.z);
          defender.pivot.rotation.set(th,yw,0,'YXZ');
        }else{
          defender.pivot.position.x=defender.baseX+l.drift+h*Math.sin(th);
          defender.pivot.position.y=l.y-sink+h*(1-Math.cos(th));
          defender.pivot.position.z=0;
          defender.pivot.rotation.set(0,0,th);
        }
      }else{
        // Landed on its feet in the arena wide, a short bounce, then its reaction.
        defender.pivot.position.x=defender.baseX+l.drift;
        defender.pivot.position.y=l.y;defender.pivot.position.z=0;
        defender.pivot.rotation.set(0,0,0,'XYZ');
      }
      return;
    }
    if(defender&&sequence.solo){defender.pivot.position.y=0;defender.pivot.rotation.z=0;
      // back from a far crash: off the rocks, upright, on its own line
      if(defender.crashed){defender.pivot.position.z=0;defender.pivot.rotation.set(0,0,0,'XYZ');defender.crashed=false;}}
    if(defender&&sequence.contact){
      // (not in a film's contact beat: the victim's `driven` placement above is
      // the rendered one there; resetting it here undid the push, so the victim
      // jumped ~0.9 m back at the combo's first frame — the contact gap)
      if(!view?.contact)defender.pivot.position.x=defender.baseX+opposite*
        (event.knockout?choreo.defenderKnock:choreo.defenderTravel);
      // Native hit and knockout clips remain the primary reaction.
      if(!event.knockout&&defender.id==='bear')
        defender.orientation.rotation.z=opposite*choreo.defenderLean;
    }
  }
  // While the ATTACK! (power) reels spin, the arcade cuts between close-ups
  // of each animal growling at the lens: wide for 0.7 s, then 1.5 s each.
  let spinKey='',spinAt=0,spinFeature=null;
  // ── round flow ──
  let wideKey=null;
  const SPIN_MS=1720,WIDE_KEY=1.2,WIDE_DRIFT=.3,WIDE_DRIFT_S=11;
  // the one wide side shot (cinematics WIDE_CAM: reels, clash, return)
  function wideOf(){return cinematics?.wideCam?.()||{y:2.9,z:9.0,targetY:.45};}
  // ── end round flow ──
  function spinCamera(){
    spinFeature=null;
    const st=window.NoahsCombat?.getState?.();
    if(!st||st.phase!=='POWER'||screen()!=='BATTLE_PLAY'||bearReview||!actors[0]?.model||!actors[1]?.model)return null;
    const key=[st.session?.bout,st.round,st.tieCharge].join(':'),now=performance.now();
    if(key!==spinKey){spinKey=key;spinAt=now;}
    // a tie's clash holds the low side view; the close-ups start after it
    if(tieClash&&!tieClash.over){spinAt=now;const Wd=wideOf();return {x:0,y:Wd.y,z:Wd.z,targetX:0,targetY:Wd.targetY,zoom:1,shot:'tieclash'};}
    const t=now-spinAt,hold=window.__arkSpinHold; // (dev/render hook: freeze a close-up)
    // (measured 2026-12-17: the close-ups start as soon as the power reels do
    // and hold 1.70-1.73 s each, no wide first: Brown Bear 15.53/17.23 s,
    // 36.47/38.20 s, 77.43/79.17 s, 114.63/116.33 s)
    const SPIN=SPIN_MS;
    // ── round flow ── one close-up each, then the wide again until the reels
    // stop (the arcade never comes back for a third: Brown Bear 19.0 s,
    // 39.87 s, 80.8 s)
    if(!hold&&t>=2*SPIN)return null;
    const k=hold?hold.k:Math.floor(t/SPIN)%2,age=hold?hold.age:t%SPIN;
    const actor=actors[k],H=cinematics.SOLO_SCALE?.[actor.id]||1,X=k===0?-2.02:2.02,f=k===0?1:-1;
    spinFeature={actor,age};
    // 3/4 front at head height, the roaring head and chest filling the frame
    // (the arcade's spin close-ups): aimed at the live head bone
    const head=actor.joint?.get?.('RigHead')?.getWorldPosition(new THREE.Vector3());
    const hx=Number.isFinite(head?.x)?head.x:X+f*.9*H,hy=Number.isFinite(head?.y)?head.y:1.25*H;
    const far=actor.id==='moose'?1.05:1; // a touch of room for the antlers (the arcade crops them)
    return {x:hx+f*2.3*H*far,y:hy-.1*H+(far-1)*.6,z:2.6*H*far,targetX:hx-f*.35*H,targetY:hy-.28*H+(far-1)*.5,zoom:1,beat:'SPIN',shot:'spin'+k};
  }
  function applyCamera(dt){
    if(!camera||!THREE||!cameraLook)return;
    const live=window.NoahsCinematics?.getState();
    // One clock for the camera and the bodies: the overlay's clock runs a
    // frame behind the 3D sequence, so on every cut the camera showed one
    // frame of the old shot with the new pose (the Moose "sliding off
    // screen" after the get-up, the belly frame before the lying pose).
    const own=sequence?.event&&(!live?.event||live.event.key===sequence.event.key);
    const event=own?sequence.event:live?.event||sequence?.event;
    const time=own?sequence.elapsed??0:live?.elapsed??sequence?.elapsed??0;
    const wants=(!reduced()&&event&&cinematics)?
      cinematics.camera(event,time,nativeLength(event)):(!reduced()?spinCamera():null);
    const fit=layout?.scale?.x??1;
    const focusX=(wants?.targetX??0)*fit;
    // Camera azimuth must survive portrait-stage scaling. Scaling the
    // camera's orbit offset by .27 made all four angles indistinguishable.
    // ── round flow ── the arcade's wide looks down on the animals from close
    // in, and is never locked off: it drifts a little along the line of the
    // two animals while the reels turn (Brown Bear 11.4-15.4 s)
    const Wd=wideOf();
    const drift=!wants&&!reduced()&&!window.__arkNoDrift?WIDE_DRIFT*Math.sin(performance.now()/1000*2*Math.PI/WIDE_DRIFT_S):0;
    const x=focusX+((wants?.x??0)-(wants?.targetX??0))+drift;
    const y=wants?.y??Wd.y,z=wants?.z??Wd.z;
    const focusY=(wants?.targetY??Wd.targetY)*fit;
    if(wideKey){
      // (also the over-the-shoulder watch after a far crash: the attacker's
      // back was a black slab across a third of the frame)
      const on=!wants||wants.shot==='clash'||wants.shot==='tieclash'||wants.shot==='returnWide'||wants.shot==='clashIntro'||wants.shot==='watch'||wants.shot==='soloRise'||wants.shot==='soloRear'||wants.shot==='showcase'||wants.beat==='SPIN'; // (head-on shots: the front was in its own shadow)
      const lvl=on?(Number.isFinite(window.__arkWideKey)?window.__arkWideKey:WIDE_KEY):0;
      wideKey.intensity+=(lvl-wideKey.intensity)*(on?Math.min(1,dt*8):1);
      // it shines from the lens: along the view, a little above it
      if(on)wideKey.position.set(x-focusX,y-focusY+2.6,z-(wants?.targetZ??0));
    }
    // ── end round flow ──
    const wanted=new THREE.Vector3(x,y,z);
    const focus=new THREE.Vector3(focusX,focusY,wants?.targetZ??0);
    const key=event?.key+':'+(wants?.shot||'wide');
    if(key!==lastCameraShot||wants?.snap){
      // A real movie cut changes viewing direction in a single frame.
      // Interpolating between the front/reverse/overhead camera positions
      // made the 'four angles' read as the same continuous profile shot.
      camera.position.copy(wanted);
      cameraLook.copy(focus);
      if(camera.zoom!==(wants?.zoom??1)){
        camera.zoom=wants?.zoom??1;
        camera.updateProjectionMatrix();
      }
      lastCameraShot=key;
    }else{
      const alpha=1-Math.exp(-Math.max(dt,1/120)*7);
      camera.position.lerp(wanted,alpha);
      cameraLook.lerp(focus,alpha);
      const zoom=wants?.zoom??1;
      if(Math.abs(camera.zoom-zoom)>.00005){
        camera.zoom+=alpha*(zoom-camera.zoom);
        camera.updateProjectionMatrix();
      }
    }
    camera.lookAt(cameraLook);
    if(filmCamera){
      filmCamera.position.copy(camera.position);
      filmCamera.lookAt(cameraLook);
      const fit=Math.max(.27,layout?.scale?.x||1);
      const heroFactor=Math.min(1.75,1/fit);
      filmCamera.zoom=Math.min(2.2,(wants?.zoom??1)*heroFactor);
      filmCamera.updateProjectionMatrix();
      if(wants?.shot==='contact'||wants?.contactShake){
        if(wants.shot==='contact')applyContact(event);
        const k=wants.shake||0,sc=cinematics.SOLO_SCALE?.[actors[event.defender]?.id]||1;
        if(k){const right=new THREE.Vector3(1,0,0).applyQuaternion(filmCamera.quaternion);
          filmCamera.position.addScaledVector(right,.11*k*sc);filmCamera.position.y+=.07*k*sc*(wants.slam?3:1);}
      }
      else if(wants?.lunge>0)applyLunge(event,wants.lunge);
      if(clashImpact>0&&(wants?.shot==='clash'||wants?.shot==='tieclash')&&!reduced()){
        const right=new THREE.Vector3(1,0,0).applyQuaternion(filmCamera.quaternion);
        filmCamera.position.addScaledVector(right,.06*clashImpact*Math.sin(performance.now()/16));
        filmCamera.position.y+=.05*clashImpact;
      }
      if(wants?.angle&&!reduced())filmCamera.rotateZ(wants.angle);
      if(wants?.beat==='VICTORY')fitVictoryInFrame(event,wants);
      applyThump(sequence?.elapsed??0);
      applyEngulf(event,time);
      paintFlightSun(own?event:null);
    }
  }
  // Short, decaying camera shake plus a ground dust ring when a knocked-out
  // animal hits the floor. Deterministic in sequence time; off for reduced motion.
  // A brown dirt plume (soft puffs that billow up and drift) with a few
  // clods thrown out, instead of the old flat ring of glowing dots.
  let dirt=null;
  function puffTexture(){
    const S=64,c=document.createElement('canvas');c.width=c.height=S;
    const g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data;
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const blobs=Array.from({length:9},()=>[16+rnd()*32,16+rnd()*32,6+rnd()*10]);
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){
      let a=0;for(const [bx,by,br] of blobs)a=Math.max(a,1-Math.hypot(x-bx,y-by)/br);
      const edge=Math.max(0,1-Math.hypot(x-32,y-32)/31);
      const o=(y*S+x)*4,shade=.75+.25*(1-y/S);
      d[o]=255*shade;d[o+1]=255*shade;d[o+2]=255*shade;d[o+3]=Math.min(1,a*1.4)*edge*255;
    }
    g.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);
    if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  // The dust explosion that swallows the victim on the heaviest combo blows
  // (cinematics comboView().engulf = ms since the blow): dense tan puffs all
  // round its body, in front of it too, so it is hidden while the numbers burst
  // on the cloud, then thinning out (arcade 335.27-335.73 s).
  // The quake's warning: dark fissures spreading over the ground under the
  // victim in the second half of its dread beat (cinematics quake `dread.crack`),
  // a low rumble once they start (arcade 415-416 s).
  // The Bear's Gold art crush (cinematics GOLD_CRUSH): a big dark boulder
  // pins the victim and the golden bear rides on top, rearing and slamming
  // down on each stomp (`gold.stomp`); the boulder is gone at the burst.
  // The thrown victim as a silhouette against the sun (2026-12-18 reference
  // pass, arcade 43.6-44.2 / 91.1-92.35 s): a soft warm disc far behind it on
  // the line from the lens, so the body (drawn first, opaque) cuts it. The
  // radial speed lines and the lens ring are the DOM overlay's (`.ark-flight`).
  let flightSun=null;
  function sunTexture(){
    const S=128,c=document.createElement('canvas');c.width=c.height=S;
    const g=c.getContext('2d'),r=g.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
    r.addColorStop(0,'rgba(255,252,240,1)');r.addColorStop(.3,'rgba(255,246,222,1)');
    r.addColorStop(.36,'rgba(255,222,160,.8)');r.addColorStop(.55,'rgba(255,186,110,.25)');
    r.addColorStop(1,'rgba(255,160,80,0)');
    g.fillStyle=r;g.fillRect(0,0,S,S);
    const t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  function ensureFlightSun(){
    if(flightSun||!THREE||!scene)return flightSun;
    flightSun=new THREE.Sprite(new THREE.SpriteMaterial({map:sunTexture(),transparent:true,depthWrite:false,
      depthTest:true,fog:false,toneMapped:false,opacity:0}));
    flightSun.name='ArkFlightSun';flightSun.visible=false;flightSun.renderOrder=-1;scene.add(flightSun);
    return flightSun;
  }
  // ── victim silhouette in the flight shot ── the sky shot holds only the sky
  // and the thrown victim; seen from below against the sun the arcade's victim
  // is a DARK shape (pyfDUI6MCqE 54.6-55.6 s, lDg1uRG3rrM 139-139.9 s). Ours
  // was lit from below by the hemisphere's ground bounce: the Moose's pale
  // belly and legs washed to cream. The three arena lights are dimmed with
  // the flight level and put back when it ends (`window.__arkFlightDim` 0..1).
  let flightDimOn=false;
  function flightDim(k){
    if(!hemiLight||!sunLight||!fillLight)return;
    if(k<=0&&!flightDimOn)return;
    const L=forestRoot?.userData?.light||{},h=L.hemi||lightBase?.hemi,su=L.sun||lightBase?.sun,f=L.fill||lightBase?.fill;
    if(!h||!su||!f)return;
    const D=Number.isFinite(window.__arkFlightDim)?window.__arkFlightDim:.5,m=1-D*Math.max(0,Math.min(1,k));
    hemiLight.intensity=h[2]*m;sunLight.intensity=su[1]*m;fillLight.intensity=f[1]*m;
    flightDimOn=k>0;
  }
  function paintFlightSun(event){
    const k=reduced()||window.__arkNoFlightSun?0:(lastSoloView?.flight||0);
    const d=k>0&&event?actors[event.defender]:null;
    flightDim(d&&filmCamera?k:0);
    if(!d||!filmCamera){if(flightSun)flightSun.visible=false;return;}
    const sun=ensureFlightSun();if(!sun)return;
    const c=d.joint?.get('RigSpine2')||d.joint?.get('RigChest');
    const sc=cinematics.SOLO_SCALE?.[d.id]||1;
    const at=c?c.getWorldPosition(new THREE.Vector3()):d.pivot.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.9*sc,0));
    const dir=at.sub(filmCamera.position).normalize(),up=new THREE.Vector3(0,1,0).applyQuaternion(filmCamera.quaternion);
    // far behind it, a touch high: the body crosses the lower half of the disc
    sun.position.copy(filmCamera.position).addScaledVector(dir,46).addScaledVector(up,1.4);
    sun.scale.setScalar(13);sun.material.opacity=k;sun.visible=true;
  }
  // ── bear rebuild ── the boulder of the Bear's Special (cinematics scriptView
  // `script.rock`: centre, radius, spin): one sculpted rock, world placed
  // a boulder that reads as stone: fine noise-displaced mesh, smooth normals, its own
  // darkened hollows (vertex colours) and a grit + strata texture (2026-12-25: the
  // flat-shaded low-poly rock read as a paper model)
  let rockGrit=null;
  function sculptedRock(seed,color,emissive=0){
    const AS=window.NoahsArtStage,geo=AS?.rockGeometry?AS.rockGeometry(THREE,seed,4):new THREE.IcosahedronGeometry(1,4);
    geo.computeVertexNormals();
    {// the icosphere is not indexed, so its normals are per face: average them per position
      const P=geo.attributes.position,N=geo.attributes.normal,acc=new Map(),key=i=>`${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
      for(let i=0;i<P.count;i++){const k=key(i),a=acc.get(k)||[0,0,0];a[0]+=N.getX(i);a[1]+=N.getY(i);a[2]+=N.getZ(i);acc.set(k,a);}
      for(let i=0;i<P.count;i++){const a=acc.get(key(i)),l=Math.hypot(a[0],a[1],a[2])||1;N.setXYZ(i,a[0]/l,a[1]/l,a[2]/l);}
      N.needsUpdate=true;}
    if(!rockGrit){
      const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
      g.fillStyle='#b9b0a4';g.fillRect(0,0,256,256);let q=seed*9301+49297;const R=()=>(q=(q*9301+49297)%233280)/233280;
      for(let i=0;i<5200;i++){const v=110+Math.floor(R()*120);g.fillStyle=`rgba(${v},${v-6},${v-14},${.18+R()*.3})`;const w=1+R()*3;g.fillRect(R()*256,R()*256,w,w*(.6+R()));}
      for(let i=0;i<14;i++){g.strokeStyle=`rgba(60,52,44,${.12+R()*.2})`;g.lineWidth=.6+R()*1.6;g.beginPath();let x=R()*256,y=R()*256;g.moveTo(x,y);
        for(let k=0;k<6;k++){x+=(R()-.5)*70;y+=(R()-.3)*34;g.lineTo(x,y);}g.stroke();}
      rockGrit=new THREE.CanvasTexture(c);rockGrit.wrapS=rockGrit.wrapT=THREE.RepeatWrapping;rockGrit.repeat.set(3,3);rockGrit.colorSpace=THREE.SRGBColorSpace;
    }
    return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,emissive,map:geo.attributes.uv?rockGrit:null,vertexColors:Boolean(geo.attributes.color),roughness:.94,metalness:0}));
  }
  let scriptRock=null;
  function ensureScriptRock(){
    if(scriptRock||!THREE||!scene)return scriptRock;
    scriptRock=sculptedRock(977,0xa3978a,0x241f1a);
    scriptRock.castShadow=true;scriptRock.receiveShadow=true;scriptRock.name='ArkScriptRock';scriptRock.visible=false;
    (layout||scene).add(scriptRock);return scriptRock;
  }
  function paintScriptRock(view){
    const r=view?.script?.rock;
    if(!r||!r.on){if(scriptRock)scriptRock.visible=false;return;}
    const m=ensureScriptRock();if(!m)return;
    m.visible=true;m.position.set(r.x,r.y,r.z||0);m.scale.set(r.r*1.12,r.r*.92,r.r);
    m.rotation.set(.3+.6*(r.spin||0),.5*(r.spin||0),(r.spin||0));
  }
  // ── end bear rebuild ──
  let poundRock=null;
  function paintPound(view,attacker,defender,direction){
    const g=view?.gold,on=g?.ending==='crush'&&g.phase==='pound'&&attacker&&defender;
    if(!on){if(poundRock?.visible){poundRock.visible=false;attacker?.pivot.rotation.set(0,0,0);}return;}
    if(!poundRock){
      poundRock=sculptedRock(131,0x6e655c);
      poundRock.castShadow=true;poundRock.receiveShadow=true;poundRock.name='ArkPoundRock';
      (layout||scene).add(poundRock);
    }
    const sd=cinematics.SOLO_SCALE?.[defender.id]||1,sa=cinematics.SOLO_SCALE?.[attacker.id]||1;
    const r=1.05*Math.max(sd,.9),x=defender.pivot.position.x;
    poundRock.visible=true;poundRock.scale.set(r*1.15,r*.82,r);poundRock.position.set(x,r*.62,0);
    // rear up, then slam down onto the stomp (p = 0 at each landing)
    const E=cinematics.STOMP||{first:450,every:680};
    const L=g.local||0,p=(((L-E.first)%E.every)+E.every)%E.every/E.every;
    const a=p<.65?.5*(p/.65)*(2-p/.65):.5*(1-Math.pow((p-.65)/.35,2));
    attacker.pivot.position.set(x-direction*.2*sa,r*1.32+.18*a*sa,0);
    attacker.pivot.rotation.set(0,0,direction*a);
  }
  let cracks=null;
  function crackTexture(){
    const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
    let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    g.lineCap='round';g.strokeStyle='rgba(28,18,10,1)';
    const branch=(x,y,a,len,w,depth)=>{
      let px=x,py=y;
      for(let i=0;i<len;i++){a+=(rnd()-.5)*.7;const nx=px+Math.cos(a)*7,ny=py+Math.sin(a)*7;
        g.lineWidth=w*(1-i/len)+.6;g.beginPath();g.moveTo(px,py);g.lineTo(nx,ny);g.stroke();px=nx;py=ny;
        if(depth<2&&rnd()<.12)branch(px,py,a+(rnd()<.5?-1:1)*(.5+rnd()*.6),len*.5|0,w*.6,depth+1);}
    };
    // (bold: at 4.5 px the first render's fissures read as faint scratches)
    g.strokeStyle='rgba(60,44,30,.55)';for(let k=0;k<7;k++){seed=11+k*97;branch(S/2,S/2,k/7*Math.PI*2+.2,16,16,1);}
    g.strokeStyle='rgba(22,14,8,1)';for(let k=0;k<7;k++){seed=11+k*97;branch(S/2,S/2,k/7*Math.PI*2+.2,16,9,1);}
    const t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  function paintCracks(view,defender){
    if(!THREE||!scene)return;
    const k=view?.dread?.crack||0;
    if(!k||!defender||reduced()){if(cracks)cracks.visible=false;if(sequence&&!view?.dread)sequence.rumbled=false;return;}
    if(!cracks){
      cracks=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:crackTexture(),transparent:true,depthWrite:false,
        polygonOffset:true,polygonOffsetFactor:-2}));
      cracks.rotation.x=-Math.PI/2;cracks.renderOrder=3;scene.add(cracks);
    }
    const sc=cinematics.SOLO_SCALE?.[defender.id]||1;
    cracks.position.set(defender.pivot.position.x,.02,0);
    // (a crater is a smaller, softer ring of cracks: seen from high above, the
    // quake's full spread read as black tentacles)
    const crater=Boolean(view?.crash&&!view?.dread?.rumble&&view?.dread?.k===1);
    cracks.scale.setScalar((crater?1.0+1.4*k:1.2+3.2*k)*sc);cracks.material.opacity=Math.min(crater?.7:1,k*1.6);cracks.visible=true;
    if(sequence&&!sequence.rumbled){sequence.rumbled=true;window.NoahsAudio?.cue('miracleRumble');}
  }
  let engulfPuffs=null;
  function applyEngulf(event,time){
    if(!THREE||!scene)return;
    const view=event&&sequence?.solo&&sequence.event===event?cinematics.soloView?.(event,time,nativeLength(event)):null;
    const age=view?.engulf,live=age!=null&&!reduced();
    if(!live){if(engulfPuffs)for(const sp of engulfPuffs)sp.visible=false;return;}
    if(!engulfPuffs){
      const tex=puffTexture();engulfPuffs=[];
      for(let i=0;i<34;i++){
        const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,
          color:[0xb9a588,0xa8957a,0xc8b89c,0x9c8a70][i%4]}));
        const u=(i+.5)/34,phi=Math.acos(1-2*u),th=i*2.399963;
        sp.userData={dx:Math.sin(phi)*Math.cos(th),dy:Math.cos(phi),dz:Math.sin(phi)*Math.sin(th),s:.7+((i*41)%9)/9,rot:i*1.7};
        sp.visible=false;sp.renderOrder=7;scene.add(sp);engulfPuffs.push(sp);
      }
    }
    const d=actors[event.defender];if(!d?.model)return;
    const sc=cinematics.SOLO_SCALE?.[d.id]||1;
    // the cloud stays where the blow landed: the victim is thrown out of it
    const key=event.key+':'+Math.round(time-age);
    if(engulfPuffs.key!==key){engulfPuffs.key=key;
      engulfPuffs.at=(d.joint?.get('RigChest')||d.joint?.get('RigPelvis')||d.pivot).getWorldPosition(new THREE.Vector3());}
    const c=engulfPuffs.at;
    const t=age/1000,grow=1-Math.exp(-t*7),fade=age<40?age/40:age<360?1:Math.max(0,1-(age-360)/290);
    for(const sp of engulfPuffs){
      const u=sp.userData,R=(.45+1.05*grow)*sc*u.s;
      // biased toward the lens (+z) so the cloud covers the body, not just rings it
      sp.position.set(c.x+u.dx*R,c.y+u.dy*R*.7+.35*sc*t,c.z+(u.dz*.8+.55)*R);
      sp.scale.setScalar((.9+.9*grow)*sc*u.s);
      sp.material.opacity=.97*fade;sp.material.rotation=u.rot+t*.6;sp.visible=true;
    }
  }
  function applyThump(time){
    const at=sequence?.thumpAt;
    const age=at==null?Infinity:time-at;
    if(!dirt&&THREE&&scene){
      const tex=puffTexture();dirt=[];
      for(let i=0;i<40;i++){
        const clod=i>=30;
        const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,
          color:clod?0x3e2e1f:[0x7a6248,0x8c7356,0x6b5640,0x9a8466][i%4]}));
        const a=i*2.399963,r=(i%5)/5;
        sp.userData={a,r,clod,up:.6+((i*37)%11)/11,spread:.5+((i*53)%13)/13};
        sp.visible=false;sp.renderOrder=6;scene.add(sp);dirt.push(sp);
      }
    }
    const live=age>=0&&age<1300&&!reduced()&&!sequence?.noDirt;
    const scale=(sequence&&cinematics.SOLO_SCALE?.[actors[sequence.event.defender]?.id])||1;
    for(const sp of dirt||[]){
      if(!live){sp.visible=false;continue;}
      const d=sp.userData,t=age/1000;
      if(d.clod){
        const vx=Math.cos(d.a)*1.6*d.spread,vy=2.6+1.8*d.up;
        sp.position.set(sequence.thumpX+vx*t,Math.max(.02,.2+vy*t-4.9*t*t),Math.sin(d.a)*.8*d.spread*t);
        sp.scale.setScalar(.09+.05*d.spread);
        sp.material.opacity=t<.9?1:Math.max(0,1-(t-.9)*4);
      }else{
        // A narrow spray thrown up beside the body (the reference's column
        // of dirt), small puffs that thin out, not a smear over the victim.
        const grow=1-Math.exp(-t*3.6),side=(d.r<.5?-1:1);
        sp.position.set(sequence.thumpX+side*(.55+.5*d.spread)*scale+Math.cos(d.a)*.25*grow,
          (.1+(1.2+1.6*d.up)*grow)*scale,(.35+.3*Math.sin(d.a))*scale);
        sp.scale.setScalar((.28+.75*grow*d.spread)*scale);
        sp.material.opacity=.95*Math.min(1,age/30)*Math.exp(-Math.max(0,t-.3)*2.4);
        sp.material.rotation=d.a+t*.4*(d.r-.5);
      }
      sp.visible=true;
    }
    if(live&&age<420){
      const k=.075*Math.exp(-age/130);
      filmCamera.position.y+=k*Math.sin(age*.11);
      filmCamera.position.x+=k*.6*Math.sin(age*.083+1.3);
    }
  }
  // The strike ends with the attacker driving its face into the lens: dolly
  // from the shot's framing to just in front of the live head bone.
  // Snout / antler reach beyond the last bone (attacker front, victim near side).
  const REACH={bear:.28,moose:.45,shark:.16},REACH_D={bear:.18,moose:.32,shark:.12};
  function bonePositions(actor){
    actor.model.updateMatrixWorld(true);
    const out=[];for(const b of actor.extentBones||actor.joint?.values?.()||[])out.push(b.getWorldPosition(new THREE.Vector3()));
    if(!out.length)out.push(actor.pivot.getWorldPosition(new THREE.Vector3()));
    return out;
  }
  function extent(actor,dir,which){
    const xs=bonePositions(actor).map(p=>p.x*dir);
    return (which==='max'?Math.max(...xs):Math.min(...xs))*dir;
  }
  function leadPoint(actor,dir,which){
    const pts=bonePositions(actor);let best=pts[0];
    for(const p of pts)if(which==='max'?p.x*dir>best.x*dir:p.x*dir<best.x*dir)best=p;
    return best.clone();
  }
  // ── authored contact targets ── (src/contact-targets-core.js)
  // Each move's strike part (paw / jaws / antlers / hooves / tail) lands on an
  // authored spot of the victim (neck / shoulder / chest / back ...) instead of
  // wherever the clip's leading bone happens to be. Parts are surfaces of the
  // skinned mesh (vertices mostly bound to the part's bones; the Moose's
  // antlers are a rigid mesh on RigHead), sampled once per actor (≤300 points
  // each) in bone space and moved with the live bones. Dev:
  // window.__arkNoTargets = old extent placement; window.__arkTargetDebug =
  // markers at the strike tip (red) and the landing spot (green).
  const CT=window.NoahsContactTargets;
  const ctOn=()=>Boolean(CT)&&!window.__arkNoTargets;
  function ctParts(actor){
    if(actor.ctParts)return actor.ctParts;
    const table=CT?.PARTS?.[actor.id]||{},out={},meshes=[];
    actor.model.updateMatrixWorld(true);
    actor.model.traverse(o=>{if(o.isMesh&&!/^(MouthBag|ArkInk|ArkGlow)$/.test(o.name))meshes.push(o);});
    for(const [name,part] of Object.entries(table)){
      const pts=[];
      if(part.mesh){
        const m=meshes.find(o=>o.name===part.mesh&&!o.isSkinnedMesh);
        if(m){const P=m.geometry.attributes.position,step=Math.max(1,Math.floor(P.count/300));
          for(let i=0;i<P.count;i+=step)pts.push({obj:m,skin:null,local:new THREE.Vector3().fromBufferAttribute(P,i)});}
      }else{
        const want=new Set(part.bones);
        for(const m of meshes){
          const g=m.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
          if(!m.isSkinnedMesh||!SI||!SW)continue;
          const idx=[];
          for(let i=0;i<P.count;i++){let bj=0,bw=-1;
            for(let k=0;k<4;k++){const w=SW.getComponent(i,k);if(w>bw){bw=w;bj=SI.getComponent(i,k);}}
            if(want.has(m.skeleton.bones[bj]?.name))idx.push(i,bj);}
          const n=idx.length/2,step=Math.max(1,Math.floor(n/300));
          for(let j=0;j<n;j+=step){const i=idx[2*j],bj=idx[2*j+1];
            pts.push({obj:m.skeleton.bones[bj],skin:m,local:new THREE.Vector3().fromBufferAttribute(P,i)
              .applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[bj])});}
        }
      }
      out[name]={pts,ref:actor.joint.get(part.ref)||null};
    }
    return (actor.ctParts=out);
  }
  function ctWorld(part){
    const out=[],cache=new Map();
    for(const p of part?.pts||[]){
      let M=cache.get(p.obj);
      // attached skins (the FBX/GLB rigs) render at bone.matrixWorld × local: their
      // bindMatrixInverse only refreshes in updateMatrixWorld(), so never trust it here
      if(!M){M=p.skin&&p.skin.bindMode!=='attached'?new THREE.Matrix4().multiplyMatrices(p.skin.matrixWorld,p.skin.bindMatrixInverse).multiply(p.obj.matrixWorld):p.obj.matrixWorld;cache.set(p.obj,M);}
      const v=p.local.clone().applyMatrix4(M);out.push({x:v.x,y:v.y,z:v.z});
    }
    if(!out.length&&part?.ref){const v=part.ref.getWorldPosition(new THREE.Vector3());out.push({x:v.x,y:v.y,z:v.z});}
    return out;
  }
  // the body masses for the separation guard: head / neck / chest skin (≤100
  // points each), or the core bones when no surface can be sampled
  function ctCore(actor,names=CT.GUARD_PARTS){
    const parts=ctParts(actor),out=[];
    for(const name of names||[]){const pts=ctWorld(parts[name]),step=Math.max(1,Math.ceil(pts.length/100));
      for(let i=0;i<pts.length;i+=step)out.push(pts[i]);}
    if(out.length>8)return out;
    return (CT.CORE[actor.id]||[]).map(n=>actor.joint.get(n)).filter(Boolean)
      .map(b=>{const v=b.getWorldPosition(new THREE.Vector3());return {x:v.x,y:v.y,z:v.z};});
  }
  // Solve one blow on the live rigs (no rig is moved): the offset to add to the
  // attacker's current pivot, the strike tip and the landing spot.
  function ctSolve(attacker,defender,move,dir,spec){
    const s=spec||CT?.spec(attacker.id,move,defender.id);
    if(!s||!attacker?.model||!defender?.model)return null;
    // whole chain (pivot → orientation → model): the pivot was just moved this frame
    attacker.pivot.updateWorldMatrix(true,true);defender.pivot.updateWorldMatrix(true,true);
    const A=ctParts(attacker),D=ctParts(defender);
    const parts=s.strike.map(p=>({name:p.name,points:ctWorld(A[p.name])}));
    const sa=cinematics.SOLO_SCALE?.[attacker.id]||1,sd=cinematics.SOLO_SCALE?.[defender.id]||1;
    const r=CT.place({parts,targetPoints:ctWorld(D[s.target.name]),dir,sink:s.sink,scale:sa,victimScale:sd,limits:s.limits,
      cores:{attacker:ctCore(attacker,s.guard),victim:ctCore(defender)}});
    let ref=D[s.target.name]?.ref||null,spark=r.spot;
    // when the guard or the limits leave the strike well short of its spot,
    // the spark goes where the strike actually meets the victim (its nearest
    // skin point), not on a spot the blow never reached
    if(r.tip&&r.spot&&r.gapAfter>.35*sd){
      const at={x:r.tip.x+r.offset.x,y:r.tip.y+r.offset.y,z:r.tip.z+r.offset.z};let best=Infinity;
      for(const name of [s.target.name,...(CT.GUARD_PARTS||[])])for(const p of ctWorld(D[name])){
        const d=Math.hypot(p.x-at.x,p.y-at.y,p.z-at.z);if(d<best&&D[name]?.ref){best=d;spark=p;ref=D[name].ref;}}
    }
    const spotLocal=spark&&ref?ref.worldToLocal(new THREE.Vector3(spark.x,spark.y,spark.z)):null;
    return {...r,spec:s,ref,spotLocal,move,spark};
  }
  // The contact two-shot: solved once at the contact frame (until then, while
  // the attacker's clip is held entering the victim shot, every frame), then
  // the same offset rides on top of the old per-frame placement through the
  // pressure beat. Runs before the victim's flinch is applied (applyBlocking
  // resets the defender's pivot later in the frame: this is the rendered pose).
  function ctApplyContact(event,attacker,defender,dir){
    if(!CT||!THREE||!sequence)return;
    const measure=ctOn()||window.__arkTargetDebug||window.__arkTargetMeasure;
    if(!measure){sequence.ct=null;return;}
    let r=sequence.ct?.key===event.key&&sequence.ct.frozen?sequence.ct:null;
    if(!r){
      // (the paid Bear's take has its own striking parts: keyed by its clip)
      const pc=cinematics.premiumFilm?.(event)?.clip;
      const s=ctSolve(attacker,defender,pc&&CT?.spec(attacker.id,pc,defender.id)?pc:event.move,dir);
      if(!s){sequence.ct=null;return;}
      r={...s,key:event.key,frozen:Boolean(sequence.contact),applied:ctOn()&&s.ok};
      sequence.ct=r;
    }
    if(r.applied){
      if(r.absX==null){
        // solved pivot, absolute (no per-frame re-measure: the limb moves, the body doesn't skate)
        r.absX=attacker.pivot.position.x+r.offset.x;r.absZ=attacker.pivot.position.z+r.offset.z;
        r.defX=defender.pivot.position.x;
      }
      if(!r.frozen){attacker.pivot.position.x+=r.offset.x;attacker.pivot.position.z+=r.offset.z;r.absX=null;r.keep=null;}
      else{
        // through the pressure beat it keeps on the victim as the victim is driven back
        r.keep=r.absX+(defender.pivot.position.x-r.defX);
        attacker.pivot.position.x=r.keep;attacker.pivot.position.z=r.absZ;
        // the clips keep moving through the pressure beat: never let the
        // heads/chests sink in (backs off along the approach, absolute per frame)
        const sa=cinematics.SOLO_SCALE?.[attacker.id]||1,sd=cinematics.SOLO_SCALE?.[defender.id]||1;
        attacker.pivot.updateWorldMatrix(true,true);defender.pivot.updateWorldMatrix(true,true);
        const thin=pts=>pts.filter((p,i)=>i%3===0);
        const t=CT.backOff({attackerCore:thin(ctCore(attacker,r.spec?.guard)),victimCore:thin(ctCore(defender)),dir,scale:(sa+sd)/2});
        if(t){r.keep-=dir*t;attacker.pivot.position.x=r.keep;}
      }
    }
    defender.pivot.updateWorldMatrix(true,true);
    r.point=r.spotLocal&&r.ref?r.ref.localToWorld(r.spotLocal.clone()):null;
  }
  // Combo blows. The attacker's strike pose at a beat's hit is its move's own
  // contact pose (the runtime starts each blow's clip so its contact lands on
  // the hit), so that pose is PREDICTED at the beat's first frame by sampling
  // the clip at its contact time on a throw-away mixer (bones restored; nothing
  // visible moves). Ground blows then step in (or back) by the solved amount,
  // eased in over the wind-up before the hit; blows on a falling/tossed victim
  // (`aerial`) are never slid under it. The spark sits on the landing spot
  // measured at the hit frame.
  function ctProbeTip(actor,spec,dir){
    actor.ctProbe||={};const k=spec.move;
    if(k in actor.ctProbe)return actor.ctProbe[k];
    let clip=null,t=null;
    if(actor.id==='bear'){clip=actor.asset?.clips?.[k];const c=cinematics.measuredContact?.('bear',k)??cinematics.premiumContact?.('bear',k);
      t=Number.isFinite(c)&&c>0?c/1000:clip?clip.duration*.45:null;}
    else if(actor.id==='moose'){const w=MOOSE_AUTHORED[k];clip=w&&actor.asset?.clips?.[w.clip];
      const c=cinematics.MOOSE_CONTACT?.[k];t=c?c/1000:null;}
    if(!clip||t==null)return (actor.ctProbe[k]=null);
    const saved=[...new Set(actor.joint.values())].map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
    const probe=new THREE.AnimationMixer(actor.model),action=probe.clipAction(clip);
    action.reset().play();probe.setTime(Math.max(0,Math.min(t,clip.duration-.001)));
    for(const a of actor.rootAnchors||[]){a.bone.position.x=a.x;a.bone.position.z=a.z;}
    actor.pivot.updateWorldMatrix(true,true);
    const A=ctParts(actor),tips=spec.strike.map(p=>CT.strikeTip(ctWorld(A[p.name]),dir)),i=CT.leadingPart(tips,dir);
    const pv=actor.pivot.getWorldPosition(new THREE.Vector3());
    const res=i<0?null:{part:spec.strike[i].name,d:{x:tips[i].x-pv.x,y:tips[i].y-pv.y,z:tips[i].z-pv.z},
      // (contact gap fix) the guard parts IN that contact pose too: the step is
      // guarded against the pose that lands, not the previous blow's last frame
      core:ctCore(actor,spec.guard).filter((p,j)=>j%2===0).map(p=>({x:p.x-pv.x,y:p.y-pv.y,z:p.z-pv.z}))};
    action.stop();probe.uncacheAction(clip);
    for(const [b,p,q,sc] of saved){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(sc);}
    actor.model.updateMatrixWorld(true);
    return (actor.ctProbe[k]=res);
  }
  function ctComboBlow(event,view,timing,attacker,defender,dir){
    if(!CT||!THREE||!sequence||!view?.combo)return;
    const c=view.combo,beat=c.kind+':'+c.phase,key=event.key+'|'+beat;
    if(c.hitAt==null||!view.showAttacker){sequence.ctComboPoint=null;return;}
    const measure=ctOn()||window.__arkTargetDebug||window.__arkTargetMeasure;
    if(!measure){sequence.ctComboPoint=null;return;}
    let plan=sequence.ctPlan?.key===key?sequence.ctPlan:null;
    if(!plan){
      const spec=CT.comboSpec(attacker.id,beat,timing?.comboMoves,defender.id);
      plan={key,beat,spec,dx:0};
      const sa=cinematics.SOLO_SCALE?.[attacker.id]||1,sd=cinematics.SOLO_SCALE?.[defender.id]||1;
      const tip=spec&&!spec.aerial?ctProbeTip(attacker,spec,dir):null;
      if(tip){
        attacker.pivot.updateWorldMatrix(true,true);defender.pivot.updateWorldMatrix(true,true);
        const pv=attacker.pivot.getWorldPosition(new THREE.Vector3());
        const at={x:pv.x+tip.d.x,y:pv.y+tip.d.y,z:pv.z+tip.d.z};
        // (contact gap fix) guarded with the PREDICTED pose's head/neck/chest: the
        // current frame is still the last blow's pose (the paid Bear's bite had
        // its head in the victim's chest, so the old guard always stepped back);
        // the table's target first, else the first body surface the strike meets
        const core=tip.core?.length?tip.core.map(o=>({x:pv.x+o.x,y:pv.y+o.y,z:pv.z+o.z})):ctCore(attacker,spec.guard);
        const D=ctParts(defender);
        const names=[...new Set([spec.target.name,...(CT.GUARD_PARTS||[]),'shoulder'])].filter(n=>D[n]);
        const cands=names.map(name=>({name,points:ctWorld(D[name])}));
        const st=CT.comboStep?.({tip:at,candidates:cands,dir,sink:spec.sink,scale:sa,victimScale:sd,
          attackerCore:core,victimCore:ctCore(defender),limit:CT.LIMITS.combo});
        if(st){
          plan.dx=st.offset.x;plan.surface=st.name;
          plan.predicted={gap:st.gapBefore,after:st.gapAfter,along:st.along,want:st.want,guarded:st.guarded,surface:st.name};
        }
      }
      sequence.ctPlan=plan;
    }
    // step in over the wind-up, then hold (absolute from the beat's clock)
    if(ctOn()&&plan.dx){const u=Math.min(1,Math.max(0,c.local/Math.max(1,c.hitAt)));
      attacker.pivot.position.x+=plan.dx*u*u*(3-2*u);}
    if(c.local<c.hitAt){sequence.ctComboPoint=null;return;}
    if(sequence.ctCombo?.key!==key){
      const s=plan.spec?ctSolve(attacker,defender,plan.spec.move,dir,plan.spec):null;
      sequence.ctCombo=s?{...s,key,beat}:{key,beat,ok:false};
      (sequence.ctLog||=[]).push({beat,move:plan.spec?.move,aerial:plan.spec?.aerial,part:s?.part,step:+plan.dx.toFixed(3),
        gap:s?.gapBefore!=null?+s.gapBefore.toFixed(3):null,along:s?.alongBefore!=null?+s.alongBefore.toFixed(3):null,
        predicted:plan.predicted?{along:+plan.predicted.along.toFixed(3),after:+plan.predicted.after.toFixed(3),want:+plan.predicted.want.toFixed(3),
          guarded:plan.predicted.guarded,surface:plan.predicted.surface}:null,
        // the strike tip's distance to the nearest victim body surface at the hit (m)
        touch:s?.tip?(()=>{const D=ctParts(defender);let m=Infinity;
          for(const n of new Set([plan.spec.target.name,...(CT.GUARD_PARTS||[]),'shoulder']))for(const p of (D[n]?ctWorld(D[n]):[]))
            m=Math.min(m,Math.hypot(p.x-s.tip.x,p.y-s.tip.y,p.z-s.tip.z));return Number.isFinite(m)?+m.toFixed(3):null;})():null});
    }
    const r=sequence.ctCombo;
    sequence.ctComboPoint=ctOn()&&r.spotLocal&&r.ref?r.ref.localToWorld(r.spotLocal.clone()):null;
  }
  let ctMarks=null;
  function ctDebugMarks(){
    if(!scene||!THREE)return;
    const r=sequence?.ct,on=Boolean(window.__arkTargetDebug)&&r&&lastSoloView?.contact;
    if(!ctMarks&&on){
      ctMarks=[0xff2020,0x20ff40].map(c=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),
        new THREE.MeshBasicMaterial({color:c,depthTest:false,fog:false}));m.renderOrder=40;scene.add(m);return m;});
    }
    if(!ctMarks)return;
    ctMarks.forEach(m=>m.visible=false);
    if(!on)return;
    const a=actors[sequence.event.attacker];
    if(a){const s=ctSolve(a,actors[sequence.event.defender],sequence.event.move,sequence.event.attacker===0?1:-1);
      if(s?.tip){ctMarks[0].position.set(s.tip.x,s.tip.y,s.tip.z);ctMarks[0].visible=true;}}
    if(r.point){ctMarks[1].position.copy(r.point);ctMarks[1].visible=true;}
  }
  // ── end authored contact targets ──
  // Half body length (nose to tail along the facing axis), measured once in
  // the idle stance from the live skeleton bounds.
  function bodyHalf(actor){
    if(actor.bodyHalfLen)return actor.bodyHalfLen;
    const box=new THREE.Box3().setFromObject(actor.model),size=box.getSize(new THREE.Vector3());
    actor.bodyHalfLen=Math.max(.5,Math.min(3,Math.max(size.x,size.z)/2));
    return actor.bodyHalfLen;
  }
  // Frame both fighters at the blow from the live bones: 3/4 from the lens
  // side, a touch behind the attacker, wide enough for both heads and feet.
  function applyContact(event){
    const a=actors[event.attacker],d=actors[event.defender];
    if(!a?.model||!d?.model||!filmCamera)return;
    const box=new THREE.Box3().setFromPoints([...bonePositions(a),...bonePositions(d)]);
    box.expandByScalar(.45*Math.max(cinematics.SOLO_SCALE?.[a.id]||1,cinematics.SOLO_SCALE?.[d.id]||1));
    const c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    const away=event.attacker===0?1:-1;
    const vfov=THREE.MathUtils.degToRad(filmCamera.fov)/Math.max(1,filmCamera.zoom);
    const hfov=2*Math.atan(Math.tan(vfov/2)*filmCamera.aspect);
    const need=Math.max((size.x*1.08)/(2*Math.tan(hfov/2)),(size.y*1.25)/(2*Math.tan(vfov/2)));
    const dir=new THREE.Vector3(-away*.42,.18,1).normalize();
    filmCamera.position.copy(c).addScaledVector(dir,need+size.z*.5);
    filmCamera.lookAt(c.x,c.y*.9,c.z);
  }
  function applyLunge(event,u){
    const actor=actors[event.attacker];
    // the striking part: the head, or the shark's tail for its Tail Lash
    // (its head is turned away then; dollying at it put the lens in its flank)
    const head=actor?.strikeBone?.(event.move)||actor?.joint?.get('RigHead')||actor?.joint?.get('RigNeck');
    if(!head||!filmCamera)return;
    actor.model.updateMatrixWorld(true);
    const h=head.getWorldPosition(new THREE.Vector3());
    const scale=cinematics.SOLO_SCALE?.[actor.id]||1;
    // From in front of the muzzle (chest→head direction), so the face fills
    // the frame (reference 19.6), never the ear or shoulder.
    const fwd=new THREE.Vector3(actor.slot===0?1:-1,.12,0).normalize();
    const toCam=filmCamera.position.clone().sub(h).normalize();
    const dir=fwd.multiplyScalar(.75).add(toCam.multiplyScalar(.25)).normalize();
    // a touch below the head looking up into the face (roaring at the lens)
    // (a swimmer's rush at the lens, cinematics RUSH_CAM: dead ahead of its
    // snout and close enough that the open mouth fills the frame; the curve is
    // the film's own - it accelerates into the cut)
    const rush=sequence?.solo&&cinematics.duration?.(event,nativeLength(event))?.rush&&cinematics.RUSH_CAM;
    if(rush){
      // (its HEAD, also for the Tail Lash whose strike bone is the tail)
      const hb=actor.joint?.get('RigHead')||head,hw=hb.getWorldPosition(new THREE.Vector3());
      const jaw=actor.joint?.get('RigJaw'),hp=jaw?jaw.getWorldPosition(new THREE.Vector3()).lerp(hw,.5):hw;
      const ahead=new THREE.Vector3(actor.slot===0?1:-1,.02,.05).normalize();
      const stop=hp.clone().addScaledVector(ahead,(rush.ends?.[actor.id]??rush.end)*scale);
      filmCamera.position.lerp(stop,u);
      filmCamera.lookAt(cameraLook.clone().lerp(hp,Math.min(1,u*1.6)));
      return;
    }
    const end=h.clone().addScaledVector(dir,2.7*scale);end.y-=.04*scale;
    const e=u*u*(3-2*u);
    filmCamera.position.lerp(end,e);
    filmCamera.lookAt(cameraLook.clone().lerp(h,e));
  }
  function fitVictoryInFrame(event,wants){
    if(!event||wants?.beat!=='VICTORY'||!filmCamera||!THREE)return;
    const winner=actors[event.attacker];
    if(!winner?.joint?.size)return;
    // The earlier 'portrait' put the camera right inside the skinned
    // torso. Reframe against live bone positions, including the top of
    // the animated head and the planted hind paws, not a guessed height.
    const names=wants.shot==='vicRoar'?['RigHead','RigNeck','RigJaw','RigLFLegAnkle','RigRFLegAnkle']:
      ['RigHead','RigNeck','RigChest','RigPelvis',
      'RigLFLeg3','RigRFLeg3','RigLBLeg3','RigRBLeg3',
      'RigLFLegAnkle','RigRFLegAnkle','RigLBLegAnkle','RigRBLegAnkle'];
    const points=names.map(name=>winner.joint.get(name)).filter(Boolean);
    if(!points.length)return;
    winner.model.updateMatrixWorld(true);
    const v=new THREE.Vector3();
    for(let pass=0;pass<5;pass++){
      filmCamera.updateMatrixWorld(true);
      let required=1;
      for(const joint of points){
        joint.getWorldPosition(v);
        const projected=v.clone().project(filmCamera);
        if(!Number.isFinite(projected.x)||!Number.isFinite(projected.y))continue;
        required=Math.max(required,
          Math.abs(projected.x)/.78,Math.abs(projected.y)/.76);
      }
      if(required<=1.0001)break;
      // Keep the shot's low/reverse/high azimuth; only dolly outward.
      const factor=Math.min(1.85,required*1.09);
      filmCamera.position.sub(cameraLook).multiplyScalar(factor).add(cameraLook);
      filmCamera.lookAt(cameraLook);
    }
  }
  // ── impact ripple ── (impact-ripple-core.js; forest-arena.js patches the
  // foliage). Grass bends away from a shockwave ring at every blow, landing,
  // quake eruption, crush stomp and far crash; the struck coat shivers from
  // the contact. Fired off the film clock (victimBlows / thumpAt / landAt),
  // so damage, rules and timings are untouched. Off under reduced motion and
  // with window.__arkNoRipple; window.__arkRippleTest(x,z,strength) fires one
  // by hand; window.__arkRippleTime (s) pins the ripple clock for stills.
  const RIP=window.NoahsImpactRipple,ripQ=RIP?.createQueue();
  const ripEpoch=performance.now();let ripSeen=null;
  const rippleOff=()=>reduced()||Boolean(window.__arkNoRipple);
  const rippleClock=()=>Number.isFinite(window.__arkRippleTime)?window.__arkRippleTime:(performance.now()-ripEpoch)/1000;
  function rippleImpact(x,z,kind,scale=1){
    if(!RIP||rippleOff())return;
    RIP.add(ripQ,{x,z,strength:RIP.strengthOf(kind,scale),t:rippleClock()});
  }
  function rippleShiver(actor,point){
    if(!RIP||!actor||!point||rippleOff())return;
    actor.ripShiver={p:point.clone(),t:rippleClock()};
  }
  function victimPoint(d){
    const b=d?.joint?.get('RigChest')||d?.joint?.get('RigSpine2')||d?.joint?.get('RigPelvis')||d?.pivot;
    return b?b.getWorldPosition(new THREE.Vector3()):null;
  }
  function rippleTick(){
    if(!RIP||!THREE)return;
    const off=rippleOff(),t=rippleClock(),U=RIP.foliageUniforms();
    if(off){RIP.clear(ripQ);for(const a of actors)if(a)a.ripShiver=null;}
    const ev=sequence?.event;
    if(!off&&ev){
      if(ripSeen?.seq!==sequence){
        let blows=[],timing=null;
        try{timing=cinematics.duration(ev,nativeLength(ev));blows=cinematics.victimBlows?.(timing)||[];}catch{}
        // the crush's stomps (cinematics GOLD_CRUSH pound beat)
        let pound=null;
        if(timing?.gold&&timing.goldBeats){let a=timing.titleIn;for(const [nm,d] of timing.goldBeats){if(nm==='pound')pound=[a,a+d];a+=d;}}
        ripSeen={seq:sequence,last:sequence.elapsed,blows,timing,pound,thump:sequence.thumpAt};
      }
      const R0=ripSeen,cur=sequence.elapsed,tm=R0.timing,d=actors[ev.defender];
      if(cur<R0.last)R0.last=cur;   // a replay rewound the film
      for(const b of R0.blows){
        if(!(b>R0.last&&b<=cur))continue;
        const land=tm&&b===tm.landAt;
        if(land&&tm.crashAt!=null)continue;   // the crash itself is fired below
        const p=victimPoint(d);if(!p)continue;
        const kind=land?(tm.ending==='quake'?'quake':'landing'):R0.pound&&b>=R0.pound[0]&&b<R0.pound[1]?'stomp':'blow';
        rippleImpact(p.x,p.z,kind);
        if(!land)rippleShiver(d,sequence.contactPoint&&cur-b<120?sequence.contactPoint:p);
      }
      // the far crash: the rocks blow apart where the victim hits them
      if(tm?.crashAt!=null&&tm.landAt>R0.last&&tm.landAt<=cur&&crashFx?.group){
        const c=crashFx.group.getWorldPosition(new THREE.Vector3());rippleImpact(c.x,c.z,'crash');
      }
      // landings, slams and the pose drop (every dirt thump)
      if(sequence.thumpAt!=null&&sequence.thumpAt!==R0.thump){
        R0.thump=sequence.thumpAt;
        // thumpX is a pivot's x (layout space): fire under whichever animal is there
        if(!sequence.noDirt||!sequence.solo){const x=sequence.thumpX??0;let who=null,bd=Infinity;
          for(const a of actors){if(!a)continue;const dd=Math.abs(a.pivot.position.x-x);if(dd<bd){bd=dd;who=a;}}
          const p=who?.pivot.getWorldPosition(new THREE.Vector3());if(p)rippleImpact(p.x,p.z,'landing');}
      }
      R0.last=cur;
    }
    if(U){U.uRipTime.value=t;U.uWind.value=off?0:1;RIP.pack(ripQ,t,U.uRip.value);}
    // the coat shiver: per material (a mirror match shares one coat, so a
    // material set by the struck actor this frame is not switched off again)
    const set=new Set();
    for(const a of actors){
      if(!a?.tintMats)continue;
      const sv=a.ripShiver,age=sv?t-sv.t:-1;
      if(!sv||age<0||age>=RIP.SHIVER.life){a.ripShiver=null;continue;}
      const mesh=a.ripMesh||(a.ripMesh=(()=>{let f=null;a.model.traverse(o=>{if(!f&&o.isSkinnedMesh&&o.name!=='ArkInk'&&o.name!=='ArkGlow'&&o.name!=='MouthBag')f=o;});return f;})());
      const ws=mesh?Math.abs(mesh.getWorldScale(new THREE.Vector3()).x)||1:1;
      const size=(cinematics.SOLO_SCALE?.[a.id]||1)*(layout?.scale?.x||1);
      for(const m of a.tintMats){if(!m.userData.arkShiv)continue;set.add(m);
        m.userData.arkShiv.value.set(sv.p.x,sv.p.y,sv.p.z,age);m.userData.arkShivK.value.set(size,1/ws,1);}
    }
    for(const a of actors)for(const m of a?.tintMats||[])if(m.userData.arkShivK&&!set.has(m))m.userData.arkShivK.value.z=0;
  }
  window.__arkRippleTest=(x=0,z=-5,strength=1)=>{
    if(!RIP)return false;
    RIP.add(ripQ,{x:Number(x)||0,z:Number(z)||0,strength:Number(strength)||1,t:rippleClock()});
    // a coat shiver on whichever animal is nearest the impact
    let best=null,bd=Infinity;for(const a of actors){const p=victimPoint(a);if(!p)continue;const dd=Math.hypot(p.x-x,p.z-z);if(dd<bd){bd=dd;best=a;}}
    if(best&&bd<3){const p=victimPoint(best);p.x+=(x-p.x)*.5;p.z+=(z-p.z)*.5;best.ripShiver={p,t:rippleClock()};}
    return true;
  };
  // ── /impact ripple ──
  function frame(time){
    running=0;
    if(screen()!=='BATTLE_PLAY'||document.hidden||!renderer||!scene)return;
    const dt=lastFrame?Math.min(.05,Math.max(0,(time-lastFrame)/1000)):0;
    lastFrame=time;
    // Start attack/reaction clips before evaluating the bones for this
    // frame. At contact, freeze both rigs for 88ms while light/dust/audio
    // continue. This produces weight without delaying the battle rules.
    advanceEvent(dt);
    advanceBearReview(dt);
    const stopped=Boolean(sequence&&!reduced()&&cinematics.hitStop(
      sequence.event,sequence.elapsed,nativeLength(sequence.event)));
    // the victim-alone shot: the attacker's own clip waits off screen
    const ht=sequence&&!sequence.finished&&sequence.solo?cinematics.duration(sequence.event,nativeLength(sequence.event)):null;
    const held=(Boolean(ht?.victim)&&sequence.elapsed>=ht.actionLead+ht.pauseAt&&sequence.elapsed<ht.actionLead+ht.contact)||
      // (the POV of the victim holds it the same way)
      (Boolean(ht?.pov)&&sequence.elapsed>=ht.actionLead+ht.povAt&&sequence.elapsed<ht.actionLead+(ht.leap?ht.leap.diveAt:ht.contact));
    // a thrown swimmer (no Splay clip of its own) holds ONE stiff pose in the
    // air: its swim clip and S-wave stop (the arcade shark 54.8-57.03 s)
    const thrownL=sequence?.solo&&!sequence.finished?lastSoloView?.launch:null;
    const thrown=thrownL&&!thrownL.landed?actors[sequence.event.defender]:null;
    const stiff=thrown?.swim&&!thrown.asset?.clips?.splay?thrown:null;
    for(const actor of actors)actor?.tick(stopped||(held&&actor===actors[sequence.event.attacker])||actor===stiff?0:dt);
    if(sequence?.attackStarted&&!sequence.finished){
      const {event}=sequence;
      const guide=cinematics.blocking(event,sequence.elapsed,nativeLength(event));
      actors[event.attacker]?.actionAccent(event.move,guide.windup,guide.strike);
    }
    const winner=sequence?.event?.finished?actors[sequence.event.attacker]:null;
    if(winner?.id==='bear'&&sequence.finished){
      const start=cinematics.duration(sequence.event,nativeLength(sequence.event)).victoryStart;
      winner.victoryGesture(sequence.elapsed-start,Boolean(sequence.roarPlayed));
    }else if(winner?.id==='moose'&&sequence.finished){
      const start=cinematics.duration(sequence.event,nativeLength(sequence.event)).victoryStart;
      if(sequence.elapsed>=start)winner.mooseVictory(sequence.elapsed-start);
    }else if(winner?.swim&&sequence.finished){
      const start=cinematics.duration(sequence.event,nativeLength(sequence.event)).victoryStart;
      if(sequence.elapsed>=start)winner.sharkVictory(sequence.elapsed-start);
    }
    applyBlocking();
    applyTieClash(dt);
    mfRT?.frame?.();   // ── moose rebuild ── nothing of a film outlives it
    // The finishing actor has already received native FBX and additive
    // howl joints at this point. Ground those final posed hind feet now.
    if(winner?.id==='bear'&&sequence.finished)winner.groundHindFeet();
    // ── procedural layer (grounding IK) ── feet, head look-at, jaw cap
    proceduralLayer(stopped?0:dt);
    applyCamera(dt);
    rippleTick();   // ── impact ripple ──
    paintSolo(time);
    paintEffects();
    paintFocusLight();
    const event=sequence?.event;
    // The imported Forestfall cutscene owns the screen while open.
    // Keep underlying actor timelines ticking to their completed combat
    // states but avoid competing GPU draws with the live 3D match-cut.
    if(!forestfallOverlayOpen){
      // the phenomenon set piece owns the screen in its sky/strike beats
      const ph=lastSoloView?.phenomenon&&lastSoloView.mir?miracleStage():null;
      // the volley: a Gold art's wave beat or the Shark barrage, in 3D
      const vol=!ph?volleyOf(lastSoloView):null,vs=vol?artStage():null;
      const champ=championK(),es=champ!=null?earthShow():null;
      // ── moose rebuild ── the shots that leave the arena for our world from space
      const mfw=!es&&lastSoloView?.mfilm?.fx?.planet?mfilms()?.planet(lastSoloView.mfilm.fx.planet,time||0,
        renderer.domElement.width/Math.max(1,renderer.domElement.height)):null;
      if(mfw){renderer.render(mfw.scene,mfw.camera);}
      else if(es){
        es.update({k:champ,time:time||0,aspect:renderer.domElement.width/Math.max(1,renderer.domElement.height)});
        renderer.render(es.scene,es.camera);
      }else if(vs&&vs.update({...vol,aspect:renderer.domElement.width/Math.max(1,renderer.domElement.height),time:time||0})){
        if(lastSoloView.shake&&!reduced())vs.camera.position.x=lastSoloView.shake*.3;else vs.camera.position.x=0;
        renderer.render(vs.scene,vs.camera);
      }else if(ph){
        const c=renderer.domElement;
        ph.update({...lastSoloView.mir,aspect:c.width/Math.max(1,c.height),time:time||0});
        if(lastSoloView.shake&&!reduced())ph.camera.position.x+=lastSoloView.shake*1.2;
        renderer.render(ph.scene,ph.camera);
      }else renderer.render(scene,filmCamera||camera);
    }
    startLoop();
  }
  function syncScene(force=false){
    if(screen()!=='BATTLE_PLAY'){
      stopBearReview(false);
      stopLoop();clearCanvas();closePanel();sequence=null;shownEvent=null;
      return;
    }
    const battlefield=ui.querySelector('.combat-battlefield'),s=state();
    if(!battlefield||!s)return;
    const ids=(s.animals||[]).map(a=>a?.id).filter(Boolean);
    if(renderer||ids.every(autoLoads))
      for(const id of ids)if(autoLoads(id)&&!loaded[id])ensureBundled(id);
    if(renderer&&layer){
      if(battlefield!==stage){stage=battlefield;stage.append(layer);fitStage();}
      let changed=force;
      if(window.NoahsForestArena?.stageFor&&setArena(window.NoahsForestArena.stageFor(s.session?.bout)))changed=true;
      for(let i=0;i<2;i++){
        const id=s.animals[i]?.id;
        if(actors[i]?.id!==id||(!actors[i]&&loaded[id])){
          actors[i]?.destroy();actors[i]=loaded[id]?makeActor(id,i):null;changed=true;
        }
        if(actors[i]){const f=finishFor(i,id);if(actors[i].finish!==f){applyFinish(actors[i],f);changed=true;}}
      }
      const nodes=battlefield.querySelectorAll('.combat-fighter[data-animal-id]');
      nodes.forEach((node,i)=>{
        if(actors[i])node.dataset['3dVisible']='true';
        else node.removeAttribute('data-3d-visible');
      });
      layer.hidden=!actors.some(Boolean);
      if(changed)warmed=false;
      prewarm();
      const hit=bearReview?.active?bearReview.event:core.battleEvent(s);
      if(!hit){if(shownEvent||changed){
        sequence=null;shownEvent=null;actors.forEach(actor=>actor?.idle());
      }}else if(changed||shownEvent!==hit.key){
        shownEvent=hit.key;beginEvent(hit);
      }
      startLoop();
    }
  }
  // A face close-up of each animal from its live rig, for the FOCUS!! strip.
  const portraits={};
  function snapPortrait(actor){
    if(!actor?.model||portraits[actor.id]||!renderer)return;
    const head=actor.joint?.get('RigHead');if(!head)return;
    const canvas=renderer.domElement,W=canvas.width,H=canvas.height;if(!W||!H)return;
    const sc=cinematics.SOLO_SCALE?.[actor.id]||1,f=actor.slot===1?-1:1;
    actor.model.updateMatrixWorld(true);
    const h=head.getWorldPosition(new THREE.Vector3());
    const cam=new THREE.PerspectiveCamera(26,W/H,.05,200);
    if(actor.swim&&actor.joint.get('RigJaw')){
      // shark: its head bone rides the top of a long snout, so frame the
      // face (eye to jaw) from low 3/4 front, tight like the Bear's portrait
      const face=h.clone().lerp(actor.joint.get('RigJaw').getWorldPosition(new THREE.Vector3()),.2);
      cam.position.set(face.x+f*1.05,face.y+.14,face.z+.85);cam.lookAt(face.x-f*.15,face.y-.06,face.z);
    }else{
      cam.position.set(h.x+f*1.7*sc,h.y+.12*sc,h.z+1.0*sc);cam.lookAt(h.x+f*.15*sc,h.y-.05*sc,h.z);
    }
    const others=actors.filter(a=>a&&a!==actor),was=others.map(a=>a.pivot.visible);
    others.forEach(a=>{a.pivot.visible=false;});
    renderer.render(scene,cam);
    const out=document.createElement('canvas');out.width=280;out.height=200;
    const cw=Math.min(W,H*1.4),ch=cw/1.4;
    out.getContext('2d').drawImage(canvas,(W-cw)/2,(H-ch)/2,cw,ch,0,0,280,200);
    others.forEach((a,i)=>{a.pivot.visible=was[i];});
    try{portraits[actor.id]=out.toDataURL('image/jpeg',.85);}catch{}
  }
  let warmed=false;
  function prewarm(){
    if(warmed||!renderer||!scene||!actors[0]?.model||!actors[1]?.model)return;
    warmed=true;
    const step=(f)=>{try{f();}catch(err){console.warn('[arena3d] prewarm step skipped',err);}};
    try{
      const cam=filmCamera||camera,fake={glint:1,impact:1,ring:1,contact:0,fire:1,launch:null};
      step(()=>{for(const a of actors)a.setAura?.(0,0,0);});
      step(()=>{const s=ensureFlightSun();if(s){s.visible=true;s.material.opacity=1;}});
      step(()=>paintGlint(fake,actors[0],0));step(()=>paintImpact(fake,actors[1]));
      step(()=>paintLaunchShadow({launch:{landed:false,y:1,drift:0,u:.5}},actors[1]));
      step(()=>{
        if(!fireVoid){fireVoid=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
          transparent:true,opacity:0,depthWrite:true,fog:false}));scene.add(fireVoid);}
        const tex=backdropTex.fire||(backdropTex.fire=makeBackdropTexture('fire'));
        fireVoid.material.map=tex;fireVoid.material.needsUpdate=true;
      });
      step(()=>{setStage(1,'red');setStage(1,'cosmic');});
      step(()=>{const st=miracleStage();if(!st)return;st.prewarm(renderer);
        if(!mirPillar){mirPillar=st.makePillar();scene.add(mirPillar.group);mirLoom=st.makeLoom();scene.add(mirLoom.sprite);}
        if(!goldOrbs){goldOrbs=st.makeOrbs();scene.add(goldOrbs.group);}goldOrbs.set(1,new THREE.Vector3(0,1,0),new THREE.Vector3(0,1,1),1,0);
        if(!mirBlast){mirBlast=st.makeBlast();scene.add(mirBlast.group);}mirBlast.set(.2,new THREE.Vector3(0,1,0),1,'starfall',0);
        mirPillar.set(1,0,0,1,'starfall',0,1);mirLoom.set(1,'starfall',new THREE.Vector3(0,10,-30),10);
        for(const t of window.NoahsMiracleStage.TYPES)stageSkyTex(t);});
      step(()=>{if(!crashFx)crashFx=makeCrashFx();});
      const hidden=[];scene.traverse(o=>{if(!o.visible){hidden.push(o);o.visible=true;}});
      renderer.compile(scene,cam);
      for(const o of hidden)o.visible=false;
      setStage(0,'red');
      for(const o of [glint,impactStar,impactRing,blob,fireVoid,mirPillar?.group,mirLoom?.sprite,mirBlast?.group,goldOrbs?.group,crashFx?.group,flightSun])if(o)o.visible=false;
      step(()=>{for(const a of actors)snapPortrait(a);});
      // the volley stage: build and compile every volley these two can throw
      step(()=>{
        const vs=artStage();if(!vs)return;
        const kinds=new Set();
        for(const a of actors){const w=cinematics.GOLD_ARTS?.[a?.id]?.wave;if(w)kinds.add(w);if(a?.id==='shark')kinds.add('barrage');}
        for(const kd of kinds)vs.update({kind:kd,k:.5,dir:1,time:0});
        if(!artStrike){artStrike=vs.makeStrike();scene.add(artStrike.group);}
        artStrike.prewarm([...kinds].filter(kd=>kd!=='barrage'));
        if(!artBlades){artBlades=vs.makeBlades();artComet=vs.makeComet();scene.add(artBlades.group,artComet.group);}
        for(const g of [artBlades.group,artComet.group]){g.visible=true;g.traverse(o=>{o.visible=true;});}
        artStrike.group.visible=true;artStrike.group.traverse(o=>{if(o!==artStrike.group&&!o.visible){o.visible=true;o.userData.__warm=1;}});
        renderer.compile(scene,cam);
        artStrike.group.traverse(o=>{if(o.userData.__warm){o.visible=false;delete o.userData.__warm;}});artStrike.group.visible=false;
        artBlades.set({});artComet.set({});
        const hid=[];vs.scene.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true;}});
        renderer.compile(vs.scene,vs.camera);for(const o of hid)o.visible=false;vs.hide();
      });
    }catch(err){console.warn('[arena3d] prewarm skipped',err);}
  }
  // Bundled models (the shark) load themselves: once a 3D arena exists (the
  // player imported a pack) or when every fighter in the duel is bundled.
  const bundling={};
  // Bear/Moose load themselves too (packed with the game); ?no3d or
  // window.__arkNoPacked keeps the 2D arena (CI smoke tests, slow machines).
  function packedOff(){return Boolean(window.__arkNoPacked)||/[?&]no3d\b/.test(location.search);}
  function autoLoads(id){return Boolean(core.BUNDLED?.[id])||(Boolean(core.PACKED?.[id])&&!packedOff());}
  async function ensureBundled(id){
    const packed=!core.BUNDLED?.[id];
    if(loaded[id]||bundling[id]||!autoLoads(id)||!(packed?loader.loadPacked:loader.loadBundled))return;
    bundling[id]=true;
    try{
      const result=await (packed?loader.loadPacked(id,status):loader.loadBundled(id,status));
      loaded[id]=result;
      await createScene();
      status(label(id)+(packed?' ready.':' ready (bundled model, CC BY 4.0 Mateus Schwaab).'));
      const el=panel?.querySelector('[data-ark3d-loaded="'+id+'"]');if(el)el.textContent='READY · BUNDLED';
      syncScene(true);
      window.dispatchEvent(new CustomEvent('arkade:forestfall-assetschange'));
    }catch(error){
      console.warn('[arena3d] bundled',id,'failed',error);status('Could not load the bundled '+id+' model: '+error.message);
    }finally{bundling[id]=false;}
  }
  async function importSelected(id){
    if(loading)return;
    const files=selected[id];
    if(!files?.length){status('Choose an extracted '+id+' folder or its FBX and PNG files first.');return;}
    let plan;
    try{plan=core.planFiles(id,files);}
    catch(error){status(error.message);return;}
    if(!plan.ready){status(id.toUpperCase()+' missing: '+plan.missing.join(', '));return;}
    loading=true;
    const button=panel?.querySelector('[data-ark3d-load="'+id+'"]');
    if(button)button.disabled=true;
    try{
      const result=await loader.load(id,files,status);
      const old=loaded[id];
      stopBearReview(false);
      // Actors are clones of the previously loaded source; free them before
      // disposing original geometry/textures.
      clearActors();
      old?.dispose();
      loaded[id]=result;
      await createScene();
      const roarInfo=id==='bear'?
        (result.clips.roar?' Native roar FBX detected.':
        ' No native roar FBX detected; facial animation depends on the rig.'):
        '';
      status(label(id)+' loaded with '+result.bones+' bones and '+Object.keys(result.clips).length+
        ' native motions.'+roarInfo+' Enter a duel to see 3D movement.');
      if(panel){
        const el=panel.querySelector('[data-ark3d-loaded="'+id+'"]');
        if(el)el.textContent='3D MODEL + MOTIONS READY';
      }
      shownEvent=null;syncScene(true);
      window.dispatchEvent(new CustomEvent('arkade:forestfall-assetschange'));
    }catch(error){
      status('3D load failed: '+(error?.message||String(error))+
        '. Existing illustrated fighters remain available.');
    }finally{loading=false;if(button)button.disabled=false;}
  }
  function remove(id){
    if(!loaded[id])return;
    stopBearReview(false);
    clearActors();loaded[id].dispose();loaded[id]=null;
    shownEvent=null;sequence=null;syncScene(true);
    const el=panel?.querySelector('[data-ark3d-loaded="'+id+'"]');
    if(el)el.textContent='3D model removed';
    status(label(id)+' 3D source cleared from this browser session.');
    window.dispatchEvent(new CustomEvent('arkade:forestfall-assetschange'));
  }
  ui.addEventListener('click',event=>{
    if(event.target.closest('[data-bear-review-quick]')){
      if(!loaded.bear){
        openPanel();
        status('Load Brown Bear Motion Lab V2 files first, then select START BEAR G/T/P + VICTORY REVIEW above.');
        panel?.querySelector('[data-bear-review-start]')?.focus();
      }else if(!startBearReview()){
        openPanel();
      }
      return;
    }
    if(event.target.closest('[data-bear-review-howl]')){replayBearHowl();return;}
    if(event.target.closest('[data-bear-review-replay]')){startBearReview();return;}
    if(event.target.closest('[data-bear-review-stop]')){stopBearReview();return;}
    if(event.target.closest('[data-ark3d-open]'))openPanel();
  });
  game.addEventListener('click',event=>{
    if(!panel)return;
    const target=event.target;
    if(target.closest('[data-ark3d-close]')){closePanel();return;}
    const load=target.closest('[data-ark3d-load]');
    if(load){importSelected(load.dataset.ark3dLoad);return;}
    if(target.closest('[data-bear-review-start]')){startBearReview();return;}
    const unload=target.closest('[data-ark3d-unload]');
    if(unload){remove(unload.dataset.ark3dUnload);return;}
    const turn=target.closest('[data-ark3d-turn]');
    if(turn){
      const id=turn.dataset.ark3dTurn;
      yaw[id]=(yaw[id]+Math.PI/2)%(Math.PI*2);
      actors.filter(a=>a?.id===id).forEach(a=>a.idle());
      status(label(id)+' turned 90° for local camera review.');
    }
  });
  game.addEventListener('change',event=>{
    const id=event.target.dataset.ark3dFiles||event.target.dataset.ark3dFolder;
    if(!id||!Object.hasOwn(selected,id))return;
    selected[id]=Array.from(event.target.files||[]);
    status(label(id)+': '+selected[id].length+' files selected. Choose LOAD '+id.toUpperCase()+'.');
  });
  window.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!panel)return;
    event.preventDefault();event.stopImmediatePropagation();closePanel();
  },true);
  window.addEventListener('arkade:forestfallopen',()=>{
    forestfallOverlayOpen=true;
  });
  window.addEventListener('arkade:forestfallclose',()=>{
    forestfallOverlayOpen=false;
    startLoop();
  });
  window.addEventListener('arkade:screenchange',()=>syncScene());
  window.addEventListener('resize',fitStage);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLoop();else startLoop();});
  window.addEventListener('pagehide',()=>{
    stopBearReview(false);
    stopLoop();clearActors();for(const id of ['bear','moose','shark'])loaded[id]?.dispose();
    fxGeometry?.dispose();fxMaterials.forEach(m=>m.dispose());fxMaterials=[];
    shockGeometry?.dispose();shockMaterial?.dispose();
    shockRing=null;shockGeometry=null;shockMaterial=null;
    fxParticles=[];fxGroup=null;
    renderer?.dispose();renderer=null;clearCanvas();
  },{once:true});
  // A separate, short real-FBX contact scene for Forestfall. It renders
  // two *clones* of the locally imported skinned models inside the video's
  // 16:9 viewport. It never reuses/mutates the scored arena actors or combat
  // state. Missing private assets simply retain the original video fallback.
  const forestfallCore=window.NoahsForestfallCollisionCore;
  function forestfallCanStage(event){
    return Boolean(forestfallCore?.supports(event,{
      bear:!!loaded.bear,moose:!!loaded.moose,shark:!!loaded.shark,
      webgl:!!THREE&&!!renderer&&!loading
    })&&screen()==='BATTLE_PLAY'&&!bearReview?.active);
  }
  function createForestfallCollision({host,event}={}){
    if(!host||!forestfallCanStage(event))return null;
    let impactRenderer=null,finished=false;
    const disposable=[];
    try{
      const world=new THREE.Scene();
      const backdrop=new THREE.Color(0x193625);
      world.fog=new THREE.Fog(0x193625,11,35);
      world.add(new THREE.HemisphereLight(0xf4e4cb,0x35463a,2));
      const sun=new THREE.DirectionalLight(0xffd6a4,3.1);
      sun.position.set(-3,8,5);world.add(sun);
      const rim=new THREE.DirectionalLight(0x9bbbae,.95);
      rim.position.set(4,3,-4);world.add(rim);
      const ground=new THREE.Mesh(
        new THREE.PlaneGeometry(50,50),
        new THREE.MeshStandardMaterial({color:0x38533b,roughness:1,
          metalness:0,side:THREE.DoubleSide}));
      ground.rotation.x=-Math.PI/2;
      ground.position.y=-.025;
      ground.receiveShadow=true;
      // Same PS2-era forest as the fight, so the match-cut stays in one world.
      const forestRoot=window.NoahsForestArena?.build(THREE,world,{shadows:false,stage:arenaStage||undefined});
      if(forestRoot){
        forestRoot.traverse(o=>{if(o.geometry)disposable.push(o.geometry);
          if(o.material){disposable.push(o.material);if(o.material.map)disposable.push(o.material.map);}});
      }else world.add(ground);
      disposable.push(ground.geometry,ground.material);
      const dust=new THREE.Mesh(
        new THREE.RingGeometry(.75,1.05,48),
        new THREE.MeshBasicMaterial({color:0xe9d1a4,transparent:true,
          opacity:0,depthWrite:false,side:THREE.DoubleSide}));
      dust.rotation.x=-Math.PI/2;dust.position.y=.035;
      world.add(dust);disposable.push(dust.geometry,dust.material);
      // Widen the real contact lens enough to fit the airborne Bear's
      // head, both paws and Moose antlers in the same 16:9 frame.
      const camera3d=new THREE.PerspectiveCamera(39,16/9,.1,60);
      const slotDirection=event.attacker===0?1:-1;
      const stageActor=(id,slot)=>{
        const source=loaded[id];
        const model=source.clone(source.model);
        const pivot=new THREE.Group(),orient=new THREE.Group();
        pivot.add(orient);orient.add(model);world.add(pivot);
        const bounds=new THREE.Box3().setFromObject(model);
        const size=bounds.getSize(new THREE.Vector3());
        if(!Number.isFinite(size.y)||size.y<=0)
          throw Error('Invalid private '+id+' model bounds');
        const scale=Math.min(2.52/size.y,2.9/Math.max(.001,size.x),
          2.9/Math.max(.001,size.z));
        model.scale.multiplyScalar(scale);model.updateMatrixWorld(true);
        const fitted=new THREE.Box3().setFromObject(model);
        const center=fitted.getCenter(new THREE.Vector3());
        model.position.set(-center.x,-fitted.min.y,-center.z);
        const restX=model.position.x,restZ=model.position.z;
        orient.rotation.y=(slot===0?Math.PI/2:-Math.PI/2)+yaw[id];
        const roots=[];
        model.traverse(node=>{
          if(node.isBone&&/^RigRoot$/i.test(node.name))
            roots.push({node,x:node.position.x,z:node.position.z});
        });
        const mixer=new THREE.AnimationMixer(model);
        let current=null,currentKey=null;
        return {
          pivot,orient,model,
          play(key){
            const clip=source.clips[key]||source.clips.idle;
            if(!clip||currentKey===key)return;
            mixer.stopAllAction();
            const action=mixer.clipAction(clip,model);
            action.reset();action.enabled=true;action.setEffectiveWeight(1);
            action.setLoop(key==='idle'?THREE.LoopRepeat:THREE.LoopOnce,
              key==='idle'?Infinity:1);
            action.clampWhenFinished=true;action.play();
            current=action;currentKey=key;
          },
          sample(time){
            mixer.setTime(Math.max(0,time));
            model.position.x=restX;model.position.z=restZ;
            for(const root of roots){
              root.node.position.x=root.x;root.node.position.z=root.z;
            }
          },
          destroy(){mixer.stopAllAction();world.remove(pivot);}
        };
      };
      const bear=stageActor('bear',event.attacker);
      const moose=stageActor('moose',event.defender);
      bear.play('S');moose.play('idle');
      const groundY=.0;
      impactRenderer=new THREE.WebGLRenderer({alpha:true,antialias:false,
        powerPreference:'low-power'});
      impactRenderer.setClearColor(backdrop,.07);
      impactRenderer.outputColorSpace=THREE.SRGBColorSpace;
      impactRenderer.toneMapping=THREE.ACESFilmicToneMapping;
      impactRenderer.toneMappingExposure=1.12;
      impactRenderer.setPixelRatio(Math.min(1.35,window.devicePixelRatio||1));
      impactRenderer.domElement.setAttribute('aria-hidden','true');
      impactRenderer.domElement.dataset.forestfallFbx='bear-moose';
      host.append(impactRenderer.domElement);
      let width=0,height=0,collided=false;
      const update=(time,duration)=>{
        if(finished)return false;
        const pose=forestfallCore.at(time,duration);
        if(!pose.live)return false;
        const w=Math.max(2,host.clientWidth||960),
          h=Math.max(2,host.clientHeight||540);
        if(w!==width||h!==height){
          width=w;height=h;
          impactRenderer.setSize(width,height,false);
          camera3d.aspect=width/height;camera3d.updateProjectionMatrix();
        }
        const sign=slotDirection;
        bear.pivot.position.set(sign*pose.bearX,groundY+pose.bearY,-.08);
        bear.orient.rotation.z=sign*pose.bearLean;
        moose.pivot.position.set(sign*pose.mooseX,groundY,.02);
        moose.orient.rotation.z=sign*pose.mooseLean;
        const t=pose.movieTime;
        bear.sample(t-forestfallCore.ENTER);
        if(pose.contact&&!collided){
          collided=true;
          // This is a real source animation on the imported Moose FBX,
          // triggered at the source video landing. KO selects Death,
          // otherwise Hit_Stand_L01. No HP changes occur in this scene.
          moose.play(event.knockout?'knockout':'hit');
        }
        moose.sample(pose.contact?t-forestfallCore.CONTACT:t-forestfallCore.ENTER);
        dust.visible=pose.contact&&pose.dust>.001;
        dust.position.x=sign*.50;
        dust.scale.setScalar(.8+pose.dust*2.4);
        dust.material.opacity=.43*pose.dust;
        const cameraHit=pose.contact?
          Math.sin((t-forestfallCore.CONTACT)*51)*
          Math.max(0,1-(t-forestfallCore.CONTACT)/.27)*.05:0;
        camera3d.position.set(sign*(2.7-.45*pose.approach)+cameraHit,
          3.1-.30*pose.approach,9.8-.45*pose.approach);
        camera3d.lookAt(sign*.13,1.35,0);
        impactRenderer.render(world,camera3d);
        return true;
      };
      const stop=()=>{
        if(finished)return;
        finished=true;bear.destroy();moose.destroy();
        impactRenderer?.domElement.remove();
        for(const resource of disposable)resource.dispose();
        world.clear();
        impactRenderer?.forceContextLoss?.();
        impactRenderer?.dispose();
        impactRenderer=null;
      };
      return Object.freeze({update,stop,mode:'native-bear-moose-fbx'});
    }catch(error){
      impactRenderer?.domElement.remove();
      impactRenderer?.forceContextLoss?.();
      impactRenderer?.dispose();
      disposable.forEach(resource=>resource.dispose());
      // Never make local video playback contingent on WebGL success.
      status('Forestfall 3D contact unavailable: '+(error?.message||String(error))+
        '. The original video fallback remains playable.');
      return null;
    }
  }

  window.NoahsArena3D=Object.freeze({
    // dev/look tests only: live renderer, lights and actors
    _dev:()=>({THREE,renderer,hemi:hemiLight,sun:sunLight,fill:fillLight,actors}),
    openPanel,forestfallCanStage,createForestfallCollision,
    startBearReview,
    stopBearReview,
    getReviewState:()=>bearReview?{
      active:bearReview.active,event:bearReview.event,elapsed:sequence?.elapsed||0,
      done:bearReview.done,index:bearReview.index,countdown:bearReview.countdown
    }:null,
    getClipDuration:(index,move)=>nativeLength({attacker:index,move}),
    // the film's current staging (render harness / review)
    soloView:()=>lastSoloView,
    // Where the victim is on screen (0–1), so the damage number pops on it.
    getHitAnchor:()=>{
      if(!sequence||!filmCamera)return null;
      const mfa=mfRT?.hitAnchor?.();if(mfa)return mfa; // ── moose rebuild ──
      // ── bear rebuild ── (script beats: the lines close on the attacker or the boulder)
      const sl=lastSoloView?.script?.lines;
      if(sl==='rock'&&scriptRock?.visible){const v=scriptRock.getWorldPosition(new THREE.Vector3());v.project(filmCamera);return {x:(v.x+1)/2,y:(1-v.y)/2};}
      const d=actors[sl==='attacker'?sequence.event.attacker:sequence.event.defender];if(!d)return null;
      const c=d.joint?.get('RigSpine2')||d.joint?.get('RigChest');
      const v=c?c.getWorldPosition(new THREE.Vector3()):d.pivot.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,1,0));
      v.project(filmCamera);return {x:(v.x+1)/2,y:(1-v.y)/2};
    },
    getPopAnchor:()=>{
      if(!sequence||!filmCamera)return null;
      const mfp=mfRT?.popAnchor?.();if(mfp)return mfp; // ── moose rebuild ──
      const posing=sequence.solo&&cinematics.soloView(sequence.event,sequence.elapsed,nativeLength(sequence.event))?.pose;
      const d=actors[posing?sequence.event.attacker:sequence.event.defender];if(!d)return null;
      const v=d.pivot.getWorldPosition(new THREE.Vector3());v.y+=(posing?2.1:1.7)*(cinematics.SOLO_SCALE?.[d.id]||1);
      // the far crash: the number pops over the rocks it went into
      if(crashFx?.group.visible){crashFx.group.getWorldPosition(v);v.y+=3.4*crashFx.group.scale.y;}
      v.project(filmCamera);return {x:(v.x+1)/2,y:(1-v.y)/2};
    },
    getPortrait:(id)=>portraits[id]||null,
    // ── authored contact targets ── dev/harness: the last solve (numbers only)
    getContactSolve:()=>{const r=sequence?.ct,f=o=>o?{x:+o.x.toFixed(3),y:+o.y.toFixed(3),z:+o.z.toFixed(3)}:null;
      return r?{move:r.move,ok:r.ok,reason:r.reason,applied:r.applied,frozen:r.frozen,part:r.part,target:r.spec?.target?.name,
        offset:f(r.offset),tip:f(r.tip),spot:f(r.spot),gapBefore:r.gapBefore,gapAfter:r.gapAfter,
        alongBefore:r.alongBefore,alongAfter:r.alongAfter,guardK:r.guardK,combo:sequence.ctLog||[]}:{combo:sequence?.ctLog||[]};},
    // ...and the strike-to-spot gap as rendered right now (re-measured, nothing moved)
    measureContact:(move)=>{if(!sequence||!CT||!THREE)return null;const e=sequence.event,a=actors[e.attacker],d=actors[e.defender];
      const s=ctSolve(a,d,move||e.move,e.attacker===0?1:-1);if(!s)return null;
      const core=CT.penetration(ctCore(a),ctCore(d),e.attacker===0?1:-1,{x:0,y:0,z:0},CT.BAND*((cinematics.SOLO_SCALE?.[a.id]||1)+(cinematics.SOLO_SCALE?.[d.id]||1))/2);
      return {part:s.part,target:s.spec.target.name,gap:+(s.gapBefore??NaN).toFixed(3),along:+(s.alongBefore??NaN).toFixed(3),
        tip:s.tip&&[s.tip.x,s.tip.y,s.tip.z].map(n=>+n.toFixed(2)),spot:s.spot&&[s.spot.x,s.spot.y,s.spot.z].map(n=>+n.toFixed(2)),depth:Number.isFinite(core)?+core.toFixed(3):null};},
    // The live 3D film clock, so the DOM overlay and the rigs share one time.
    // ── round flow ── ms left of the two spin close-ups this round (0 when none are playing)
    spinLeft:()=>spinFeature&&renderer&&!document.hidden&&!window.__arkSpinHold?Math.max(0,2*SPIN_MS-(performance.now()-spinAt)):0,
    getSequence:()=>sequence&&renderer&&!document.hidden?{key:sequence.event.key,elapsed:sequence.elapsed}:null,
    // Diagnostic only: materials/programs of an actor (debugging renders).
    getMaterialDebug:(index=0)=>{
      const a=actors[index];if(!a)return null;const out=[];
      a.model.traverse(o=>{if(!o.isMesh)return;
        out.push({name:o.name,vis:o.visible,culled:o.frustumCulled,
          mats:[].concat(o.material).map(m=>({type:m.type,name:m.name,vis:m.visible,op:m.opacity,tr:m.transparent,side:m.side,
            prog:renderer?.properties.get(m)?.currentProgram?.name||null}))});});
      const progs=(renderer?.info.programs||[]).filter(p=>p.diagnostics&&!p.diagnostics.runnable).map(p=>({used:p.usedTimes,frag:p.diagnostics.fragmentShader?.log,vert:p.diagnostics.vertexShader?.log,key:String(p.cacheKey).slice(0,300)}));
      return {meshes:out,progs};
    },
    // Diagnostic only: which clip each live actor is playing.
    getClips:()=>actors.map(actor=>actor?{id:actor.id,key:actor.currentKey,
      pos:actor.pivot.position.toArray().map(n=>+n.toFixed(2)),rot:actor.pivot.rotation.toArray().slice(0,3).map(n=>+(+n).toFixed(2)),
      vis:actor.pivot.visible,
      files:actor.asset?.motionFiles||null,keys:Object.keys(actor.asset?.clips||{})}:null),
    // Diagnostic only: world-space X extent of each live skeleton (no mesh data).
    getReach:()=>actors.map(actor=>{
      if(!actor?.joint?.size||!THREE)return null;
      const v=new THREE.Vector3();let min=Infinity,max=-Infinity,lead=null;
      actor.model.updateMatrixWorld(true);
      for(const [name,bone] of actor.joint){bone.getWorldPosition(v);
        if(v.x<min)min=v.x;if(v.x>max)max=v.x;}
      return {id:actor.id,pivotX:actor.pivot.position.x,min,max};
    }),
    getStatus:()=>({bear:Boolean(loaded.bear),moose:Boolean(loaded.moose),shark:Boolean(loaded.shark),
      sceneReady:Boolean(renderer),active:actors.filter(Boolean).length,
      // The private FBX may not have a jaw bone or mouth morph. Expose
      // only the detected capability, not the private model data itself.
      bearHowlFace:actors.find(actor=>actor?.id==='bear')?.howlCapabilities||null,
      panelOpen:Boolean(panel),loading})
  });
})();
