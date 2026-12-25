"""Contact sheet of a flow.py recording: sheet.py DIR OUT.jpg FROM_S TO_S [STEP] (labels = game seconds; C=cols)"""
import sys,glob,os
from PIL import Image,ImageDraw
d,out=sys.argv[1],sys.argv[2];a=float(sys.argv[3]);b=float(sys.argv[4]);step=int(sys.argv[5]) if len(sys.argv)>5 else 1
C=int(os.environ.get('C','6'));W,H=320,180
sel=[(int(os.path.basename(f)[:5])/12,f) for f in sorted(glob.glob(d+'/[0-9]*.jpg'))]
sel=[x for x in sel if a<=x[0]<=b][::step];R=(len(sel)+C-1)//C
S=Image.new('RGB',(W*C,H*max(R,1)))
for i,(t,f) in enumerate(sel):
    im=Image.open(f).resize((W,H));g=ImageDraw.Draw(im);g.rectangle([0,0,58,13],fill=(0,0,0));g.text((2,1),f'{t:.2f}',fill=(0,255,255))
    S.paste(im,((i%C)*W,(i//C)*H))
S.save(out,quality=80);print(out,len(sel))
