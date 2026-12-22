"""Beat sheet: our frame for each beat of the round, in order, with the arcade beat described under it.
  beats.py RECDIR OUT.jpg BEATS.json   (BEATS = [[label, our game seconds, "arcade: ..."], ...]; C = columns)
No arcade pixels: the reference is described in words (docs/arcade-shot-log.md "Round flow")."""
import sys,glob,os,json,textwrap
from PIL import Image,ImageDraw,ImageFont
d,out,beats=sys.argv[1],sys.argv[2],json.load(open(sys.argv[3]))
C=int(os.environ.get('C','4'));W,H,CAP=480,270,78
fs=sorted(glob.glob(d+'/[0-9]*.jpg'));ts=[int(os.path.basename(f)[:5])/12 for f in fs]
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13);FB=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
except Exception: F=FB=ImageFont.load_default()
R=(len(beats)+C-1)//C;S=Image.new('RGB',(W*C,(H+CAP)*R),(18,18,18));g=ImageDraw.Draw(S)
for i,(label,t,arc) in enumerate(beats):
    j=min(range(len(ts)),key=lambda k:abs(ts[k]-t));x,y=(i%C)*W,(i//C)*(H+CAP)
    S.paste(Image.open(fs[j]).resize((W,H)),(x,y))
    g.text((x+6,y+H+4),f'{i+1}. {label}  (ours {ts[j]:.1f} s)',fill=(255,220,90),font=FB)
    for n,line in enumerate(textwrap.wrap(arc,66)[:3]): g.text((x+6,y+H+23+n*16),line,fill=(210,210,210),font=F)
S.save(out,quality=84);print(out,len(beats))
