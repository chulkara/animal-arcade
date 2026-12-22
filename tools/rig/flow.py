"""Round-flow harness: plays a real SOLO bout (Bear vs the CPU Moose) on the packed 3D models
on a virtual clock (12 fps of GAME time) and saves a still every EVERY ticks + an event log.
  flock /tmp/render.lock python3 tools/rig/flow.py OUTDIR [max game seconds]
env: BOUTS (1), EVERY (3 = 4 fps), SEED, NOSTAR=1 (the bot never takes the star), TAIL (s kept after the
victory controls), INIT (js run before the game), THREE (dir of the three@0.180.0 npm package;
jsDelivr is routed to it), PORT (4176: tools/rig/serve.sh)."""
import sys,os,time,random,json
from playwright.sync_api import sync_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/flowrec/'
MAXS=float(sys.argv[2]) if len(sys.argv)>2 else 300
THREE=os.environ.get('THREE','/home/claude/three-local/node_modules/three')
PORT=os.environ.get('PORT','4176');BOUTS=int(os.environ.get('BOUTS','1'))
FPS=12;DT=1000/FPS;EVERY=int(os.environ.get('EVERY','3'))
os.makedirs(OUT,exist_ok=True);random.seed(int(os.environ.get('SEED','7')))
def route(r):
    rel=r.request.url.split('three@0.180.0/')[1];p=os.path.join(THREE,rel)
    r.fulfill(path=p,headers={'content-type':'text/javascript'}) if os.path.exists(p) else r.abort()
ANIM="""(dt)=>{for(const a of document.getAnimations()){
  if(!a.__ark){a.__ark=1;try{a.pause();a.currentTime=0}catch(e){}}else{try{a.currentTime=(a.currentTime||0)+dt}catch(e){}}}}"""
STATE="""(()=>{const s=window.NoahsCombat?.getState?.();const r=document.querySelector('[data-reel-player="0"]');
 const cur=document.querySelector('[data-reel-player="0"] [data-reel-current]')?.textContent.trim();
 const L=document.querySelector('.ark-reference-layout');const ds=L?{...L.dataset}:{};
 const seq=window.NoahsArena3D?.getSequence?.();
 const vis=sel=>{const e=document.querySelector(sel);if(!e)return 0;const c=getComputedStyle(e);return c.display!=='none'&&c.visibility!=='hidden'&&+c.opacity>0.05?1:0};
 let shot=null;try{const ev=window.NoahsCinematics?.getState?.()?.event;if(ev&&seq)shot=NoahsCinematicCore.shot(ev,seq.elapsed,window.NoahsCinematics.getState().nativeLength).shot}catch(e){}
 return {phase:s?.phase,live:!!r?.classList.contains('is-spinning-live'),cur,winner:s?.winner??null,round:s?.round,hp:s?.animals?.map(a=>a.hp),
  ds,seq:seq?seq.key:null,el:seq?Math.round(seq.elapsed):null,shot,
  clash:vis('.fight-clash'),fight:vis('.fight-callout-fight'),wipe:vis('.ark-bout-wipe'),awaken:vis('.ark-awaken'),cd:vis('.fight-countdown')}})()"""
PRESS="""()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true}))"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=b.new_context(viewport={"width":960,"height":540}).new_page()
    pg.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**",route)
    pg.route("https://fonts.googleapis.com/**",lambda r:r.abort());pg.route("https://fonts.gstatic.com/**",lambda r:r.abort())
    logs=[];pg.on("console",lambda m:logs.append(f"{m.type}: {m.text}"));pg.on("pageerror",lambda e:logs.append(f"PAGEERROR: {e}"))
    pg.add_init_script("window.__arkClassicFlow=true;"+os.environ.get("INIT",""))
    pg.clock.install()
    pg.goto(f"http://127.0.0.1:{PORT}/?skipintro");pg.wait_for_selector("#painted-stage");pg.wait_for_timeout(300)
    pg.keyboard.press("Enter");pg.wait_for_timeout(400)
    pg.locator('[data-mode="SOLO_SELECT"]').click();pg.locator('[data-animal="bear"]').click()
    pg.locator('[data-prototype-intro]').click();pg.locator('[data-prototype-fight]').click();pg.wait_for_timeout(300)
    # freeze the game while the models load, so the recording starts on round 1's first frames
    pg.clock.pause_at(int(pg.evaluate("Date.now()"))+20)
    for _ in range(4000):
        pg.clock.run_for(4)
        if pg.evaluate("!!(window.NoahsArena3D?.getStatus?.().bear && window.NoahsArena3D.getStatus().moose)"): break
        time.sleep(.25)
    else: print('MODELS NOT LOADED');print('\n'.join(logs[-15:]));sys.exit(1)
    print('models loaded',pg.evaluate("NoahsCombat.getState().phase"),flush=True)
    n=0;plan=None;key=None;t0=time.time();prev=None;ev=open(OUT+'events.jsonl','w');bouts_done=0;done_at=None;plan_at=0
    while n<MAXS*FPS:
        pg.clock.run_for(int(round(DT)));pg.evaluate(ANIM,DT)
        st=pg.evaluate(STATE)
        k=(st['phase'],st['round'],st['hp'] and tuple(st['hp']))
        if st['live'] and st['phase'] in ('ATTACK','POWER'):
            if key!=k:
                key=k
                if st['phase']=='ATTACK': plan=random.choices(['P','T','G'],[5,3,2])[0]
                else:
                    ch=pg.evaluate("!!document.querySelector('[data-reel-player=\"0\"] .is-chance, [data-reel-player=\"0\"].is-chance')")
                    plan='✦' if ch and random.random()<.6 and not os.environ.get('NOSTAR') else random.choices([50,40,30],[6,3,1])[0]
                # a human looks at the reel a moment: ~1.5-2.5 s on the attack reel, ~2 s on the power reel
                plan_at=n+(random.randint(20,28) if st['phase']=='POWER' else random.randint(18,30))
            if plan is not None and n>=plan_at and st['cur']==str(plan):
                pg.evaluate(PRESS);plan=None;ev.write(json.dumps({'t':round(n*DT),'press':st['phase']})+'\n')
        sig={k2:v for k2,v in st.items() if k2 not in('el','cur')}
        if sig!=prev: ev.write(json.dumps({'t':round(n*DT),**st})+'\n');ev.flush();prev=sig
        if n%EVERY==0: pg.screenshot(path=f'{OUT}{n:05d}.jpg',type='jpeg',quality=72)
        nb=pg.evaluate("(()=>{const e=document.querySelector('[data-combat-next-bout]');return !!e&&getComputedStyle(e).visibility!=='hidden'&&e.offsetParent!==null})()")
        if nb:
            if bouts_done+1>=BOUTS:
                if done_at is None: done_at=n;bouts_done+=1
            else:
                bouts_done+=1
                try: pg.locator('[data-combat-next-bout]').first.click(timeout=2000)
                except Exception as e: print('click fail',e)
        if done_at is None and pg.evaluate("document.querySelector('.ark-reference-layout')?.dataset.vicControls==='1'"): done_at=n
        if done_at is not None and n-done_at>FPS*float(os.environ.get('TAIL','4')): break
        n+=1
        if n%120==0: print(n,round(time.time()-t0),st['phase'],st['round'],st['hp'],st['seq'],st['shot'],flush=True)
    print('frames',n,flush=True);print('\n'.join([l for l in logs if 'PAGEERROR' in l][:10]));b.close()
