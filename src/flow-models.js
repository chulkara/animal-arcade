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
  const TURN=Object.freeze({hero:.95,opp:-.95});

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
        renderer.toneMappingExposure=1.08;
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
    assets[id]=go(id,()=>{}).then(a=>{ready[id]=a;return a;}).catch(error=>{
      console.warn('[flow 3d] could not load',id,error);delete assets[id];return null;});
    return assets[id];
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
    if(idle)mixer.clipAction(idle).play();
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
    // warm sunset key from the lens side, cool sky, an orange rim behind
    scene.add(new THREE.HemisphereLight(0xe4eeff,0x3a2e24,1.5));
    const key=new THREE.DirectionalLight(0xfff0dc,2.0);key.position.set(pose==='opp'?-3:3,5,6);scene.add(key);
    const rim=new THREE.DirectionalLight(0xffa060,1.3);rim.position.set(pose==='opp'?4:-4,3,-6);scene.add(rim);
    const camera=new THREE.PerspectiveCamera(28,1,.05,200);
    return {id,pose,scene,model,turn,mixer,roots,camera,size,center,asset,swing:0,roar:null};
  }
  function frame(view,aspect){
    const {camera,size,center}=view;
    const t=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    const h=size.y*1.12,w=Math.hypot(size.x,size.z)*1.0;
    const dist=Math.max(h/(2*t),w/(2*t*aspect))+Math.max(size.x,size.z)*.18;
    camera.aspect=aspect;
    camera.position.set(center.x,center.y+size.y*.08,center.z+dist);
    camera.lookAt(center.x,center.y-size.y*.02,center.z);
    camera.updateProjectionMatrix();
  }
  // the paid Bear has a real mouth: it roars on OK!
  function roar(view){
    const clip=view.asset.clips.roarQuad||(view.asset.mouth==='native'?view.asset.clips.roar:null);
    if(!clip||view.roar)return;
    const a=view.mixer.clipAction(clip);a.reset();a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=false;
    const idle=view.mixer.clipAction(view.asset.clips.idle);
    a.crossFadeFrom(idle,.25,false).play();view.roar=a;
    const done=e=>{if(e.action!==a)return;view.mixer.removeEventListener('finished',done);idle.reset().play();a.crossFadeTo(idle,.35,false);view.roar=null;};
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
      view.mixer.update(still?0:dt);
      for(const a of view.roots){a.bone.position.x=a.x;a.bone.position.z=a.z;}
      // a slow sway toward the lens, never a full turntable
      if(!still){view.swing+=dt;view.turn.rotation.y=(TURN[pose]??TURN.hero)+Math.sin(view.swing*.45)*.09;}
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
