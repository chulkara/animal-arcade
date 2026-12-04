/* Noah's Arkade — the volley stage: real 3D projectiles for the Gold Change
 * arts and the Shark's Breach Strike barrage. The arcade flies its arts
 * across a speed-streak band (Brown Bear y36Y_Ue2Pr0 44–70 s, Shark
 * 5S3E5EYvZt4 43–46 s); ours renders that band as a shader and flies
 * sculpted golden boulders, thunder crescents or a school of our own Great
 * White model across it. Everything is procedural or our own model; built
 * lazily with the page's THREE (create(THREE,{model})). */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NoahsArtStage=api;
})(typeof window!=='undefined'?window:null,function(){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function rng(seed){let s=seed>>>0||1;return()=>(s=(s*16807)%2147483647)/2147483647;}
// the band's four stripe colours (top-lit, dark, highlight, deep) per volley
const BAND=Object.freeze({
  boulders:['#ff9a22','#b8420a','#ffd98a','#6a1804'],
  bolts:['#7a48ff','#22106a','#ece0ff','#2c1270'],
  shoal:['#ffa23e','#b44812','#ffe2a6','#6a2208'],
  barrage:['#7fb6e0','#16385c','#e8f6ff','#0a1c30']
});
// how many, how big, how they fly
const FLIGHT=Object.freeze({
  boulders:{n:9,size:[.9,2.1],spread:.62,dur:.42,spin:7},
  bolts:{n:7,size:[1.3,2.2],spread:.6,dur:.4,spin:9},
  shoal:{n:11,size:[3,4.8],spread:.66,dur:.46,spin:0},
  barrage:{n:10,size:[3.2,5.2],spread:.62,dur:.44,spin:0}
});
// deterministic 3D value noise for the rock surfaces
function noise3(seed){
  const r=rng(seed),P=32,lat=Float32Array.from({length:P*P*P},r);
  const at=(x,y,z)=>lat[(((z%P)+P)%P)*P*P+(((y%P)+P)%P)*P+(((x%P)+P)%P)];
  const sm=t=>t*t*(3-2*t),L=(a,b,t)=>a+(b-a)*t;
  return (x,y,z)=>{const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),fx=sm(x-xi),fy=sm(y-yi),fz=sm(z-zi);
    const c=(dx,dy,dz)=>at(xi+dx,yi+dy,zi+dz);
    return L(L(L(c(0,0,0),c(1,0,0),fx),L(c(0,1,0),c(1,1,0),fx),fy),L(L(c(0,0,1),c(1,0,1),fx),L(c(0,1,1),c(1,1,1),fx),fy),fz);};
}
// A sculpted boulder: a subdivided sphere pushed out by a few octaves of
// noise, squashed and flattened on one face like a split rock; vertex colour
// darkens the hollows so the facets read even under a flat gold.
function rockGeometry(THREE,seed,detail=3){
  const geo=new THREE.IcosahedronGeometry(1,detail),pos=geo.attributes.position,n=noise3(seed),r=rng(seed+7);
  const sq=[.8+r()*.5,.7+r()*.35,.8+r()*.45],cut=new THREE.Vector3(r()-.5,r()-.5,r()-.5).normalize(),cutAt=.55+r()*.2;
  const col=new Float32Array(pos.count*3),v=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    const d=.6+.5*n(v.x*1.6+5,v.y*1.6+5,v.z*1.6+5)+.26*n(v.x*4+9,v.y*4+9,v.z*4+9)+.12*n(v.x*9,v.y*9,v.z*9)+.05*n(v.x*20,v.y*20,v.z*20);
    v.multiplyScalar(d);
    const c=v.dot(cut);if(c>cutAt)v.addScaledVector(cut,(cutAt-c)*.85);   // a split face
    v.set(v.x*sq[0],v.y*sq[1],v.z*sq[2]);
    pos.setXYZ(i,v.x,v.y,v.z);
    const shade=clamp(.5+(d-.8)*1.8,.28,1.08),vein=n(v.x*6+30,v.y*6,v.z*6)>.72?1.12:1;
    col.set([shade*vein,shade*vein*.97,shade*(vein>1?.9:1)],i*3);
  }
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  geo.computeVertexNormals();
  return geo;
}
// A thick crescent blade (Thunder Crown), bevelled so it catches the light.
function crescentGeometry(THREE){
  const s=new THREE.Shape();
  // outer arc, then the inner arc back: thin horns, fat in the middle
  // (outer circle r 1 at the origin, inner r .84 at x .34: they meet at x .603)
  const d=.34,ri=.84,mx=(1-ri*ri+d*d)/(2*d),my=Math.sqrt(1-mx*mx);
  const ao=Math.atan2(my,mx),ai=Math.atan2(my,mx-d);
  s.absarc(0,0,1,ao,Math.PI*2-ao,false);     // round the back (through 180°)
  s.absarc(d,0,ri,-ai,ai,true);              // and the hollow, back to the top horn
  const geo=new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:true,bevelThickness:.1,bevelSize:.07,bevelSegments:3,curveSegments:40});
  geo.computeBoundingBox();const c=geo.boundingBox.getCenter(new THREE.Vector3());
  geo.center();geo.userData={shift:c,ao};return geo;
}
// ── our Earth: the baked day map (scripts/build-earth.py, from our own globe
// map), a separate drifting cloud shell and a blue atmosphere rim. Used by
// the Falling Star miracle and the champion ending.
const texCache={};
function earthTexture(THREE,name){
  if(texCache[name])return texCache[name];
  const t=new THREE.TextureLoader().load(`./assets/${name}.webp?v=20261204b`);
  if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  return texCache[name]=t;
}
function makeEarth(THREE,{radius=10}={}){
  const g=new THREE.Group();g.name='ArkEarth';
  const planet=new THREE.Mesh(new THREE.SphereGeometry(radius,96,64),
    new THREE.MeshPhongMaterial({map:earthTexture(THREE,'earth-day'),specular:0x2a3a4a,shininess:22}));
  const clouds=new THREE.Mesh(new THREE.SphereGeometry(radius*1.012,96,64),
    new THREE.MeshLambertMaterial({map:earthTexture(THREE,'earth-clouds'),transparent:true,depthWrite:false,opacity:.92}));
  // atmosphere: a Fresnel rim on a slightly larger back-face shell
  const atmo=new THREE.Mesh(new THREE.SphereGeometry(radius*1.09,64,48),new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(0x5aa8ff)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,
    vertexShader:'varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform vec3 uColor;varying vec3 vN;varying vec3 vV;void main(){float f=pow(clamp(1.-abs(dot(vN,vV)),0.,1.),1.6);float a=f*f*.9;gl_FragColor=vec4(uColor*a,a);}'}));
  const inner=new THREE.Mesh(new THREE.SphereGeometry(radius*1.015,64,48),new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(0x7cc4ff)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform vec3 uColor;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-max(dot(vN,vV),0.),3.5);gl_FragColor=vec4(uColor*f*.6,f*.6);}'}));
  g.add(planet,clouds,inner,atmo);
  g.userData={planet,clouds};
  g.rotation.z=.32;
  g.update=time=>{planet.rotation.y=time*.00006;clouds.rotation.y=time*.000085;};
  return g;
}
// The champion's world: our Earth turning among the stars, the sun behind
// one shoulder (the champion ending's second half).
function makeEarthShow(THREE){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x02030a);
  const camera=new THREE.PerspectiveCamera(34,16/9,.1,2000);
  const earth=makeEarth(THREE,{radius:10});scene.add(earth);
  // the sun over the camera's left shoulder: a lit face with a thin night edge
  const sun=new THREE.DirectionalLight(0xfff4e0,3.4);sun.position.set(-6,14,48);scene.add(sun);
  scene.add(new THREE.AmbientLight(0x2a3a58,.7));
  const r=rng(77),n=1600,pos=new Float32Array(n*3),col=new Float32Array(n*3);
  for(let i=0;i<n;i++){const u=r()*2-1,a=r()*Math.PI*2,R=600+r()*300,s=Math.sqrt(1-u*u);
    pos.set([Math.cos(a)*s*R,u*R,Math.sin(a)*s*R],i*3);const w=.6+r()*.4,t=r();col.set([w,w*(.92+t*.08),w*(.85+(1-t)*.15)],i*3);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));sg.setAttribute('color',new THREE.BufferAttribute(col,3));
  scene.add(new THREE.Points(sg,new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,vertexColors:true,fog:false})));
  function update({k=0,time=0,aspect=16/9}={}){
    camera.aspect=aspect;camera.updateProjectionMatrix();
    // a slow drift in toward the world as it turns
    const d=46-8*ease(k),a=.5+.25*k;
    camera.position.set(Math.sin(a)*d,6-2*k,Math.cos(a)*d);camera.lookAt(0,1.2,0);
    earth.update(time*3);
  }
  return {scene,camera,update};
}
function create(THREE,{model:getModel}={}){
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(42,16/9,.1,400);
  camera.position.set(0,0,0);camera.lookAt(0,0,-1);
  scene.add(new THREE.HemisphereLight(0xfff2d8,0x3a2a20,1.5));
  const key=new THREE.DirectionalLight(0xfff0d0,3.2);key.position.set(-3,5,4);scene.add(key);
  const rim=new THREE.DirectionalLight(0xffffff,1.6);rim.position.set(4,-1,-6);scene.add(rim);
  // the speed-streak band: horizontal stripes of the volley's colours, bright
  // dashes racing against the flight (a clip-space quad behind everything)
  const bandUniforms={uTime:{value:0},uDir:{value:1},uA:{value:new THREE.Color()},uB:{value:new THREE.Color()},
    uC:{value:new THREE.Color()},uD:{value:new THREE.Color()},uFade:{value:1}};
  const band=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:bandUniforms,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.9999,1.);}',
    fragmentShader:`varying vec2 vUv;uniform float uTime,uDir,uFade;uniform vec3 uA,uB,uC,uD;
      float h(float n){return fract(sin(n*91.7)*43758.5453);}
      void main(){
        float rows=46.;float row=floor(vUv.y*rows);float r=h(row);
        vec3 c=r<.35?uA:r<.62?uB:r<.8?uD:uA;
        // each row drifts at its own speed; long bright dashes race through it
        float sp=1.6+3.4*h(row+7.);float x=vUv.x*(1.2+2.*h(row+3.))+uTime*sp*uDir*-1.+h(row+11.)*9.;
        float dash=smoothstep(.0,.06,fract(x))*smoothstep(.36,.12,fract(x));
        c=mix(c,uC,dash*(.35+.65*h(row+5.)));
        // soft shading across each stripe and a hot centre line
        float fy=fract(vUv.y*rows);c*=.82+.3*sin(fy*3.1416);
        c+=vec3(1.,.95,.8)*.25*(1.-smoothstep(0.,.18,abs(vUv.y-.5)));
        gl_FragColor=vec4(c*uFade,1.);
      }`}));
  band.frustumCulled=false;band.renderOrder=-100;scene.add(band);
  // white speed lines just in front of the volley
  const lineMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false});
  const lines=[...Array(8)].map((_,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),lineMat);scene.add(m);return m;});
  const R=rng(4242),lineSeed=lines.map(()=>[R(),R(),R()]);
  // projectile pools, built on first use
  const pools={};
  const goldStone=new THREE.MeshPhongMaterial({color:0xd89a2c,specular:0xa07030,shininess:26,emissive:0x261200,vertexColors:true,flatShading:true});
  function boulders(){
    const geos=[11,23,37,51].map(s=>rockGeometry(THREE,s,3));
    return [...Array(FLIGHT.boulders.n)].map((_,i)=>{const m=new THREE.Mesh(geos[i%geos.length],goldStone);scene.add(m);return {o:m};});
  }
  function bolts(){
    const geo=crescentGeometry(THREE);
    const core=new THREE.MeshPhongMaterial({color:0xffd66a,emissive:0xff9a00,emissiveIntensity:.35,specular:0xffffff,shininess:120});
    const glow=new THREE.MeshBasicMaterial({color:0x9a6cff,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.BackSide});
    const arc=new THREE.MeshBasicMaterial({color:0xe6d6ff,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    return [...Array(FLIGHT.bolts.n)].map(()=>{
      const g=new THREE.Group(),m=new THREE.Mesh(geo,core),h=new THREE.Mesh(geo,glow);h.scale.setScalar(1.18);g.add(m,h);
      // live lightning: two jagged ribbons re-drawn every frame along the blade
      const bolts=[0,1].map(()=>{const N=20,lg=new THREE.BufferGeometry();
        lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*2*3),3));
        const idx=[];for(let q=0;q<N-1;q++){const a=q*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}lg.setIndex(idx);
        const mesh=new THREE.Mesh(lg,arc);mesh.frustumCulled=false;g.add(mesh);return mesh;});
      scene.add(g);return {o:g,bolts,shift:geo.userData.shift,ao:geo.userData.ao};});
  }
  // the school: clones of our own Great White, coated gold or steel, each
  // swimming its own Swim clip
  function school(kind){
    const asset=getModel?.('shark');if(!asset?.model||!asset.clone)return [];
    // keep the model's own skin texture under the coat, so the countershading reads
    const coat=new Map();
    const coatOf=src=>{if(coat.has(src))return coat.get(src);
      const m=src.clone();
      if(kind==='shoal'){m.color?.set(0xffc23a);if(m.specular){m.specular.set(0xfff0b0);m.shininess=90;}if(m.emissive)m.emissive.set(0x3a2000);}
      else{m.color?.set(0xc4d4e2);if(m.specular){m.specular.set(0xffffff);m.shininess=120;}if(m.emissive)m.emissive.set(0x0c141c);}
      coat.set(src,m);return m;};
    const clip=asset.clips?.swimFast||asset.clips?.idle;
    return [...Array(FLIGHT[kind].n)].map((_,i)=>{
      const fish=asset.clone(asset.model);
      fish.updateMatrixWorld(true);fish.traverse(o=>{if(o.isSkinnedMesh)o.boundingBox=null;if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(coatOf):coatOf(o.material);o.frustumCulled=false;}});
      const box=new THREE.Box3().setFromObject(fish),size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
      // the model's long axis becomes +x
      const long=size.x>=size.z?'x':'z',len=Math.max(size.x,size.z)||1;
      const holder=new THREE.Group(),inner=new THREE.Group();
      fish.position.sub(c);inner.add(fish);inner.scale.setScalar(1/len);
      if(long==='z')inner.rotation.y=Math.PI/2;
      holder.add(inner);scene.add(holder);
      let mixer=null;if(clip){mixer=new THREE.AnimationMixer(fish);const a=mixer.clipAction(clip);a.play();a.time=(i*.137)%Math.max(.1,clip.duration);a.timeScale=1.6;}
      return {o:holder,inner,mixer,headSign:1};
    });
  }
  function pool(kind){
    if(pools[kind])return pools[kind];
    const p=kind==='boulders'?boulders():kind==='bolts'?bolts():school(kind);
    if(!p.length)return p;   // the shark model is not loaded yet: try again next frame
    if(kind==='shoal'||kind==='barrage'){
      // which way does the model's nose point along +x? (head = the end the jaw sits at)
      const asset=getModel?.('shark');
      if(asset&&p.length){const t=p[0];let jaw=null;t.o.traverse(o=>{if(!jaw&&o.isBone&&/jaw|head/i.test(o.name))jaw=o;});
        if(jaw){t.o.updateMatrixWorld(true);const w=jaw.getWorldPosition(new THREE.Vector3()),o=t.o.getWorldPosition(new THREE.Vector3());
          const sign=Math.sign(w.x-o.x)||1;for(const f of p)f.headSign=sign;}}
    }
    // a fixed flight plan per item (no randomness on screen from run to run)
    const r=rng(kind.length*977+31),F=FLIGHT[kind];
    p.forEach((it,i)=>{it.plan={delay:F.spread*i/Math.max(1,p.length-1)*(.85+.3*r()),y:(r()*2-1)*.8,z:-9-r()*10,
      s:F.size[0]+r()*(F.size[1]-F.size[0]),rx:r()*6,ry:r()*6,rz:r()*6,wob:r()*6};it.o.visible=false;});
    return pools[kind]=p;
  }
  let shown=null,lastTime=0;
  // kind: boulders|bolts|shoal|barrage; k: 0..1 through the beat;
  // dir: +1 flies left → right (player one attacking), -1 right → left
  function update({kind,k=0,dir=1,time=0,aspect=16/9}={}){
    if(!BAND[kind])return false;
    camera.aspect=aspect;camera.updateProjectionMatrix();
    const dt=lastTime?Math.min(.1,Math.max(0,(time-lastTime)/1000)):0;lastTime=time;
    const cols=BAND[kind];bandUniforms.uA.value.set(cols[0]);bandUniforms.uB.value.set(cols[1]);
    bandUniforms.uC.value.set(cols[2]);bandUniforms.uD.value.set(cols[3]);
    bandUniforms.uTime.value=time/1000;bandUniforms.uDir.value=dir;
    for(const [name,p] of Object.entries(pools))if(name!==kind)for(const it of p)it.o.visible=false;
    shown=kind;
    const p=pool(kind),F=FLIGHT[kind];
    const halfH=Math.tan(camera.fov*Math.PI/360);
    for(const it of p){
      const P=it.plan,u=(k-P.delay)/F.dur;
      it.o.visible=u>0&&u<1;if(!it.o.visible)continue;
      const halfW=halfH*aspect*-P.z;
      // across the frame, a touch toward the lens as it passes
      const x=dir*(-1.25+2.5*u)*halfW*1.1,z=P.z+2.5*Math.sin(Math.PI*u);
      it.o.position.set(x,P.y*halfH*-P.z*.9+Math.sin(u*6+P.wob)*.25,z);
      it.o.scale.setScalar(P.s);
      if(kind==='boulders'){it.o.rotation.set(P.rx+u*F.spin*dir*-1,P.ry+u*F.spin*.6,P.rz+u*F.spin*.4);}
      else if(kind==='bolts'){
        // face the lens but tilted, so the bevel and thickness read
        it.o.lookAt(camera.position);it.o.rotateY(.55*Math.sin(P.ry+u*3));it.o.rotateX(.35*Math.cos(P.rx+u*2));
        it.o.rotateZ(P.rz+u*F.spin*-dir);
        it.bolts.forEach((b,bi)=>{
          const a=b.geometry.attributes.position,N=a.count/2,j=rng((Math.floor(time/45)+bi*7919+(P.wob*1000|0))>>>0);
          let px=0,py=0;
          for(let q=0;q<N;q++){
            const sh=it.shift,ang=it.ao+(Math.PI*2-2*it.ao)*q/(N-1),rr=(bi?.9:1.08)+(j()-.5)*.26,
              x=Math.cos(ang)*rr-sh.x,y=Math.sin(ang)*rr-sh.y;
            const nx=q?-(y-py):0,ny=q?(x-px):1,nl=Math.hypot(nx,ny)||1,w=.035*(1-Math.abs(q/(N-1)-.5));
            a.setXYZ(q*2,x+nx/nl*w,y+ny/nl*w,.18);a.setXYZ(q*2+1,x-nx/nl*w,y-ny/nl*w,.18);px=x;py=y;
          }
          a.needsUpdate=true;});
      }else{
        // nose along the flight, a swimmer's sway and bank
        it.o.rotation.set(0,(dir*it.headSign>0?0:Math.PI)+Math.sin(time*.012+P.wob)*.12,Math.sin(time*.008+P.wob)*.1);
        it.mixer?.update(dt);
      }
    }
    // speed lines zip across against the flight
    lines.forEach((m,i)=>{const [a,b,c]=lineSeed[i],z=-4-a*6,hw=halfH*aspect*-z,v=((time/1000)*(1.5+b*2)+c)%1;
      m.position.set(-dir*(-1.2+2.4*v)*hw*1.2,(b*2-1)*halfH*-z*.9,z);m.scale.set(hw*(.25+.4*c),.006*-z,1);});
    return true;
  }
  function hide(){for(const p of Object.values(pools))for(const it of p)it.o.visible=false;shown=null;}
  // ── the strike: the same art hitting the victim in the ARENA (Gold art hit
  // and cross beats). A group for the arena scene; set(...) each frame.
  function glowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
    const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,236,170,.75)');
    r.addColorStop(1,'rgba(255,200,80,0)');g.fillStyle=r;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);
    if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;}
  function makeStrike(){
    const group=new THREE.Group();group.name='ArkStrike';group.visible=false;
    const glowT=glowTexture();
    const N=6,shards=8;
    const rockGeos=[61,73,89].map(sd=>rockGeometry(THREE,sd,2)),chipGeo=rockGeometry(THREE,97,1);
    const make={};
    const flash=[...Array(N)].map(()=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:0xffe7a0,transparent:true,
      blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false}));sp.visible=false;group.add(sp);return sp;});
    function items(kind){
      if(make[kind])return make[kind];
      let list=[];
      if(kind==='boulders'){
        list=[...Array(N)].map((_,i)=>{const m=new THREE.Mesh(rockGeos[i%3],goldStone);
          const chips=[...Array(shards)].map(()=>{const c=new THREE.Mesh(chipGeo,goldStone);c.visible=false;group.add(c);return c;});
          group.add(m);return {o:m,chips};});
      }else if(kind==='bolts'){
        const geo=crescentGeometry(THREE);
        const core=new THREE.MeshPhongMaterial({color:0xffd66a,emissive:0xff9a00,emissiveIntensity:.45,specular:0xffffff,shininess:120});
        const glow=new THREE.MeshBasicMaterial({color:0x9a6cff,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.BackSide});
        list=[...Array(N)].map(()=>{const g=new THREE.Group(),m=new THREE.Mesh(geo,core),h=new THREE.Mesh(geo,glow);h.scale.setScalar(1.2);g.add(m,h);group.add(g);return {o:g,chips:[]};});
      }else{
        const asset=getModel?.('shark');if(!asset?.model)return [];
        const gold=kind==='shoal';
        list=[...Array(N)].map(()=>{
          const fish=asset.clone(asset.model);fish.updateMatrixWorld(true);
          fish.traverse(o=>{if(o.isSkinnedMesh)o.boundingBox=null;if(o.isMesh){o.frustumCulled=false;
            const f=m=>{const c=m.clone();c.color?.set(gold?0xffc23a:0xc4d4e2);if(c.specular){c.specular.set(gold?0xfff0b0:0xffffff);c.shininess=100;}
              if(c.emissive)c.emissive.set(gold?0x3a2000:0x0c141c);return c;};
            o.material=Array.isArray(o.material)?o.material.map(f):f(o.material);}});
          const box=new THREE.Box3().setFromObject(fish),size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
          const holder=new THREE.Group(),inner=new THREE.Group();fish.position.sub(c);inner.add(fish);
          const len=Math.max(size.x,size.z)||1;inner.scale.setScalar(1/len);
          // nose along -z of the holder (lookAt points -z... so we turn it to face +z, see below)
          let jaw=null;fish.traverse(o=>{if(!jaw&&o.isBone&&/jaw|head/i.test(o.name))jaw=o;});
          holder.add(inner);group.add(holder);holder.updateMatrixWorld(true);
          if(size.x>=size.z){const w=jaw?jaw.getWorldPosition(new THREE.Vector3()).x:1;inner.rotation.y=w>=0?-Math.PI/2:Math.PI/2;}
          else{const w=jaw?jaw.getWorldPosition(new THREE.Vector3()).z:1;inner.rotation.y=w>=0?0:Math.PI;}
          return {o:holder,chips:[]};});
      }
      for(const it of list)it.o.visible=false;
      return make[kind]=list;
    }
    const tmp=new THREE.Vector3(),up=new THREE.Vector3(),side=new THREE.Vector3();
    // kind; k 0..1 across the beat; target (victim chest, world); camera (to
    // fly in from its edges); sc = stage fit scale; wave 0|1 (hit / cross)
    function set({kind,k=0,target,camera:cam,sc=1,wave=0,time=0}={}){
      const list=kind?items(kind):[];
      for(const [nm,l] of Object.entries(make))if(nm!==kind)for(const it of l){it.o.visible=false;for(const c of it.chips)c.visible=false;}
      if(!kind||!target||!cam||!list.length){group.visible=false;for(const f of flash)f.visible=false;return;}
      group.visible=true;
      cam.getWorldDirection(tmp);side.crossVectors(tmp,cam.up).normalize();up.copy(cam.up);
      const r=rng(wave*131+7),F=.28,G=.42;
      list.forEach((it,i)=>{
        const t0=(wave?.18:.04)+i*.07,u=(k-t0)/F,from=cam.position.clone()
          .addScaledVector(side,(i%2?1:-1)*(2.2+r()*2.2)*sc).addScaledVector(up,(1.2+r()*2)*sc).addScaledVector(tmp,1.2*sc);
        const hit=target.clone().add(new THREE.Vector3((r()-.5)*.6,(r()-.3)*.6,(r()-.5)*.5).multiplyScalar(sc));
        const s=(kind==='boulders'?.38+r()*.3:kind==='bolts'?.55+r()*.3:1.4+r()*.5)*sc;
        it.o.visible=u>0&&u<1;
        if(it.o.visible){
          it.o.position.lerpVectors(from,hit,ease(u)*.25+u*.75);it.o.scale.setScalar(s);
          if(kind==='boulders')it.o.rotation.set(u*9+i,u*7,u*5);
          else if(kind==='bolts'){it.o.lookAt(cam.position);it.o.rotateZ(u*14+i);}
          else it.o.lookAt(hit);
        }
        // the burst where it lands: a flash, and a boulder breaks into chips
        const after=(k-t0-F)/G,fl=flash[i];
        fl.visible=after>0&&after<.5;
        if(fl.visible){fl.position.copy(hit);const a=after/.5;fl.scale.setScalar((1.2+2.4*a)*sc);fl.material.opacity=1-a;}
        it.chips.forEach((c,j)=>{c.visible=after>0&&after<1;if(!c.visible)return;
          const ang=j/it.chips.length*Math.PI*2+i,sp=(1.4+(j%3)*.5)*sc;
          c.position.copy(hit).add(new THREE.Vector3(Math.cos(ang)*sp*after,(2.2*after-3.2*after*after)*sc,Math.sin(ang)*sp*after*.6));
          c.scale.setScalar(s*.32*(1-after*.4));c.rotation.set(after*12+j,after*9,j);});
      });
    }
    return {group,set,prewarm(kinds){for(const kd of kinds)items(kd);}};
  }
  // build every pool up front so the first volley doesn't stall on compile
  function prewarm(kinds=['boulders','bolts']){for(const kd of kinds)pool(kd);}
  // ── the X of light (Gold art cross beat, Super Miracle's cyan X-slash): two
  // tapered blades of light sweep through the victim from opposite sides and
  // cross on it, a burst at the crossing and sparks flung off the blades.
  function makeBlades(){
    const group=new THREE.Group();group.name='ArkBlades';group.visible=false;
    const bladeMat=c=>new THREE.ShaderMaterial({uniforms:{uColor:{value:new THREE.Color(c)},uOp:{value:1}},transparent:true,depthWrite:false,depthTest:false,
      blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 vUv;uniform vec3 uColor;uniform float uOp;void main(){
        float taper=sin(vUv.x*3.14159);float w=abs(vUv.y-.5)*2.;
        float core=smoothstep(.25*taper,0.,w),glow=smoothstep(1.,0.,w/max(.05,taper))*.55;
        vec3 c=mix(uColor,vec3(1.),core);gl_FragColor=vec4(c*(core+glow)*uOp,1.);}`});
    const blades=[0,1].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),bladeMat(0xffd25a));m.frustumCulled=false;m.renderOrder=20;group.add(m);return m;});
    const burst=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false}));
    burst.renderOrder=21;group.add(burst);
    const NS=48,sp=new Float32Array(NS*3),sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
    const sparkMat=new THREE.PointsMaterial({color:0xfff0b0,size:6,sizeAttenuation:false,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false});
    const sparks=new THREE.Points(sg,sparkMat);sparks.frustumCulled=false;sparks.renderOrder=22;group.add(sparks);
    const R=rng(919),seeds=[...Array(NS)].map(()=>[R(),R(),R(),R()]);
    const q=new THREE.Quaternion(),side=new THREE.Vector3(),up=new THREE.Vector3(),fwd=new THREE.Vector3(),axis=new THREE.Vector3();
    // k 0..1 across the beat; target = the victim's chest; sc = stage scale
    function set({k=0,target,camera:cam,sc=1,color=0xffd25a}={}){
      if(!target||!cam||k<=0||k>=1){group.visible=false;return;}
      group.visible=true;
      cam.getWorldDirection(fwd);side.crossVectors(fwd,cam.up).normalize();up.crossVectors(side,fwd).normalize();
      q.copy(cam.quaternion);
      const sweep=ease(Math.min(1,k/.32)),fade=k<.5?1:1-ease((k-.5)/.5),L=9*sc,Wd=.55*sc;
      blades.forEach((b,i)=>{
        const ang=(i?-1:1)*.56;axis.copy(side).multiplyScalar(Math.cos(ang)).addScaledVector(up,Math.sin(ang));
        // each blade slides along its own axis from off-frame to centred on the victim
        b.position.copy(target).addScaledVector(axis,(i?1:-1)*(1-sweep)*L*1.1).addScaledVector(fwd,-.4*sc);
        b.quaternion.copy(q);b.rotateZ(ang);b.scale.set(L,Wd*(.6+.4*fade),1);
        b.material.uniforms.uColor.value.set(color);b.material.uniforms.uOp.value=fade;});
      const bk=(k-.28)/.4;burst.visible=bk>0&&bk<1;
      if(burst.visible){burst.position.copy(target).addScaledVector(fwd,-.6*sc);burst.scale.setScalar((1.5+5*ease(bk))*sc);
        burst.material.opacity=1-bk;burst.material.color.set(color).lerp(new THREE.Color(0xffffff),.5);}
      const sk=(k-.3)/.7;sparks.visible=sk>0&&sk<1;
      if(sparks.visible){const a=sparks.geometry.attributes.position;
        seeds.forEach(([u,v,w,z],i)=>{const along=(u*2-1)*L*.45,bl=i%2,ang=(bl?-1:1)*.56;
          axis.copy(side).multiplyScalar(Math.cos(ang)).addScaledVector(up,Math.sin(ang));
          const out=(v-.5)*2,d=sk*(1.5+3*w)*sc;
          const p=target.clone().addScaledVector(axis,along).addScaledVector(up,out*d-sk*sk*2*sc).addScaledVector(side,(z-.5)*d);
          a.setXYZ(i,p.x,p.y,p.z);});
        a.needsUpdate=true;sparkMat.opacity=1-sk;sparkMat.color.set(color).lerp(new THREE.Color(0xffffff),.4);}
    }
    return {group,set};
  }
  // ── the falling star (Super Miracle): a burning head and a long fading
  // tail drop out of the sky onto the victim
  function makeComet(){
    const group=new THREE.Group();group.name='ArkComet';group.visible=false;
    const glow=glowTexture(),mk=(c,o=1)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:c,transparent:true,opacity:o,
      blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.renderOrder=19;group.add(s);return s;};
    const head=mk(0xfff6d8),aura=mk(0x8fe0ff,.6),tail=[...Array(26)].map((_,i)=>mk(i<6?0xffe39a:0x8fe0ff,.85*(1-i/26)));
    const a=new THREE.Vector3(),b=new THREE.Vector3(),p=new THREE.Vector3(),side=new THREE.Vector3(),fwd=new THREE.Vector3();
    function set({u=0,target,camera:cam,sc=1}={}){
      if(!target||!cam||u<=0||u>=1){group.visible=false;return;}
      group.visible=true;
      cam.getWorldDirection(fwd);side.crossVectors(fwd,cam.up).normalize();
      a.copy(target).addScaledVector(cam.up,11*sc).addScaledVector(side,-5*sc).addScaledVector(fwd,4*sc);
      b.copy(target);
      const e=u*u;p.lerpVectors(a,b,e);
      head.position.copy(p);head.scale.setScalar((1.2+1.8*u)*sc);aura.position.copy(p);aura.scale.setScalar((3+4*u)*sc);
      tail.forEach((s,i)=>{const t=Math.max(0,e-(i+1)*.022);s.position.lerpVectors(a,b,t);s.scale.setScalar((1.4-i*.04)*sc*(1+u));});
    }
    return {group,set};
  }
  return Object.freeze({scene,camera,update,hide,prewarm,makeStrike,makeBlades,makeComet});
}
return Object.freeze({create,BAND,FLIGHT,rockGeometry,makeEarth,makeEarthShow});
});
