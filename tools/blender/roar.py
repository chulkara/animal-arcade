import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from lib import *
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
arm=setup(None,REPO+'/assets/models/bear/clips/Stand_Idle_01.FBX')
idle={f:sample_base(arm,f) for f in range(1,80)}
nI=max(int(bpy.data.actions[0].frame_range[1]),2)
arm.animation_data.action=None
act=start_action(arm,'Roar_Quad')
X=(1,0,0);Z=(0,0,1);Y=(0,1,0)
def env(f,keys):
    # piecewise-linear eased curve through (frame,value) keys
    for (f0,v0),(f1,v1) in zip(keys,keys[1:]):
        if f0<=f<=f1: return v0+(v1-v0)*ease((f-f0)/max(1,f1-f0))
    return keys[-1][1]
END=75
for f in range(1,END+1):
    apply_pose(arm,idle[min(f,nI-1)])
    # gather -> rise -> roar hold -> close -> settle
    neck=env(f,[(1,0),(12,7),(22,-12),(28,-17),(56,-15),(66,-4),(75,0)])
    head=env(f,[(1,0),(12,10),(22,-20),(28,-28),(56,-26),(66,-6),(75,0)])
    jaw =env(f,[(1,0),(14,0),(22,16),(28,30),(56,28),(64,6),(70,0),(75,0)])
    chest=env(f,[(1,0),(12,4),(24,-5),(56,-4),(70,0),(75,0)])
    ears=env(f,[(1,0),(10,-25),(60,-25),(72,0),(75,0)])
    hold=env(f,[(1,0),(28,0),(30,1),(54,1),(60,0),(75,0)])
    # a side-to-side head shake (yaw); it was a roll, which read as a tilted jaw
    shake=hold*5*math.sin((f-28)/30*2*math.pi*1.6)
    flutter=hold*2.2*math.sin((f-28)/30*2*math.pi*5.0)
    heave=hold*1.6*math.sin((f-28)/30*2*math.pi*2.4)
    rot_arm(arm,'RigSpine2',X,-chest*.5+heave*.4)
    rot_arm(arm,'RigChest',X,-chest*.5-heave)
    rot_arm(arm,'RigNeck1',X,neck*.5)
    rot_arm(arm,'RigNeck2',X,neck*.5)
    rot_arm(arm,'RigNeck2',Y,shake*.5)
    rot_arm(arm,'RigHead',X,head-neck*0)
    rot_arm(arm,'RigHead',Y,shake)
    rot_arm(arm,'RigJaw',X,jaw+flutter)
    for e,s in (('RigRigLEar1',1),('RigRigREar1',-1)):
        rot_arm(arm,e,X,ears)
    key_all(arm,f)
export(arm,REPO+'/assets/models/bear/clips/Roar_Quad.FBX',1,END)
print('done')
