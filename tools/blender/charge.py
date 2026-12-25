import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from lib import *
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
D=REPO+'/assets/models/moose/clips/'
# sample the pack's own idle and run on this rig
def poses(clip,n):
    arm=setup(None,D+clip)
    fr=arm.animation_data.action.frame_range
    out=[sample_base(arm,int(fr[0])+i%max(1,int(fr[1]-fr[0]))) for i in range(n)]
    return out,int(fr[1]-fr[0])
idle,_=poses('Stand_Idle_01.FBX',60)
run,runN=poses('Loco_Run.FBX',60)
print('run frames',runN)
arm=setup(None,D+'Stand_Idle_01.FBX')
arm.animation_data.action=None
act=start_action(arm,'Charge_Antler')
X=(1,0,0);Z=(0,0,1)
def env(f,keys):
    for (f0,v0),(f1,v1) in zip(keys,keys[1:]):
        if f0<=f<=f1: return v0+(v1-v0)*ease((f-f0)/max(1,f1-f0))
    return keys[-1][1]
END=45;CONTACT=26
for f in range(1,END+1):
    w=env(f,[(1,0),(6,.4),(11,1),(CONTACT,1),(CONTACT+6,.25),(38,0),(END,0)])  # run blend
    ri=(f-1)%runN
    pose={}
    for n,(l,q) in idle[min(f,59)].items():
        lr,qr=run[ri][n]
        lq=l.lerp(lr,w) if n!='RigPelvis' else V((l.x,l.y,l.z+(lr.z-l.z)*w))  # keep pelvis in place (runtime travels the body)
        pose[n]=(lq,q.slerp(qr,w))
    pose['RigRoot']=idle[min(f,59)]['RigRoot']   # no root travel from the run (the film moves the body)
    apply_pose(arm,pose)
    # head down, antlers levelled at the target; snap up through the hook
    neck=env(f,[(1,0),(8,14),(20,20),(CONTACT-2,24),(CONTACT+1,-8),(CONTACT+8,-10),(40,-2),(END,0)])
    head=env(f,[(1,0),(8,26),(20,34),(CONTACT-2,44),(CONTACT+2,-14),(CONTACT+8,-12),(40,-3),(END,0)])
    chest=env(f,[(1,0),(8,4),(CONTACT-2,6),(CONTACT+3,-7),(CONTACT+9,-5),(40,0),(END,0)])
    bob=w*3*math.sin((f-1)/runN*2*math.pi)
    rot_arm(arm,'RigChest',X,chest)
    for b,s in (('RigNeck1',.4),('RigNeck2',.3),('RigNeck3',.3)): rot_arm(arm,b,X,neck*s+bob*s)
    rot_arm(arm,'RigHead',X,head-neck*0)
    # ears pinned back through the charge
    e=env(f,[(1,0),(8,-30),(CONTACT+6,-30),(40,0),(END,0)])
    rot_arm(arm,'RigLEar1',X,e);rot_arm(arm,'RigREar1',X,e)
    key_all(arm,f)
export(arm,REPO+'/assets/models/moose/clips/Charge_Antler.FBX',1,END)
print('done',END,CONTACT)
