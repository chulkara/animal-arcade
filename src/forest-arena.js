/* Noah's Arkade — PS2-era forest arena.
 * Everything here is generated in code (canvas textures, simple geometry):
 * no downloaded or third-party assets. The look borrows the vocabulary of
 * early-2000s console levels: a painted sky dome, a hazy tree-line panorama,
 * crossed-quad billboard trees with crisp alpha edges, a tiled grass ground
 * with a worn dirt clearing, scattered grass tufts, a few faceted rocks and
 * distance fog.
 *
 * Layout rule (from the camera review): every cinematic camera sits in front
 * of the animals (z >= 2.5) looking back toward them. Scenery therefore lives
 * behind (z < -4) and far to the sides only — nothing is ever placed between a
 * camera and the fighters, and the clearing around the two slots stays open.
 */
(function(){
  'use strict';
  const rng=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};

  // ───────────────────────── textures ─────────────────────────
  function skyCanvas(){
    const c=canvas(512,512),g=c.getContext('2d'),r=rng(0x51c7);
    const grad=g.createLinearGradient(0,0,0,512);
    grad.addColorStop(0,'#2f6fc4');grad.addColorStop(.34,'#5f9fe0');
    grad.addColorStop(.47,'#a9d2ee');grad.addColorStop(.5,'#d9ece6');grad.addColorStop(1,'#cfe2d4');
    g.fillStyle=grad;g.fillRect(0,0,512,512);
    // soft painted cloud banks in the upper half
    for(let i=0;i<34;i++){
      const x=r()*512,y=90+r()*140,w=40+r()*120,h=12+r()*26;
      for(let k=0;k<6;k++){
        const cx=x+(r()-.5)*w,cy=y+(r()-.5)*h*.6,rad=h*(.8+r()*.9);
        // Wrap horizontally so the dome has no seam. Each copy needs its OWN
        // gradient centre: reusing the original's drew nothing at the wrap,
        // which cut clouds at u=0/1 into a hard vertical seam in the sky.
        const shifts=[0];if(cx<rad)shifts.push(512);if(cx>512-rad)shifts.push(-512);
        for(const dx of shifts){
          const px=cx+dx,cg=g.createRadialGradient(px,cy,0,px,cy,rad);
          cg.addColorStop(0,'rgba(255,255,255,.55)');cg.addColorStop(1,'rgba(255,255,255,0)');
          g.fillStyle=cg;g.fillRect(px-rad,cy-rad,rad*2,rad*2);
        }
      }
    }
    return c;
  }
  // one pine silhouette, built from stacked jagged tiers
  function pine(g,x,base,h,w,col,shade,r){
    g.fillStyle=col;
    const tiers=5+Math.floor(r()*3);
    for(let t=0;t<tiers;t++){
      const ty=base-h*(t/tiers)*0.92,tw=w*(1-t/tiers)*(.9+r()*.2),th=h/tiers*1.7;
      g.beginPath();g.moveTo(x-tw,ty);
      const teeth=5;
      for(let k=0;k<=teeth;k++){const px=x-tw+(2*tw)*(k/teeth);g.lineTo(px,ty+(k%2?-th*.12:th*.06));}
      g.lineTo(x,ty-th);g.closePath();g.fill();
      if(shade){g.fillStyle=shade;g.beginPath();g.moveTo(x,ty-th);g.lineTo(x+tw*.95,ty);g.lineTo(x+tw*.15,ty);g.closePath();g.fill();g.fillStyle=col;}
    }
  }
  function panoramaCanvas(){
    const W=2048,H=512,c=canvas(W,H),g=c.getContext('2d'),r=rng(0xf0e57);
    g.clearRect(0,0,W,H);
    // distant hills
    const hill=(y,amp,col,seed)=>{
      const rr=rng(seed);g.fillStyle=col;g.beginPath();g.moveTo(0,H);
      const k1=1+Math.floor(rr()*3),k2=3+Math.floor(rr()*4),p1=rr()*6.28,p2=rr()*6.28;
      for(let x=0;x<=W;x+=8){
        const t=x/W*Math.PI*2;
        g.lineTo(x,y-amp*(.6*Math.sin(t*k1+p1)+.4*Math.sin(t*k2+p2)));
      }
      g.lineTo(W,H);g.closePath();g.fill();
    };
    hill(250,60,'#8fb6b4',11);hill(290,40,'#77a39b',23);
    // three rows of conifers, farther = bluer and paler (aerial perspective)
    const rows=[{y:330,h:[70,120],col:'#5f8f83',sh:'#6f9e92',n:90},
                {y:380,h:[100,170],col:'#3f6f5c',sh:'#4f7f68',n:70},
                {y:430,h:[140,230],col:'#2a5240',sh:'#386450',n:46}];
    for(const row of rows){
      for(let i=0;i<row.n;i++){
        const x=(i+r()*.8)/row.n*W,h=row.h[0]+r()*(row.h[1]-row.h[0]),w=h*(.22+r()*.08);
        pine(g,x,row.y+r()*14,h,w,row.col,row.sh,r);
        if(x<w)pine(g,x+W,row.y,h,w,row.col,row.sh,r);
        if(x>W-w)pine(g,x-W,row.y,h,w,row.col,row.sh,r);
      }
      g.fillStyle=row.col;g.fillRect(0,row.y,W,H-row.y);
    }
    // ground mist band where the forest meets the field
    const mist=g.createLinearGradient(0,380,0,512);
    mist.addColorStop(0,'rgba(214,232,220,0)');mist.addColorStop(1,'rgba(214,232,220,.55)');
    g.fillStyle=mist;g.fillRect(0,380,W,132);
    return c;
  }
  function treeCanvas(kind,seed){
    const c=canvas(256,512),g=c.getContext('2d'),r=rng(seed);
    g.clearRect(0,0,256,512);
    // trunk
    g.fillStyle='#4a3324';g.fillRect(118,360,20,152);
    g.fillStyle='#5f4430';g.fillRect(118,360,7,152);
    if(kind==='pine'){
      pine(g,128,470,440,112,'#1f4a32','#2f6044',r);
      // hand-placed highlight flecks, PS2 texture style
      for(let i=0;i<260;i++){
        const y=40+r()*420,x=128+(r()-.5)*(220*(y/470));
        g.fillStyle=r()<.5?'rgba(120,170,110,.55)':'rgba(10,35,22,.5)';g.fillRect(x,y,3,2);
      }
    }else{
      // broadleaf (birch/aspen-like): a thin pale trunk with forked branches and
      // ragged leaf clumps made of many small leaves, not round blobs
      g.clearRect(0,0,256,512);
      g.strokeStyle='#d9d2c0';g.lineCap='round';
      g.lineWidth=9;g.beginPath();g.moveTo(128,512);g.lineTo(126,240);g.stroke();
      g.strokeStyle='#3b3328';for(let y=280;y<500;y+=18+r()*16){g.lineWidth=2;g.beginPath();g.moveTo(123,y);g.lineTo(131,y+2);g.stroke();}
      g.strokeStyle='#cfc6b2';g.lineWidth=4;
      const tips=[];
      for(let k=0;k<7;k++){
        const y0=250+k*22+r()*10,dir=k%2?1:-1,len=40+r()*50;
        const x1=126+dir*len,y1=y0-40-r()*60;
        g.beginPath();g.moveTo(126,y0);g.quadraticCurveTo(126+dir*len*.4,y0-20,x1,y1);g.stroke();tips.push([x1,y1]);
      }
      tips.push([126,200],[110,150],[146,140],[128,100]);
      for(const [tx,ty] of tips){
        const n=70+Math.floor(r()*40),rad=34+r()*20;
        for(let q=0;q<n;q++){
          const a=r()*Math.PI*2,d=Math.sqrt(r())*rad,x=tx+Math.cos(a)*d,y=ty+Math.sin(a)*d*.8;
          const shade=(y-ty)/rad; // lighter on top
          const c2=shade<-.3?'#9cbf5a':shade<.2?'#6f9a3c':'#3f6626';
          g.fillStyle=c2;g.save();g.translate(x,y);g.rotate(r()*Math.PI);
          g.beginPath();g.ellipse(0,0,4+r()*3,2+r()*1.5,0,0,Math.PI*2);g.fill();g.restore();
        }
      }
    }
    return c;
  }
  function grassTileCanvas(){
    const c=canvas(256,256),g=c.getContext('2d'),r=rng(0x6a55);
    g.fillStyle='#b9b9a4';g.fillRect(0,0,256,256);
    for(let i=0;i<5200;i++){
      const x=r()*256,y=r()*256,v=r();
      g.fillStyle=v<.33?'rgba(90,96,70,.55)':v<.66?'rgba(210,214,190,.5)':'rgba(140,146,110,.55)';
      g.fillRect(x,y,1+r()*2,2+r()*3);
    }
    return c;
  }
  function tuftCanvas(){
    const c=canvas(128,128),g=c.getContext('2d'),r=rng(0x7f7);
    g.clearRect(0,0,128,128);
    for(let i=0;i<26;i++){
      const x=20+r()*88,h=50+r()*70,lean=(r()-.5)*24;
      g.strokeStyle=r()<.5?'#5c8a3c':'#7aa54a';g.lineWidth=3+r()*2;
      g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+lean*.3,128-h*.5,x+lean,128-h);g.stroke();
    }
    return c;
  }

  // ───────────────────────── scene ─────────────────────────
  function texture(THREE,c,{repeat=1,srgb=true,wrap=false}={}){
    const t=new THREE.CanvasTexture(c);
    if(srgb)t.colorSpace=THREE.SRGBColorSpace;
    if(wrap){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);}
    t.anisotropy=4;
    return t;
  }
  // ── impact ripple ── grass/foliage sway (impact-ripple-core.js): a tiny
  // per-tuft wind and a bend away from each impact's shockwave ring. The
  // uniforms are shared by every patched material (the runtime writes them);
  // `base` is the world height where a plant's bending starts (its foot).
  function sway(mat,base=-.04){
    const R=window.NoahsImpactRipple;
    if(!R||!mat||mat.userData.arkSway)return mat;
    const shared=R.foliageUniforms();
    const own={value:base};mat.userData.arkSway=true;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uRip=shared.uRip;shader.uniforms.uRipTime=shared.uRipTime;shader.uniforms.uWind=shared.uWind;shader.uniforms.uSwayBase=own;
      shader.vertexShader=R.FOLIAGE_PARS+shader.vertexShader.replace('#include <project_vertex>',R.FOLIAGE_PROJECT);
    };
    mat.customProgramCacheKey=()=>'ark-sway';
    return mat;
  }
  function crossedQuad(THREE,mat,w,h){
    const group=new THREE.Group();
    for(const rot of [0,Math.PI/2]){
      const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
      m.position.y=h/2;m.rotation.y=rot;group.add(m);
    }
    return group;
  }
  function buildForest(THREE,scene,{shadows=true}={}){
    const root=new THREE.Group();root.name='forest-arena';
    const r=rng(0xa12e);
    // sky dome (unaffected by fog, always behind everything)
    const sky=new THREE.Mesh(new THREE.SphereGeometry(80,32,16),
      new THREE.MeshBasicMaterial({map:texture(THREE,skyCanvas()),side:THREE.BackSide,fog:false,depthWrite:false}));
    sky.name='forest-sky';sky.renderOrder=-10;root.add(sky);
    // distant forest panorama ring
    const pano=new THREE.Mesh(new THREE.CylinderGeometry(34,34,17,64,1,true),
      new THREE.MeshBasicMaterial({map:texture(THREE,panoramaCanvas()),side:THREE.BackSide,transparent:true,alphaTest:.02,fog:false,depthWrite:false}));
    pano.position.y=17/2-1.6;pano.renderOrder=-9;root.add(pano);
    // ground: tiled grass texture tinted by vertex colour (green field, worn dirt clearing)
    const geo=new THREE.PlaneGeometry(90,90,90,90);
    const pos=geo.attributes.position,col=new Float32Array(pos.count*3);
    const grass=[.34,.52,.22],grass2=[.27,.44,.2],dirt=[.62,.5,.34];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=-pos.getY(i); // plane is rotated: y becomes -z
      const clear=Math.max(0,1-Math.hypot(x/6.6,(y-.6)/3.3));
      const wear=Math.min(1,clear*1.6);
      const patch=.5+.5*Math.sin(x*.37+Math.sin(y*.21)*2)*Math.cos(y*.29+x*.07);
      for(let k=0;k<3;k++){
        const g0=grass[k]*(1-patch)+grass2[k]*patch;
        col[i*3+k]=g0*(1-wear)+dirt[k]*wear;
      }
    }
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    const ground=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:texture(THREE,grassTileCanvas(),{wrap:true,repeat:30}),vertexColors:true}));
    ground.rotation.x=-Math.PI/2;ground.position.y=-.035;ground.receiveShadow=shadows;root.add(ground);
    // billboard trees: behind the fighters and far to the sides only
    const mats=['pine','pine','pine','broad'].map((k,i)=>new THREE.MeshLambertMaterial({
      map:texture(THREE,treeCanvas(k==='pine'?'pine':'broad',0x700+i*97)),alphaTest:.5,side:THREE.DoubleSide}));
    const spots=[];
    for(let i=0;i<46;i++){
      // arc behind the arena: angle measured from straight-behind (-z)
      const a=(r()-.5)*Math.PI*1.25,d=11+r()*11;
      const x=Math.sin(a)*d*1.25,z=-Math.cos(a)*d-2;
      if(z>-4.5&&Math.abs(x)<12)continue;
      spots.push([x,z]);
    }
    for(const [x,z] of spots){
      const h=4.2+r()*3.6,mat=mats[Math.floor(r()*mats.length)];
      const t=crossedQuad(THREE,mat,h*.5,h);
      t.position.set(x,-.05,z);t.rotation.y=r()*Math.PI;
      t.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
      root.add(t);
    }
    // grass tufts: outside the clearing, never in the camera foreground
    const tuftMat=sway(new THREE.MeshLambertMaterial({map:texture(THREE,tuftCanvas()),alphaTest:.45,side:THREE.DoubleSide}));
    for(let i=0;i<220;i++){
      const x=(r()-.5)*36,z=-r()*22+4;
      if(Math.hypot(x/7.2,(z-.6)/3.8)<1)continue;
      if(z>1.2&&Math.abs(x)<9)continue;
      const s=.35+r()*.45,t=crossedQuad(THREE,tuftMat,s*1.1,s);
      t.position.set(x,-.04,z);t.rotation.y=r()*Math.PI;root.add(t);
    }
    // a few faceted rocks at the back edge (flat-shaded, very 2000s)
    const rockMat=new THREE.MeshLambertMaterial({color:0x8a8a7e,flatShading:true});
    for(let i=0;i<9;i++){
      const s=.35+r()*.7,rock=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),rockMat);
      const x=(r()-.5)*22,z=-6-r()*6;
      rock.position.set(x,s*.35,z);rock.rotation.set(r()*3,r()*3,r()*3);rock.scale.y=.6;
      rock.castShadow=shadows;rock.receiveShadow=shadows;root.add(rock);
    }
    scene.add(root);
    // distance haze that matches the horizon
    scene.fog=new THREE.Fog(0xcfe2d6,18,60);
    return root;
  }
  // ── Tileable value-noise fBm (for painterly clouds, rock and dry grass) ──
  function noiseField(size,seed){
    const r=rng(seed),grid=new Float32Array(size*size);
    for(let i=0;i<grid.length;i++)grid[i]=r();
    const at=(x,y)=>grid[((y%size+size)%size)*size+((x%size+size)%size)];
    const sm=t=>t*t*(3-2*t);
    return (x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=sm(x-xi),fy=sm(y-yi);
      const a=at(xi,yi),b=at(xi+1,yi),c=at(xi,yi+1),d=at(xi+1,yi+1);
      return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;};
  }
  // fBm that tiles over [0,w)×[0,h): each octave's lattice period divides the size.
  function fbm(seed,period=8,octaves=5){
    const fields=[...Array(octaves)].map((_,o)=>({n:noiseField(period<<o,seed+o*131),p:period<<o}));
    return (u,v)=>{let s=0,amp=.5,tot=0;
      for(const f of fields){s+=f.n(u*f.p,v*f.p)*amp;tot+=amp;amp*=.5;}
      return s/tot;};
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(e0,e1,x)=>{const t=Math.max(0,Math.min(1,(x-e0)/(e1-e0)));return t*t*(3-2*t);};
  function paint(w,h,fn){
    const c=canvas(w,h),g=c.getContext('2d'),img=g.createImageData(w,h),d=img.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const [r,gg,b,a=255]=fn(x/w,y/h,x,y);const k=(y*w+x)*4;
      d[k]=r;d[k+1]=gg;d[k+2]=b;d[k+3]=a;}
    g.putImageData(img,0,0);return c;
  }
  // Open plains "stage" for solo attack shots (title card, strike, launch):
  // a deep PS2-era sky with fat cumulus, layered mesas, dry savanna ground.
  // Hidden by default; the runtime swaps it in for the forest during a film.
  function plainsSkyCanvas(){
    const n=fbm(0x51a,6,6),n2=fbm(0x99c,12,4);
    return paint(1024,512,(u,v)=>{
      // v: 0 = zenith, .5 = horizon. Deep blue that only pales right at the horizon.
      const e=Math.max(0,.5-v)/.5;                       // elevation 0..1
      // (2026-11-30, from TiedAKanimation: a deep saturated blue right down to the hills)
      let r=mix(96,6,Math.pow(e,.32)),g=mix(156,52,Math.pow(e,.38)),b=mix(226,190,Math.pow(e,.45));
      if(v>.5){r=120;g=112;b=72;}
      // cumulus band: squashed toward the horizon like a real dome
      const band=smooth(.06,.2,e)*(1-smooth(.62,.85,e));
      const cv=v*(1+(1-e)*.9);
      const c=n(u*2,cv*2.6)+.22*n2(u*3,cv*5)-.06;
      const cloud=smooth(.5,.64,c)*band;
      if(cloud>0){
        // lit tops, blue-grey undersides
        const shade=smooth(.45,.8,n(u*2,(cv-.016)*2.6))-smooth(.45,.8,c)*.5;
        const lit=mix(244,255,shade),under=[150,168,198];
        const cr=mix(under[0],lit,.55+.45*shade),cg=mix(under[1],lit,.55+.45*shade),cb=mix(under[2],252,.6);
        r=mix(r,cr,cloud);g=mix(g,cg,cloud);b=mix(b,cb,cloud);
      }
      return [r,g,b];
    });
  }
  function plainsHorizonCanvas(){
    const W=2048,H=256,c=canvas(W,H),g=c.getContext('2d'),r=rng(0x77a1),rock=fbm(0x3f1,16,4);
    // three depths of flat-topped mesas, hazier with distance
    const layers=[{haze:.7,y:236,top:[46,78],tone:[150,128,112]},{haze:.5,y:240,top:[36,64],tone:[146,110,84]}];
    for(const L of layers){
      // strata texture for this depth, then each mesa is a clipped cut of it
      const tex=paint(W,H,(u,v)=>{
        const strata=.5+.5*Math.sin(v*90+rock(u*3,v*.6)*7);
        const lum=.74+.2*strata+.2*(rock(u*7,v*3)-.5);
        const sky=[168,196,222];
        return [0,1,2].map(ch=>mix(L.tone[ch]*lum,sky[ch],L.haze));
      });
      let x=-200;
      while(x<W+200){
        const w=220+r()*520,h=L.top[0]+r()*(L.top[1]-L.top[0]),slope=w*(.08+r()*.08);
        g.save();g.beginPath();g.moveTo(x,L.y);g.lineTo(x+slope,L.y-h);
        for(let k=1;k<=8;k++)g.lineTo(x+slope+(w-2*slope)*k/8,L.y-h+(r()-.5)*5);
        g.lineTo(x+w,L.y);g.closePath();g.clip();
        g.drawImage(tex,0,0);
        // shade the right flank, light the left: simple sun from the left
        const sh=g.createLinearGradient(x,0,x+w,0);
        sh.addColorStop(0,'rgba(255,240,210,.10)');sh.addColorStop(.7,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(40,30,40,.22)');
        g.fillStyle=sh;g.fillRect(x,L.y-h-4,w,h+8);
        g.restore();
        x+=w+(r()*300-40);
      }
    }
    // hazy band of acacia scrub on the horizon line
    for(let x=0;x<W;x+=2){const h=4+r()*7+Math.sin(x*.013)*3;g.fillStyle=`rgba(${96+r()*20|0},${98+r()*16|0},${62},.95)`;g.fillRect(x,246-h,2,h+12);}
    for(let i=0;i<70;i++){const x=r()*W,y=244-r()*4,w=10+r()*16;g.fillStyle='rgba(70,78,46,.95)';
      g.beginPath();g.ellipse(x,y-6,w,4,0,0,Math.PI*2);g.fill();g.fillRect(x-1,y-6,2,8);}
    return c;
  }
  function savannaCanvas(){
    const n=fbm(0x5a7,8,5),blade=rng(0x1b3);
    const c=paint(256,256,(u,v)=>{
      const a=n(u,v),b=n(u*2+.3,v*2+.7);
      const dry=[176,152,96],green=[118,122,64],dirt=[150,112,74];
      const t=smooth(.38,.62,a),q=smooth(.55,.75,b);
      return [0,1,2].map(k=>mix(mix(dry[k],green[k],t*.7),dirt[k],q*.45)*(.86+.28*(n(u*8,v*8)-.5)));
    });
    const g=c.getContext('2d');
    for(let i=0;i<2600;i++){const x=blade()*256,y=blade()*256,v=blade();
      g.fillStyle=v<.5?'rgba(84,76,40,.45)':'rgba(222,204,150,.4)';g.fillRect(x,y,1,2+blade()*3);}
    return c;
  }
  function buildPlains(THREE,scene,{shadows=true}={}){
    const root=new THREE.Group();root.name='plains-stage';root.visible=false;
    const sky=new THREE.Mesh(new THREE.SphereGeometry(78,32,16),
      new THREE.MeshBasicMaterial({map:texture(THREE,plainsSkyCanvas()),side:THREE.BackSide,fog:false,depthWrite:false}));
    sky.renderOrder=-10;root.add(sky);
    const ring=new THREE.Mesh(new THREE.CylinderGeometry(42,42,6,64,1,true),
      new THREE.MeshBasicMaterial({map:texture(THREE,plainsHorizonCanvas()),side:THREE.BackSide,transparent:true,alphaTest:.02,fog:false,depthWrite:false}));
    ring.position.y=6/2-.75;ring.renderOrder=-9;root.add(ring);
    const geo=new THREE.PlaneGeometry(90,90,1,1);
    const ground=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({
      map:texture(THREE,savannaCanvas(),{wrap:true,repeat:16})}));
    ground.rotation.x=-Math.PI/2;ground.position.y=-.035;ground.receiveShadow=shadows;root.add(ground);
    scene.add(root);
    return root;
  }

  // ── The arcade grassland (2026-11-30, user: "match the real arcade") ──
  // The real cabinet fights on a wide open plain: dry gold-green grass worn to
  // earth where the animals stand, a deep blue sky with fat cumulus, layered
  // mesas and blue ranges on the horizon, a few flat-topped trees far off,
  // warm haze. Our own procedural painting of that kind of place (no assets).
  function acaciaCanvas(seed){
    const c=canvas(512,256),g=c.getContext('2d'),r=rng(seed);
    g.clearRect(0,0,512,256);
    // trunk forks into a few limbs that hold one wide flat canopy
    g.strokeStyle='#3a2a1c';g.lineCap='round';
    const base=[256,256],fork=[256+(r()-.5)*30,150];
    g.lineWidth=12;g.beginPath();g.moveTo(...base);g.quadraticCurveTo(250,200,...fork);g.stroke();
    const tips=[];
    for(let k=0;k<5;k++){const tx=120+k*68+(r()-.5)*30,ty=78+r()*18;tips.push([tx,ty]);
      g.lineWidth=7-k%2*2;g.beginPath();g.moveTo(...fork);g.quadraticCurveTo((fork[0]+tx)/2,fork[1]-10,tx,ty);g.stroke();}
    // canopy: many small leaf dabs in a flat lens, dark underside, lit top
    for(let i=0;i<2600;i++){
      const a=r()*Math.PI*2,d=Math.sqrt(r()),x=256+Math.cos(a)*d*230,y=62+Math.sin(a)*d*34+(r()-.5)*8;
      const top=(y-62)/34;
      g.fillStyle=top<-.25?(r()<.5?'#8a9a48':'#a3ad5a'):top<.25?(r()<.5?'#5f7032':'#6d7c38'):'#36421c';
      g.fillRect(x,y,3+r()*3,2+r()*2);
    }
    return c;
  }
  function bushCanvas(seed){
    const c=canvas(256,128),g=c.getContext('2d'),r=rng(seed);
    g.clearRect(0,0,256,128);
    for(let i=0;i<1500;i++){
      const a=r()*Math.PI,d=Math.sqrt(r()),x=128+Math.cos(a)*d*118,y=124-Math.sin(a)*d*96;
      const top=1-(y/124);
      g.fillStyle=top>.6?(r()<.5?'#8c9446':'#9fa654'):top>.3?'#64702f':'#3a4219';
      g.fillRect(x,y,3+r()*2,2+r()*2);
    }
    return c;
  }
  function dryTuftCanvas(seed){
    const c=canvas(128,128),g=c.getContext('2d'),r=rng(seed);
    g.clearRect(0,0,128,128);
    for(let i=0;i<34;i++){
      const x=18+r()*92,h=40+r()*80,lean=(r()-.5)*36;
      const v=r();g.strokeStyle=v<.4?'#b8a868':v<.75?'#8f8a48':'#6f7438';g.lineWidth=2+r()*2;
      g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+lean*.3,128-h*.5,x+lean,128-h);g.stroke();
    }
    return c;
  }
  function grasslandCanvas(){
    // tileable gold-green turf: soft macro patches + fine blades
    const n=fbm(0x5a7,8,5),fine=fbm(0x2b1,32,3),blade=rng(0x1b3);
    const c=paint(512,512,(u,v)=>{
      const a=n(u,v),b=n(u*2+.3,v*2+.7),f=fine(u,v);
      const straw=[122,108,62],green=[78,88,40],olive=[96,92,50],dirt=[104,80,56];
      const t=smooth(.36,.64,a),q=smooth(.55,.75,b);
      return [0,1,2].map(k=>mix(mix(mix(straw[k],green[k],t*.8),olive[k],.3),dirt[k],q*.55)*(.72+.56*(f-.5)));
    });
    const g=c.getContext('2d');
    for(let i=0;i<9000;i++){const x=blade()*512,y=blade()*512,v=blade();
      g.fillStyle=v<.5?'rgba(40,36,18,.5)':v<.8?'rgba(176,158,100,.34)':'rgba(84,98,44,.45)';g.fillRect(x,y,1,2+blade()*4);}
    return c;
  }
  function rangeCanvas(){
    // far blue ranges + nearer mesas, alpha above the skyline (a cylinder ring)
    const W=4096,H=512,c=canvas(W,H),g=c.getContext('2d'),r=rng(0x4a11),rock=fbm(0x3f1,16,4);
    g.clearRect(0,0,W,H);
    const ridge=(base,amp,freq,seed,fill)=>{
      const rr=rng(seed),ph=[rr()*6.28,rr()*6.28,rr()*6.28];
      g.fillStyle=fill;g.beginPath();g.moveTo(0,H);
      for(let x=0;x<=W;x+=4){const t=x/W*Math.PI*2;
        const y=base-amp*(.55*Math.abs(Math.sin(t*freq+ph[0]))+.3*Math.sin(t*freq*2.7+ph[1])+.15*Math.sin(t*freq*7.3+ph[2]));
        g.lineTo(x,y);}
      g.lineTo(W,H);g.closePath();g.fill();
    };
    // the farthest range is almost sky; each nearer one darker and warmer
    ridge(380,150,3,11,'rgba(112,138,170,.95)');
    ridge(400,110,5,23,'rgba(84,100,112,.98)');
    // mesas: flat tops, sheer sides, strata
    const tone=[[120,96,78],[92,74,60]];
    for(const [li,yb] of [[0,420],[1,436]]){
      const tex=paint(1024,256,(u,v)=>{const s=.5+.5*Math.sin(v*80+rock(u*3,v*.6)*7);
        const lum=.7+.24*s+.24*(rock(u*7,v*3)-.5),haze=li?.12:.26,sky=[120,150,190];
        return [0,1,2].map(k=>mix(tone[li][k]*lum,sky[k],haze));});
      let x=-300;
      while(x<W+300){
        const w=260+r()*700,h=(li?40:56)+r()*70,sl=w*(.07+r()*.07);
        if(r()<.45){x+=w*.6;continue;}
        g.save();g.beginPath();g.moveTo(x,yb);g.lineTo(x+sl,yb-h);
        for(let k=1;k<=10;k++)g.lineTo(x+sl+(w-2*sl)*k/10,yb-h+(r()-.5)*6);
        g.lineTo(x+w,yb);g.closePath();g.clip();
        g.drawImage(tex,0,0,1024,256,x,yb-h-20,w,h+40);
        const sh=g.createLinearGradient(x,0,x+w,0);
        sh.addColorStop(0,'rgba(255,236,200,.12)');sh.addColorStop(.65,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(40,30,50,.25)');
        g.fillStyle=sh;g.fillRect(x,yb-h-30,w,h+40);g.restore();
        x+=w+r()*260;
      }
    }
    // the plain meets them in a warm haze with a scrub line
    const haze=g.createLinearGradient(0,400,0,H);haze.addColorStop(0,'rgba(120,112,72,0)');haze.addColorStop(1,'rgba(112,104,64,.95)');
    g.fillStyle=haze;g.fillRect(0,400,W,H-400);
    for(let x=0;x<W;x+=3){const h=3+r()*6+Math.sin(x*.01)*2;g.fillStyle=`rgba(${58+r()*20|0},${64+r()*16|0},34,.92)`;g.fillRect(x,470-h,3,h+44);}
    return c;
  }
  const GROUND_LIFT=[2.9,4.0,10]; // ── round flow ──
  function buildPlainsArena(THREE,scene,{shadows=true}={}){
    // root/sky names match the forest's: the runtime's stage tint (red launch
    // sky, Miracle skies) finds them the same way
    const root=new THREE.Group();root.name='forest-arena';root.userData.stage='plains';
    // The fill (from x+5, z-4) falls on the FRONT of the right-hand animal as
    // the victim shots see it: at 1.4 cool-white it bleached the Moose to a grey,
    // see-through look (2026-12-16 probe: fill off = its own dark brown). A
    // warm, low fill; the key (sun) and sky do the modelling, as in the arcade.
    // (sun/hemi at the Dec 10 values that were meant for the plains: the Bear's
    // lit flank read cream in the wide two-shot at 3.1/1.7)
    root.userData.light={hemi:[0xdcecff,0x4a5a32,1.6],sun:[0xffdeb0,2.7],fill:[0xe0c8a8,.45]};
    const r=rng(0xb17e);
    const sky=new THREE.Mesh(new THREE.SphereGeometry(80,48,24),
      new THREE.MeshBasicMaterial({map:texture(THREE,plainsSkyCanvas()),side:THREE.BackSide,fog:false,depthWrite:false}));
    sky.name='forest-sky';sky.renderOrder=-10;root.add(sky);
    const ring=new THREE.Mesh(new THREE.CylinderGeometry(52,52,13,96,1,true),
      new THREE.MeshBasicMaterial({map:texture(THREE,rangeCanvas()),side:THREE.BackSide,transparent:true,alphaTest:.02,fog:false,depthWrite:false}));
    ring.position.y=13/2-2.2;ring.renderOrder=-9;root.add(ring);
    // ground: tiled turf, broken up by vertex colour (macro patches, worn earth
    // where the animals stand, paler toward the horizon)
    const geo=new THREE.PlaneGeometry(110,110,110,110);
    const pos=geo.attributes.position,col=new Float32Array(pos.count*3),macro=fbm(0x77,6,4);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=-pos.getY(i);
      const worn=Math.max(0,1-Math.hypot(x/7.5,(z-.4)/3.2)),wear=smooth(0,.8,worn)*.75;
      const m=macro((x+55)/110,(z+55)/110),far=smooth(14,46,Math.hypot(x,z));
      const base=[mix(.78,1.0,m),mix(.78,.98,m),mix(.72,.9,m)];
      const earth=[.98,.78,.6],far2=[.92,.9,.84];
      // ── round flow ── the arcade plain measures a light khaki, RGB
      // ~(122,109,60) under the animals at 9.8 s / 32.6 s; ours rendered
      // (55,42,10), a dark saturated brown. GROUND_LIFT brightens the turf and
      // pulls it toward straw; dev: window.__arkGroundLift=[r,g,b]
      const lift=(typeof window!=='undefined'&&window.__arkGroundLift)||GROUND_LIFT;
      for(let k=0;k<3;k++)col[i*3+k]=mix(mix(base[k],earth[k],wear),far2[k],far*.3)*lift[k];
    }
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    const ground=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:texture(THREE,grasslandCanvas(),{wrap:true,repeat:22}),vertexColors:true}));
    ground.rotation.x=-Math.PI/2;ground.position.y=-.035;ground.receiveShadow=shadows;root.add(ground);
    // a few flat-topped trees and bushes far off (behind and to the sides only)
    const acacia=[0xa1,0xb7,0xc3].map(sd=>new THREE.MeshLambertMaterial({map:texture(THREE,acaciaCanvas(sd)),alphaTest:.5,side:THREE.DoubleSide}));
    const bush=[0xd1,0xe3].map(sd=>sway(new THREE.MeshLambertMaterial({map:texture(THREE,bushCanvas(sd)),alphaTest:.5,side:THREE.DoubleSide})));
    const far=(min,max)=>{for(;;){const a=(r()-.5)*Math.PI*1.4,d=min+r()*(max-min),x=Math.sin(a)*d*1.3,z=-Math.cos(a)*d-3;
      if(z<-14||Math.abs(x)>22)return [x,z];}};
    for(let i=0;i<9;i++){const [x,z]=far(32,48),h=3.4+r()*1.8,t=crossedQuad(THREE,acacia[i%3],h*1.7,h);
      t.position.set(x,-.05,z);t.rotation.y=r()*Math.PI;root.add(t);}
    for(let i=0;i<20;i++){const [x,z]=far(18,38),h=.7+r()*1.1,t=crossedQuad(THREE,bush[i%2],h*2,h);
      t.position.set(x,-.05,z);t.rotation.y=r()*Math.PI;root.add(t);}
    // dry grass tufts scattered outside the worn ring, never in the camera foreground
    const tuftMats=[0x31,0x47].map(sd=>sway(new THREE.MeshLambertMaterial({map:texture(THREE,dryTuftCanvas(sd)),alphaTest:.45,side:THREE.DoubleSide})));
    for(let i=0;i<190;i++){
      const x=(r()-.5)*48,z=-r()*30+5;
      if(Math.hypot(x/8.8,(z-.4)/4.4)<1)continue;
      if(z>1.2&&Math.abs(x)<10)continue;
      const s=.18+r()*.3,t=crossedQuad(THREE,tuftMats[i%2],s*1.6,s);
      t.position.set(x,-.04,z);t.rotation.y=r()*Math.PI;root.add(t);
    }
    // weathered boulders, low and far, flat-shaded
    for(let i=0;i<9;i++){
      const sz=.9+r()*1.9,[x,z]=far(17,32);
      boulder(THREE,root,r,{x,z,size:sz,color:0x6a6058,shadows,flat:.62,scree:2+Math.floor(r()*3)});
    }
    scene.add(root);
    scene.fog=new THREE.Fog(0x9fb4c8,40,120);
    return root;
  }

  // Sculpted rocks (2026-12-04): a noise-displaced, split-faced boulder from
  // art-stage.js with darkened hollows and a gritty stone skin, sitting
  // half-buried with a little scree at its foot. Falls back to the old
  // flat-shaded solid when art-stage.js is not loaded.
  function gritCanvas(){
    const n=fbm(0x9e7,16,4),fine=fbm(0x51d,64,2),r=rng(0x33);
    const c=paint(256,256,(u,v)=>{const k=.72+.45*(n(u,v)-.5)+.3*(fine(u,v)-.5);const lich=smooth(.68,.8,n(u*1.7+.3,v*1.7));
      return [mix(200*k,150*k,lich),mix(196*k,160*k,lich),mix(188*k,110*k,lich)];});
    const g=c.getContext('2d');for(let i=0;i<2600;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.18)':'rgba(0,0,0,.25)';g.fillRect(r()*256,r()*256,1,1);}
    return c;
  }
  let gritTex=null;
  function rockMesh(THREE,seed,size,color,{detail=3}={}){
    const art=window.NoahsArtStage;
    if(!art?.rockGeometry)return new THREE.Mesh(new THREE.DodecahedronGeometry(size,1),new THREE.MeshLambertMaterial({color,flatShading:true}));
    if(!gritTex)gritTex=texture(THREE,gritCanvas(),{wrap:true,repeat:2});
    const m=new THREE.Mesh(art.rockGeometry(THREE,seed,detail),new THREE.MeshLambertMaterial({color,map:gritTex,vertexColors:true}));
    m.scale.setScalar(size);return m;
  }
  function boulder(THREE,root,r,{x,z,size,color,shadows,flat=.6,scree=3}){
    const b=rockMesh(THREE,Math.floor(r()*1e6),size,color);
    b.scale.y*=flat;b.position.set(x,size*flat*.35,z);b.rotation.y=r()*6.28;b.rotation.x=(r()-.5)*.3;b.rotation.z=(r()-.5)*.3;
    b.castShadow=shadows;b.receiveShadow=shadows;root.add(b);
    for(let i=0;i<scree;i++){const s=size*(.12+r()*.16),a=r()*6.28,d=size*(.9+r()*.5);
      const c=rockMesh(THREE,Math.floor(r()*1e6),s,color,{detail:1});c.scale.y*=.7;
      c.position.set(x+Math.cos(a)*d,s*.25,z+Math.sin(a)*d*.7);c.rotation.set(r()*3,r()*3,r()*3);c.receiveShadow=shadows;root.add(c);}
    return b;
  }
  // ───────── per-bout arenas (2026-12-03, from the user's playlist, Brown
  // Bear y36Y_Ue2Pr0: bout 1 grassland, bout 2 a city street 120–200 s, the
  // final bout ancient ruins under a sepia sky 252–300 s). Layout and mood
  // only; every surface here is drawn in code. Same layout rule as above:
  // nothing in front of the fighters, scenery behind (z < -14) or far out
  // to the sides (|x| > 22).
  function boxUV(geo,w,h,d,tw,th){
    // scale a BoxGeometry's UVs so a repeating facade texture keeps its size
    const uv=geo.attributes.uv,n=geo.attributes.normal;
    for(let i=0;i<uv.count;i++){
      const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));
      const sx=ny>.5?w/tw:(nx>.5?d/tw:w/tw),sy=ny>.5?d/th:h/th;
      uv.setXY(i,uv.getX(i)*sx,uv.getY(i)*sy);
    }
    uv.needsUpdate=true;return geo;
  }
  function asphaltCanvas(){
    const n=fbm(0xa5f,8,5),fine=fbm(0x3c7,64,2),r=rng(0x51);
    const c=paint(512,512,(u,v)=>{
      const a=n(u,v),f=fine(u,v),patch=smooth(.58,.7,n(u*2+.4,v*2+.1));
      const base=mix(96,112,a)*(.8+.4*(f-.5));
      const t=base-patch*14;
      return [t,t*1.01,t*1.04];
    });
    const g=c.getContext('2d');
    for(let i=0;i<6000;i++){const x=r()*512,y=r()*512;g.fillStyle=r()<.5?'rgba(40,40,44,.35)':'rgba(180,180,184,.25)';g.fillRect(x,y,1,1);}
    // tar seams and hairline cracks
    g.strokeStyle='rgba(34,34,38,.55)';g.lineWidth=1.4;
    for(let i=0;i<7;i++){let x=r()*512,y=r()*512;g.beginPath();g.moveTo(x,y);
      for(let k=0;k<9;k++){x+=(r()-.5)*60;y+=(r()-.5)*60;g.lineTo(x,y);}g.stroke();}
    return c;
  }
  function facadeCanvas(kind){
    // one tileable bay: 2 floors × 2 window columns
    const W=128,H=128,c=canvas(W,H),g=c.getContext('2d'),r=rng(0x7a+kind*13);
    const wall=['#d9d6cf','#c4c8cc','#b9b2a6','#8e99a6'][kind%4];
    g.fillStyle=wall;g.fillRect(0,0,W,H);
    for(let fl=0;fl<2;fl++)for(let col=0;col<2;col++){
      const x=col*64+(kind===3?2:8),y=fl*64+(kind===3?4:14),w=kind===3?60:48,h=kind===3?52:34;
      const gl=g.createLinearGradient(x,y,x+w,y+h);
      const dark=kind===3;
      gl.addColorStop(0,dark?'#9fb8d8':'#5d6f82');gl.addColorStop(.5,dark?'#4f6f9a':'#2e3c4c');gl.addColorStop(1,dark?'#7d9cc4':'#46576a');
      g.fillStyle=gl;g.fillRect(x,y,w,h);
      if(r()<.35){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x+2,y+2,w*.4,h-4);}
      g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x,y+h-2,w,2);
    }
    // a hairline grid so it reads as glazing up close
    g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1;
    for(let x=0;x<W;x+=16){g.beginPath();g.moveTo(x+.5,0);g.lineTo(x+.5,H);g.stroke();}
    return c;
  }
  function skylineCanvas(){
    const W=4096,H=512,c=canvas(W,H),g=c.getContext('2d'),r=rng(0xc17e);
    g.clearRect(0,0,W,H);
    const layer=(base,minH,maxH,tone,haze,lit)=>{
      let x=-40;
      while(x<W+40){
        const w=50+r()*150,h=minH+r()*(maxH-minH),top=base-h;
        const col=tone.map((t,k)=>Math.round(mix(t,[170,190,214][k],haze)));
        g.fillStyle=`rgb(${col})`;g.fillRect(x,top,w,h+40);
        if(r()<.3){g.fillRect(x+w*.3,top-h*.12,w*.4,h*.12+2);}
        // window rows
        g.fillStyle=`rgba(${lit},.35)`;
        for(let y=top+6;y<base;y+=7)for(let xx=x+4;xx<x+w-4;xx+=6)if(r()<.7)g.fillRect(xx,y,3,3);
        x+=w+r()*24;
      }
    };
    layer(470,120,300,[120,134,154],.55,'230,240,255');
    layer(486,60,190,[92,104,120],.35,'210,225,245');
    return c;
  }
  function buildCityArena(THREE,scene,{shadows=true}={}){
    const root=new THREE.Group();root.name='forest-arena';root.userData.stage='city';
    root.userData.light={hemi:[0xe4edff,0x585a60,1.8],sun:[0xfff0d8,3.2],fill:[0xd8cfc4,.5]};
    const r=rng(0xc1);
    const sky=new THREE.Mesh(new THREE.SphereGeometry(80,48,24),
      new THREE.MeshBasicMaterial({map:texture(THREE,plainsSkyCanvas()),side:THREE.BackSide,fog:false,depthWrite:false}));
    sky.name='forest-sky';sky.renderOrder=-10;root.add(sky);
    const ring=new THREE.Mesh(new THREE.CylinderGeometry(60,60,34,96,1,true),
      new THREE.MeshBasicMaterial({map:texture(THREE,skylineCanvas()),side:THREE.BackSide,transparent:true,alphaTest:.02,fog:false,depthWrite:false}));
    ring.position.y=34/2-4;ring.renderOrder=-9;root.add(ring);
    // the street: asphalt, a crosswalk behind the fighters, lane dashes
    const geo=new THREE.PlaneGeometry(140,140,70,70),pos=geo.attributes.position,col=new Float32Array(pos.count*3),macro=fbm(0x91,6,4);
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=-pos.getY(i),m=macro((x+70)/140,(z+70)/140),far=smooth(20,60,Math.hypot(x,z));
      const t=mix(.86,1.04,m)*mix(1,1.06,far);col.set([t,t,t],i*3);}
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    const ground=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:texture(THREE,asphaltCanvas(),{wrap:true,repeat:16}),vertexColors:true}));
    ground.rotation.x=-Math.PI/2;ground.position.y=-.035;ground.receiveShadow=shadows;root.add(ground);
    const paintMat=new THREE.MeshLambertMaterial({color:0xe8e6dc,polygonOffset:true,polygonOffsetFactor:-2});
    const stripe=(w,d,x,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),paintMat);m.rotation.x=-Math.PI/2;m.position.set(x,-.03,z);m.receiveShadow=shadows;root.add(m);};
    for(let x=-15;x<=15;x+=1.25)stripe(.62,3.2,x,-8.2);
    for(let x=-40;x<=40;x+=5)stripe(2.4,.16,x,-15.5);
    stripe(80,.14,0,-21.6);stripe(80,.14,0,-21.95);
    // curbs and pavements
    const curb=new THREE.MeshLambertMaterial({color:0xa9a49a}),walk=new THREE.MeshLambertMaterial({color:0x8f8b84});
    const slab=(w,h,d,x,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,h/2-.03,z);m.receiveShadow=shadows;root.add(m);return m;};
    slab(120,.22,7,0,-30,walk);slab(120,.3,.4,0,-26.5,curb);
    for(const sx of [-1,1]){slab(8,.22,60,sx*30,-6,walk);slab(.4,.3,60,sx*26,-6,curb);}
    // towers: concrete, stone and blue glass, behind and to the sides
    const facades=[0,1,2,3].map(k=>{const t=texture(THREE,facadeCanvas(k),{wrap:true,repeat:1});return new THREE.MeshLambertMaterial({map:t});});
    const roof=new THREE.MeshLambertMaterial({color:0x7c7f84});
    const tower=(x,z,w,d,h,k)=>{
      const g=boxUV(new THREE.BoxGeometry(w,h,d),w,h,d,5,5);
      const mats=[facades[k],facades[k],roof,roof,facades[k],facades[k]];
      const m=new THREE.Mesh(g,mats);m.position.set(x,h/2-.03,z);m.castShadow=false;m.receiveShadow=shadows;root.add(m);
      if(r()<.6){const cap=new THREE.Mesh(new THREE.BoxGeometry(w*.5,1.6,d*.5),roof);cap.position.set(x,h+.77,z);root.add(cap);}
    };
    let x=-58;
    while(x<58){const w=9+r()*9;tower(x+w/2,-40-r()*8,w,9+r()*6,16+r()*34,Math.floor(r()*4));x+=w+1.5+r()*3;}
    for(const sx of [-1,1]){let z=-36;
      while(z<14){const d=8+r()*7;tower(sx*(40+r()*4),z+d/2,10+r()*6,d,14+r()*30,Math.floor(r()*4));z+=d+2+r()*3;}}
    // street trees on the far pavement
    const bush=[0xd1,0xe3].map(sd=>sway(new THREE.MeshLambertMaterial({map:texture(THREE,bushCanvas(sd)),alphaTest:.5,side:THREE.DoubleSide}),1.3));
    const trunk=new THREE.MeshLambertMaterial({color:0x4a3a2c});
    for(let i=0;i<10;i++){const tx=-45+i*10+r()*3,tz=-29.2;
      const t=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,1.8,6),trunk);t.position.set(tx,.9,tz);root.add(t);
      const c=crossedQuad(THREE,bush[i%2],3.2,2.6);c.position.set(tx,1.3,tz);root.add(c);}
    scene.add(root);
    scene.fog=new THREE.Fog(0xb4c4d8,42,130);
    return root;
  }

  function ruinsSkyCanvas(){
    const n=fbm(0x7e1,6,6),streak=fbm(0x2d9,10,4);
    return paint(1024,512,(u,v)=>{
      const e=Math.max(0,.5-v)/.5;
      // dusk sepia: dark umber overhead, a burnt-amber glow on the horizon
      let r=mix(184,40,Math.pow(e,.42)),g=mix(134,30,Math.pow(e,.46)),b=mix(92,32,Math.pow(e,.5));
      if(v>.5){r=150;g=112;b=72;}
      const cv=v*(1+(1-e)*1.2);
      const c=n(u*2,cv*1.6)*.7+streak(u*1.2,cv*7)*.5-.12;
      const cloud=smooth(.38,.62,c)*smooth(.02,.12,e)*(1-smooth(.7,.95,e));
      if(cloud>0){const lit=smooth(.4,.7,n(u*2,(cv+.02)*1.6));
        const cr=mix(58,186,lit*(1-e)),cg=mix(42,126,lit*(1-e)),cb=mix(38,78,lit*(1-e));
        r=mix(r,cr,cloud*.85);g=mix(g,cg,cloud*.85);b=mix(b,cb,cloud*.85);}
      // a low sun behind the haze, left of centre
      const du=Math.min(Math.abs(u-.3),1-Math.abs(u-.3)),sun=Math.exp(-(du*du*900+Math.pow((e-.08)*9,2)));
      r=Math.min(255,r+sun*60);g=Math.min(255,g+sun*42);b=Math.min(255,b+sun*20);
      return [r,g,b];
    });
  }
  function ruinsHorizonCanvas(){
    const W=4096,H=512,c=canvas(W,H),g=c.getContext('2d'),r=rng(0x4ee);
    g.clearRect(0,0,W,H);
    const ridge=(base,amp,freq,tone)=>{g.fillStyle=tone;g.beginPath();g.moveTo(0,H);
      for(let x=0;x<=W;x+=8)g.lineTo(x,base-amp*(.5+.5*Math.sin(x*freq+Math.sin(x*freq*2.7)*1.7))-r()*3);g.lineTo(W,H);g.fill();};
    ridge(420,120,.0021,'rgb(132,104,80)');
    // far colonnades and broken walls on the hills
    for(let i=0;i<14;i++){const x=r()*W,base=410+r()*30,n=3+Math.floor(r()*7),h=40+r()*50;
      g.fillStyle='rgb(112,88,68)';
      for(let k=0;k<n;k++){const ch=h*(r()<.3?.4+r()*.5:1);g.fillRect(x+k*14,base-ch,8,ch);}
      if(r()<.5)g.fillRect(x-4,base-h-8,n*14+2,8);}
    ridge(470,60,.0047,'rgb(104,80,60)');
    return c;
  }
  function flagstoneCanvas(){
    const W=512,H=512,c=canvas(W,H),g=c.getContext('2d'),r=rng(0xf1a9),n=fbm(0x6c,8,5);
    g.fillStyle='#6e675e';g.fillRect(0,0,W,H);
    // rows of irregular slabs, offset per row (tiles cleanly: rows wrap in y, slabs in x)
    let y=0;
    while(y<H){const rh=H/8;let x=-r()*60;
      while(x<W){const w=30+r()*90,tone=148+r()*44,warm=r()*8;
        const draw=(ox)=>{g.fillStyle=`rgb(${tone+warm},${tone*.97+warm*.4},${tone*.9})`;
          g.beginPath();g.moveTo(ox+x+2+r()*3,y+2+r()*2);g.lineTo(ox+x+w-2-r()*3,y+2+r()*2);
          g.lineTo(ox+x+w-2-r()*3,y+rh-2-r()*2);g.lineTo(ox+x+2+r()*3,y+rh-2-r()*2);g.closePath();g.fill();};
        draw(0);if(x+w>W)draw(-W);if(x<0)draw(W);
        x+=w;}
      y+=H/8;}
    // weathering, sand in the joints, cracks
    const img=g.getImageData(0,0,W,H),d=img.data;
    for(let i=0;i<W*H;i++){const u=(i%W)/W,v=Math.floor(i/W)/H,k=.8+.55*(n(u,v)-.5)+.22*(n(u*6,v*6)-.5);
      d[i*4]*=k;d[i*4+1]*=k;d[i*4+2]*=k;}
    g.putImageData(img,0,0);
    g.strokeStyle='rgba(46,40,36,.55)';g.lineWidth=1;
    for(let i=0;i<40;i++){let x=r()*W,yy=r()*H;g.beginPath();g.moveTo(x,yy);
      for(let k=0;k<5;k++){x+=(r()-.5)*40;yy+=(r()-.5)*40;g.lineTo(x,yy);}g.stroke();}
    for(let i=0;i<9000;i++){g.fillStyle=r()<.5?'rgba(214,206,190,.3)':'rgba(40,36,32,.3)';g.fillRect(r()*W,r()*H,1+r()*2,1);}
    // pale lichen / dust blotches break up the rows
    for(let i=0;i<30;i++){const x=r()*W,yy=r()*H,rad=8+r()*30,gr=g.createRadialGradient(x,yy,0,x,yy,rad);
      gr.addColorStop(0,r()<.5?'rgba(226,218,200,.28)':'rgba(70,62,54,.25)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-rad,yy-rad,rad*2,rad*2);}
    return c;
  }
  function stoneCanvas(){
    const n=fbm(0xb0,8,5);
    const c=paint(256,256,(u,v)=>{const k=.8+.35*(n(u,v)-.5)+.15*(n(u*8,v*8)-.5);return [196*k,182*k,160*k];});
    const g=c.getContext('2d');g.strokeStyle='rgba(60,48,38,.5)';g.lineWidth=1.5;
    for(let y=0;y<=256;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke();
      for(let x=(y/64%2)*64;x<256;x+=128){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+64);g.stroke();}}
    return c;
  }
  function buildRuinsArena(THREE,scene,{shadows=true}={}){
    const root=new THREE.Group();root.name='forest-arena';root.userData.stage='ruins';
    root.userData.light={hemi:[0xeadcc6,0x4a4038,1.6],sun:[0xffdcb4,2.9],fill:[0xb0a698,.5]};
    const r=rng(0x2ee);
    const sky=new THREE.Mesh(new THREE.SphereGeometry(80,48,24),
      new THREE.MeshBasicMaterial({map:texture(THREE,ruinsSkyCanvas()),side:THREE.BackSide,fog:false,depthWrite:false}));
    sky.name='forest-sky';sky.renderOrder=-10;root.add(sky);
    const ring=new THREE.Mesh(new THREE.CylinderGeometry(58,58,16,96,1,true),
      new THREE.MeshBasicMaterial({map:texture(THREE,ruinsHorizonCanvas()),side:THREE.BackSide,transparent:true,alphaTest:.02,fog:false,depthWrite:false}));
    ring.position.y=16/2-3;ring.renderOrder=-9;root.add(ring);
    const geo=new THREE.PlaneGeometry(120,120,60,60),pos=geo.attributes.position,col=new Float32Array(pos.count*3),macro=fbm(0x5e,6,4);
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=-pos.getY(i),m=macro((x+60)/120,(z+60)/120),sand=smooth(.55,.75,m),far=smooth(16,50,Math.hypot(x,z));
      col.set([mix(1,1.05,sand)*mix(1,.94,far),mix(1,1.0,sand)*mix(1,.92,far),mix(1,.92,sand)*mix(1,.88,far)],i*3);}
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    const ground=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:texture(THREE,flagstoneCanvas(),{wrap:true,repeat:19}),vertexColors:true}));
    ground.rotation.x=-Math.PI/2;ground.position.y=-.035;ground.receiveShadow=shadows;root.add(ground);
    const stoneTex=texture(THREE,stoneCanvas(),{wrap:true,repeat:1});
    const stone=new THREE.MeshLambertMaterial({map:stoneTex,color:0xdcd6cc});
    const marble=new THREE.MeshLambertMaterial({color:0xc8c0b2,flatShading:true});
    const block=(w,h,d,x,y,z,ry=0)=>{const m=new THREE.Mesh(boxUV(new THREE.BoxGeometry(w,h,d),w,h,d,3,3),stone);
      m.position.set(x,y+h/2-.03,z);m.rotation.y=ry;m.castShadow=false;m.receiveShadow=shadows;root.add(m);return m;};
    const column=(x,z,h,{broken=false,rad=.75}={})=>{
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(rad*.86,rad,h,16,1),marble);
      shaft.position.set(x,h/2,z);shaft.receiveShadow=shadows;root.add(shaft);
      if(!broken){const cap=new THREE.Mesh(new THREE.BoxGeometry(rad*2.5,.45,rad*2.5),marble);cap.position.set(x,h+.22,z);root.add(cap);
        const echinus=new THREE.Mesh(new THREE.CylinderGeometry(rad*1.25,rad*.86,.35,16),marble);echinus.position.set(x,h-.17,z);root.add(echinus);}
      else{const top=new THREE.Mesh(new THREE.CylinderGeometry(rad*.86,rad*.9,.5,7),marble);top.position.set(x,h+.1,z);top.rotation.set(r()*.4,r()*3,r()*.4);root.add(top);}
      const base=new THREE.Mesh(new THREE.CylinderGeometry(rad*1.15,rad*1.2,.3,16),marble);base.position.set(x,.15,z);root.add(base);
    };
    // the temple: stepped platform, a full front colonnade, architrave and a broken pediment
    const tx=-14,tz=-30,cols=7,span=22,ch=10.5;
    block(span+6,.7,14,tx,0,tz);block(span+4.5,.7,12.6,tx,.7,tz);block(span+3,.7,11.2,tx,1.4,tz);
    for(let i=0;i<cols;i++){const x=tx-span/2+i*span/(cols-1);column(x,tz+4.6,ch,{rad:.85});column(x,tz-4.6,ch*(i%3===2?.55:1),{rad:.85,broken:i%3===2});}
    for(const z of [tz+4.6,tz-4.6])block(span+2.4,1.3,2.2,tx,2.1+ch+.45,z);
    const ped=new THREE.Mesh(new THREE.CylinderGeometry(6.2,6.2,span*.62,3,1),stone);ped.rotation.set(0,0,Math.PI/2);
    ped.scale.set(1,1,.45);ped.position.set(tx-span*.17,2.1+ch+2.6,tz+4.6);root.add(ped);
    // a second, broken colonnade far right
    for(let i=0;i<6;i++){const x=10+i*4.2,h=i===2||i===4?3+r()*3:9;column(x,-36,h,{broken:h<9});}
    block(14,1.1,2,14.2,9.2,-36);
    // low ruined walls, column stumps and fallen drums at the sides of the court
    block(16,1.8,1.4,4,0,-20.5);block(7,1.1,1.4,15,0,-20.5,.05);block(5,2.6,1.4,-26,0,-18,.1);
    for(const sx of [-1,1])for(let i=0;i<4;i++){const x=sx*(24+r()*10),z=-14+i*7+r()*3;
      if(r()<.6)column(x,z,1+r()*3.5,{broken:true,rad:.7});
      else{const d=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,1.2+r()*1.4,14),marble);d.rotation.set(0,r()*3,Math.PI/2);
        d.position.set(x,.68,z);d.receiveShadow=shadows;root.add(d);}}
    for(let i=0;i<14;i++){const sz=.3+r()*.8,x=(r()<.5?-1:1)*(18+r()*20),z=-30+r()*34;
      boulder(THREE,root,r,{x,z,size:sz,color:0xcfc4b0,shadows,flat:.75,scree:1+Math.floor(r()*2)});}
    scene.add(root);
    scene.fog=new THREE.Fog(0x9a8a76,34,112);
    return root;
  }
  // The arena the fights use: the arcade grassland; ?stage=forest (or
  // window.__arkStage='forest') brings back the old forest.
  function stageName(){
    try{const q=new URLSearchParams(location.search).get('stage');if(q)return q;}catch{}
    return window.__arkStage||'plains';
  }
  const BUILDERS={forest:buildForest,plains:buildPlainsArena,city:buildCityArena,ruins:buildRuinsArena};
  const BOUT_STAGES=['plains','city','ruins'];
  // which arena a bout is fought in: grassland, city street, ruins (a stage
  // forced with ?stage= or window.__arkStage holds for every bout)
  function stageFor(bout){
    let forced='';
    try{forced=new URLSearchParams(location.search).get('stage')||'';}catch{}
    forced=forced||window.__arkStage||'';
    if(BUILDERS[forced])return forced;
    const b=Math.max(1,Number(bout)||1);
    return BOUT_STAGES[(b-1)%BOUT_STAGES.length];
  }
  function build(THREE,scene,opts={}){
    const stage=BUILDERS[opts.stage]?opts.stage:stageName();
    return (BUILDERS[stage]||buildPlainsArena)(THREE,scene,opts);
  }
  // A flat painting of the same arena for the no-3D fallback (CSS background).
  let cssCache='';
  function cssBackdrop(){
    if(cssCache)return cssCache;
    try{
      const W=1600,H=900,c=canvas(W,H),g=c.getContext('2d');
      const forest=stageName()==='forest';
      if(forest){
        g.drawImage(skyCanvas(),0,0,512,256,0,0,W,H*.62);
        g.drawImage(panoramaCanvas(),0,0,1024,512,0,H*.18,W,H*.48);
      }else{
        g.drawImage(plainsSkyCanvas(),0,0,1024,256,0,0,W,H*.62);
        g.drawImage(rangeCanvas(),0,0,1400,512,0,H*.3,W,H*.34);
      }
      const ground=g.createLinearGradient(0,H*.6,0,H);
      if(forest){ground.addColorStop(0,'#5d7f44');ground.addColorStop(.55,'#6f8a4a');ground.addColorStop(1,'#8a7552');}
      else{ground.addColorStop(0,'#b8ae80');ground.addColorStop(.4,'#9c9a5c');ground.addColorStop(1,'#8a744e');}
      g.fillStyle=ground;g.fillRect(0,H*.6,W,H*.4);
      const clearing=g.createRadialGradient(W/2,H*.82,10,W/2,H*.82,W*.38);
      clearing.addColorStop(0,'rgba(170,140,95,.85)');clearing.addColorStop(1,'rgba(170,140,95,0)');
      g.fillStyle=clearing;g.fillRect(0,H*.6,W,H*.4);
      cssCache=c.toDataURL('image/jpeg',.86);
    }catch{cssCache='';}
    return cssCache;
  }
  window.NoahsForestArena=Object.freeze({build,buildPlains,cssBackdrop,stageFor,STAGES:Object.freeze(Object.keys(BUILDERS))});
})();
// The no-3D fallback arena uses the same painted forest as its backdrop.
document.addEventListener('DOMContentLoaded',()=>{
  const url=window.NoahsForestArena?.cssBackdrop();
  if(url)document.getElementById('game')?.style.setProperty('--forest-backdrop',`url(${url})`);
});
