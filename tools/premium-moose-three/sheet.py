# Contact sheets from check.mjs's stills (PRIVATE renders of the paid model; argv[1] = the sheets folder,
# which check.mjs has already confirmed is outside the repo).
import sys,os,glob
from PIL import Image,ImageDraw
S=sys.argv[1].rstrip('/')+'/'; D=S+'three/'; C=S+'close/'
clips=sorted({os.path.basename(f).rsplit('_',2)[0] for f in glob.glob(D+'*_both.png')})
for c in clips:
    fr=sorted({int(os.path.basename(f).rsplit('_',2)[1]) for f in glob.glob(D+c+'_*_both.png')})
    w,h=320,210
    im=Image.new('RGB',(w*len(fr),h*3+16),(20,20,20)); d=ImageDraw.Draw(im)
    for j,v in enumerate(('both','neck','legs')):
        for i,f in enumerate(fr):
            im.paste(Image.open(D+'%s_%d_%s.png'%(c,f,v)).convert('RGB').resize((w,h)),(i*w,16+j*h))
    d.text((4,2),'%s  three.js r180: row1 paid (left) vs free (right); row2 paid neck/jaw; row3 paid legs  PRIVATE'%c,fill=(255,255,0))
    im.save(S+'three-'+c+'.png')
clips=['Stand_Idle_01','Charge_Antler','Rear_Stomp','Leap_Drive','Splay','Recoil']; views=['shoulder','hips','hoofF','hoofB','headSide','headFront']
if os.path.exists(C+'Splay_hips.png'):
    w,h=320,240; im=Image.new('RGB',(w*len(views),h*len(clips))); d=ImageDraw.Draw(im)
    for i,c in enumerate(clips):
        for j,v in enumerate(views):
            im.paste(Image.open(C+f'{c}_{v}.png').convert('RGB').resize((w,h)),(j*w,i*h)); d.text((j*w+4,i*h+3),f'{c} {v}',fill=(255,255,0))
    im.save(S+'close-body.png')
    jaws=sorted(glob.glob(C+'jaw_*.png')); w,h=400,300
    im=Image.new('RGB',(w*len(jaws),h)); d=ImageDraw.Draw(im)
    for j,f in enumerate(jaws):
        im.paste(Image.open(f).convert('RGB').resize((w,h)),(j*w,0)); d.text((j*w+4,3),'RigJaw1 +'+os.path.basename(f)[4:-4]+' rad',fill=(255,255,0))
    im.save(S+'close-jaw.png')
print('sheets in',S)
