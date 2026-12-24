"""Contact sheet of one render. usage: sheet.py tag out.jpg [cols] [cell width]"""
import sys,glob,json,os
from PIL import Image,ImageDraw
OUT=os.environ.get('OUT','/home/claude/rigout')
tag=sys.argv[1];out=sys.argv[2];cols=int(sys.argv[3]) if len(sys.argv)>3 else 8;cw=int(sys.argv[4]) if len(sys.argv)>4 else 240
fs=sorted(glob.glob(f'{OUT}/{tag}_*.png'))
sh={int(a):c for a,b,c in json.load(open(f'{OUT}/{tag}.shots.json'))} if os.path.exists(f'{OUT}/{tag}.shots.json') else {}
T=json.load(open(f'{OUT}/{tag}.json'))['timing'];ch=int(cw*.625)
S=Image.new('RGB',(cols*cw,((len(fs)+cols-1)//cols)*(ch+12)));D=ImageDraw.Draw(S)
for i,f in enumerate(fs):
    ms=int(f.split('_')[-1][:-4]);im=Image.open(f).convert('RGB').resize((cw,ch));x=(i%cols)*cw;y=(i//cols)*(ch+12)
    S.paste(im,(x,y+12));D.text((x+2,y),'%.2f %s'%((ms-T['titleEnd'])/1000,sh.get(ms,'')),fill='yellow')
S.save(out,quality=85);print(len(fs),S.size)
