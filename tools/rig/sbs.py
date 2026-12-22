"""Shot-by-shot sheet of one SBS render: our frame at each matching moment, labelled with the
arcade shot it replicates (video time, length, what it shows) and our length. No arcade pixels.
usage: sbs.py tag MOVE out.jpg [cols]"""
import sys,json,glob,os,textwrap
from PIL import Image,ImageDraw
OUT=os.environ.get('OUT','/home/claude/rigout')
tag,move,out=sys.argv[1],sys.argv[2],sys.argv[3];cols=int(sys.argv[4]) if len(sys.argv)>4 else 6
plan=json.load(open(f'{OUT}/{tag}.plan.json'));T=json.load(open(f'{OUT}/{tag}.json'))['timing']
frames={int(f.split('_')[-1][:-4]):f for f in glob.glob(f'{OUT}/{tag}_*.png')};ts=sorted(frames)
CW,OH,TH=288,180,66;RH=OH+TH
rows=(len(plan)+cols-1)//cols
S=Image.new('RGB',(cols*CW,rows*RH),(16,16,16));D=ImageDraw.Draw(S)
for i,(lab,f,at,ms,desc,alen,olen) in enumerate(plan):
    x=(i%cols)*CW;y=(i//cols)*RH
    D.text((x+4,y+2),'%s  arcade %.2fs (%.2fs) | ours %.2fs'%(lab,at,alen,olen),fill=(255,226,90))
    for j,line in enumerate(textwrap.wrap('arcade: '+desc,46)[:3]):D.text((x+4,y+16+j*13),line,fill=(190,190,190))
    k=min(ts,key=lambda v:abs(v-ms)) if ts else None
    if k is not None and abs(k-ms)<150:S.paste(Image.open(frames[k]).convert('RGB').resize((CW-2,OH),Image.LANCZOS),(x+1,y+TH-2))
S.save(out,quality=86);print(len(plan),S.size)
