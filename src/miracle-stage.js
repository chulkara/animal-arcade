/* Miracle phenomena for Noah's Arkade: the set pieces a Miracle card's ✦ hit
 * plays far above the arena (combat-cinematics-core MIRACLE_FILM). Original
 * procedural scenes, one per Miracle card; nothing here is taken from any
 * other game. Built lazily with the page's THREE (passed to create()). */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NoahsMiracleStage=api;
})(typeof window!=='undefined'?window:null,function(){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const span=(k,a,b)=>clamp((k-a)/(b-a),0,1);
// Per phenomenon: the pillar's colour, the arena's tint and fog while the
// victim stands under it, and the colour of its blast.
const LOOK=Object.freeze({
  starfall:Object.freeze({pillar:0x7fd6ff,tint:[.5,.42,.85],fog:0x2a1a5a,blast:0xffd27a}),
  storm:Object.freeze({pillar:0xd8ff8a,tint:[.42,.5,.55],fog:0x1d2a30,blast:0xeaff9a}),
  tide:Object.freeze({pillar:0x6ff5ff,tint:[.34,.62,.72],fog:0x0e3c50,blast:0xbff8ff}),
  dawn:Object.freeze({pillar:0xffd070,tint:[1,.62,.4],fog:0xa04a30,blast:0xffe7a0}),
  eclipse:Object.freeze({pillar:0xc49bff,tint:[.36,.26,.52],fog:0x1a0c30,blast:0xe0c8ff}),
  summit:Object.freeze({pillar:0xe8f6ff,tint:[.72,.82,1],fog:0x8aa6c8,blast:0xffffff})
});
function look(type){return LOOK[type]||LOOK.starfall;}
// deterministic noise for the canvases (no Math.random: same art every run)
function rng(seed){let s=seed>>>0||1;return()=>(s=(s*16807)%2147483647)/2147483647;}
function noise2(seed,P=32){
  const r=rng(seed),lat=Float32Array.from({length:P*P},r);
  const at=(a,b)=>lat[((b%P+P)%P)*P+((a%P+P)%P)];
  return (x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
    const A=at(xi,yi),B=at(xi+1,yi),C=at(xi,yi+1),D=at(xi+1,yi+1);
    return A+(B-A)*sx+(C-A)*sy+(A-B-C+D)*sx*sy;};
}
function canvas(w,h){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
// The arena's sky while the victim stands under the phenomenon (the dome's
// texture: top of the canvas is the zenith, the middle the horizon).
function skyCanvas(type){
  const W=256,H=256,c=canvas(W,H);if(!c)return null;
  const g=c.getContext('2d'),r=rng(type.length*97+11);
  const grads={
    starfall:[[0,'#05021a'],[.3,'#1b0b48'],[.45,'#6a2c9e'],[.5,'#ff9fd0'],[.56,'#5a2070'],[1,'#12062a']],
    storm:[[0,'#06090e'],[.3,'#18242c'],[.46,'#3c5048'],[.5,'#a8c890'],[.55,'#263432'],[1,'#0c1214']],
    tide:[[0,'#020c1a'],[.3,'#0b2e48'],[.46,'#1a7090'],[.5,'#9ff0ff'],[.55,'#0d4a60'],[1,'#03141c']],
    dawn:[[0,'#2a0f3a'],[.25,'#7a2a4a'],[.42,'#e0703a'],[.5,'#fff0a0'],[.56,'#c0502a'],[1,'#401818']],
    eclipse:[[0,'#000000'],[.3,'#0c0418'],[.46,'#3a1060'],[.5,'#e8d0ff'],[.55,'#2a0a44'],[1,'#06020c']],
    summit:[[0,'#3a5c8c'],[.3,'#7aa0d0'],[.45,'#cfe4ff'],[.5,'#ffffff'],[.55,'#a8c0dc'],[1,'#506888']]
  }[type]||[[0,'#05021a'],[.5,'#ff9fd0'],[1,'#12062a']];
  const grad=g.createLinearGradient(0,0,0,H);for(const [a,col] of grads)grad.addColorStop(a,col);
  g.fillStyle=grad;g.fillRect(0,0,W,H);
  if(type!=='summit'&&type!=='dawn'){
    for(let i=0;i<300;i++){const x=r()*W,y=r()*H*.46,s=r()<.07?1.4:.6;
      g.fillStyle=`rgba(255,250,235,${.4+r()*.6})`;g.beginPath();g.arc(x,y,s,0,7);g.fill();}
  }
  if(type==='storm'||type==='summit'||type==='tide'){
    // a band of cloud above the horizon
    const n=noise2(type.length*31,16);
    const img=g.getImageData(0,0,W,H),d=img.data;
    for(let y=0;y<H*.5;y++)for(let x=0;x<W;x++){
      const v=y/H,band=Math.max(0,1-Math.abs(v-.33)*4.2);
      const a=Math.max(0,n(x/W*16,y/H*24)*.8+n(x/W*32,y/H*48)*.45-.6)*band;
      const o=(y*W+x)*4,cc=type==='summit'?[255,255,255]:type==='tide'?[150,220,240]:[90,110,110];
      for(let ch=0;ch<3;ch++)d[o+ch]=d[o+ch]+(cc[ch]-d[o+ch])*Math.min(1,a*1.6);
    }
    g.putImageData(img,0,0);
  }
  return c;
}
// A soft round glow (sprites: comet heads, suns, flashes).
function glowCanvas(core=.12){
  const S=128,c=canvas(S,S);if(!c)return null;const g=c.getContext('2d');
  const gr=g.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(core,'rgba(255,255,255,.85)');
  gr.addColorStop(.4,'rgba(255,255,255,.22)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,S,S);return c;
}
// Thin radial rays (sun, flare).
function raysCanvas(n=24,seed=3){
  const S=256,c=canvas(S,S);if(!c)return null;const g=c.getContext('2d'),r=rng(seed);
  g.translate(S/2,S/2);g.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2+r()*.12,len=S*(.3+.2*r()),w=2+r()*5;
    const gr=g.createLinearGradient(0,0,Math.cos(a)*len,Math.sin(a)*len);
    gr.addColorStop(0,'rgba(255,255,255,.7)');gr.addColorStop(1,'rgba(255,255,255,0)');
    g.strokeStyle=gr;g.lineWidth=w;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*len,Math.sin(a)*len);g.stroke();}
  return c;
}
// A ring (corona, shockwave front).
function ringCanvas(inner=.6,outer=.72){
  const S=256,c=canvas(S,S);if(!c)return null;const g=c.getContext('2d');
  const gr=g.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
  gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(Math.max(0,inner-.12),'rgba(255,255,255,0)');
  gr.addColorStop(inner,'rgba(255,255,255,.9)');gr.addColorStop(outer,'rgba(255,255,255,.25)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,S,S);return c;
}
// Our planet seen from space (the arena's world): ocean, land, ice caps.
function planetCanvas(){
  const W=1024,H=512,c=canvas(W,H);if(!c)return null;
  const g=c.getContext('2d'),img=g.createImageData(W,H),d=img.data,n=noise2(77,32);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/W,v=y/H,lat=Math.abs(v-.5)*2;
    const h=n(u*10,v*6)*.62+n(u*24,v*14)*.28+n(u*60,v*36)*.12+n(u*140,v*80)*.05;
    const o=(y*W+x)*4;let col;
    if(lat>.86)col=[236,244,250];
    else if(h>.56){const t=clamp((h-.56)/.25,0,1);col=lat>.6?[150,150,120]:[lerp(70,150,t),lerp(120,120,t),lerp(52,74,t)];}
    else{const t=clamp(h/.56,0,1);col=[lerp(12,34,t),lerp(40,104,t),lerp(110,176,t)];}
    d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=255;
  }
  g.putImageData(img,0,0);return c;
}
function cloudsCanvas(seed=5,white=[255,255,255],cover=.55){
  const W=512,H=256,c=canvas(W,H);if(!c)return null;
  const g=c.getContext('2d'),img=g.createImageData(W,H),d=img.data,n=noise2(seed,32);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/W,v=y/H,a=Math.max(0,n(u*16,v*10)*.7+n(u*40,v*24)*.35-cover);
    const o=(y*W+x)*4;d[o]=white[0];d[o+1]=white[1];d[o+2]=white[2];d[o+3]=Math.min(255,a*600);
  }
  g.putImageData(img,0,0);return c;
}
// A vertical gradient for the light pillar: bright core streaks that scroll up.
function pillarCanvas(){
  const W=64,H=256,c=canvas(W,H);if(!c)return null;
  const g=c.getContext('2d'),r=rng(23);
  for(let i=0;i<40;i++){const x=r()*W,w=1+r()*4,y=r()*H,h=30+r()*120;
    const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'rgba(255,255,255,0)');
    gr.addColorStop(.5,`rgba(255,255,255,${.25+r()*.6})`);gr.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=gr;g.fillRect(x,y,w,h);g.fillRect(x,y-H,w,h);}
  return c;
}

