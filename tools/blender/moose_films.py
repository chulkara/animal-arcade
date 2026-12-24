# Clips for the Moose's replicated attack films (src/moose-films-core.js, 2026-12-19):
#   Antler_Lift.FBX  the lifter (T): lowers its head, scoops low, hooks the rack UP,
#                    holds it high shaking, flings; seconds as moose-films-core LIFT
#                    (scoop .5 / hook 1.6 / hold 1.95 / fling 4.65 / end 4.9), legs planted
#   Ram_Run.FBX      the ram (S): one cycle of the pack's gallop in place, head down,
#                    rack levelled (loops)
import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from lib import *
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
D=REPO+'/assets/models/moose/clips/'
def poses(clip,n):
    arm=setup(None,D+clip)
    fr=arm.animation_data.action.frame_range
    out=[sample_base(arm,int(fr[0])+i%max(1,int(fr[1]-fr[0]))) for i in range(n)]
    return out,int(fr[1]-fr[0])
idle,idleN=poses('Stand_Idle_01.FBX',60)
run,runN=poses('Loco_Run.FBX',60)
X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
def env(f,keys):
    for (f0,v0),(f1,v1) in zip(keys,keys[1:]):
        if f0<=f<=f1: return v0+(v1-v0)*ease((f-f0)/max(1e-6,f1-f0))
    return keys[-1][1] if f>keys[-1][0] else keys[0][1]
F=lambda s:1+s*30
def neck_head(arm,neck,head,chest,yaw=0,roll=0):
    rot_arm(arm,'RigChest',X,chest)
    for b,s in (('RigNeck1',.4),('RigNeck2',.3),('RigNeck3',.3)):
        rot_arm(arm,b,X,neck*s)
        if yaw: rot_arm(arm,b,Z,yaw*s*.5)
    rot_arm(arm,'RigHead',X,head)
    if yaw: rot_arm(arm,'RigHead',Z,yaw*.5)
    if roll: rot_arm(arm,'RigHead',Y,roll)
# ── Antler_Lift ──
arm=setup(None,D+'Stand_Idle_01.FBX'); arm.animation_data.action=None
act=start_action(arm,'Antler_Lift')
END=int(F(5.3))
base=idle[0]
for f in range(1,END+1):
    apply_pose(arm,dict(base))
    s=(f-1)/30
    neck=env(f,[(1,0),(F(.5),22),(F(1.2),27),(F(1.6),25),(F(1.95),-17),(F(4.65),-15),(F(4.74),8),(F(4.9),-24),(F(5.3),0)])
    head=env(f,[(1,0),(F(.5),38),(F(1.2),47),(F(1.6),40),(F(1.95),-27),(F(4.65),-24),(F(4.74),12),(F(4.9),-36),(F(5.3),0)])
    chest=env(f,[(1,0),(F(.5),4),(F(1.6),7),(F(1.95),-9),(F(4.65),-8),(F(4.74),2),(F(4.9),-11),(F(5.3),0)])
    hold=env(f,[(F(1.9),0),(F(2.1),1),(F(4.5),1),(F(4.65),0)]) if F(1.9)<=f<=F(4.65) else 0
    yaw=hold*9*math.sin((s-1.95)*2*math.pi*2.6)
    roll=hold*6*math.sin((s-1.95)*2*math.pi*2.6+1.1)
    neck+=hold*2.5*math.sin((s-1.95)*2*math.pi*5.2)
    # the scoop travels: a slow swing of the lowered rack from one side to the other
    sc=env(f,[(F(.4),0),(F(.7),1),(F(1.5),1),(F(1.75),0)]) if F(.4)<=f<=F(1.75) else 0
    yaw+=sc*14*math.cos((s-.5)/1.1*math.pi)
    neck_head(arm,neck,head,chest,yaw,roll)
    e=env(f,[(1,0),(F(.4),-28),(F(4.9),-28),(F(5.3),0)])
    rot_arm(arm,'RigLEar1',X,e);rot_arm(arm,'RigREar1',X,e)
    key_all(arm,f)
export(arm,D+'Antler_Lift.FBX',1,END)
print('lift',END)
# ── Ram_Run ──
arm=setup(None,D+'Stand_Idle_01.FBX'); arm.animation_data.action=None
act=start_action(arm,'Ram_Run')
for f in range(1,runN+2):
    ri=(f-1)%runN
    pose={}
    for n,(l,q) in idle[0].items():
        lr,qr=run[ri][n]
        pose[n]=(V((l.x,l.y,lr.z)) if n=='RigPelvis' else lr,qr)
    pose['RigRoot']=idle[0]['RigRoot']
    apply_pose(arm,pose)
    bob=2.5*math.sin((f-1)/runN*2*math.pi)
    neck_head(arm,22+bob,40+bob,5)
    rot_arm(arm,'RigLEar1',X,-30);rot_arm(arm,'RigREar1',X,-30)
    key_all(arm,f)
export(arm,D+'Ram_Run.FBX',1,runN+1)
print('ram',runN+1)
