"""Render the Moose's replicated films on the packed rigs (headless Chrome, a virtual clock).
  python3 -m http.server 4175   (from the repo root, once)
  flock /tmp/render.lock python3 tools/rig/mfq.py TAG MOVES [WIDTH]
MOVES = any of G T P S (the last one of a run plays as the knockout). Frames + a contact sheet
go to $OUT (default /home/claude/sheets/frames). PAIR=1 samples the moments paired with the
arcade shots in pair.py; otherwise 1-3 frames per shot. PORT overrides 4175."""
import sys,json,os,subprocess
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__))
tag=sys.argv[1]; moves=sys.argv[2]; W=int(sys.argv[3]) if len(sys.argv)>3 else 640
OUT=os.environ.get('OUT','/home/claude/sheets/frames'); os.makedirs(OUT,exist_ok=True)
URL='http://127.0.0.1:%s/?skipintro'%os.environ.get('PORT','4175')
JS="""(()=>{const s=NoahsArena3D.getReviewState();if(!s)return null;if(!s.event)return {wait:1};
const n=NoahsCinematics.getState()?.nativeLength;const t=NoahsCinematicCore.duration(s.event,n);
return {move:s.event.move,el:s.elapsed,t:{actionLead:t.actionLead,returnAt:t.returnAt,total:t.total,shots:t.shots,mfilm:t.mfilm}}})()"""
cur=None
def marks(t):
    A=t['actionLead']
    if os.environ.get('PAIR'):
        ms=subprocess.check_output(['python3',HERE+'/pair.py',cur,'marks']).decode().strip()
        return [('%d'%float(x),A+float(x)) for x in ms.split(',')]
    m=[]
    for s in t['shots']:
        fr=[.5] if s['ms']<=400 else [.2,.8] if s['ms']<=1300 else [.12,.5,.88]
        m+=[('%s %d'%(s['name'],s['at']+f*s['ms']),A+s['at']+f*s['ms']) for f in fr]
    return m
def flush(cur,shots):
    json.dump(shots,open(f'{OUT}/{tag}{cur}.json','w'))
    cols=int(os.environ.get('COLS','4'));tw=int(os.environ.get('TW','400'));th=int(tw*.625)
    sheet=Image.new('RGB',(cols*tw,((len(shots)+cols-1)//cols)*th))
    for i,(lab,f) in enumerate(shots):
        im=Image.open(f).convert('RGB').resize((tw,th)); d=ImageDraw.Draw(im); d.rectangle((0,0,150,12),fill='black'); d.text((3,0),lab,fill='yellow')
        sheet.paste(im,((i%cols)*tw,(i//cols)*th))
    sheet.save(f'{OUT}/{tag}{cur}-sheet.jpg',quality=82)
    print('frames',cur,len(shots),flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=b.new_context(viewport={"width":W,"height":int(W*.625)}).new_page()
    # this workspace cannot reach the jsDelivr CDN: serve three.js 0.180 from a local npm copy
    # (cd /home/claude/three180 && npm pack three@0.180.0 && tar xzf three-0.180.0.tgz)
    TD=os.environ.get('THREE_DIR','/home/claude/three180/package')
    def three(route):
        f=TD+route.request.url.split('three@0.180.0',1)[1].split('?')[0]
        if os.path.exists(f): route.fulfill(path=f,content_type='text/javascript')
        else: route.continue_()
    if os.path.isdir(TD): pg.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**",three)
    logs=[]
    pg.on("console",lambda m:logs.append(f"{m.type}: {m.text}")); pg.on("pageerror",lambda e:logs.append(f"PAGEERROR: {e}"))
    # harness only: the classic select path, and the review toolbar / DEV drawer out of the picture
    pg.add_init_script("window.__arkClassicFlow=true;document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='.ark-bear-review-toolbar,.combat-footer{opacity:0!important}';document.head.appendChild(s);});")
    pg.clock.install(); pg.clock.resume()
    pg.goto(URL); pg.wait_for_selector("#painted-stage"); pg.wait_for_timeout(300)
    pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
    pg.locator('[data-mode="SOLO_SELECT"]').click(); pg.locator('[data-animal="bear"]').click()
    pg.locator('[data-prototype-intro]').click(); pg.locator('[data-prototype-fight]').click(); pg.wait_for_timeout(500)
    try:
        pg.wait_for_function("window.NoahsArena3D?.getStatus?.().bear && window.NoahsArena3D.getStatus().moose",timeout=240000)
    except Exception as e:
        print('3D models did not load (three.js CDN reachable?)',e); print('\n'.join(logs[-12:])); sys.exit(2)
    pg.wait_for_timeout(800)
    pg.evaluate("window.__arkReviewAs='moose';window.__arkReviewMoves='%s'"%moves)
    if os.environ.get('REV'):pg.evaluate('window.__arkReviewRevive=true')
    if os.environ.get('JS'):pg.evaluate(os.environ['JS'])
    pg.evaluate("document.querySelector('[data-bear-review-quick]').click()")
    pg.clock.pause_at(pg.evaluate('Date.now()')+50)
    shots=[];todo=None;guard=0
    while guard<6000:
        guard+=1
        st=pg.evaluate(JS)
        step=250
        if st and not st.get('wait') and st['move'] in moves and todo is not None:
            nxt=todo[0][1] if todo else st['t']['total']
            gap=nxt-st['el']
            step=250 if gap>600 else max(16,min(66,int(gap)+2))
        pg.clock.run_for(step)
        st=pg.evaluate(JS)
        if not st:
            if guard<60:continue
            print("no review state",guard);break
        if st.get('wait'):continue
        if st['move']!=cur:
            if cur and shots: flush(cur,shots)
            cur=st['move'];shots=[];todo=marks(st['t']) if cur in moves else []
            print('move',cur,'mfilm',st['t'].get('mfilm'),flush=True)
        while todo and st['el']>=todo[0][1]:
            lab=todo.pop(0)[0];f=f'{OUT}/{tag}{cur}_{len(shots):02d}.png';pg.screenshot(path=f);shots.append((lab,f))
        if cur==moves[-1] and not todo:break
    errs=[l for l in logs if 'error' in l.lower()]
    print('\n'.join(errs[:10]))
    b.close()
if cur and shots: flush(cur,shots)
