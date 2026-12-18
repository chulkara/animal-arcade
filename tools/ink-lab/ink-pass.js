// Ink outline post-process (lab only, not loaded by the game).
// Screen-space edges from a normal + depth prepass, drawn AFTER tone mapping
// (OutputPass) so the ink colour is exactly the colour picked.
//  - silhouettes / occlusion lines: Laplacian of 1/z (reciprocal depth is
//    affine across a plane in screen space, so flat ground and grazing angles
//    give ~0: no horizon junk), relative to the nearest sample (depth-weighted)
//  - creases: normal change (geometric normals only, so fur TEXTURE never
//    makes lines)
//  - line width = thickness x low-frequency screen noise (variable weight),
//    floored; thinner with distance; three radii averaged = a soft ink edge
//  - wobble: the edge lookup is displaced by slow noise; "boil" re-seeds it
//    every N frames
//  - ink fades out between fadeStart..fadeEnd metres (noise reduction)
//  - scope: the prepass writes alpha 1 on fighters, 0.5 on scenery, 0 sky;
//    scenery lines are scaled by `scenery`
// No material's onBeforeCompile is touched: the prepass swaps materials on a
// separate render, so the game's aura injection can't be affected.
import * as THREE from 'three';

export const InkShader={
  uniforms:{
    tDiffuse:{value:null},tNormal:{value:null},tDepth:{value:null},
    resolution:{value:new THREE.Vector2(1,1)},
    cameraNear:{value:.1},cameraFar:{value:200},
    seed:{value:0},
    strength:{value:1},debug:{value:0},thickness:{value:2},variation:{value:.5},varScale:{value:180},minWidth:{value:.8},
    wobble:{value:1},wobbleScale:{value:90},
    depthThresh:{value:.06},normalThresh:{value:.35},creases:{value:1},
    fadeStart:{value:8},fadeEnd:{value:20},refDist:{value:10},
    inkColor:{value:new THREE.Color(0x2a1d14)},
    scenery:{value:.35},dry:{value:0},grain:{value:0},paper:{value:0},
    split:{value:-1}
  },
  vertexShader:/* glsl */`
    varying vec2 vUv;
    void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:/* glsl */`
    #include <packing>
    uniform sampler2D tDiffuse,tNormal,tDepth;
    uniform vec2 resolution;
    uniform float cameraNear,cameraFar,seed,strength,thickness,variation,varScale,minWidth,
      wobble,wobbleScale,depthThresh,normalThresh,creases,fadeStart,fadeEnd,refDist,
      scenery,dry,grain,paper,split,debug;
    uniform vec3 inkColor;
    varying vec2 vUv;
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){return .55*vnoise(p)+.3*vnoise(p*2.03+7.1)+.15*vnoise(p*4.01+3.7);}
    float viewZ(vec2 uv){float d=texture2D(tDepth,uv).x;
      return -perspectiveDepthToViewZ(d,cameraNear,cameraFar);}
    float invZ(vec2 uv){return 1.0/max(viewZ(uv),1e-3);}
    // edges at one radius (px) around uv: x = silhouette, y = crease, z = fighter involved
    vec3 edgesAt(vec2 uv,float r,float ic,vec4 nc){
      vec2 px=r/resolution;float lap=0.0,nd=0.0,id=0.0,who=step(.75,nc.a);
      vec2 dirs[4];dirs[0]=vec2(1,0);dirs[1]=vec2(0,1);dirs[2]=vec2(.7071,.7071);dirs[3]=vec2(.7071,-.7071);
      for(int i=0;i<4;i++){
        vec2 o=dirs[i]*px;
        float a=invZ(uv+o),b=invZ(uv-o);
        lap=max(lap,abs(a+b-2.0*ic)/max(max(a,b),ic));
        vec4 na=texture2D(tNormal,uv+o),nb=texture2D(tNormal,uv-o);
        who=max(who,max(step(.75,na.a),step(.75,nb.a)));
        // fighter vs anything else: always a silhouette, even where a hoof
        // meets the ground (no depth step there)
        id=max(id,step(.3,max(abs(na.a-nc.a),abs(nb.a-nc.a)))*step(.75,max(nc.a,max(na.a,nb.a))));
        vec3 n0=nc.rgb*2.0-1.0;
        if(nc.a>0.01&&na.a>0.01)nd=max(nd,1.0-dot(n0,na.rgb*2.0-1.0));
        if(nc.a>0.01&&nb.a>0.01)nd=max(nd,1.0-dot(n0,nb.rgb*2.0-1.0));
      }
      return vec3(max(id,smoothstep(depthThresh,depthThresh*2.5,lap)),smoothstep(normalThresh,normalThresh+.25,nd),who);
    }
    void main(){
      vec4 base=texture2D(tDiffuse,vUv);
      vec2 p=vUv*resolution;
      if(split>=0.0&&vUv.x<split){
        float bar=1.0-smoothstep(.75,1.5,abs(p.x-split*resolution.x));
        gl_FragColor=vec4(mix(base.rgb,vec3(.96,.92,.84),bar),1.0);return;
      }
      // wobble: displace where the geometry is looked up (slow, low frequency)
      vec2 w=vec2(vnoise(p/wobbleScale+seed*1.7),vnoise(p/wobbleScale+31.0-seed*1.3))-.5;
      vec2 uv=vUv+w*2.0*wobble/resolution;
      // nearest depth nearby (so the outer half of a silhouette is not faded as sky)
      float r0=thickness*1.2;vec2 q=r0/resolution;
      float zc=viewZ(uv);
      float zn=min(min(zc,min(viewZ(uv+vec2(q.x,0)),viewZ(uv-vec2(q.x,0)))),min(viewZ(uv+vec2(0,q.y)),viewZ(uv-vec2(0,q.y))));
      float fade=1.0-smoothstep(fadeStart,fadeEnd,zn);
      // variable weight: low-frequency noise along the screen
      // contrast-stretched so the weight really swells and thins (brush pressure)
      float v=smoothstep(.28,.72,fbm(p/varScale+seed*.37));
      float width=thickness*mix(1.0,.25+1.6*v,variation);
      width*=clamp(refDist/zn,.55,1.35);
      width=max(width,minWidth);
      float ic=1.0/max(zc,1e-3);vec4 nc=texture2D(tNormal,uv);
      vec3 e1=edgesAt(uv,width*.45,ic,nc),e2=edgesAt(uv,width*.8,ic,nc),e3=edgesAt(uv,width*1.15,ic,nc);
      float sil=(e1.x+e2.x+e3.x*.7)/2.7;
      float cre=(e1.y+e2.y*.8)/1.8*creases;
      // creases are drawn lighter and thinner than silhouettes, like a pen line
      float e=max(sil,cre*.7);
      float who=max(e1.z,max(e2.z,e3.z));
      e*=mix(scenery,1.0,who)*fade;
      // dry brush: ink breaks up along the stroke
      // uneven ink load + dry brush: the stroke greys and breaks where the
      // brush runs dry (streaky noise, static unless boiling)
      if(dry>0.0){
        float load=fbm(p/(varScale*.6)+11.0+seed*.5);
        float b=fbm(p/vec2(2.2,7.0)+seed*2.3);
        e*=mix(1.0,smoothstep(.22+dry*.45-(load-.5)*.5,.42+dry*.45-(load-.5)*.5,b),dry*1.4>1.0?1.0:dry*1.4);
        e*=mix(1.0,.72+.28*load,dry);
      }
      if(debug>0.5){gl_FragColor=debug>1.5?vec4(nc.rgb*nc.a,1.0):vec4(vec3(1.0-e),1.0);return;}
      vec3 col=base.rgb;
      // paper: warm tint + static fibre grain (never animated: no crawl)
      if(paper>0.0)col=mix(col,col*vec3(1.02,.97,.86)+vec3(.03,.02,0.0),paper);
      col=mix(col,inkColor,clamp(e*strength,0.0,1.0));
      if(grain>0.0){float g=fbm(p/1.3)*.6+fbm(p/vec2(14.0,2.2))*.4;col*=1.0-grain*(g-.45);}
      gl_FragColor=vec4(col,1.0);
    }`
};

// Normal/depth prepass: fighters alpha 1, scenery alpha .5, sky cleared to 0.
// Alpha-tested / transparent cards (grass tufts) and the sky dome are skipped.
export function createPrepass(renderer,w,h){
  const target=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,
    depthTexture:new THREE.DepthTexture(w,h)});
  const fighterMat=new THREE.MeshNormalMaterial({opacity:1});
  const sceneryMat=new THREE.MeshNormalMaterial({opacity:.5});
  const fighterDS=new THREE.MeshNormalMaterial({opacity:1,side:THREE.DoubleSide});
  const saved=[],hidden=[];
  const clear=new THREE.Color();
  function render(scene,camera,isFighter){
    scene.traverse(o=>{
      if(!o.visible)return;
      if(o.isSprite||o.isPoints||o.isLine){hidden.push(o);o.visible=false;return;}
      if(!o.isMesh)return;
      const m=Array.isArray(o.material)?o.material[0]:o.material;
      if(o.name==='forest-sky'||m?.transparent||m?.alphaTest>0||m?.alphaMap||m?.side===THREE.BackSide){hidden.push(o);o.visible=false;return;}
      saved.push([o,o.material]);
      const f=isFighter(o);
      o.material=f?(m?.side===THREE.DoubleSide?fighterDS:fighterMat):sceneryMat;
    });
    const bg=scene.background,fog=scene.fog,auto=renderer.shadowMap.autoUpdate;
    scene.background=null;scene.fog=null;renderer.shadowMap.autoUpdate=false;
    renderer.getClearColor(clear);const ca=renderer.getClearAlpha();
    renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);renderer.clear();
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.setClearColor(clear,ca);
    scene.background=bg;scene.fog=fog;renderer.shadowMap.autoUpdate=auto;
    for(const [o,m] of saved)o.material=m;
    for(const o of hidden)o.visible=true;
    saved.length=0;hidden.length=0;
  }
  return {target,render,setSize(w,h){target.setSize(w,h);}};
}
