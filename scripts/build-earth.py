"""Bake Noah's Arkade's Earth textures (day map + cloud layer) from our own
globe map (assets/globe-map.webp): the land/sea shapes come from that map;
colours, biomes, relief, coastal shallows and clouds are generated here.
Run: python3 scripts/build-earth.py  → assets/earth-day.webp, assets/earth-clouds.webp
"""
import numpy as np
from PIL import Image, ImageFilter
W,H=2048,1024
rng=np.random.default_rng(20261203)

def fbm(w,h,octaves=6,base=4,seed=0,wrap=True):
    r=np.random.default_rng(seed);out=np.zeros((h,w));amp=1;tot=0
    for o in range(octaves):
        f=base*2**o;gx,gy=f*2,f
        lat=r.random((gy+1,gx+1));lat[:,-1]=lat[:,0]
        x=np.linspace(0,gx,w,endpoint=False);y=np.linspace(0,gy,h,endpoint=False)
        xi=x.astype(int);yi=y.astype(int);fx=x-xi;fy=y-yi
        sx=fx*fx*(3-2*fx);sy=fy*fy*(3-2*fy)
        a=lat[yi][:,xi];b=lat[yi][:,xi+1];c=lat[yi+1][:,xi];d=lat[yi+1][:,xi+1]
        v=a+(b-a)*sx[None,:]+(c-a)*sy[:,None]+(a-b-c+d)*sx[None,:]*sy[:,None]
        out+=v*amp;tot+=amp;amp*=.5
    return out/tot

# ── land mask from our map: tan land vs blue sea; drop the grid lines and dashes
src=np.asarray(Image.open('assets/globe-map.webp').convert('RGB')).astype(float)
r,g,b=src[...,0],src[...,1],src[...,2]
land=((r-b)>35).astype(np.uint8)*255
m=Image.fromarray(land).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
m=m.resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2))
mask=np.asarray(m).astype(float)/255
landm=np.clip((mask-.45)*6,0,1)
coast=np.asarray(m.filter(ImageFilter.GaussianBlur(14))).astype(float)/255   # near land → shallows

lat=np.linspace(90,-90,H)[:,None]*np.ones((1,W)); lon=np.ones((H,1))*np.linspace(-180,180,W)[None,:]
alat=np.abs(lat)
n1=fbm(W,H,7,3,1);n2=fbm(W,H,6,8,2);n3=fbm(W,H,5,24,3)

n4=fbm(W,H,4,64,4)
# domain-warped coordinates so the biome regions get ragged, natural edges
wl=lon+14*(fbm(W,H,5,6,5)-.5);wa=lat+9*(fbm(W,H,5,6,6)-.5)
def box(lo0,lo1,la0,la1,soft=7):
    a=np.clip((wl-lo0)/soft,0,1)*np.clip((lo1-wl)/soft,0,1)*np.clip((wa-la0)/soft,0,1)*np.clip((la1-wa)/soft,0,1)
    return a
desert=np.maximum.reduce([box(-17,35,14,31),box(35,60,13,32),box(117,146,-31,-19),box(88,118,36,47),box(-118,-103,27,38),
    box(12,26,-29,-17),box(-72,-66,-27,-16,3),box(55,70,25,40),box(-70,-64,-50,-38,4)])
desert=np.clip(desert*(.55+.9*n2)-.08,0,1)
# ranges: ridged noise inside the mountain belts, not flat patches
ridge=1-np.abs(fbm(W,H,6,10,8)*2-1)
mount=np.maximum.reduce([box(72,102,26,40,5),box(-80,-64,-50,10,4),box(-124,-104,34,60,5),box(4,16,43,48,3),box(38,52,35,43,4)])
mount=np.clip(mount*(ridge**3)*1.8,0,1)
greenland=box(-55,-18,58,84,4)
ice=np.clip((alat-70+6*(n1-.5))/5,0,1)
ice=np.maximum(ice,greenland*np.clip((lat-60)/6,0,1))
ice=np.maximum(ice,np.clip((-lat-62)/3,0,1))   # Antarctica is ice to its coast
boreal=np.clip((alat-48)/8,0,1)*(1-ice)
tundra=np.clip((alat-62)/6,0,1)*(1-ice)
tropic=np.clip((18-alat)/10,0,1)

C=lambda *v:np.array(v,float)/255
forest=C(46,84,38);jungle=C(30,74,30);grass=C(104,120,58);boreal_c=C(52,70,48);desert_c=C(206,172,118);sand2=C(178,128,80)
rock=C(118,104,90);snow=C(240,244,250)
L=forest*(1-tropic[...,None])+jungle*tropic[...,None]
L=L*(1-n2[...,None]*.35)+grass*(n2[...,None]*.35)
L=L*(1-boreal[...,None])+boreal_c*boreal[...,None]
L=L*(1-tundra[...,None]*.7)+C(128,120,96)*(tundra[...,None]*.7)
dmix=(desert_c*(1-n3[...,None]*.5)+sand2*(n3[...,None]*.5))
L=L*(1-desert[...,None])+dmix*desert[...,None]
L=L*(1-(mount*.7)[...,None])+rock*(mount*.7)[...,None]
savanna=np.clip(1-np.abs(alat-14)/7,0,1)*(1-desert)*(.6+.6*n2)
L=L*(1-savanna[...,None]*.6)+C(150,142,70)*(savanna[...,None]*.6)
L=L*(.72+.3*n3[...,None]+.28*n4[...,None])
# relief: a height field (rolling land + the ranges) lit from the north-west
hgt=.5*n2+.35*n3+.12*n4+1.8*mount
gy,gx=np.gradient(hgt)
shade=np.clip(1+(-gx+gy)*55,.78,1.25)
L=L*shade[...,None]
L=L*(1-ice[...,None])+(snow*(.9+.1*shade[...,None]))*ice[...,None]

deep=C(10,34,84);mid=C(18,62,124);shallow=C(40,120,150)
S=deep*(1-n1[...,None]*.3)+mid*(n1[...,None]*.3)
sh=np.clip((coast-.18)*2.2,0,1)
S=S*(1-sh[...,None])+shallow*sh[...,None]
S=S*(.9+.2*n3[...,None])
seaice=np.clip((alat-80+5*(n2-.5))/4,0,1)
S=S*(1-seaice[...,None])+C(226,236,246)*seaice[...,None]

day=S*(1-landm[...,None])+L*landm[...,None]
Image.fromarray((np.clip(day,0,1)*255).astype(np.uint8)).save('assets/earth-day.webp',quality=86,method=6)

# ── clouds: banded by latitude (storm tracks, ITCZ), swirly fBm
c=fbm(W,H,7,4,9)*.65+fbm(W,H,5,14,10)*.35
band=.55+.25*np.exp(-((alat-55)/12)**2)+.18*np.exp(-((alat-6)/7)**2)-.2*np.exp(-((alat-25)/8)**2)
cl=np.clip((c*band-.33)*3.2,0,1)**1.3
a=(cl*235).astype(np.uint8)
rgba=np.dstack([np.full((H,W),255,np.uint8)]*3+[a])
Image.fromarray(rgba,'RGBA').save('assets/earth-clouds.webp',quality=82,method=6)
print('ok',landm.mean())
