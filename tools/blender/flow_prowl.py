# The Moose's prowl for the after-PLAY card screens only (menu, never a fight clip).
# Arcade card screens (user's 2:38 PM recording 12-25 s): the animal walks slowly in place
# toward the lens. The pack's Loco_Walk carries the moose's head low, nose near the ground;
# here it walks the same stride, rack carried proud (neck and head raised), root pinned, with a
# slow stately nod against the stride. Reads the free pack clip, writes ONLY
# assets/flow/moose/Prowl.FBX (the fight clips in assets/models/moose/clips/ are untouched).
# Run: python3 tools/blender/flow_prowl.py   (needs `pip install bpy`)
import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from lib import *
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
SRC=REPO+'/assets/models/moose/clips/Loco_Walk.FBX'
OUT=REPO+'/assets/flow/moose/Prowl.FBX'
arm=setup(None,SRC)
fr=arm.animation_data.action.frame_range; f0,f1=int(fr[0]),int(fr[1]); N=f1-f0
walk=[sample_base(arm,f0+i) for i in range(N+1)]
root0=walk[0]['RigRoot']
arm.animation_data.action=None
start_action(arm,'Prowl')
X=(1,0,0)
for i in range(N+1):
    pose=dict(walk[i]); pose['RigRoot']=root0          # walk in place
    apply_pose(arm,pose)
    ph=2*math.pi*i/N                                   # one stride cycle
    nod=1.6*math.sin(2*ph+.6)                          # two nods a cycle, against the steps
    rot_arm(arm,'RigNeck1',X,-15+nod*.4)                # moose armature: +X = head down
    rot_arm(arm,'RigNeck2',X,-11+nod*.3)
    rot_arm(arm,'RigNeck3',X,-8+nod*.3)
    rot_arm(arm,'RigHead',X,-14)
    key_all(arm,i+1)
export(arm,OUT,1,N+1)
print('prowl frames',N+1,'->',OUT)
