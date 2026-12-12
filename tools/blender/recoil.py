# Contact recoil for both animals (our own animation): the frame the blow lands, the victim's head
# snaps back and away, chest up, forelegs lift and splay, hind legs brace (IK keeps the hind hooves).
# Frame 1 is already the full recoil: the film freezes the rigs on the contact frame (hit-stop),
# then a short follow-through. Armature space: +Y up, +Z forward; head UP = -X, jaw OPEN = +X.
import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from lib import *
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
RIG={'bear':dict(neck=('RigNeck1','RigNeck2'),jaw='RigJaw',ears=('RigRigLEar1','RigRigREar1'),
                 hind={'LB':['RigLBLeg2','RigLBLeg1'],'RB':['RigRBLeg2','RigRBLeg1']},front=('RigLFLeg1','RigRFLeg1'),
                 elbow=('RigLFLeg2','RigRFLeg2'),jawdeg=10),
     'moose':dict(neck=('RigNeck1','RigNeck2','RigNeck3'),jaw='RigJaw1',ears=('RigLEar1','RigREar1'),
                 hind={'LB':['RigLBLeg3','RigLBLeg2','RigLBLeg1'],'RB':['RigRBLeg3','RigRBLeg2','RigRBLeg1']},
                 front=('RigLFLeg1','RigRFLeg1'),elbow=('RigLFLeg3','RigRFLeg3'),jawdeg=6)}
def make(id):
    R=RIG[id]; D=REPO+'/assets/models/%s/clips/'%id
    src=setup(None,D+'Stand_Idle_01.FBX'); idle=sample_base(src,1)
    arm=setup(None,D+'Stand_Idle_01.FBX'); arm.animation_data.action=None; start_action(arm,'Recoil')
    END=16
    for f in range(1,END+1):
        apply_pose(arm,idle); g={k:pos(arm,'Rig%sLegAnkle'%k) for k in R['hind']}
        # 1 = recoil, a little further by 4 (follow-through), easing back by 16 (the tumble takes over)
        k=env(f,[(1,.85),(4,1),(9,.85),(END,.6)])
        tw=env(f,[(1,1),(6,1.15),(END,.8)])
        move_arm(arm,'RigPelvis',(0,-4*k,-5*k))
        rot_arm(arm,'RigSpine1',X,-6*k); rot_arm(arm,'RigChest',X,-10*k)
        for i,b in enumerate(R['neck']): rot_arm(arm,b,X,-22*k/len(R['neck'])*1.6)
        rot_arm(arm,'RigHead',X,-24*k)
        rot_arm(arm,'RigHead',Y,14*tw*k); rot_arm(arm,'RigHead',Z,-12*tw*k)   # whipped to one side
        rot_arm(arm,R['jaw'],X,R['jawdeg']*k)
        for e in R['ears']: rot_arm(arm,e,X,-30*k)
        for s,b in zip((1,-1),R['front']): rot_arm(arm,b,X,(20+4*s)*k)       # forelegs lift, hooves forward
        for s,b in zip((1,-1),R['elbow']): rot_arm(arm,b,X,(-18-6*s)*k)
        for leg,chain in R['hind'].items(): ccd(arm,chain,'Rig%sLegAnkle'%leg,g[leg])
        key_all(arm,f)
    export(arm,D+'Recoil.FBX',1,END); print(id,'recoil',END)
for id in (sys.argv[1:] or ['bear','moose']): make(id)
