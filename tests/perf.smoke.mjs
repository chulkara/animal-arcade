/* Performance budget check (browser, Playwright).
 *
 * CI renders WebGL with SwiftShader (no GPU), so wall-clock fps means nothing
 * there. Instead this plays the non-scoring cinematic review (Bear vs Moose,
 * FREE packed rigs, three films (default G, P, S) + victory) on a VIRTUAL clock — we own
 * requestAnimationFrame and step it 1000/FPS ms at a time — and budgets
 * metrics that are deterministic or CPU-side:
 *   - draw calls and triangles per frame (summed over every renderer.render
 *     in the frame), max and p95
 *   - shader programs (renderer.info.programs): none may compile after the
 *     warm-up of the first pass, and NONE during the second pass (a first-use
 *     compile is a visible hitch: it once held the title white-out 300+ ms)
 *   - GPU memory objects (renderer.info.memory geometries/textures): no
 *     growth between the end of pass 1 and the end of pass 2 (leak check)
 *   - JS heap after a forced GC: bounded growth between the two passes
 *   - CPU ms inside the app's rAF callbacks (median / p95), with and without
 *     the time spent inside renderer.render (SwiftShader submit is noisy)
 *
 * Run (needs a static server on the repo root or the Pages copy):
 *   python3 -m http.server 4173 --bind 127.0.0.1 &
 *   node tests/perf.smoke.mjs
 * Env:
 *   ARKADE_URL      base url (default http://127.0.0.1:4173/)
 *   ARK_CHROME      Chrome/Chromium executable (default: Playwright's Chromium)
 *   ARK_THREE_DIR   serve cdn.jsdelivr.net/npm/three@0.180.0/* from this local
 *                   three package dir instead of the network (offline sandboxes)
 *   ARK_PERF_MOVES  the three films to review (default GPS; the review ends
 *                   after its third film, which carries the victory)
 *   ARK_PERF_FPS    virtual frames per film second (default 24; app caps dt at 50 ms)
 *   ARK_PERF_JSON   write every per-frame sample + the summary to this file
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';

// ── BUDGETS ──────────────────────────────────────────────────────────────
// Measured 2026-12-18 on menu-feel-integration @ 2142729 with the FREE packed
// Bear vs Moose (films G, P, S + victory, 1440×900, 24 virtual fps,
// SwiftShader), 3 local runs; docs/perf-budget.md has the table.
// Deterministic metrics get ~1.25× headroom; CPU (noisy) ~3×.
const BUDGET=Object.freeze({
  callsMax:        400,   // measured 328 (S rush, comboFinal); identical all runs
  callsP95:        340,   // measured 272
  trisMax:      60_000,   // measured 44 867
  trisP95:      56_000,   // measured 44 325
  rendersPerFrameMax: 2,  // measured 1 (a new offscreen pass shows up here)
  programsTotal:    85,   // measured 68 (all compiled by prewarm)
  newProgramsAfterWarm: 0,// shader compiles mid-film in pass 1 (first-use hitch)
  newProgramsPass2:  0,   // a second identical review compiles nothing
  firstUseTextures: 14,   // textures first created mid-film in pass 1: measured 12 (ratchet down)
  firstUseGeometries: 110,// geometries first created mid-film in pass 1: measured 90 (ratchet down)
  geometryGrowth:    0,   // end of pass 2 vs end of pass 1 (leak)
  textureGrowth:     0,
  heapGrowthMB:      8,   // after gc(), pass 2 vs pass 1: measured +0.2 MB
  cpuMedianMs:      20,   // whole rAF work incl. render submit: measured ~6
  cpuP95Ms:        120,   // measured ~40
  logicMedianMs:     6,   // the same minus renderer.render: measured ~1
  logicP95Ms:       60    // measured ~18
});

const base=(process.env.ARKADE_URL||'http://127.0.0.1:4173/').replace(/\/?$/,'/');
// the runtime's review finishes after exactly three films (index 2)
const MOVES=/^[GTPS]{3}$/.test(process.env.ARK_PERF_MOVES||'')?process.env.ARK_PERF_MOVES:'GPS';
const FPS=Math.max(20,Math.min(60,Number(process.env.ARK_PERF_FPS)||24));
const STEP=1000/FPS;
const THREE_DIR=process.env.ARK_THREE_DIR||'';
const t0=Date.now();
const log=(...a)=>console.log(`[perf ${((Date.now()-t0)/1000).toFixed(0)}s]`,...a);

const browser=await chromium.launch({
  headless:true,
  ...(process.env.ARK_CHROME?{executablePath:process.env.ARK_CHROME}:{}),
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc']
});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'no-preference'});
if(THREE_DIR){
  await context.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.180\.0\//,async r=>{
    const rel=new URL(r.request().url()).pathname.replace('/npm/three@0.180.0/','');
    const file=`${THREE_DIR}/${rel}`;
    if(!fs.existsSync(file))return r.abort();
    return r.fulfill({body:fs.readFileSync(file),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});
  });
}
// Virtual clock: real rAF until __perf.virtual(); then callbacks only run when
// the test steps them, with a time that advances exactly STEP ms per frame.
await context.addInitScript(()=>{
  // Only the FREE packed rigs (assets/models/): never the git-ignored paid pack.
  window.__arkNoPremium=true;
  window.__arkNoPacked=false;
  // Every rAF goes through our queue. Before __perf.virtual() a real rAF pump
  // runs it with real time; after, it only runs when the test steps it (so
  // there is never a real-rAF callback in flight when the clock switches).
  const realRaf=window.requestAnimationFrame.bind(window);
  const queue=new Map();let nextId=1,on=false,vt=0;
  const run=(t,f)=>{const cbs=[...queue.values()];queue.clear();
    for(const cb of cbs){try{cb(t);}catch(e){console.error(e);}}};
  const pump=t=>{if(on)return;run(t);realRaf(pump);};
  realRaf(pump);
  const P={cur:null,size:()=>queue.size,
    virtual(){on=true;vt=performance.now();},
    step(n,ms,label){
      const out=[];
      for(let i=0;i<n;i++){
        vt+=ms;
        const f={calls:0,tris:0,renders:0,renderMs:0,cpu:0};P.cur=f;
        const a=performance.now();
        run(vt);
        f.cpu=performance.now()-a;P.cur=null;
        const info=P.renderer?.info;
        Object.assign(f,label(),{programs:info?.programs?.length||0,
          geos:info?.memory.geometries||0,texs:info?.memory.textures||0});
        out.push(f);
      }
      return out;
    },
    hook(renderer){
      if(P.renderer===renderer)return;P.renderer=renderer;
      const render=renderer.render.bind(renderer);
      renderer.render=(scene,cam)=>{
        const a=performance.now();render(scene,cam);
        const f=P.cur;if(!f)return;
        f.renderMs+=performance.now()-a;f.renders++;
        f.calls+=renderer.info.render.calls;f.tris+=renderer.info.render.triangles;
      };
    }};
  window.__perf=P;
  window.requestAnimationFrame=cb=>{const id=nextId++;queue.set(id,cb);return id;};
  window.cancelAnimationFrame=id=>{queue.delete(id);};
});

const page=await context.newPage();
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
const failures=[];
const check=(ok,msg)=>{if(!ok)failures.push(msg);};

try{
  const resp=await page.goto(base+'?skipintro',{waitUntil:'domcontentloaded'});
  assert.equal(resp?.status(),200,'game must serve HTTP 200');
  await page.locator('.painted-hotspots [data-art-action="PLAY"]').click({timeout:60000});
  await page.locator('[data-mode="SOLO_SELECT"]').click();
  await page.locator('[data-animal="bear"]').click();
  await page.locator('[data-prototype-intro]').click();
  await page.locator('[data-prototype-fight]').click();
  log('battle open, waiting for the packed rigs…');
  await page.waitForFunction(()=>{const d=window.NoahsArena3D?._dev?.();
    return d?.renderer&&d.actors?.[0]?.model&&d.actors?.[1]?.model;},null,{timeout:300000,polling:1000});
  const ids=await page.evaluate(()=>window.NoahsArena3D._dev().actors.map(a=>a.id));
  assert.deepEqual([...ids].sort(),['bear','moose'],'solo Bear battle must stage Bear vs Moose');
  // let the real loop run a few frames so the scene syncs and prewarms
  await page.waitForTimeout(3000);
  await page.evaluate(moves=>{
    window.__arkReviewMoves=moves;
    window.__perf.hook(window.NoahsArena3D._dev().renderer);
    window.__perf.virtual();
  },MOVES);

  async function pass(n){
    const started=await page.evaluate(()=>window.NoahsArena3D.startBearReview());
    assert.ok(started,'startBearReview() must start (packed Bear loaded)');
    const frames=[];let done=false,guard=0;
    while(!done){
      const chunk=await page.evaluate(({STEP})=>{
        const label=()=>{
          const r=window.NoahsArena3D.getReviewState();
          if(!r)return {move:'-',beat:'-',shot:'-',elapsed:0};
          if(r.countdown>0||!r.event)return {move:'-',beat:'COUNTDOWN',shot:'-',elapsed:0};
          const e=r.event,len=window.NoahsArena3D.getClipDuration(e.attacker,e.move);
          let s={};try{s=window.NoahsCinematicCore.shot(e,r.elapsed,len)||{};}catch{}
          return {move:e.move,beat:s.beat||'?',shot:s.shot||'?',elapsed:Math.round(r.elapsed),done:r.done};
        };
        return window.__perf.step(30,STEP,label);
      },{STEP});
      for(const f of chunk)frames.push({pass:n,...f});
      done=chunk.some(f=>f.done);
      if(++guard%10===0)log(`pass ${n}: ${frames.length} frames, ${chunk.at(-1).move} ${chunk.at(-1).beat}/${chunk.at(-1).shot}`);
      const waiting=frames.filter(f=>f.beat==='COUNTDOWN').length;
      assert.ok(waiting<FPS*6,`review stalled: no film started after ${waiting} frames (countdown is 3 s)`);
      assert.ok(guard<400,'review never finished (12000 virtual frames)');
    }
    // hold on the finished victory for a second, like a viewer would
    const tail=await page.evaluate(({STEP,n})=>window.__perf.step(n,STEP,()=>({move:'end',beat:'HOLD',shot:'-',elapsed:0})),{STEP,n:FPS});
    for(const f of tail)frames.push({pass:n,...f});
    const mem=await page.evaluate(()=>{window.gc?.();window.gc?.();
      const i=window.__perf.renderer.info;
      return {geos:i.memory.geometries,texs:i.memory.textures,programs:i.programs.length,
        heap:performance.memory?.usedJSHeapSize??null};});
    await page.evaluate(()=>window.NoahsArena3D.stopBearReview());
    await page.evaluate(({STEP})=>window.__perf.step(5,STEP,()=>({})),{STEP});
    return {frames,mem};
  }

  const pre=await page.evaluate(()=>window.__perf.renderer.info.programs.length);
  log(`warm: ${pre} programs; reviewing ${MOVES} at ${FPS} virtual fps`);
  const p1=await pass(1);
  log(`pass 1 done (${p1.frames.length} frames)`);
  const p2=await pass(2);
  log(`pass 2 done (${p2.frames.length} frames)`);

  // ── evaluate ──
  const q=(arr,p)=>{if(!arr.length)return 0;const s=[...arr].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(p*(s.length-1)+.5))];};
  const where=f=>`pass ${f.pass} film ${f.move} beat ${f.beat}/${f.shot} @${f.elapsed}ms`;
  const film=[...p1.frames,...p2.frames].filter(f=>f.beat!=='COUNTDOWN'&&f.renders>0);
  const worst=(key)=>film.reduce((a,f)=>f[key]>a[key]?f:a,film[0]);
  const stats={};
  for(const k of ['calls','tris','renders','cpu','logic']){
    const vals=film.map(f=>k==='logic'?f.cpu-f.renderMs:f[k]);
    stats[k]={median:q(vals,.5),p95:q(vals,.95),max:Math.max(...vals)};
  }
  film.forEach(f=>{f.logic=f.cpu-f.renderMs;});
  const over=(key,limit,stat)=>film.filter(f=>f[key]>limit).slice(0,3).map(where).join('; ');
  check(stats.calls.max<=BUDGET.callsMax,`draw calls max ${stats.calls.max} > ${BUDGET.callsMax} at ${over('calls',BUDGET.callsMax)}`);
  check(stats.calls.p95<=BUDGET.callsP95,`draw calls p95 ${stats.calls.p95} > ${BUDGET.callsP95} (worst ${where(worst('calls'))})`);
  check(stats.tris.max<=BUDGET.trisMax,`triangles max ${stats.tris.max} > ${BUDGET.trisMax} at ${over('tris',BUDGET.trisMax)}`);
  check(stats.tris.p95<=BUDGET.trisP95,`triangles p95 ${stats.tris.p95} > ${BUDGET.trisP95} (worst ${where(worst('tris'))})`);
  check(stats.renders.max<=BUDGET.rendersPerFrameMax,`renders per frame max ${stats.renders.max} > ${BUDGET.rendersPerFrameMax} at ${over('renders',BUDGET.rendersPerFrameMax)}`);
  check(stats.cpu.median<=BUDGET.cpuMedianMs,`frame CPU median ${stats.cpu.median.toFixed(1)} ms > ${BUDGET.cpuMedianMs}`);
  check(stats.cpu.p95<=BUDGET.cpuP95Ms,`frame CPU p95 ${stats.cpu.p95.toFixed(1)} ms > ${BUDGET.cpuP95Ms} (worst ${where(worst('cpu'))})`);
  check(stats.logic.median<=BUDGET.logicMedianMs,`frame logic median ${stats.logic.median.toFixed(1)} ms > ${BUDGET.logicMedianMs}`);
  check(stats.logic.p95<=BUDGET.logicP95Ms,`frame logic p95 ${stats.logic.p95.toFixed(1)} ms > ${BUDGET.logicP95Ms} (worst ${where(worst('logic'))})`);

  // shader compiles: every frame whose program count rose
  const compiles=[];
  let last=pre;
  for(const f of [...p1.frames,...p2.frames]){if(f.programs>last)compiles.push({...f,added:f.programs-last});last=Math.max(last,f.programs);}
  const afterWarm1=compiles.filter(c=>c.pass===1&&c.beat!=='COUNTDOWN');
  const inPass2=compiles.filter(c=>c.pass===2);
  const sum=a=>a.reduce((n,c)=>n+c.added,0);
  const list=a=>a.slice(0,6).map(c=>`+${c.added} at ${where(c)}`).join('; ');
  check(sum(afterWarm1)<=BUDGET.newProgramsAfterWarm,`${sum(afterWarm1)} shader program(s) compiled mid-film in pass 1 (first-use hitch): ${list(afterWarm1)}`);
  check(sum(inPass2)<=BUDGET.newProgramsPass2,`${sum(inPass2)} shader program(s) compiled in pass 2: ${list(inPass2)}`);
  // first-use resource creation in pass 1 (GPU uploads on first draw: the
  // 1.1 s SwiftShader frame at G IMPACT/crash is one of these)
  const firstUse=[];
  {let lt=null,lg=null;for(const f of p1.frames){
    if(lt!=null&&f.beat!=='COUNTDOWN'&&(f.texs>lt||f.geos>lg))firstUse.push({...f,dTex:Math.max(0,f.texs-lt),dGeo:Math.max(0,f.geos-lg)});
    lt=f.texs;lg=f.geos;}}
  const fuTex=firstUse.reduce((n,f)=>n+f.dTex,0),fuGeo=firstUse.reduce((n,f)=>n+f.dGeo,0);
  const fuList=key=>firstUse.filter(f=>f[key]).slice(-4).map(f=>`+${f[key]} at ${where(f)}`).join('; ');
  check(fuTex<=BUDGET.firstUseTextures,`${fuTex} textures first created mid-film in pass 1 > ${BUDGET.firstUseTextures} (latest: ${fuList('dTex')}); create them in prewarm()`);
  check(fuGeo<=BUDGET.firstUseGeometries,`${fuGeo} geometries first created mid-film in pass 1 > ${BUDGET.firstUseGeometries} (latest: ${fuList('dGeo')}); create them in prewarm()`);
  check(p2.mem.programs<=BUDGET.programsTotal,`shader programs ${p2.mem.programs} > ${BUDGET.programsTotal}`);
  const dGeo=p2.mem.geos-p1.mem.geos,dTex=p2.mem.texs-p1.mem.texs;
  check(dGeo<=BUDGET.geometryGrowth,`geometries grew by ${dGeo} between review passes (${p1.mem.geos} → ${p2.mem.geos}): leak`);
  check(dTex<=BUDGET.textureGrowth,`textures grew by ${dTex} between review passes (${p1.mem.texs} → ${p2.mem.texs}): leak`);
  const dHeap=p1.mem.heap!=null&&p2.mem.heap!=null?(p2.mem.heap-p1.mem.heap)/1048576:null;
  if(dHeap!=null)check(dHeap<=BUDGET.heapGrowthMB,`JS heap grew ${dHeap.toFixed(1)} MB between review passes > ${BUDGET.heapGrowthMB} MB`);

  // per-film table
  const rows=[];
  for(const mv of [...new Set(film.map(f=>f.move))]){
    const fs_=film.filter(f=>f.move===mv);
    rows.push({film:mv,frames:fs_.length,'calls max':Math.max(...fs_.map(f=>f.calls)),'calls p95':q(fs_.map(f=>f.calls),.95),
      'tris max':Math.max(...fs_.map(f=>f.tris)),'cpu p50':+q(fs_.map(f=>f.cpu),.5).toFixed(1),
      'cpu p95':+q(fs_.map(f=>f.cpu),.95).toFixed(1),'logic p95':+q(fs_.map(f=>f.logic),.95).toFixed(1)});
  }
  console.log('\nPer film (both passes):');console.table(rows);
  const summary={
    'draw calls':`max ${stats.calls.max} / p95 ${stats.calls.p95}  (budget ${BUDGET.callsMax} / ${BUDGET.callsP95})`,
    'triangles':`max ${stats.tris.max} / p95 ${stats.tris.p95}  (budget ${BUDGET.trisMax} / ${BUDGET.trisP95})`,
    'renders/frame':`max ${stats.renders.max}  (budget ${BUDGET.rendersPerFrameMax})`,
    'programs':`warm ${pre}, end p1 ${p1.mem.programs}, end p2 ${p2.mem.programs}; mid-film p1 +${sum(afterWarm1)}, p2 +${sum(inPass2)}`,
    'first use p1':`+${fuTex} textures, +${fuGeo} geometries mid-film (budget ${BUDGET.firstUseTextures} / ${BUDGET.firstUseGeometries})`,
    'geometries':`${p1.mem.geos} → ${p2.mem.geos}`,
    'textures':`${p1.mem.texs} → ${p2.mem.texs}`,
    'heap (gc)':dHeap==null?'n/a':`${(p1.mem.heap/1048576).toFixed(1)} → ${(p2.mem.heap/1048576).toFixed(1)} MB (${dHeap>=0?'+':''}${dHeap.toFixed(2)})`,
    'frame CPU ms':`p50 ${stats.cpu.median.toFixed(1)} / p95 ${stats.cpu.p95.toFixed(1)} / max ${stats.cpu.max.toFixed(1)}`,
    'logic CPU ms':`p50 ${stats.logic.median.toFixed(1)} / p95 ${stats.logic.p95.toFixed(1)} / max ${stats.logic.max.toFixed(1)}`
  };
  console.log('\nSummary:');console.table(summary);
  const spikes=film.filter(f=>f.cpu>250).map(f=>`${f.cpu.toFixed(0)} ms (render ${f.renderMs.toFixed(0)}) at ${where(f)}`);
  if(spikes.length)console.log('CPU spikes > 250 ms (informational):\n  '+spikes.join('\n  '));
  if(compiles.length)console.log('Program compiles:',compiles.map(c=>`+${c.added} ${where(c)}`).join('\n  '));
  if(process.env.ARK_PERF_JSON)fs.writeFileSync(process.env.ARK_PERF_JSON,JSON.stringify({budget:BUDGET,stats,mem:[p1.mem,p2.mem],pre,compiles,firstUse:firstUse.map(({move,beat,shot,elapsed,dTex,dGeo})=>({move,beat,shot,elapsed,dTex,dGeo})),frames:[...p1.frames,...p2.frames]}));
  check(errors.length===0,'uncaught page errors: '+errors.slice(0,3).join(' | '));
}catch(error){
  failures.push(String(error?.stack||error));
}finally{
  await browser.close();
}
if(failures.length){
  console.error('\nPERF BUDGET FAILED:\n - '+failures.join('\n - '));
  process.exit(1);
}
console.log(`\nPASS perf budget (${((Date.now()-t0)/1000).toFixed(0)} s)`);
