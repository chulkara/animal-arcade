"""Bear film harness. usage: film.py tag MOVE [W]
env: STEP (ms, default 250) FROM / TO (film ms) | T="ms,ms" | SBS=1 (one frame per shot fraction of bearshots.plan)
     NOPREM=1 (free Bear), PORT (4174), OUT (/home/claude/rigout), THREE (/home/claude/three-local/package)
Opens the game (classic flow), starts the Bear film review for MOVE on a virtual clock and saves
frames OUT/<tag>_<ms>.png plus <tag>.json (timing) and <tag>.shots.json. three.js is served from a
local npm copy when the CDN is not reachable (npm pack three@0.180.0)."""
import sys,json,os,mimetypes
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
tag=sys.argv[1];move=sys.argv[2];W=int(sys.argv[3]) if len(sys.argv)>3 else 480
PORT=os.environ.get('PORT','4174');OUT=os.environ.get('OUT','/home/claude/rigout');THREE=os.environ.get('THREE','/home/claude/three-local/package')
os.makedirs(OUT,exist_ok=True)
JS="""(()=>{const s=NoahsArena3D.getReviewState();if(!s)return null;if(!s.event)return {wait:1};
const n=NoahsCinematics.getState()?.nativeLength;const t=NoahsCinematicCore.duration(s.event,n);
return {move:s.event.move,el:s.elapsed,t,n,shot:NoahsCinematicCore.camera(s.event,s.elapsed,n).shot}})()"""
times=sorted(float(x) for x in os.environ['T'].split(',')) if os.environ.get('T') else None
def cdn(route):
    u=route.request.url.split('three@0.180.0/')[-1].split('?')[0];p=os.path.join(THREE,u)
    if os.path.exists(p):route.fulfill(path=p,content_type='text/javascript')
    else:route.abort()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--disable-dev-shm-usage'])
    pg=b.new_page(viewport={'width':W,'height':int(W*.625)});logs=[]
    pg.on('console',lambda m:logs.append(m.type+': '+m.text));pg.on('pageerror',lambda e:logs.append('pageerror: '+str(e)))
    pg.route('**/cdn.jsdelivr.net/npm/three@0.180.0/**',cdn)
    pg.add_init_script("window.__arkClassicFlow=true;"+("window.__arkNoPremium=true;" if os.environ.get('NOPREM') else '')+os.environ.get('INIT',''))
    pg.clock.install();pg.clock.resume()
    pg.goto(f"http://127.0.0.1:{PORT}/?skipintro"+os.environ.get('QS',''));pg.wait_for_selector('#painted-stage');pg.wait_for_timeout(300)
    pg.keyboard.press('Enter');pg.wait_for_timeout(400)
    pg.locator('[data-mode="SOLO_SELECT"]').click();pg.locator('[data-animal="bear"]').click()
    pg.locator('[data-prototype-intro]').click();pg.locator('[data-prototype-fight]').click();pg.wait_for_timeout(500)
    pg.wait_for_function("window.NoahsArena3D?.getStatus?.().bear && window.NoahsArena3D.getStatus().moose",timeout=600000)
    pg.wait_for_timeout(800)
    pg.evaluate("window.__arkReviewMoves='%s'"%move)
    pg.evaluate("document.querySelector('[data-bear-review-quick]').click()")
    pg.add_style_tag(content='.ark-bear-review-toolbar{opacity:0!important}')
    pg.clock.pause_at(pg.evaluate('Date.now()')+50)
    todo=None;guard=0;n=0;shots=[]
    while guard<8000:
        guard+=1
        pg.clock.run_for(33 if todo is not None else 250)
        st=pg.evaluate(JS)
        if not st:
            if guard<80:continue
            print('no review state');break
        if st.get('wait'):continue
        if st['move']!=move:
            if todo is not None:break
            continue
        if todo is None:
            T=st['t']
            if os.environ.get('SBS'):
                import bearshots
                pl=bearshots.plan(move,T);json.dump(pl,open(f'{OUT}/{tag}.plan.json','w'))
                todo=sorted(set(round(x[3]) for x in pl))
            elif times is None:
                step=float(os.environ.get('STEP','250'));a=float(os.environ.get('FROM',T['titleIn']));e=float(os.environ.get('TO',T['returnAt']+200))
                todo=[a+i*step for i in range(int((e-a)/step)+1)]
            else:todo=list(times)
            json.dump({'timing':T,'native':st.get('n')},open(f'{OUT}/{tag}.json','w'),default=str)
        while todo and st['el']>=todo[0]:
            ms=todo.pop(0);pg.screenshot(path=f'{OUT}/{tag}_{int(ms):06d}.png');shots.append((ms,st['el'],st['shot']));n+=1
        if not todo:break
    json.dump(shots,open(f'{OUT}/{tag}.shots.json','w'))
    print('\n'.join([l for l in logs if 'rror' in l and '404' not in l][:8]));print(n,'frames')
    b.close()
