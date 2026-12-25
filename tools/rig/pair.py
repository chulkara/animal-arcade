"""Side-by-side sheets for the Moose rebuild: for each arcade shot moment, our frame.
  pair.py MOVE marks        -> our film times (ms) to render (used by mfq.py PAIR=1)
  pair.py MOVE TAG          -> /home/claude/sheets/moose-MOVE.jpg (+ docs/sheets/moose-MOVE.jpg)
If /home/claude/sheets/ref/MOVE.jpg exists (a 4x4 grid of 160x90 arcade cells, in PAIRS order,
kept OUTSIDE the repo) the arcade cell is drawn above ours in the /home/claude/sheets copy; the
docs/sheets copy only ever holds our frames with the arcade shot described in words."""
import sys,json,os
from PIL import Image,ImageDraw
mv,tag=sys.argv[1],sys.argv[2]
# (arcade seconds, our film ms, what the arcade frame shows)
PAIRS={'G':[(18.6,120,'head-on, far: a speck galloping at the lens'),(19.0,520,'head-on: half the frame, glow on its head'),(19.4,800,'passes the lens: body fills the frame, dust'),(19.8,1060,'wide side: the blow, white star, number'),
  (20.25,1500,'sky: victim small, radial lines'),(21.3,2620,'victim lands close, dust plume'),(22.0,3150,'head-on close, fills the frame'),(22.25,3500,'ring of light flares on its head'),
  (23.0,4200,'head-on, half the frame, standing'),(24.75,6000,'the herd comes over the horizon'),(25.5,6725,'face close-up, radial lines'),(26.4,7550,'side: herd runner hits the victim, flash'),
  (27.3,8450,'victim bounced up, numbers stack'),(28.0,9200,'herd passing, dust building'),(29.5,10500,'dust fills the frame, the total'),(30.2,11200,'dust, total holds')],
 'T':[(23.5,150,'close side 3/4, body fills frame'),(23.75,400,'head going down'),(24.25,800,'head + tusks in profile, wall of fire'),(25.0,1500,'tusks swing up, fire'),
  (25.25,1650,'from behind its rump: victim lifted, lines'),(25.5,1880,'same, flash'),(26.0,2300,'flank close: victim held up on the tusks'),(27.5,3900,'still held, shaken'),
  (28.5,4750,'low wide: flung straight up, dust'),(29.0,5200,'victim in the open sky, 1/4 frame'),(29.5,5650,'smaller, turning'),(29.75,5920,'from above: falling toward the land'),
  (30.5,6600,'far land: dust burst, the total'),(31.0,7100,'dust burst holds'),(31.75,7900,'it walks in from the left, large'),(33.5,9700,'turned to the lens, dust behind')],
 'P':[(150.25,250,'close 3/4 front, glow ring at its head'),(151.0,1000,'glow swelling, ground lit'),(151.5,1500,'burning toward white'),(152.25,2100,'victim low front: ground bursts white, chips'),
  (152.75,2600,'white light + dark rock chips'),(153.25,3100,'same, victim shaking'),(153.75,3520,'whole arena: pillar of light on the victim'),(154.5,4200,'red sky: victim small among chips'),
  (155.0,4700,'tumbling, numbers'),(155.75,5400,'numbers stack'),(156.25,5700,'bleaching to pink-white'),(157.0,6300,'the planet, a ring of light on it'),
  (157.75,7000,'ring wide'),(158.5,7800,'fire spreading over the planet'),(159.5,8800,'planet wrapped in fire'),(161.25,10500,'fading to white, HUD back')],
 'S':[(209.0,300,'head-on mid-far, head lowered, glow'),(209.75,900,'tight: its head driven into the victim, yellow glow'),(210.5,1700,'same, travelling, small numbers'),(211.5,2600,'profile: whole animal galloping, victim on horns'),
  (212.25,3350,'from behind/above: running off, lines'),(212.75,3850,'far away, dust trail'),(214.0,4800,'planet: a streak runs round it'),(217.0,7400,'planet, streak (their postcards gag)'),
  (218.5,8550,'empty plain: it arrives from far'),(219.0,9170,'tears past the lens, close'),(219.75,9800,'push-in on a rock outcrop, lines'),(220.25,10300,'at the foot of the rocks'),
  (220.5,10520,'white-gold burst, rocks fly, total'),(221.0,10950,'burst, total'),(221.75,11700,'rubble + smoke, wide'),(223.25,13300,'it trots to the lens, large')]}
if tag=='marks': print(','.join(str(m) for _,m,_ in PAIRS[mv])); sys.exit()
FR=os.environ.get('OUT','/home/claude/sheets/frames')
ours=json.load(open(f'{FR}/{tag}{mv}.json'))
refp=f'/home/claude/sheets/ref/{mv}.jpg'
REPO=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
def wrap(s,n=44):
    out=[];line=''
    for w in s.split():
        if len(line)+len(w)+1>n: out.append(line);line=w
        else: line=(line+' '+w).strip()
    return out+[line]
def build(with_ref,path,W=320,q=85):
    ref=Image.open(refp).convert('RGB') if with_ref else None
    HA=180 if ref else 34;HO=int(W*.625);cols=8 if W>=320 else 4
    rows=(len(PAIRS[mv])+cols-1)//cols
    sheet=Image.new('RGB',(cols*W,rows*(HA+HO+4)),(20,20,20));d=ImageDraw.Draw(sheet)
    for i,(t,ms,what) in enumerate(PAIRS[mv]):
        x,y=(i%cols)*W,(i//cols)*(HA+HO+4)
        if ref:
            cx,cy=(i%4)*160,(i//4)*90
            sheet.paste(ref.crop((cx,cy,cx+160,cy+90)).resize((W,HA),Image.LANCZOS),(x,y))
            d.rectangle((x,y,x+92,y+11),fill='black');d.text((x+2,y),'arcade %.2fs'%t,fill='yellow')
        else:
            d.text((x+3,y+1),'arcade %.2fs:'%t,fill='yellow')
            for j,l in enumerate(wrap(what,int(W/6.4))[:2]):d.text((x+3,y+11+j*10),l,fill=(230,230,230))
        if i<len(ours):
            sheet.paste(Image.open(ours[i][1]).convert('RGB').resize((W,HO),Image.LANCZOS),(x,y+HA))
            d.rectangle((x,y+HA,x+86,y+HA+11),fill='black');d.text((x+2,y+HA),'ours %sms'%ours[i][0],fill='cyan')
    os.makedirs(os.path.dirname(path),exist_ok=True);sheet.save(path,quality=q);print('saved',path,sheet.size)
build(os.path.exists(refp),f'/home/claude/sheets/moose-{mv}.jpg')
build(False,f'{REPO}/docs/sheets/moose-{mv}.jpg',W=240,q=72)
