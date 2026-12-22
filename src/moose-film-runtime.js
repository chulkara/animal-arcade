/* Staging of the Moose's replicated attack films in the 3D arena
 * (shot tables: src/moose-films-core.js; timeline + camera: the cinematics
 * core's `mfilm` branch). The arena runtime hands this module its actors and
 * calls: advance() before the rigs tick (clips, sounds, the hand-over at the
 * end), stage() after they tick (placing both animals, the herd, the effects),
 * frame() every frame (clean-up), planet() for the shots that leave the arena.
 * All effects are our own: dust puffs, a herd of clones of our Moose, light
 * beams and rock chips, our Earth (art-stage makeEarth) with a ring of light,
 * a fire shell and a streak that runs round it. */
(function(){
'use strict';
function create(ctx){
  const THREE=ctx.THREE,cin=ctx.cinematics,MF=window.NoahsMooseFilms;
  if(!THREE||!cin||!MF)return null;
  const V=new THREE.Vector3(),V2=new THREE.Vector3();
  const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
  const cl=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  let herd=[],herdSlot=-1,dust=null,glow=null,burst=null,world=null,live=false,anchor=null,popFixed=null;
  // ── clips: every pose is scrubbed from the film clock (no free-running mixers)
  // stand-ins while a keyed clip is missing
  const STANDIN={
    lift:t=>({clip:'charge',t:t<MF.LIFT.hook?.2+.4*t/MF.LIFT.hook:t<MF.LIFT.hold?.62+.3*(t-MF.LIFT.hook)/(MF.LIFT.hold-MF.LIFT.hook):t<MF.LIFT.fling?.93:.8+.2*(t-MF.LIFT.fling)/(MF.LIFT.end-MF.LIFT.fling)}),
    ram:t=>({clip:'charge',t:.1+(t*.6)%.5})
  };
  function setClip(actor,spec){
    if(!actor||!spec?.clip)return;
    const clips=actor.asset?.clips||{};
    let key=spec.clip,t=spec.t||0,loop=Boolean(spec.loop);
    if(!clips[key]&&STANDIN[key]){const s=STANDIN[key](t);key=s.clip;t=s.t;loop=false;}
    if(!clips[key]){key=clips.idle?'idle':null;loop=true;}
    if(!key)return;
    if(actor.mfKey!==key||actor.currentKey!==key){
      actor.currentKey=null;actor.native(key,0);actor.mfKey=key;
      if(actor.current){actor.current.setLoop(THREE.LoopRepeat,Infinity);actor.current.clampWhenFinished=false;actor.current.timeScale=0;}
    }
    if(actor.current){const d=actor.current.getClip().duration||1;
      actor.current.timeScale=0;actor.current.paused=false;actor.current.enabled=true;
      actor.current.time=loop?((t%d)+d)%d:Math.min(d-.002,Math.max(0,t));}
  }
  const slotDir=a=>a.slot===0?1:-1;
  // attack frame → the arena: X mirrored by the attacker's side
  function place(actor,s,dir,baseX){
    const sd=slotDir(actor),h=(actor.spinCentre??.95*(cin.SOLO_SCALE?.[actor.id]||1));
    const roll=s.roll||0,yaw=s.yaw||0;
    actor.pivot.position.set(dir*(s.x??baseX),(s.y||0)+h*(1-Math.cos(roll)),(s.z||0)-h*Math.sin(roll)*Math.cos(yaw));
    actor.pivot.rotation.set(roll,-sd*yaw,(s.pitch||0)*-sd,'YXZ');
    actor.orientation.rotation.z=0;actor.orientation.position.y=0;
    actor.flinchLevel=0;actor.roarLevel=0;
  }
  // ── the herd: clones of the attacker's own model
  function ensureHerd(attacker,n){
    const layout=ctx.layout();
    if(herd.length&&(herd[0].pivot.parent!==layout||herdSlot!==attacker.slot)){for(const h of herd)try{h.destroy();}catch(e){}herd=[];}
    while(herd.length<n){const h=ctx.makeActor(attacker.id,attacker.slot);if(!h)break;h.pivot.visible=false;herd.push(h);}
    herdSlot=attacker.slot;return herd;
  }
  function stageHerd(list,attacker,dir){
    if(!list||!list.length){for(const h of herd)h.pivot.visible=false;return;}
    const hs=ensureHerd(attacker,list.length);
    hs.forEach((h,i)=>{const s=list[i];h.pivot.visible=Boolean(s);if(!s)return;
      setClip(h,s);h.tick(0);place(h,s,dir,0);});
  }
  // ── dust: one pool of soft puffs
  function ensureDust(){
    if(dust)return dust;
    const tex=ctx.puffTexture();
    dust=[...Array(64)].map(()=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xcdb690,transparent:true,depthWrite:false,opacity:0,fog:true}));
      sp.visible=false;sp.renderOrder=6;ctx.scene().add(sp);return sp;});
    return dust;
  }
  function stageDust(list,dir){
    const pool=ensureDust();let n=0;
    for(const [ei,e] of (list||[]).entries()){
      const count=e.kind==='cloud'?26:e.kind==='plume'?12:7,t=Math.max(0,e.age||0)/1000,size=e.size||1.5;
      for(let j=0;j<count&&n<pool.length;j++,n++){
        const sp=pool[n],a=rnd(j*3+ei*17+1),b=rnd(j*3+ei*17+2),c=rnd(j*3+ei*17+3);
        let x=e.x,y=e.y,z=e.z,sc=size,op=.6;
        if(e.kind==='plume'){
          const ang=a*Math.PI*2,sp0=(.6+b)*size*1.3,u=Math.min(t,1.4);
          x+=Math.cos(ang)*sp0*u*(1-.3*u)*.8;z+=Math.sin(ang)*sp0*u*(1-.3*u)*.5;
          y+=(.5+c)*size*1.5*u-size*.55*u*u;sc=size*(.45+1.1*Math.min(1,u*2.2))*(.7+.6*b);op=.8*cl(1-t/1.25);
        }else if(e.kind==='trail'){
          x-=a*size*2.6;y+=b*size*.7;z+=(c-.5)*size*1.1;sc=size*(.6+.9*a);op=.5*(1-a*.7);
        }else{
          const ang=a*Math.PI*2+t*.25*(b-.5),r=Math.sqrt(b)*size*.62;
          x+=Math.cos(ang)*r*1.5;y+=(c-.25)*size*.55+.08*size*Math.sin(t*1.3+j);z+=Math.sin(ang)*r*.5;
          sc=size*(.55+.5*c);op=.9*(e.a??1);
        }
        sp.position.set(dir*x,Math.max(.05,y),z);sp.scale.set(sc*1.25,sc,1);sp.material.opacity=op;sp.material.rotation=(a-.5)*1.2;sp.visible=op>.01;
      }
    }
    for(;n<pool.length;n++)pool[n].visible=false;
  }
  // ── the light on the rack
  function stageGlow(k,attacker){
    if(!glow){glow=new THREE.Sprite(new THREE.SpriteMaterial({map:ctx.glowTex(),transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,opacity:0,fog:false}));
      glow.visible=false;glow.renderOrder=9;ctx.scene().add(glow);}
    const head=k>0&&attacker?.pivot.visible?attacker.joint?.get('RigHead'):null;
    glow.visible=Boolean(head);if(!head)return;
    head.getWorldPosition(V);glow.position.copy(V);glow.position.y+=.35;
    const s=1.1+3.2*k;glow.scale.set(s,s,1);glow.material.opacity=.35+.6*k;
  }
  // ── the ground bursting into light (P): beams, a pillar, rock chips
  function ensureBurst(){
    if(burst)return burst;
    const g=new THREE.Group();g.visible=false;ctx.scene().add(g);
    const c=document.createElement('canvas');c.width=32;c.height=128;const x=c.getContext('2d');
    const gr=x.createLinearGradient(0,0,32,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=gr;x.fillRect(0,0,32,128);const gv=x.createLinearGradient(0,0,0,128);gv.addColorStop(0,'rgba(0,0,0,1)');gv.addColorStop(.35,'rgba(0,0,0,0)');
    x.globalCompositeOperation='destination-out';x.fillStyle=gv;x.fillRect(0,0,32,128);
    const tex=new THREE.CanvasTexture(c);
    const beams=[...Array(12)].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xfffbe6,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));g.add(s);return s;});
    const pillar=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));g.add(pillar);
    const pool=new THREE.Sprite(new THREE.SpriteMaterial({map:ctx.glowTex(),color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));g.add(pool);
    const geo=window.NoahsArtStage?.rockGeometry?window.NoahsArtStage.rockGeometry(THREE,5,1):new THREE.IcosahedronGeometry(1,0);
    const mat=new THREE.MeshLambertMaterial({color:0x3b332b});
    const chips=[...Array(30)].map(()=>{const m=new THREE.Mesh(geo,mat);g.add(m);return m;});
    burst={g,beams,pillar,pool,chips};return burst;
  }
  function stageBurst(fx,dir,time,defender){
    const on=fx.burst||fx.chipsSky!=null;
    if(!on){if(burst)burst.g.visible=false;return;}
    const b=ensureBurst();b.g.visible=true;
    const t=time/1000;
    if(fx.burst){
      const k=fx.burst.k,x=dir*fx.burst.x,z=fx.burst.z||0;
      b.beams.forEach((s,i)=>{const a=rnd(i+1)*Math.PI*2,r=.3+rnd(i+31)*1.7,fl=.55+.45*Math.sin(t*23+i*2.1),h=(2.2+4.5*rnd(i+7))*(.4+.6*k)*fl;
        s.visible=true;s.position.set(x+Math.cos(a)*r,h/2,z+Math.sin(a)*r*.8);s.scale.set(.25+.5*rnd(i+3),h,1);s.material.opacity=.85*fl;});
      b.pool.visible=true;b.pool.position.set(x,.35,z+.4);const ps=4.5+2.5*k;b.pool.scale.set(ps*1.4,ps*.55,1);b.pool.material.opacity=.9;
      b.pillar.visible=Boolean(fx.pillar);if(fx.pillar){b.pillar.position.set(x,24,z);b.pillar.scale.set(3.2,48,1);b.pillar.material.opacity=1;}
      b.chips.forEach((m,i)=>{const ph=(t*1.35+rnd(i+11))%1,a=rnd(i+5)*Math.PI*2,r=.4+rnd(i+9)*2.2,v=5+5*rnd(i+13);
        m.visible=true;m.position.set(x+Math.cos(a)*r*(.5+ph),v*ph-4.2*ph*ph+.1,z+Math.sin(a)*r*.7+.6);
        const s=.07+.16*rnd(i+2);m.scale.set(s,s*.8,s);m.rotation.set(t*5+i,t*3+i*2,i);});
    }else{
      // the red sky: chips fly up past the thrown victim
      for(const s of b.beams)s.visible=false;b.pool.visible=false;b.pillar.visible=false;
      const p=defender.pivot.getWorldPosition(V);
      b.chips.forEach((m,i)=>{const a=rnd(i+5)*Math.PI*2,r=1.2+rnd(i+9)*5.5,up=((t*.9+rnd(i+11))%1)*9-4.5;
        m.visible=true;m.position.set(p.x+Math.cos(a)*r,p.y+up+1,p.z+Math.sin(a)*r*.6-1);
        const s=.12+.3*rnd(i+2);m.scale.set(s,s*.8,s);m.rotation.set(t*3+i,t*2+i*2,i);});
    }
  }
  // ── our world from space (P's ring + fire, S's streak round the globe)
  function ensureWorld(){
    if(world||world===false)return world||null;
    const make=window.NoahsArtStage?.makeEarth;
    if(!make){world=false;return null;}
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x02030a);
    const camera=new THREE.PerspectiveCamera(30,16/9,.1,3000);
    const earth=make(THREE,{radius:10});scene.add(earth);
    const sun=new THREE.DirectionalLight(0xfff4e0,3.2);sun.position.set(-10,12,44);scene.add(sun);
    scene.add(new THREE.AmbientLight(0x2a3a58,.75));
    const n=1200,pos=new Float32Array(n*3);
    for(let i=0;i<n;i++){const u=rnd(i*2+1)*2-1,a=rnd(i*2+2)*Math.PI*2,R=700+rnd(i+5)*300,s=Math.sqrt(1-u*u);pos.set([Math.cos(a)*s*R,u*R,Math.sin(a)*s*R],i*3);}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));
    scene.add(new THREE.Points(sg,new THREE.PointsMaterial({size:1.5,sizeAttenuation:false,color:0xe8eeff,fog:false})));
    // where it happened: on the lit face, up and to the left
    const spot=new THREE.Vector3(-.42,.5,.76).normalize();
    // a ring of light opening on the surface
    const rc=document.createElement('canvas');rc.width=rc.height=256;const rx=rc.getContext('2d');
    const rg=rx.createRadialGradient(128,128,60,128,128,126);rg.addColorStop(0,'rgba(255,255,255,0)');rg.addColorStop(.62,'rgba(255,250,225,0)');
    rg.addColorStop(.8,'rgba(255,252,235,1)');rg.addColorStop(.9,'rgba(255,240,190,.5)');rg.addColorStop(1,'rgba(255,230,160,0)');
    rx.fillStyle=rg;rx.fillRect(0,0,256,256);
    const ring=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(rc),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
    ring.position.copy(spot).multiplyScalar(10.6);ring.lookAt(spot.clone().multiplyScalar(40));scene.add(ring);
    const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:ctx.glowTex(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    flare.position.copy(spot).multiplyScalar(10.4);scene.add(flare);
    // the fire: a shell that spreads from the spot until it wraps the world
    const fire=new THREE.Mesh(new THREE.SphereGeometry(10.35,96,64),new THREE.ShaderMaterial({
      uniforms:{uK:{value:0},uT:{value:0},uSpot:{value:spot.clone()}},transparent:true,depthWrite:false,
      vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:[
        'uniform float uK;uniform float uT;uniform vec3 uSpot;varying vec3 vP;',
        'float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}',
        'float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
        ' return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),',
        '  mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}',
        'void main(){float ang=acos(clamp(dot(vP,uSpot),-1.,1.))/3.14159;',
        ' float f=n(vP*4.+uT*.5)*.6+n(vP*9.-uT*.8)*.3+n(vP*19.+uT)*.1;',
        ' float edge=uK*1.25-ang+(f-.5)*.22;float a=smoothstep(0.,.07,edge);',
        ' vec3 hot=mix(vec3(1.,.93,.6),vec3(1.,.42,.06),smoothstep(.0,.3,edge));',
        ' vec3 col=mix(hot,vec3(.62,.09,.02),smoothstep(.35,.8,f)*smoothstep(.1,.5,edge));',
        ' gl_FragColor=vec4(col*(1.15+.5*f),a);}'].join('\n')}));
    scene.add(fire);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:ctx.glowTex(),color:0xff8a3a,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));
    halo.scale.set(34,34,1);halo.renderOrder=-1;scene.add(halo);
    // the streak: a head of light and its tail on an orbit just over the surface
    const trail=[...Array(70)].map((_,i)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ctx.glowTex(),color:i?0xffd890:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(s);return s;});
    const tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(.42,0,-.28));
    world={scene,camera,earth,ring,flare,fire,halo,trail,tilt,spot};return world;
  }
  function planet(spec,time,aspect){
    const w=ensureWorld();if(!w||!spec)return null;
    const k=spec.k,mode=spec.mode;
    w.camera.aspect=aspect;w.camera.updateProjectionMatrix();
    const d=mode==='streak'?44-4*k:mode==='ring'?47-3*k:44-2.5*Math.min(1,k);
    w.camera.position.set(Math.sin(.18)*d,3.5,Math.cos(.18)*d);w.camera.lookAt(0,.6,0);
    w.earth.update(time*2);
    w.ring.visible=mode==='ring';w.flare.visible=mode==='ring';
    if(mode==='ring'){const s=1.5+15*k*k;w.ring.scale.set(s,s,1);w.ring.material.opacity=.95*(1-.4*k);const f=3+7*Math.sin(Math.PI*Math.min(1,k*1.4));w.flare.scale.set(f,f,1);}
    w.fire.visible=mode==='fire';w.halo.material.opacity=mode==='fire'?.75*cl(k*1.4):0;
    if(mode==='fire'){w.fire.material.uniforms.uK.value=cl(.1+k*.95,0,1.3);w.fire.material.uniforms.uT.value=time/1000;}
    const on=mode==='streak';
    if(on){
      // two and a half laps, quick
      const head=.9+k*Math.PI*5;
      w.trail.forEach((s,i)=>{const a=head-i*.035,p=V.set(Math.cos(a)*10.5,0,Math.sin(a)*10.5).applyQuaternion(w.tilt);
        s.visible=a>.9;s.position.copy(p);const sc=i?1.1*(1-i/75):2.4;s.scale.set(sc,sc,1);s.material.opacity=i?.75*(1-i/70):1;});
    }else for(const s of w.trail)s.visible=false;
    return w;
  }
  // ── per frame, before the rigs tick: clips, sounds, the hand-over at the end
  function advance(event,timing,attacker,defender){
    const seq=ctx.seq();
    if(!seq||ctx.reduced()||!attacker||!defender)return false;
    if(seq.finished||seq.elapsed<timing.actionLead)return false;
    const end=event.finished?timing.victoryStart:timing.returnAt;
    seq.attackStarted=true;seq.contact=true;seq.tumbled=true;seq.landed=true;seq.lain=true;
    if(seq.elapsed>=end){
      // back to the arena: both on their marks (a knocked-out loser lies on its own)
      teardown();seq.mfView=null;
      attacker.mfKey=null;defender.mfKey=null;
      attacker.idle(0);defender.idle(0);
      seq.finished=true;
      if(event.finished){
        defender.currentKey=null;defender.native('knockout',0);
        if(defender.current){const d=defender.current.getClip().duration;defender.current.time=Math.max(0,d-.04);}
        attacker.native('idle',0);
        seq.victoryPlayed=true;seq.victoryMoved=true;seq.victoryLowered=true;seq.victoryPosition='quadruped';
      }
      return true;
    }
    const mv=MF.view(event.move,seq.elapsed-timing.actionLead);
    seq.mfView=mv;live=true;
    if(!mv.a.hide)setClip(attacker,mv.a);
    if(mv.v.clip)setClip(defender,mv.v);
    const A=window.NoahsAudio,quiet=window.NoahsForestfall?.getStatus?.().playing;
    if(mv.name!==seq.mfShot){
      seq.mfShot=mv.name;
      if(!quiet){
        if(['rushLens','passLens','sky','face','runOff','rockPush','redSky','fall'].includes(mv.name))A?.cue('cinemaRush');
        if(['showcase','paw','faceLens'].includes(mv.name))A?.cue('mooseBellow');
        if(['farBlast','burst','worldFire'].includes(mv.name))A?.cue('miracleBoom');
        if(['erupt','herd','world'].includes(mv.name))A?.cue('miracleRumble');
      }
    }
    const blows=timing.blows||[];seq.mfBlow??=0;
    while(seq.mfBlow<blows.length&&seq.elapsed>=blows[seq.mfBlow]){seq.mfBlow++;if(!quiet)A?.cue(seq.mfBlow%2?'impact':'thud');}
    return true;
  }
  // ── per frame, after the rigs tick: where everything is
  function stage(event,timing,attacker,defender,time){
    const seq=ctx.seq(),mv=seq?.mfView;
    if(!mv||!attacker||!defender)return;
    const dir=event.attacker===0?1:-1,fx=mv.fx;
    place(attacker,mv.a,dir,MF.A0);
    if(mv.v.attach){
      // on the rack: hung from the attacker's head bone
      attacker.pivot.updateMatrixWorld(true);
      const head=attacker.joint?.get('RigHead'),at=mv.v.attach,yaw=mv.a.yaw||0;
      if(head)head.getWorldPosition(V);else attacker.pivot.getWorldPosition(V).setY(2);
      const h=(defender.spinCentre??.95*(cin.SOLO_SCALE?.[defender.id]||1));
      const wx=V.x+dir*Math.cos(yaw)*at.fwd,wz=V.z+Math.sin(yaw)*at.fwd,wy=V.y+at.up-h;
      ctx.layout().worldToLocal(V2.set(wx,wy,wz));
      place(defender,{...mv.v,x:dir*V2.x,y:Math.max(0,V2.y),z:V2.z},dir,MF.V0);
    }else place(defender,mv.v,dir,MF.V0);
    stageHerd(fx.herd,attacker,dir);
    stageDust(fx.dust,dir);
    stageGlow(fx.glow||0,attacker);
    stageBurst(fx,dir,time||0,defender);
    // where the speed lines converge
    anchor=null;popFixed=fx.planet?{x:.5,y:.42}:null;
    const cam=ctx.camera();
    if(fx.lines&&cam&&fx.linesAt&&fx.linesAt!=='v'){
      if(fx.linesAt==='rocks')V.set(dir*MF.ROCKS.x,2.4,MF.ROCKS.z);
      else{const b=attacker.joint?.get(fx.linesAt==='head'?'RigHead':'RigSpine2');attacker.pivot.updateMatrixWorld(true);
        if(b)b.getWorldPosition(V);else attacker.pivot.getWorldPosition(V).setY(1.5);}
      V.project(cam);anchor={x:(V.x+1)/2,y:(1-V.y)/2};
    }
  }
  function teardown(){
    live=false;anchor=null;popFixed=null;
    for(const h of herd)h.pivot.visible=false;
    if(dust)for(const s of dust)s.visible=false;
    if(glow)glow.visible=false;
    if(burst)burst.g.visible=false;
  }
  // every frame: nothing of a film may outlive it (a skipped or replaced sequence)
  function frame(){
    const seq=ctx.seq();
    if(live&&(!seq||seq.finished||!seq.mfView))teardown();
  }
  function dispose(){teardown();for(const h of herd)try{h.destroy();}catch(e){}herd=[];}
  return {advance,stage,frame,planet,dispose,hitAnchor:()=>live?anchor:null,popAnchor:()=>live?popFixed:null,active:()=>live};
}
window.NoahsMooseFilmRuntime={create};
})();