function create(THREE){
  const tex=(c,opts={})=>{if(!c)return null;const t=new THREE.CanvasTexture(c);
    if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
    if(opts.repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;};
  const add=THREE.AdditiveBlending;
  const glowT=tex(glowCanvas()),raysT=tex(raysCanvas()),ringT=tex(ringCanvas());
  const sprite=(map,color=0xffffff,blending=add,opacity=1)=>new THREE.Sprite(new THREE.SpriteMaterial({map,color,
    transparent:true,depthWrite:false,blending,opacity,fog:false}));
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(50,16/9,.1,3000);
  // the starfield every phenomenon hangs in (hidden for the daylight ones)
  const stars=(()=>{const r=rng(99),N=1800,pos=new Float32Array(N*3),col=new Float32Array(N*3);
    for(let i=0;i<N;i++){const u=r()*2-1,a=r()*Math.PI*2,s=Math.sqrt(1-u*u),R=900;
      pos[i*3]=Math.cos(a)*s*R;pos[i*3+1]=u*R;pos[i*3+2]=Math.sin(a)*s*R;
      const w=.6+.4*r(),tint=r();col[i*3]=w;col[i*3+1]=w*(tint<.3?.85:1);col[i*3+2]=w*(tint>.8?.8:1);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    return new THREE.Points(geo,new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,vertexColors:true,fog:false}));})();
  scene.add(stars);
  const amb=new THREE.AmbientLight(0xffffff,.35);scene.add(amb);
  const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(-60,30,40);scene.add(sun);
  // shared blast: a flash and a shockwave ring, placed by each phenomenon
  const flash=sprite(glowT,0xffffff);flash.visible=false;flash.renderOrder=10;scene.add(flash);
  const shock=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:ringT,transparent:true,
    depthWrite:false,blending:add,side:THREE.DoubleSide,fog:false}));shock.visible=false;shock.renderOrder=9;scene.add(shock);
  const debris=(()=>{const N=220,pos=new Float32Array(N*3),vel=[];const r=rng(7);
    for(let i=0;i<N;i++){const u=r()*2-1,a=r()*Math.PI*2,s=Math.sqrt(1-u*u),sp=.4+r();vel.push([Math.cos(a)*s*sp,u*sp,Math.sin(a)*s*sp]);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const p=new THREE.Points(geo,new THREE.PointsMaterial({size:5,sizeAttenuation:false,color:0xffe0a0,transparent:true,
      blending:add,depthWrite:false,fog:false}));p.userData.vel=vel;p.visible=false;p.renderOrder=11;return p;})();
  scene.add(debris);
  let lastBlast=null;
  function blastAt(at,normal,k,size,color){
    lastBlast={at:at.clone(),size,color};
    // k: 0..1 from the moment of impact
    const on=k>0&&k<1;flash.visible=shock.visible=debris.visible=on;if(!on)return;
    flash.position.copy(at);flash.material.color.setHex(color);
    flash.scale.setScalar(size*(.2+2.2*ease(k/.35)));flash.material.opacity=k<.35?1:1-ease((k-.35)/.65);
    shock.position.copy(at).addScaledVector(normal,.2);shock.lookAt(at.clone().add(normal));
    shock.scale.setScalar(size*.3+size*4.5*Math.pow(k,.6));shock.material.opacity=1-k;shock.material.color.setHex(color);
    const pos=debris.geometry.attributes.position,v=debris.userData.vel,R=size*3.2*Math.pow(k,.55);
    for(let i=0;i<v.length;i++)pos.setXYZ(i,at.x+v[i][0]*R,at.y+v[i][1]*R,at.z+v[i][2]*R);
    pos.needsUpdate=true;debris.material.opacity=1-k;debris.material.color.setHex(color);
  }
  const groups={};
  function background(color){scene.background=new THREE.Color(color);}
  // ── FALLING STAR: our world from space, a comet comes down on it ──────
  function buildStarfall(){
    const g=new THREE.Group();
    // our Earth (art-stage.js makeEarth: baked day map, clouds, atmosphere);
    // the painted canvas planet stays as the fallback
    const earth=typeof window!=='undefined'&&window.NoahsArtStage?.makeEarth?window.NoahsArtStage.makeEarth(THREE,{radius:10}):null;
    const planet=earth?earth.userData.planet:new THREE.Mesh(new THREE.SphereGeometry(10,48,32),new THREE.MeshPhongMaterial({map:tex(planetCanvas()),shininess:18,specular:0x335577}));
    const clouds=earth?earth.userData.clouds:new THREE.Mesh(new THREE.SphereGeometry(10.18,48,32),new THREE.MeshLambertMaterial({map:tex(cloudsCanvas(5)),transparent:true,depthWrite:false}));
    const halo=sprite(glowT,0x5aa8ff,add,earth?.3:.55);halo.scale.setScalar(earth?26:30);
    if(earth)g.add(halo,earth);else{planet.rotation.z=.32;g.add(halo,planet,clouds);}
    // the comet: a burning head and a long fading tail of glows
    const comet=new THREE.Group(),head=sprite(glowT,0xfff2c8);head.scale.setScalar(8);comet.add(head);
    const aura=sprite(glowT,0x9fd8ff,add,.6);aura.scale.setScalar(22);comet.add(aura);
    const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.2,1),new THREE.MeshBasicMaterial({color:0xfffbea}));comet.add(core);
    const tail=[];for(let i=0;i<34;i++){const s=sprite(glowT,i<8?0xffe0a0:0x9fd8ff,add,.8*(1-i/34));comet.add(s);tail.push(s);}
    g.add(comet);
    g.userData={planet,clouds,comet,tail,head};return g;
  }
  function starfall(G,phase,k,L,time){
    background(0x02010a);stars.visible=true;sun.intensity=1.9;amb.intensity=.4;
    const {planet,clouds,comet,tail,head}=G.userData;
    planet.rotation.y=time*.00006;clouds.rotation.y=time*.00009;
    let pos,imp=-1,dir;
    // the comet's path is laid out in the camera's own frame so it is always
    // on screen: in from the top left of the dark, down onto the world
    const view=(x,y,z)=>{camera.updateMatrixWorld();return camera.localToWorld(new THREE.Vector3(x,y,z));};
    let target;
    if(phase==='sky'){
      // from just above the clouds the camera pulls far back to the whole
      // world, then the comet appears and grows out of the dark
      const back=ease(span(k,0,.5));
      const d=lerp(15,36,back);
      camera.position.set(Math.sin(.6)*d,lerp(2,8,back),Math.cos(.6)*d);
      camera.lookAt(lerp(-6,0,back),lerp(4,0,back),0);
      const u=ease(span(k,.32,1));
      const a=view(-95,52,-125),b=view(-11,6,-44);
      pos=a.clone().lerp(b,u);dir=b.clone().sub(a).normalize();
      comet.visible=k>.3;target=new THREE.Vector3(-.3,.5,1).normalize().multiplyScalar(10);
    }else{
      camera.position.set(22,10,30);camera.lookAt(-4,5,0);
      target=new THREE.Vector3(-.35,.62,.7).normalize().multiplyScalar(10);
      const a=view(-30,17,-52),u=span(k,0,.55);
      pos=a.clone().lerp(target,Math.pow(u,1.7));dir=target.clone().sub(a).normalize();imp=span(k,.55,1);
      comet.visible=imp<=0;
    }
    comet.position.copy(pos);
    tail.forEach((s,i)=>{s.position.copy(dir).multiplyScalar(-i*2.6-1.5);s.scale.setScalar(7*(1-i/38)+.6);});
    head.scale.setScalar(8+.8*Math.sin(time*.03));
    blastAt(target,target.clone().normalize(),imp,16,look('starfall').blast);
  }
  // ── STORM BELL: a great bronze bell comes down out of the thunderheads ─
  function buildStorm(){
    const g=new THREE.Group();
    const pts=[];for(let i=0;i<=24;i++){const v=i/24;
      // bell profile: crown → waist → flared lip
      const r=v<.12?lerp(.3,2.6,v/.12):v<.7?lerp(2.6,3.3,(v-.12)/.58):lerp(3.3,6,Math.pow((v-.7)/.3,1.6));
      pts.push(new THREE.Vector2(r,-v*9));}
    const bell=new THREE.Mesh(new THREE.LatheGeometry(pts,32),new THREE.MeshPhongMaterial({color:0xb2793a,specular:0xffe0a0,
      shininess:70,side:THREE.DoubleSide,flatShading:true}));
    const crown=new THREE.Mesh(new THREE.TorusGeometry(1.1,.35,8,20),bell.material);crown.position.y=.9;
    const band=new THREE.Mesh(new THREE.TorusGeometry(5.3,.25,6,32),bell.material);band.rotation.x=Math.PI/2;band.position.y=-7.6;
    const clapper=new THREE.Mesh(new THREE.SphereGeometry(1.1,12,10),new THREE.MeshPhongMaterial({color:0x5a3a1a}));clapper.position.y=-8.4;
    const hang=new THREE.Group();hang.add(bell,crown,band,clapper);
    const chain=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,80,6),new THREE.MeshPhongMaterial({color:0x3a2a1a}));chain.position.y=41;hang.add(chain);
    const swing=new THREE.Group();swing.add(hang);g.add(swing);
    const sea=new THREE.Mesh(new THREE.PlaneGeometry(900,900),new THREE.MeshLambertMaterial({map:tex(cloudsCanvas(13,[150,170,170],.35),{repeat:true}),
      color:0x6a8080,transparent:true,depthWrite:false}));sea.rotation.x=-Math.PI/2;sea.position.y=-24;sea.material.map.repeat.set(4,4);
    const lid=new THREE.Mesh(new THREE.PlaneGeometry(900,900),new THREE.MeshLambertMaterial({map:tex(cloudsCanvas(17,[40,52,56],.25),{repeat:true}),
      color:0x4a5a60,transparent:true,depthWrite:false,side:THREE.DoubleSide}));lid.rotation.x=Math.PI/2;lid.position.y=34;lid.material.map.repeat.set(3,3);
    g.add(sea,lid);
    const bolts=[];for(let i=0;i<7;i++){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(14*3),3));
      const l=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xeaffb0,transparent:true,blending:add,depthWrite:false,fog:false}));l.visible=false;g.add(l);bolts.push(l);}
    const rings=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.TorusGeometry(1,.05,6,48),new THREE.MeshBasicMaterial({color:0xffe6a0,transparent:true,blending:add,depthWrite:false}));
      m.rotation.x=Math.PI/2;m.visible=false;g.add(m);return m;});
    g.userData={swing,hang,bells:[bell,crown,band],bolts,rings,sea,lid};return g;
  }
  function bolt(line,from,to,seed){
    const r=rng(seed),p=line.geometry.attributes.position,n=p.count;
    for(let i=0;i<n;i++){const t=i/(n-1),j=i===0||i===n-1?0:(r()-.5)*6;
      p.setXYZ(i,lerp(from.x,to.x,t)+j,lerp(from.y,to.y,t),lerp(from.z,to.z,t)+(r()-.5)*3);}
    p.needsUpdate=true;line.visible=true;
  }
  function storm(G,phase,k,L,time){
    background(0x070b10);stars.visible=false;sun.intensity=.9;
    const {swing,hang,bolts,rings,sea,lid}=G.userData;
    sea.material.map.offset.x=time*.00002;lid.material.map.offset.y=time*.00001;
    let flick=Math.max(0,Math.sin(time*.031)*Math.sin(time*.013))>.85?1:0;
    let y,ang,ring=-1;
    if(phase==='sky'){
      y=lerp(40,14,ease(span(k,.1,.85)));ang=.18*Math.sin(L*.0025);
      camera.position.set(0,-2,30);camera.lookAt(0,lerp(24,8,ease(k)),0);
    }else{
      y=14;ang=.42*Math.sin(Math.min(L,700)/700*Math.PI*.5)*Math.cos(Math.max(0,L-700)*.008);
      ring=span(k,.4,1);camera.position.set(6,0,26);camera.lookAt(0,7,0);flick=k>.4?1:flick;
    }
    hang.position.y=y;swing.rotation.z=ang;
    amb.intensity=.55+1.2*flick;sun.intensity=1.4;
    bolts.forEach((l,i)=>{
      const live=(phase==='strike'&&ring>0)||(flick&&i<2);
      if(!live){l.visible=false;return;}
      const a=i/bolts.length*Math.PI*2+Math.floor(time/90)*.7;
      bolt(l,new THREE.Vector3(Math.cos(a)*(6+i*3),phase==='strike'?y-8:34,Math.sin(a)*(6+i*3)),
        new THREE.Vector3(Math.cos(a)*(18+i*6),-24,Math.sin(a)*(18+i*6)),Math.floor(time/70)*13+i);
    });
    rings.forEach((m,i)=>{const kk=ring-i*.18;m.visible=kk>0&&kk<1;if(!m.visible)return;
      m.position.set(0,y-8,0);m.lookAt(camera.position);m.scale.setScalar(6+34*kk);m.material.opacity=.8*(1-kk);});
    blastAt(new THREE.Vector3(0,y-8,0),new THREE.Vector3(0,0,1),phase==='strike'?span(k,.62,1):0,9,look('storm').blast);
  }
  // ── TIDAL WISH: a wave the height of a mountain rises out of the sea ───
  function buildTide(){
    const g=new THREE.Group();
    const sea=new THREE.Mesh(new THREE.PlaneGeometry(800,800,90,90),new THREE.MeshPhongMaterial({color:0x0f5a78,specular:0x9fe8ff,
      shininess:90,flatShading:true}));sea.rotation.x=-Math.PI/2;
    const base=Float32Array.from(sea.geometry.attributes.position.array);
    const W=60,H=26,wave=new THREE.Mesh(new THREE.PlaneGeometry(260,1,W,H),new THREE.MeshPhongMaterial({vertexColors:true,
      side:THREE.DoubleSide,shininess:80,specular:0xbff6ff,flatShading:true}));
    const cols=new Float32Array((W+1)*(H+1)*3);
    for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){const v=j/H,o=(j*(W+1)+i)*3,foam=v>.78?ease((v-.78)/.18):0;
      cols[o]=lerp(.05,.92,foam);cols[o+1]=lerp(.36,.97,foam);cols[o+2]=lerp(.48,1,foam);}
    wave.geometry.setAttribute('color',new THREE.BufferAttribute(cols,3));
    const moon=sprite(glowT,0xdff6ff,add,.9);moon.scale.setScalar(40);moon.position.set(-120,90,-400);
    const spray=[];for(let i=0;i<40;i++){const s=sprite(glowT,0xe8fbff,THREE.NormalBlending,.8);s.visible=false;g.add(s);spray.push(s);}
    g.add(sea,wave,moon);g.userData={sea,base,wave,W,H,spray};return g;
  }
  function tide(G,phase,k,L,time){
    background(0x04121e);stars.visible=true;sun.intensity=1.1;amb.intensity=.4;
    const {sea,base,wave,W,H,spray}=G.userData,t=time*.001;
    const p=sea.geometry.attributes.position;
    for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1];
      p.setZ(i,1.4*Math.sin(x*.05+t*1.3)+1.0*Math.sin(y*.07-t*1.7)+.5*Math.sin((x+y)*.11+t*2.3));}
    p.needsUpdate=true;sea.geometry.computeVertexNormals();
    let z,h,curl;
    if(phase==='sky'){z=lerp(-260,-110,ease(k));h=lerp(6,62,ease(span(k,.1,.9)));curl=ease(span(k,.45,1))*.7;
      camera.position.set(0,4,30);camera.lookAt(0,lerp(8,26,ease(k)),-100);}
    else{const u=ease(span(k,0,.75));z=lerp(-110,8,u);h=lerp(62,80,u);curl=lerp(.7,1,u);
      camera.position.set(0,4,30);camera.lookAt(0,lerp(26,40,u),-40);}
    // the wave: a wall rising from the sea whose crest curls toward us
    const q=wave.geometry.attributes.position;
    for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){const v=j/H,idx=j*(W+1)+i,x=(i/W-.5)*260;
      const lift=h*(1-.12*Math.cos(x*.03+t))*v;
      const lean=v>.55?curl*Math.pow((v-.55)/.45,1.7)*h*.75:0;
      q.setXYZ(idx,x,Math.min(lift,h*v)-(v>.85?curl*(v-.85)*h*.8:0),z+lean+Math.sin(x*.05+t*2)*1.5);}
    q.needsUpdate=true;wave.geometry.computeVertexNormals();
    const crash=phase==='strike'?span(k,.55,1):0;
    spray.forEach((s,i)=>{s.visible=crash>0||(phase==='sky'&&k>.6);
      const a=i*2.4,r=12+(i%7)*9;s.position.set(Math.cos(a)*r*(1+crash*2),h*.9+(i%5)*3+crash*40*((i%3)/3),z+8+Math.sin(a)*6);
      s.scale.setScalar(5+crash*14);s.material.opacity=.7*(1-crash*.6);});
    blastAt(new THREE.Vector3(0,20,10),new THREE.Vector3(0,0,1),crash,14,look('tide').blast);
  }
  // ── DAWN CHORUS: the sun leaps up over the rim of the world ────────────
  function buildDawn(){
    const g=new THREE.Group();
    const skyC=canvas(4,256),sg=skyC?.getContext('2d');
    if(sg){const gr=sg.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#1c0c38');gr.addColorStop(.45,'#7a2a58');
      gr.addColorStop(.62,'#f0803a');gr.addColorStop(.7,'#ffe9a0');gr.addColorStop(1,'#3a1418');sg.fillStyle=gr;sg.fillRect(0,0,4,256);}
    const dome=new THREE.Mesh(new THREE.SphereGeometry(1500,24,16),new THREE.MeshBasicMaterial({map:tex(skyC),side:THREE.BackSide,fog:false}));
    const disk=new THREE.Mesh(new THREE.SphereGeometry(30,32,20),new THREE.MeshBasicMaterial({color:0xfff2b8}));
    const corona=sprite(glowT,0xffc060,add,.9);const rays=sprite(raysT,0xffe0a0,add,.8);
    const sunG=new THREE.Group();sunG.add(corona,rays,disk);
    // the rim of the world: a ring of dark ridges
    const ridgeGeo=new THREE.CylinderGeometry(700,700,1,64,1,true);const rp=ridgeGeo.attributes.position,r=rng(31);
    for(let i=0;i<rp.count;i++)if(rp.getY(i)>0)rp.setY(i,10+r()*55*(.5+.5*Math.sin(i*.7)));else rp.setY(i,-20);
    ridgeGeo.computeVertexNormals();
    const ridge=new THREE.Mesh(ridgeGeo,new THREE.MeshBasicMaterial({color:0x140810,side:THREE.DoubleSide}));
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(14,30,600,24,1,true),new THREE.MeshBasicMaterial({map:tex(pillarCanvas(),{repeat:true}),
      color:0xffe6a0,transparent:true,blending:add,depthWrite:false,side:THREE.DoubleSide}));beam.visible=false;
    g.add(dome,sunG,ridge,beam);g.userData={sunG,corona,rays,beam};return g;
  }
  function dawn(G,phase,k,L,time){
    background(0x1c0c38);stars.visible=false;amb.intensity=.6;
    const {sunG,corona,rays,beam}=G.userData;
    camera.position.set(0,12,0);
    let y,s,flare=0;
    if(phase==='sky'){y=lerp(-60,90,ease(span(k,.05,1)));s=lerp(1,1.4,k);camera.lookAt(0,lerp(20,70,ease(k)),-600);}
    else{y=lerp(90,120,ease(k));s=lerp(1.4,2.2,ease(k));flare=span(k,.35,1);camera.lookAt(0,lerp(70,95,ease(k)),-600);}
    sunG.position.set(0,y,-600);sunG.scale.setScalar(s);
    corona.scale.setScalar(160+260*flare);rays.scale.setScalar(260+500*flare);rays.material.rotation=time*.0002;
    beam.visible=flare>0;beam.position.set(0,y-300,-600);beam.material.opacity=flare;beam.material.map.offset.y=-time*.001;
    blastAt(new THREE.Vector3(0,y,-560),new THREE.Vector3(0,0,1),phase==='strike'?span(k,.6,1):0,60,look('dawn').blast);
  }
  // ── ECLIPSE OATH: the moon swallows the sun and the corona breaks loose ─
  function buildEclipse(){
    const g=new THREE.Group();
    const sunM=new THREE.Mesh(new THREE.SphereGeometry(20,32,20),new THREE.MeshBasicMaterial({color:0xfff6dc}));
    const corona=sprite(glowT,0xd8b8ff,add,.9);corona.scale.setScalar(110);
    const ring=sprite(tex(ringCanvas(.33,.4)),0xffffff,add,0);ring.scale.setScalar(120);
    const moon=new THREE.Mesh(new THREE.SphereGeometry(20.6,32,20),new THREE.MeshBasicMaterial({color:0x020004}));
    const diamond=sprite(tex(raysCanvas(8,5)),0xffffff,add,0);diamond.scale.setScalar(90);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(10,24,500,24,1,true),new THREE.MeshBasicMaterial({map:tex(pillarCanvas(),{repeat:true}),
      color:0xa070ff,transparent:true,blending:add,depthWrite:false,side:THREE.DoubleSide}));beam.visible=false;
    g.add(corona,sunM,ring,moon,diamond,beam);g.userData={sunM,corona,ring,moon,diamond,beam};return g;
  }
  function eclipse(G,phase,k,L,time){
    background(0x020008);stars.visible=true;amb.intensity=.2;
    const {corona,ring,moon,diamond,beam}=G.userData;
    camera.position.set(0,0,260);camera.lookAt(0,0,0);
    let cover,burst=0;
    if(phase==='sky'){cover=ease(span(k,.1,1));camera.position.z=lerp(320,240,ease(k));}
    else{cover=1;burst=span(k,.15,1);camera.position.z=lerp(240,200,ease(k));}
    moon.position.set(lerp(-70,0,cover),lerp(18,0,cover),4);
    corona.material.opacity=lerp(.9,.55,cover)+burst*.4;corona.scale.setScalar(110+cover*30+burst*360);
    ring.material.opacity=cover>.97?Math.min(1,(cover-.97)/.03)*(1-burst*.5):0;ring.scale.setScalar(120+burst*300);
    // the diamond-ring flash on the rim just before totality breaks
    const dk=phase==='strike'?Math.max(0,1-Math.abs(k-.12)/.12):0;
    diamond.material.opacity=dk;diamond.position.set(14,14,8);diamond.material.rotation=time*.001;
    beam.visible=burst>.3;beam.position.set(0,-250,0);beam.material.opacity=span(burst,.3,.7);beam.material.map.offset.y=-time*.0012;
    blastAt(new THREE.Vector3(0,0,20),new THREE.Vector3(0,0,1),phase==='strike'?span(k,.55,1):0,30,look('eclipse').blast);
  }
  // ── SUMMIT ROAR: the highest peak in the range bellows and breaks ──────
  function buildSummit(){
    const g=new THREE.Group();
    const skyC=canvas(4,256),sg=skyC?.getContext('2d');
    if(sg){const gr=sg.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#2c4c80');gr.addColorStop(.55,'#9cc0ec');
      gr.addColorStop(.7,'#eaf4ff');gr.addColorStop(1,'#cfdcec');sg.fillStyle=gr;sg.fillRect(0,0,4,256);}
    const dome=new THREE.Mesh(new THREE.SphereGeometry(1500,24,16),new THREE.MeshBasicMaterial({map:tex(skyC),side:THREE.BackSide,fog:false}));
    const peak=(r,h,x,z,seed)=>{const geo=new THREE.ConeGeometry(r,h,9,6);const p=geo.attributes.position,rr=rng(seed);
      const cols=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){const y=p.getY(i)/h+.5;if(y<.98&&y>.02){p.setX(i,p.getX(i)*(.85+.3*rr()));p.setZ(i,p.getZ(i)*(.85+.3*rr()));}
        const snow=y>.62?1:y>.5?(y-.5)/.12:0;cols[i*3]=lerp(.34,.96,snow);cols[i*3+1]=lerp(.4,.98,snow);cols[i*3+2]=lerp(.52,1,snow);}
      geo.setAttribute('color',new THREE.BufferAttribute(cols,3));geo.computeVertexNormals();
      const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));m.position.set(x,h/2-2,z);return m;};
    const main=peak(70,150,0,-260,3);
    const range=[peak(55,90,-130,-240,4),peak(60,100,140,-250,5),peak(45,70,-220,-200,6),peak(50,80,230,-210,7),
      peak(40,55,-70,-160,8),peak(42,60,80,-170,9)];
    const plain=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.MeshLambertMaterial({color:0xdfeaf6}));plain.rotation.x=-Math.PI/2;plain.position.y=-2;
    const snow=[];for(let i=0;i<70;i++){const s=sprite(glowT,0xffffff,THREE.NormalBlending,.85);s.visible=false;g.add(s);snow.push(s);}
    const rings=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.TorusGeometry(1,.06,6,48),new THREE.MeshBasicMaterial({color:0xe8f6ff,transparent:true,blending:add,depthWrite:false}));
      m.visible=false;g.add(m);return m;});
    g.add(dome,plain,main,...range);g.userData={main,snow,rings};return g;
  }
  function summit(G,phase,k,L,time){
    background(0x9cc0ec);stars.visible=false;amb.intensity=.75;sun.intensity=1.3;
    const {main,snow,rings}=G.userData,top=new THREE.Vector3(0,146,-260);
    let roar=0,slide=0;
    if(phase==='sky'){camera.position.set(lerp(40,10,ease(k)),lerp(30,50,ease(k)),lerp(260,80,ease(k)));camera.lookAt(0,lerp(60,110,ease(k)),-260);
      roar=span(k,.7,1);}
    else{camera.position.set(10,30,60);camera.lookAt(0,lerp(110,60,ease(k)),-200);roar=1;slide=span(k,.2,1);}
    main.position.x=roar>0?Math.sin(time*.09)*.8*roar:0;
    rings.forEach((m,i)=>{const kk=((L/700+i/3)%1);m.visible=roar>0;if(!m.visible)return;
      m.position.copy(top);m.lookAt(camera.position);m.scale.setScalar(8+130*kk);m.material.opacity=.7*(1-kk)*roar;});
    snow.forEach((s,i)=>{s.visible=slide>0;if(!s.visible)return;
      const a=(i/snow.length-.5)*2.4,d=slide*(220+(i%9)*12);
      s.position.set(Math.sin(a)*(30+d*.6),Math.max(4,146-d*.75+(i%4)*6),-260+Math.cos(a)*d*.9);
      s.scale.setScalar(18+slide*40+(i%5)*6);});
    blastAt(top,new THREE.Vector3(0,0,1),phase==='strike'?span(k,.7,1):0,40,look('summit').blast);
  }
  const BUILD={starfall:buildStarfall,storm:buildStorm,tide:buildTide,dawn:buildDawn,eclipse:buildEclipse,summit:buildSummit};
  const RUN={starfall,storm,tide,dawn,eclipse,summit};
  function group(type){
    const t=BUILD[type]?type:'starfall';
    if(!groups[t]){groups[t]=BUILD[t]();groups[t].visible=false;scene.add(groups[t]);}
    return groups[t];
  }
  function update({type,phase,k,local,aspect,time}){
    const t=BUILD[type]?type:'starfall',G=group(t);
    for(const [name,g] of Object.entries(groups))g.visible=name===t;
    if(aspect&&Math.abs(camera.aspect-aspect)>1e-3){camera.aspect=aspect;camera.updateProjectionMatrix();}
    flash.visible=shock.visible=debris.visible=false;
    if(phase==='after'){
      // the aftermath: the struck scene from its strike camera, the blast's
      // light swelling over everything until the screen goes white
      RUN[t](G,'strike',.999,1500,time||0);
      const b=lastBlast;if(!b)return;
      flash.visible=true;flash.position.copy(b.at);flash.material.color.setHex(b.color);
      flash.scale.setScalar(b.size*(3+14*ease(k)));flash.material.opacity=.55+.45*ease(k);
      shock.visible=true;shock.position.copy(b.at);shock.lookAt(camera.position);
      shock.scale.setScalar(b.size*(5+16*Math.pow(k,.7)));shock.material.opacity=.7*(1-k);shock.material.color.setHex(b.color);
      return;
    }
    RUN[t](G,phase,clamp(k,0,1),local||0,time||0);
  }
  // The pillar of light that shoots from the attacker into the sky (it is
  // added to the arena scene by the runtime).
  let pillar=null;
  function makePillar(){
    if(pillar)return pillar;
    const map=tex(pillarCanvas(),{repeat:true});map.repeat.set(2,1);
    const outer=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,1,24,1,true),new THREE.MeshBasicMaterial({map,transparent:true,
      blending:add,depthWrite:false,side:THREE.DoubleSide,fog:false}));
    const inner=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,1,16,1,true),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,
      blending:add,depthWrite:false,fog:false}));
    const foot=sprite(glowT,0xffffff);foot.scale.setScalar(5);
    const top=sprite(tex(raysCanvas(4,9)),0xffffff,add,0);top.scale.setScalar(16);
    const g=new THREE.Group();g.add(outer,inner,foot,top);g.visible=false;g.renderOrder=8;
    pillar={group:g,set(k,x,z,scale,type,time,star=0){
      g.visible=k>0||star>0;if(!g.visible)return;
      const col=look(type).pillar,H=90*scale,h=H*ease(Math.min(1,k*1.4));
      outer.material.color.setHex(col).multiplyScalar(.8);inner.material.color.setHex(col).lerp(new THREE.Color(0xffffff),.45);
      outer.scale.set(scale*(1+.08*Math.sin(time*.04)),Math.max(.01,h),scale);outer.position.set(0,h/2,0);
      inner.scale.set(scale,Math.max(.01,h),scale);inner.position.set(0,h/2,0);
      outer.material.opacity=Math.min(1,k*2);inner.material.opacity=Math.min(1,k*2);
      map.offset.y=-time*.0016;
      foot.material.color.setHex(col);foot.scale.setScalar(scale*(2.4+.5*Math.sin(time*.05)));foot.position.y=.4*scale;
      top.position.set(0,Math.max(h,14*scale),0);top.material.opacity=star;top.scale.setScalar(scale*(12+60*star));
      top.material.rotation=time*.0008;g.position.set(x,0,z);}};
    return pillar;
  }
  // a looming image of the phenomenon high in the arena sky (victim shot)
  const loomT={};
  function loomCanvas(type){
    const S=256,c=canvas(S,S);if(!c)return null;const g=c.getContext('2d');
    const glow=(x,y,r,col,a=1)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${col},${a})`);
      gr.addColorStop(.3,`rgba(${col},${a*.5})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(0,0,S,S);};
    if(type==='starfall'){for(let i=0;i<12;i++)glow(70+i*9,70+i*7,30-i*1.6,'200,230,255',.5*(1-i/12));glow(64,64,40,'255,240,200',1);}
    else if(type==='storm'){g.fillStyle='rgba(170,110,50,.95)';g.beginPath();g.moveTo(108,40);g.quadraticCurveTo(100,150,60,200);
      g.lineTo(196,200);g.quadraticCurveTo(156,150,148,40);g.closePath();g.fill();glow(128,200,90,'230,255,160',.5);}
    else if(type==='tide'){g.fillStyle='rgba(20,110,140,.95)';g.beginPath();g.moveTo(0,256);g.quadraticCurveTo(40,60,200,40);
      g.quadraticCurveTo(250,40,230,90);g.quadraticCurveTo(170,80,150,140);g.quadraticCurveTo(140,210,256,256);g.closePath();g.fill();
      g.fillStyle='rgba(230,250,255,.9)';g.beginPath();g.arc(214,62,26,0,7);g.fill();}
    else if(type==='dawn'){glow(128,128,128,'255,200,110',1);glow(128,128,50,'255,250,220',1);}
    else if(type==='eclipse'){glow(128,128,128,'200,160,255',.9);g.fillStyle='#030006';g.beginPath();g.arc(128,128,46,0,7);g.fill();}
    else{g.fillStyle='rgba(230,240,255,.95)';g.beginPath();g.moveTo(10,250);g.lineTo(128,30);g.lineTo(246,250);g.closePath();g.fill();
      g.fillStyle='rgba(120,140,170,.9)';g.beginPath();g.moveTo(40,250);g.lineTo(100,140);g.lineTo(150,250);g.closePath();g.fill();}
    return c;
  }
  let loom=null;
  function makeLoom(){
    if(loom)return loom;
    const s=sprite(null,0xffffff,THREE.NormalBlending);s.visible=false;s.renderOrder=2;
    loom={sprite:s,set(on,type,pos,size){s.visible=Boolean(on);if(!on)return;
      const t=loomT[type]||(loomT[type]=tex(loomCanvas(type)));if(s.material.map!==t){s.material.map=t;s.material.needsUpdate=true;}
      s.position.copy(pos);s.scale.setScalar(size);s.material.opacity=Math.min(1,on);}};
    return loom;
  }
  // the phenomenon's blast around the victim in the arena (the launch)
  let arenaBlast=null;
  function makeBlast(){
    if(arenaBlast)return arenaBlast;
    const g=new THREE.Group(),core=sprite(glowT,0xffffff),halo=sprite(glowT,0xffffff,add,.8),rays=sprite(raysT,0xffffff,add,.9);
    const bits=[];const r=rng(41);
    for(let i=0;i<26;i++){const s=sprite(glowT,0xffffff,add,.9);s.userData={a:r()*Math.PI*2,e:r()*1.2-.2,sp:.6+r()};g.add(s);bits.push(s);}
    g.add(halo,rays,core);g.visible=false;g.renderOrder=7;
    arenaBlast={group:g,set(k,pos,size,type,time){g.visible=k>0&&k<1;if(!g.visible)return;
      const col=look(type).blast;g.position.copy(pos);
      const grow=ease(Math.min(1,k/.3)),fade=k<.5?1:1-ease((k-.5)/.5);
      core.material.color.setHex(0xffffff);core.scale.setScalar(size*(.6+1.6*grow));core.material.opacity=fade;
      halo.material.color.setHex(col);halo.scale.setScalar(size*(1.5+3.5*grow));halo.material.opacity=.85*fade;
      rays.material.color.setHex(col);rays.scale.setScalar(size*(2+4*grow));rays.material.opacity=.8*fade;rays.material.rotation=time*.001;
      bits.forEach(b=>{const d=b.userData,R=size*(.5+3.2*Math.pow(k,.6))*d.sp;
        b.position.set(Math.cos(d.a)*R,Math.max(-size*.2,Math.sin(d.e)*R+size*.4),Math.sin(d.a)*R*.5);
        b.scale.setScalar(size*.18*(1-k));b.material.color.setHex(col);b.material.opacity=1-k;});}};
    return arenaBlast;
  }
  // Gold Change art: two orbs of golden light gathering in front of the
  // attacker (its paws, antler tips or jaws) as it builds its power
  let orbs=null;
  function makeOrbs(){
    if(orbs)return orbs;
    const g=new THREE.Group(),parts=[0,1].map(()=>{const halo=sprite(glowT,0xffc840,add,.9),core=sprite(glowT,0xffffff,add,1),
      rays=sprite(raysT,0xffe7a0,add,.7);const o=new THREE.Group();o.add(halo,rays,core);g.add(o);return {o,halo,core,rays};});
    g.visible=false;g.renderOrder=9;
    orbs={group:g,set(level,a,b,scale=1,time=0){g.visible=level>0;if(!g.visible)return;
      [a,b].forEach((p,i)=>{const P=parts[i],pulse=1+.12*Math.sin(time*.03+i*2);
        P.o.position.copy(p);P.halo.scale.setScalar(scale*1.6*level*pulse);P.core.scale.setScalar(scale*.55*level);
        P.rays.scale.setScalar(scale*2.6*level*pulse);P.rays.material.rotation=time*.002*(i?-1:1);});}};
    return orbs;
  }
  return Object.freeze({scene,camera,update,makePillar,makeLoom,makeBlast,makeOrbs,
    skyTexture:type=>tex(skyCanvas(type)),look,
    prewarm(renderer){for(const t of Object.keys(BUILD)){update({type:t,phase:'strike',k:.8,local:900,aspect:camera.aspect,time:0});
      try{renderer.compile(scene,camera);}catch{}}for(const g of Object.values(groups))g.visible=false;}});
}
return Object.freeze({create,LOOK,look,skyCanvas,TYPES:Object.freeze(['starfall','storm','tide','dawn','eclipse','summit'])});
});
