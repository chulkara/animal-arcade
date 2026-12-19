/* Local FBX intake for the private Bear V2 and Moose V2 rigs.
 * Files are read by the browser; no model or texture bytes are uploaded. */
(function(){
  'use strict';
  let dependencies=null;
  const pixel='data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
  async function getDeps(){
    if(!dependencies)dependencies=Promise.all([
      import('three'),import('three/addons/loaders/FBXLoader.js'),
      import('three/addons/utils/SkeletonUtils.js')
    ]).then(([THREE,fbx,utils])=>({THREE,FBXLoader:fbx.FBXLoader,clone:utils.clone}))
      .catch(error=>{dependencies=null;throw error;});
    return dependencies;
  }
  // ── KTX2 textures (H2) ──
  // The FREE packed coats also ship as Basis Universal KTX2 (ETC1S, mipmaps,
  // sRGB, encoded bottom-up so flipY=false matches the FBX UVs): transcoded
  // to the GPU's own compressed format they take ~1/8 of the RGBA memory.
  // Only the packed free model uses them; the paid/premium path and folders
  // picked in the 3D setup are untouched (always PNG). Any failure (no
  // WebGL2 / no compressed format, transcoder or file missing, bad file)
  // falls back to the PNG. window.__arkNoKTX2=true forces the PNGs.
  // Pixel readers (finish repaints, runtime finishMap) get a canvas of the
  // decoded texels in the SAME row order as the GPU data, so the CanvasTexture
  // that copies flipY=false lines up. The Bear head stays PNG: the lip paint
  // (paintInnerLips) samples it top-down, assuming the PNG's orientation.
  const KTX2=(function(){
    const PATH='https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/libs/basis/';
    const FILES=Object.freeze({
      bear:Object.freeze(['bear body 2.png','bear teef.png']),
      moose:Object.freeze(['moose body.png','moose head.png','moose horn.png','moose body warm.png','moose head warm.png'])
    });
    const base=u=>String(u||'').split('/').pop().trim().toLowerCase();
    // pure: which packed urls are fetched as .ktx2 (the rest unchanged)
    function plan(id,urls,{premium=null,disabled=false}={}){
      const allow=!premium&&!disabled&&Object.hasOwn(FILES,id)?FILES[id]:[];
      return urls.map(url=>{
        const ok=/\.png$/i.test(url)&&!/\/clips\//.test(url)&&allow.includes(base(url));
        return Object.freeze({url,ktx2:ok?url.replace(/\.png$/i,'.ktx2'):null});
      });
    }
    // pure: from the extension list, the loader's worker config, or null
    // (no compressed RGB format = no gain: use the PNG)
    function support(ext){
      const has=n=>ext.includes(n);
      const cfg={astcSupported:has('WEBGL_compressed_texture_astc'),astcHDRSupported:false,
        // the coats are sRGB: three uploads ETC1 data as SRGB8_ETC2 (needs the
        // ETC2 extension) and BC1 only through the s3tc_srgb extension
        etc1Supported:has('WEBGL_compressed_texture_etc1')&&has('WEBGL_compressed_texture_etc'),
        etc2Supported:has('WEBGL_compressed_texture_etc'),
        dxtSupported:has('WEBGL_compressed_texture_s3tc')&&has('WEBGL_compressed_texture_s3tc_srgb'),bptcSupported:has('EXT_texture_compression_bptc'),
        pvrtcSupported:has('WEBGL_compressed_texture_pvrtc')||has('WEBKIT_WEBGL_compressed_texture_pvrtc')};
      // ETC1S carries ETC1-grade colour: its 4-bit/texel targets (ETC1/ETC2
      // RGB, BC1) hold it all, and transcode fastest. The loader's own order
      // would pick BC7/ASTC (8 bit/texel, twice the memory, slower) first.
      if(cfg.etc1Supported||cfg.etc2Supported||cfg.dxtSupported){cfg.astcSupported=false;cfg.bptcSupported=false;}
      cfg.pvrtcSupported=false;   // PVRTC needs power-of-two sizes (1536 is not)
      return cfg.astcSupported||cfg.etc1Supported||cfg.etc2Supported||cfg.dxtSupported||cfg.bptcSupported?cfg:null;
    }
    // pure: the mip level handed to pixel readers - the smallest one still
    // >= min(1024, full size) (finishMap draws at <= 1024 px anyway)
    function pixelLevel(w,h,levels){
      const want=Math.min(1024,Math.max(w,h));let pick=0;
      for(let l=1;l<levels;l++){if(Math.max(w>>l,h>>l)>=want)pick=l;else break;}
      return pick;
    }
    // placeholder Files (named like the PNG so planFiles binds them) -> record
    const stubs=new WeakMap();
    const isStub=f=>stubs.has(f);
    let probe;   // supported extensions, probed once on a throwaway context
    function probeSupport(){
      if(probe!==undefined)return probe;
      probe=null;
      try{
        const c=document.createElement('canvas'),gl=c.getContext('webgl2');
        if(gl){probe=support(gl.getSupportedExtensions()||[]);gl.getExtension('WEBGL_lose_context')?.loseContext();}
      }catch{probe=null;}
      return probe;
    }
    let deps=null,basis=null;
    function loader(){
      if(!deps)deps=Promise.all([import('three/addons/loaders/KTX2Loader.js'),getDeps()]).then(([m,d])=>{
        const l=new m.KTX2Loader().setTranscoderPath(PATH).setWorkerLimit(2);
        l.workerConfig=probe;   // = detectSupport(renderer) without a renderer
        return {l,THREE:d.THREE};
      }).catch(e=>{deps=null;throw e;});
      return deps;
    }
    // main-thread transcoder for the pixel copy (one small level, RGBA32)
    function basisModule(l){
      if(!basis)basis=(async()=>{
        await l.init();
        const js=await (await fetch(PATH+'basis_transcoder.js')).text();
        const BASIS=new Function(js+'\nreturn BASIS;')();
        const mod={wasmBinary:l.transcoderBinary.slice(0)};
        await new Promise((resolve,reject)=>{mod.onRuntimeInitialized=resolve;Promise.resolve(BASIS(mod)).catch(reject);});
        mod.initializeBasis();
        return mod;
      })().catch(e=>{basis=null;throw e;});
      return basis;
    }
    async function pixels(l,bytes){
      const mod=await basisModule(l);
      const f=new mod.KTX2File(new Uint8Array(bytes));
      try{
        if(!f.isValid()||!f.startTranscoding())throw Error('KTX2 pixel copy: bad file');
        const lv=pixelLevel(f.getWidth(),f.getHeight(),f.getLevels()),info=f.getImageLevelInfo(lv,0,0);
        const w=info.origWidth,h=info.origHeight,RGBA32=13;
        const dst=new Uint8Array(f.getImageTranscodedSizeInBytes(lv,0,0,RGBA32));
        if(!f.transcodeImage(dst,lv,0,0,RGBA32,0,-1,-1))throw Error('KTX2 pixel copy: transcode failed');
        const c=document.createElement('canvas');c.width=w;c.height=h;
        c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(dst.buffer,0,w*h*4),w,h),0,0);
        return c;
      }finally{f.close();f.delete();}
    }
    // fetch the .ktx2 instead of the PNG; null = fetch the PNG as before
    async function fetchStub(entry){
      if(!entry.ktx2||!probeSupport())return null;
      try{
        const r=await fetch(encodeURI(entry.ktx2),{cache:'no-cache'});
        if(!r.ok)return null;
        const bytes=await r.arrayBuffer();
        const file=new File([new Uint8Array(0)],entry.url.split('/').pop());
        stubs.set(file,{bytes,png:entry.url,name:entry.ktx2.split('/').pop()});
        return file;
      }catch{return null;}
    }
    // the texture for a stub: KTX2, or the PNG if anything goes wrong
    async function texture(file,notify){
      const rec=stubs.get(file);
      try{
        const {l}=await loader();
        const [tex,canvas]=await Promise.all([new Promise((ok,no)=>l.parse(rec.bytes.slice(0),ok,no)),pixels(l,rec.bytes)]);
        tex.image=canvas;               // pixel readers; GPU upload uses tex.mipmaps
        tex.name=rec.name;tex.userData.ktx2=true;
        return tex;
      }catch(error){
        console.warn('[arena3d] KTX2 '+rec.name+' failed, using the PNG:',error);
        notify('Loading '+base(rec.png)+' (PNG fallback)…');
        const {THREE}=await getDeps();
        const r=await fetch(encodeURI(rec.png),{cache:'no-cache'});
        if(!r.ok)throw Error('Missing '+rec.png+' ('+r.status+')');
        const url=URL.createObjectURL(await r.blob());
        try{return await new THREE.TextureLoader().loadAsync(url);}finally{URL.revokeObjectURL(url);}
      }
    }
    return Object.freeze({FILES,PATH,plan,support,pixelLevel,isStub,fetchStub,texture});
  })();
  window.NoahsArena3DKTX2=KTX2;
  // ── end KTX2 textures (H2) ──
  async function load(id,files,notify=()=>{},options={}){
    const core=window.NoahsArena3DCore;
    // the paid Bear (private-assets only): its base/textures/extra clips
    const premium=options.premium&&options.premium.id===id?options.premium:null;
    const plan=core.planFiles(id,files,premium);
    if(!plan.ready)throw Error(id.toUpperCase()+' missing: '+plan.missing.join(', ')+'. Extract the private Motion Lab ZIP and choose its asset folder.');
    const materialMap=id==='bear'?window.NoahsBearMaterialCore:window.NoahsMooseAssetsCore;
    if(typeof (id==='bear'?materialMap?.materialRole:materialMap?.roleFor)!=='function')
      throw Error('The '+id+' material mapping script did not load. Pull the latest development branch and hard-refresh the game.');
    const {THREE,FBXLoader,clone}=await getDeps();
    const textureUrls=new Map();
    const imageFiles=Array.from(files).filter(f=>/\.(png|jpg|jpeg|webp)$/i.test(f.name));
    // ── KTX2 textures (H2) ── a KTX2 stub has no PNG bytes: the FBX's own texture refs get the blank pixel
    for(const f of imageFiles)textureUrls.set(core.basename(f.name),KTX2.isStub(f)?pixel:URL.createObjectURL(f));
    const manager=new THREE.LoadingManager();
    manager.setURLModifier(url=>{
      if(/^(blob:|data:)/.test(url))return url;
      return textureUrls.get(core.basename(url))||pixel;
    });
    const fbx=new FBXLoader(manager);
    const loader=new THREE.TextureLoader(manager);
    const textureObjects=[],replacedMaterials=[];
    let model=null;
    try{
      notify('Parsing '+id+' skeleton and skinned meshes…');
      model=fbx.parse(await plan.model.arrayBuffer(),'');
      let bones=0,meshes=0;
      const boneNames=new Set();
      model.traverse(node=>{
        if(node.isBone){bones++;boneNames.add(node.name);}
        if(node.isSkinnedMesh){meshes++;}
      });
      if(meshes<1||bones<20)throw Error(id+' source FBX is missing its expected skinned model or armature');
      const materialTextures={};
      for(const [role,file] of Object.entries(plan.textures)){
        notify('Loading '+id+' '+role+' diffuse texture…');
        const url=textureUrls.get(core.basename(file.name));
        if(!url)throw Error('Missing texture URL for '+file.name);
        const texture=KTX2.isStub(file)?await KTX2.texture(file,notify):await loader.loadAsync(url);   // ── KTX2 textures (H2) ──
        // a premium cut-out mask is data, not colour
        texture.colorSpace=premium&&!Object.values(premium.materials).some(m=>m.map===role)?THREE.NoColorSpace:THREE.SRGBColorSpace;
        texture.anisotropy=4;
        textureObjects.push(texture);
        materialTextures[role]=texture;
      }
      model.traverse(node=>{
        if(!node.isMesh)return;
        node.castShadow=true;
        node.receiveShadow=true;
        const original=Array.isArray(node.material)?node.material:[node.material];
        const material=original.map((item,index)=>{
          if(premium){
            // bound by the manifest: fur cards = body colour + our strand mask
            // on their second UV set, cut out (alphaTest), both faces drawn
            const spec=window.NoahsBearMaterialCore.premiumBinding(item?.name,premium.materials);
            const m=new THREE.MeshStandardMaterial({color:0xffffff,map:materialTextures[spec.map]||null,
              roughness:.9,metalness:0,side:spec.doubleSide?THREE.DoubleSide:THREE.FrontSide});
            const mask=spec.alphaMap&&materialTextures[spec.alphaMap];
            if(mask){
              if(mask.channel!==spec.alphaUv){mask.channel=spec.alphaUv;mask.needsUpdate=true;}
              m.alphaMap=mask;m.alphaTest=spec.alphaTest||.5;
            }
            m.name=item?.name||spec.role;m.userData.arkRole=spec.role;
            replacedMaterials.push(m);
            return m;
          }
          const role=id==='bear'?
            materialMap.materialRole(item?.name,index):
            materialMap.roleFor(node.name,item?.name,index);
          const map=materialTextures[role]||null;
          const matte=new THREE.MeshStandardMaterial({
            color:0xffffff,map,roughness:.9,metalness:0,
            side:THREE.FrontSide
          });
          // The mouth interior sits in shadow inside the head, so the small,
          // dark teeth/gum atlas read as a black hole when the jaw opens.
          // Let that one material carry a little of its own light.
          if(id==='bear'&&role==='teeth'&&map){
            matte.emissive=new THREE.Color(0xffffff);
            matte.emissiveMap=map;
            matte.emissiveIntensity=.9;
            matte.color.setScalar(1.35);
            matte.roughness=.55;
          }
          replacedMaterials.push(matte);
          return matte;
        });
        node.material=Array.isArray(node.material)?material:material[0];
        // halo / ink shells (runtime) are drawn from the body triangles only:
        // pushed out along their normals, fur cards read as glowing tiles
        const g=node.geometry;
        if(premium&&Array.isArray(node.material)&&g?.groups?.length){
          const furAt=g.groups.filter(gr=>node.material[gr.materialIndex]?.userData.arkRole==='fur').map(gr=>gr.start);
          const end=furAt.length?Math.min(...furAt):Infinity;
          if(Number.isFinite(end)&&end>0&&g.groups.every(gr=>gr.start>=end||gr.start+gr.count<=end)){
            const shell=new THREE.BufferGeometry();
            for(const [k,a] of Object.entries(g.attributes))shell.setAttribute(k,a);
            if(g.index)shell.setIndex(g.index);
            shell.setDrawRange(0,end);
            g.userData.arkShell=shell;
          }
        }
      });
      const clips={},motionFiles={};
      for(const [name,file] of Object.entries(plan.clips)){
        const optional=Object.hasOwn(core.OPTIONAL?.[id]||{},name)||Object.hasOwn(premium?.clips||{},name);
        try{
          notify('Preparing '+id+' '+name+' native animation…');
          const parsed=fbx.parse(await file.arrayBuffer(),'');
          const clip=parsed.animations?.[0];
          if(!clip||!clip.tracks?.length||!Number.isFinite(clip.duration)||clip.duration<=0)
            throw Error(id+' motion '+file.name+' contains no usable animation tracks');
          // Native motions target matching Rig* bones; no source bytes
          // or source motion curves are rewritten by this local importer.
          const usable=clip.tracks.filter(track=>{
            const name=track.name.split(/[.\[]/)[0];
            return boneNames.has(name)||model.getObjectByName(name);
          });
          if(!usable.length)throw Error(id+' motion '+file.name+' does not bind to the model skeleton');
          // the tumble is a tuck, not a somersault: the launch spins the body,
          // so its own pelvis/root travel and roll are dropped
          // No bone in these rigs ever scales: scale tracks are dropped from
          // every clip. When two clips blend and only one carries a bone's
          // scale (our Blender clips key them all, the tuck has none for the
          // root), the mixer fills the rest from the binding's original and
          // the root's scale went through ~0 mid-blend: a paper-thin body.
          const kept=clip.tracks.filter(t=>!/\.scale$/.test(t.name)&&
            !(name==='tumble'&&/^Rig(Pelvis|Root)\./.test(t.name)));
          clips[name]=new THREE.AnimationClip(name==='tumble'?'tumble':clip.name,clip.duration,kept);
          motionFiles[name]=file.name;
        }catch(error){
          if(!optional)throw error;
          // A malformed *optional* animation must never break the user's
          // original working Bear V2 load. Fall back to the existing idle.
          notify('Skipping optional '+name+' animation: '+error.message);
        }
      }
      notify(id.toUpperCase()+' · '+bones+' bones, '+meshes+' skinned meshes, '+Object.keys(clips).length+' native clips ready.');
      return {
        id,model,clips,motionFiles,materials:replacedMaterials,textures:textureObjects,
        // premium: the paid model; mouth 'native' = it has its own mouth interior
        premium:Boolean(premium),mouth:premium?.mouth||null,
        urls:[...textureUrls.values()],bones,meshes,clone,THREE,
        dispose(){
          for(const material of replacedMaterials)material.dispose();
          for(const texture of textureObjects)texture.dispose();
          for(const url of textureUrls.values())URL.revokeObjectURL(url);
          model?.traverse(node=>{if(node.geometry)node.geometry.dispose();});
        }
      };
    }catch(error){
      for(const material of replacedMaterials)material.dispose();
      for(const texture of textureObjects)texture.dispose();
      for(const url of textureUrls.values())URL.revokeObjectURL(url);
      model?.traverse(node=>{if(node.geometry)node.geometry.dispose();});
      throw error;
    }
  }
  // Bundled models (the shark GLB ships with the game): fetched from this
  // site, same asset shape as load() so the runtime treats them alike.
  let gltfDeps=null;
  async function getGLTF(){
    if(!gltfDeps)gltfDeps=import('three/addons/loaders/GLTFLoader.js').then(m=>m.GLTFLoader)
      .catch(error=>{gltfDeps=null;throw error;});
    return gltfDeps;
  }
  // Shark bones (glTF names, sanitised by three.js) standing in for the Rig*
  // names the runtime's layers address. Missing legs are simply skipped.
  const SHARK_ALIASES=Object.freeze({
    RigHead:'ORG-spine008_092',RigNeck:'ORG-spine007_091',RigChest:'ORG-spine006_090',
    RigJaw:'ORG-jaw_0100',RigPelvis:'DEF-spine003_0141'
  });
  // Body chain from the chest back to the tail fin. Rigify keeps a deforming
  // (DEF) and an original (ORG, carries the fins) copy: bend both alike.
  const SHARK_BODY=Object.freeze([['DEF-spine004_0140','ORG-spine004_038'],['DEF-spine003_0141','ORG-spine003_039'],
    ['DEF-spine002_0142','ORG-spine002_040'],['DEF-spine001_0143','ORG-spine001_041'],['DEF-spine_0144','ORG-spine_042']]);
  async function loadBundled(id,notify=()=>{}){
    const core=window.NoahsArena3DCore,entry=core?.BUNDLED?.[id];
    if(!entry)throw Error('No bundled model for '+id);
    const {THREE,clone}=await getDeps();
    const GLTFLoader=await getGLTF();
    notify('Loading the bundled '+id+' model…');
    const gltf=await new GLTFLoader().loadAsync(entry.url);
    const model=gltf.scene;
    let bones=0,meshes=0;const boneNames=new Set(),materials=[],textures=new Set();
    model.traverse(node=>{
      if(node.isBone){bones++;boneNames.add(node.name);}
      if(node.isSkinnedMesh)meshes++;
      if(node.isMesh){
        node.castShadow=true;node.receiveShadow=true;node.frustumCulled=false;
        // Phong, like the Bear/Moose FBX coats: a soft wet sheen on the skin,
        // no PBR metal (black with no env map), same gold-change path.
        const swap=m=>{
          if(!m)return m;
          const p=new THREE.MeshPhongMaterial({name:m.name,map:m.map||null,normalMap:m.normalMap||null,
            color:m.color?m.color.clone():0xffffff,specular:0x2a2f33,shininess:22,
            transparent:!!m.transparent,alphaTest:m.alphaTest||0,side:THREE.FrontSide});
          if(m.normalMap&&m.normalScale)p.normalScale.copy(m.normalScale);
          if(p.map)p.map.anisotropy=4;
          for(const k of ['map','normalMap'])if(p[k])textures.add(p[k]);
          m.dispose();materials.push(p);return p;
        };
        node.material=Array.isArray(node.material)?node.material.map(swap):swap(node.material);
      }
    });
    if(meshes<1||bones<20)throw Error(id+' model is missing its skinned mesh or armature');
    const clips={},motionFiles={};
    for(const [key,name] of Object.entries(entry.clips)){
      const clip=gltf.animations.find(a=>a.name===name);
      if(clip){clips[key]=clip;motionFiles[key]=name;}
    }
    // No knockout clip of its own: an empty clip carries the fall's timing
    // (forward = roll belly-up and sink, backwards = the get-up); the
    // runtime poses the body from its clock.
    if(!clips.knockout){clips.knockout=new THREE.AnimationClip('knockout',1.0,[]);motionFiles.knockout='(procedural)';}
    const aliases=id==='shark'?SHARK_ALIASES:{};
    notify(id.toUpperCase()+' · '+bones+' bones, '+meshes+' skinned mesh, '+Object.keys(clips).length+' clips ready.');
    return {
      id,model,clips,motionFiles,materials,textures:[...textures],urls:[],bones,meshes,clone,THREE,
      bundled:true,aliases,body:id==='shark'?SHARK_BODY:[],
      // a great white reads small at the Bear's 3.1 m fit: give it 3.7 m
      fitLength:id==='shark'?3.7:undefined,
      dispose(){
        for(const material of materials)material.dispose();
        for(const texture of textures)texture.dispose();
        model.traverse(node=>{if(node.geometry)node.geometry.dispose();});
      }
    };
  }
  // Bear/Moose packed with the game: fetch the same files the 3D setup
  // takes and hand them to load() as Files, so one path parses both.
  // The paid Bear's manifest, when its private files are on this machine
  // (never on Pages/CI: the folder is git-ignored). window.__arkNoPremium
  // forces the free model.
  async function premiumFor(id){
    const core=window.NoahsArena3DCore,p=core?.PREMIUM?.[id];
    if(!p||window.__arkNoPremium)return null;
    try{
      const r=await fetch(p.dir+p.manifest,{cache:'no-cache'});
      if(!r.ok)return null;
      return core.premiumPlan(id,await r.json());
    }catch{return null;}
  }
  async function loadPacked(id,notify=()=>{}){
    const core=window.NoahsArena3DCore;
    const premium=await premiumFor(id);
    if(premium){
      try{
        const result=await loadFrom(core.packedFiles(id,premium),id,notify,{premium});
        console.info('[arena3d]',id,'premium model',premium.base,Object.keys(premium.clips).length,'extra clips');
        return result;
      }catch(error){console.warn('[arena3d] premium '+id+' failed, using the free model:',error);}
    }
    return loadFrom(core?.packedFiles?.(id)||[],id,notify);
  }
  async function loadFrom(urls,id,notify,options){
    if(!urls.length)throw Error('No packed model for '+id);
    notify('Loading the '+id+' model…');
    // ── KTX2 textures (H2) ── free packed coats come as .ktx2 when it can be used
    const ktx2=KTX2.plan(id,urls,{premium:options?.premium||null,disabled:Boolean(window.__arkNoKTX2)});
    const files=await Promise.all(urls.map(async (url,i)=>{
      const stub=await KTX2.fetchStub(ktx2[i]);
      if(stub)return stub;
      const r=await fetch(encodeURI(url),{cache:'no-cache'}); // revalidate: rekeyed clips keep their names
      if(!r.ok){if(/\/clips\//.test(url))return null;throw Error('Missing '+url+' ('+r.status+')');}
      return new File([await r.blob()],url.split('/').pop());
    }));
    const result=await load(id,files.filter(Boolean),notify,options);
    return Object.assign(result,{packed:true});
  }
  window.NoahsArena3DLoader=Object.freeze({getDeps,load,loadBundled,loadPacked});
})();
