/* Noah's Arkade: the real 3D animals on the after-PLAY flow screens.
   Every element in the flow with data-akf-model="<id>" gets that animal's
   live model (idle clip, our lights) drawn into its box; its <img> stays as
   the fallback until the model is ready, and for good under ?no3d /
   __arkNoPacked / no WebGL. One transparent canvas over the stage loop
   (#akf-3d, outside #ui so it survives re-renders), one scissored viewport
   per box. Models load through NoahsArena3DLoader (the same packed /
   bundled files the arena uses; the paid Bear when it is on this machine)
   and are released when the battle starts. Pose: 'hero' faces right,
   'opp' faces left, both turned toward the lens. */
(function(){
  'use strict';
  const game=document.getElementById('game');
  if(!game)return;
  const off=()=>Boolean(window.__arkNoPacked||window.__arkFlowNo3d)||/[?&]no3d\b/.test(location.search);
  const canvas=document.createElement('canvas');
  canvas.id='akf-3d';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;
  game.appendChild(canvas);

  let THREE=null,renderer=null,raf=0,last=0,failed=false,booting=null;
  const assets={};   // id -> Promise<asset>
  const ready={};    // id -> asset
  const views=new Map(); // id:pose -> view
  const born=new WeakMap(); // slot element -> time it first drew
  // Arcade card screens (user's recording 12-25 s, Bengal Tiger): the animal
  // prowls TOWARD the lens in a slow walk-in-place, seen from high above
  // (~32 deg down), turned only a little off the lens, big, lit flat and
  // bright from the front with no dark side, and it pops in under a flash.
  const TURN=Object.freeze({hero:.85,opp:-.85});
  const ELEV=THREE_DEG(26);
  function THREE_DEG(d){return d*Math.PI/180;}
  const ARRIVE_MS=420;
  // the roar clip opens on a head-down gather: OK! starts it near the open mouth
  const ROAR_SKIP=.3;
  // prowl speed per animal (the Moose's pack walk rolls its body: it stands in its idle)
  const GAIT=Object.freeze(Object.assign({bear:.55,moose:.6},window.__arkFlowGait||{}));
  // menu-only clips (never used in a fight): the Moose's prowl, keyed by tools/blender/flow_prowl.py
  const FLOW_CLIPS=Object.freeze({moose:'./assets/flow/moose/Prowl.FBX'});
  const prowls={}; // id -> AnimationClip

  function reduced(){return game.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;}
  async function boot(){
    if(renderer||failed)return renderer;
    if(!booting)booting=(async()=>{
      try{
        ({THREE}=await window.NoahsArena3DLoader.getDeps());
        renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
        renderer.setClearColor(0x000000,0);
        renderer.outputColorSpace=THREE.SRGBColorSpace;
        renderer.toneMapping=THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.04;
        renderer.setScissorTest(true);
      }catch(error){failed=true;console.warn('[flow 3d] unavailable',error);}
      return renderer;
    })();
    return booting;
  }
  function load(id){
    if(assets[id])return assets[id];
    const L=window.NoahsArena3DLoader,core=window.NoahsArena3DCore;
    const bundled=Boolean(core?.BUNDLED?.[id]);
    const go=bundled?L?.loadBundled:L?.loadPacked;
    if(!go||!(bundled||core?.PACKED?.[id]))return Promise.resolve(null);
    assets[id]=go(id,()=>{}).then(async a=>{await loadProwl(id,a);ready[id]=a;return a;}).catch(error=>{
      console.warn('[flow 3d] could not load',id,error);delete assets[id];return null;});
    return assets[id];
  }
  // the prowl clip binds to the same Rig* bones; scale tracks dropped like the loader does
  async function loadProwl(id,asset){
    const url=FLOW_CLIPS[id];if(!url||prowls[id])return;
    try{
      const {FBXLoader}=await window.NoahsArena3DLoader.getDeps();
      const buf=await (await fetch(url,{cache:'no-cache'})).arrayBuffer();
      const clip=new FBXLoader().parse(buf,'').animations?.[0];
      if(!clip)return;
      const names=new Set();asset.model.traverse(n=>{if(n.isBone)names.add(n.name);});
      const kept=clip.tracks.filter(t=>!/\.scale$/.test(t.name)&&names.has(t.name.split(/[.\[]/)[0]));
      if(kept.length)prowls[id]=new THREE.AnimationClip('prowl',clip.duration,kept);
    }catch(error){console.warn('[flow 3d] no prowl for',id,error);}
  }
  function preload(ids){if(off())return;boot().then(r=>{if(r)for(const id of ids)if(id)load(id);});}

  // a little stage per animal and pose: its own scene, lights and camera
  function makeView(id,pose){
    const asset=ready[id];if(!asset||!THREE)return null;
    const scene=new THREE.Scene();
    const model=asset.clone(asset.model);
    const turn=new THREE.Group();turn.add(model);scene.add(turn);
    if(asset.bundled){model.updateMatrixWorld(true);model.traverse(o=>{if(o.isSkinnedMesh)o.boundingBox=null;});}
    const mixer=new THREE.AnimationMixer(model);
    const idle=asset.clips.idle||Object.values(asset.clips)[0];
    // the prowl: the walk cycle played slowly in place (root pinned below)
    const walk=pose==='hero'&&GAIT[id]?(prowls[id]||(id==='moose'?null:asset.clips.walk)):null;
    const base=walk||idle;
    if(base){const a=mixer.clipAction(base);a.timeScale=walk?GAIT[id]:1;a.play();}
    mixer.update(0);
    const roots=[];
    model.traverse(n=>{
      if(n.isMesh){n.frustumCulled=false;}
      if(n.isBone&&(/^RigRoot$/i.test(n.name)||(!n.parent?.isBone&&/^root$/i.test(n.name))))roots.push({bone:n,x:n.position.x,z:n.position.z});
    });
    // fit like the arena (3.1 m long, 3.7 m for the shark), feet on y=0
    let box=new THREE.Box3().setFromObject(model,true);
    let size=box.getSize(new THREE.Vector3());
    const reach=asset.fitLength||3.1;
    model.scale.multiplyScalar(Math.min(2.75/Math.max(size.y,1e-4),reach/Math.max(size.x,1e-3),reach/Math.max(size.z,1e-3)));
    model.updateMatrixWorld(true);
    box=new THREE.Box3().setFromObject(model,true);
    const c=box.getCenter(new THREE.Vector3());
    model.position.set(-c.x,-box.min.y+(id==='shark'?.5:0),-c.z);
    turn.rotation.y=TURN[pose]??TURN.hero;
    turn.updateMatrixWorld(true);
    box=new THREE.Box3().setFromObject(turn,true);
    size=box.getSize(new THREE.Vector3());
    const center=box.getCenter(new THREE.Vector3());
    // high-key, frontal: a white key from over the lens, a strong even sky,
    // a soft top light so the back reads; no coloured rim, no dark side
    scene.add(new THREE.HemisphereLight(0xffffff,0x7a6a58,1.45));
    const key=new THREE.DirectionalLight(0xffffff,1.9);key.position.set(pose==='opp'?-1.5:1.5,6,7);scene.add(key);
    const top=new THREE.DirectionalLight(0xfff6ea,.8);top.position.set(0,8,-2);scene.add(top);
    const camera=new THREE.PerspectiveCamera(30,1,.05,200);
    const corners=[];for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])for(const z of[box.min.z,box.max.z])corners.push(new THREE.Vector3(x,y,z));
    return {id,pose,scene,model,turn,mixer,base,roots,camera,size,center,corners,asset,swing:0,roar:null,fit:null};
  }
  // camera high above the lens side looking down at ELEV; the distance is
  // solved so the animal's (swaying) box just fills the slot (8% margin)
  function frame(view,aspect){
    const {camera,size,center}=view;
    camera.aspect=aspect;camera.updateProjectionMatrix();
    const dir=new THREE.Vector3(0,Math.sin(ELEV),Math.cos(ELEV));
    if(!view.fit||Math.abs(view.fit.aspect-aspect)>.01){
      const pts=view.corners;
      let dist=Math.max(size.x,size.y,size.z)*2.2;
      for(let i=0;i<6;i++){
        camera.position.copy(center).addScaledVector(dir,dist);camera.lookAt(center);camera.updateMatrixWorld();
        let m=0;for(const p of pts){const v=p.clone().project(camera);m=Math.max(m,Math.abs(v.x),Math.abs(v.y));}
        dist*=m/.96;
      }
      view.fit={aspect,dist};
    }
    camera.position.copy(center).addScaledVector(dir,view.fit.dist);
    camera.lookAt(center);
  }
  // the paid Bear has a real mouth: it roars on OK!
  function roar(view){
    const clip=view.asset.clips.roarQuad||(view.asset.mouth==='native'?view.asset.clips.roar:null);
    if(!clip||view.roar)return;
    const a=view.mixer.clipAction(clip);a.reset();a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=false;
    // fade from whatever it is doing (the prowl, or its idle) and back to it after
    const back=view.mixer.clipAction(view.base||view.asset.clips.idle);
    a.crossFadeFrom(back,.2,false).play();a.time=clip.duration*ROAR_SKIP;view.roar=a;
    const done=e=>{if(e.action!==a)return;view.mixer.removeEventListener('finished',done);back.reset().play();a.crossFadeTo(back,.35,false);view.roar=null;};
    view.mixer.addEventListener('finished',done);
  }

  function slots(){return game.dataset.screen==='FLOW'?[...document.querySelectorAll('#ui [data-akf-model]')]:[];}
  function loop(now){
    raf=0;
    const list=slots();
    if(!renderer||!list.length){canvas.hidden=true;return;}
    const dt=Math.min(.05,last?(now-last)/1000:0);last=now;
    const gr=game.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,1.5);
    if(canvas.width!==Math.round(gr.width*dpr)||canvas.height!==Math.round(gr.height*dpr))renderer.setSize(gr.width,gr.height,false),renderer.setPixelRatio(dpr),renderer.setSize(gr.width,gr.height,false);
    canvas.hidden=false;
    renderer.setScissor(0,0,gr.width,gr.height);renderer.setViewport(0,0,gr.width,gr.height);renderer.clear();
    const still=reduced();
    for(const el of list){
      const id=el.dataset.akfModel,pose=el.dataset.akfPose||'hero';
      if(!ready[id]){load(id);continue;}
      const key=id+':'+pose;let view=views.get(key);
      if(!view){view=makeView(id,pose);if(!view)continue;views.set(key,view);}
      const r=el.getBoundingClientRect();
      const x=r.left-gr.left,y=r.top-gr.top,w=r.width,h=r.height;
      if(w<4||h<4||x>gr.width||y>gr.height||x+w<0||y+h<0)continue;
      if(el.dataset.akfRoar&&!view.roared){view.roared=true;roar(view);}
      // arrival: pops in from 55% under the DOM flare (the arcade's scan flash)
      if(el.dataset.akfArrive){if(!born.has(el))born.set(el,now);const k=Math.min(1,(now-born.get(el))/ARRIVE_MS);const e=1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2);view.turn.scale.setScalar(k<1?.55+.45*e:1);}
      else view.turn.scale.setScalar(1);
      view.mixer.update(still?0:dt);
      for(const a of view.roots){a.bone.position.x=a.x;a.bone.position.z=a.z;}
      // a slow sway toward the lens, never a full turntable
      if(!still){view.swing+=dt;view.turn.rotation.y=(TURN[pose]??TURN.hero)+Math.sin(view.swing*.4)*.06;}
      frame(view,w/h);
      const by=gr.height-(y+h);
      renderer.setViewport(x,by,w,h);renderer.setScissor(x,by,w,h);
      renderer.render(view.scene,view.camera);
      el.classList.add('is-3d');
    }
    raf=requestAnimationFrame(loop);
  }
  function kick(){
    if(off()||failed)return;
    if(!slots().length)return;
    boot().then(r=>{if(r&&!raf){last=0;raf=requestAnimationFrame(loop);}});
  }
  function release(){
    cancelAnimationFrame(raf);raf=0;canvas.hidden=true;
    for(const v of views.values()){v.mixer.stopAllAction();}
    views.clear();
    for(const id of Object.keys(ready)){try{ready[id].dispose();}catch{}delete ready[id];delete assets[id];}
    if(renderer){renderer.dispose();renderer.forceContextLoss?.();renderer=null;booting=null;}
  }
  window.addEventListener('arkade:screenchange',e=>{
    const s=e.detail?.screen;
    if(s==='FLOW')requestAnimationFrame(kick);
    else{cancelAnimationFrame(raf);raf=0;canvas.hidden=true;for(const v of views.values())v.roared=false;}
    if(s==='BATTLE_PLAY')release();
  });
  window.NoahsFlowModels=Object.freeze({preload,release,kick,state:()=>({ready:Object.keys(ready),views:[...views.keys()],live:Boolean(raf)})});
})();
