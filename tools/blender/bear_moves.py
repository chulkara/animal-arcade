# Bear Technique / Special keyed on the pack rig (our own animation). The pack's three stand attacks
# all rear and slam; these give the Bear a four-paw claw swipe (T) and an upright twin maul (S).
# Armature space: +Y up, +Z forward (muzzle), +X the bear's left; head UP = -X, jaw OPEN = +X.
# The runtime measures the contact itself (furthest forward reach of the paws) and retimes the clip.
import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from lib import *
REPO=os.path.abspath(os.path.join(HERE,'..','..')); D=REPO+'/assets/models/bear/clips/'
X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
FRONT={'L':['RigLFLeg2','RigLFLeg1','RigLFLegCollarbone'],'R':['RigRFLeg2','RigRFLeg1','RigRFLegCollarbone']}
HIND={'L':['RigLBLeg2','RigLBLeg1'],'R':['RigRBLeg2','RigRBLeg1']}
def sample(clip,n=None):
    arm=setup(None,D+clip); fr=arm.animation_data.action.frame_range; N=int(fr[1]-fr[0])
    return [sample_base(arm,int(fr[0])+i) for i in range(N+1)]
def fresh(name):
    arm=setup(None,D+'Stand_Idle_01.FBX'); arm.animation_data.action=None; start_action(arm,name); return arm
def neck(arm,axis,deg):
    rot_arm(arm,'RigNeck1',axis,deg*.55); rot_arm(arm,'RigNeck2',axis,deg*.45)
def at(seq,jf):
    a=seq[min(int(jf)-1,len(seq)-1)]; b=seq[min(int(jf),len(seq)-1)]; u=jf-int(jf)
    return {n:(a[n][0].lerp(b[n][0],u),a[n][1].slerp(b[n][1],u)) for n in a}
idle=sample('Stand_Idle_01.FBX')

def technique():
    """four-paw claw swipe: weight onto the left, right paw cocks out wide, rakes across at muzzle height"""
    arm=fresh('Claw_Swipe'); END=49; C=23
    for f in range(1,END+1):
        apply_pose(arm,idle[f]); g={k:pos(arm,'Rig%sLegAnkle'%k) for k in ('LF','RF','LB','RB')}
        move_arm(arm,'RigPelvis',(env(f,[(1,0),(12,7),(C,4),(30,-3),(40,0),(END,0)]),
                                 env(f,[(1,0),(12,-6),(C,-9),(30,-5),(40,0),(END,0)]),
                                 env(f,[(1,0),(12,-6),(C,10),(30,6),(42,0),(END,0)])))
        cy=env(f,[(1,0),(10,-8),(15,-14),(C,16),(28,20),(38,4),(END,0)])          # chest yaw: wind right, unload left
        rot_arm(arm,'RigSpine1',Y,cy*.4); rot_arm(arm,'RigChest',Y,cy*.6)
        rot_arm(arm,'RigChest',Z,env(f,[(1,0),(14,8),(C,-6),(32,-2),(END,0)]))      # roll onto the left
        neck(arm,Y,env(f,[(1,0),(12,-10),(C,14),(30,10),(40,0),(END,0)]))
        neck(arm,X,env(f,[(1,0),(12,8),(C,12),(30,6),(40,0),(END,0)]))           # head low, eyes on target
        rot_arm(arm,'RigHead',X,env(f,[(1,0),(12,-6),(C,-4),(36,0),(END,0)]))
        rot_arm(arm,'RigJaw',X,env(f,[(1,0),(14,4),(C,14),(28,10),(36,0),(END,0)]))
        for e in ('RigRigLEar1','RigRigREar1'): rot_arm(arm,e,X,env(f,[(1,0),(10,-30),(32,-30),(42,0),(END,0)]))
        # the swiping paw (right fore)
        up=env(f,[(1,0),(8,-45),(15,-75),(C,-100),(28,-75),(36,-35),(42,0),(END,0)])
        yaw=env(f,[(1,0),(8,-20),(15,-42),(C-2,-5),(C,15),(27,48),(33,40),(42,0),(END,0)])
        out=env(f,[(1,0),(8,-30),(15,-55),(C,-18),(27,8),(34,0),(END,0)])
        fold=env(f,[(1,0),(8,45),(15,70),(C-2,30),(C,12),(28,30),(36,40),(42,0),(END,0)])
        rot_arm(arm,'RigRFLeg1',X,up); rot_arm(arm,'RigRFLeg1',Z,out); rot_arm(arm,'RigRFLeg1',Y,yaw)
        rot_arm(arm,'RigRFLeg2',X,fold); rot_arm(arm,'RigRFLegAnkle',X,env(f,[(1,0),(15,-30),(C,-10),(30,20),(42,0),(END,0)]))
        for k,ch in (('LF',FRONT['L']),('LB',HIND['L']),('RB',HIND['R'])): ccd(arm,ch,'Rig%sLegAnkle'%k,g[k])
        w=env(f,[(1,1),(5,0),(40,0),(46,1),(END,1)])                               # right paw back on the dirt
        if w>.001:
            cur=pos(arm,'RigRFLegAnkle'); ccd(arm,FRONT['R'],'RigRFLegAnkle',cur.lerp(g['RF'],w))
        key_all(arm,f)
    export(arm,D+'Claw_Swipe.FBX',1,END); print('T',END)

def special():
    """upright twin maul: the pack's rear-up, then a left hook and a bigger right hook (the contact)
    while standing, then back down onto all fours"""
    rise=sample('Attack_StandAngry_01_High.FBX')
    arm=fresh('Twin_Maul'); END=80; S1=30; S2=40
    MAP=[(1,1),(14,13),(24,22),(44,29),(56,40),(66,55),(END,90)]
    for f in range(1,END+1):
        apply_pose(arm,at(rise,env(f,MAP)))
        g={k:pos(arm,'Rig%sLegAnkle'%k) for k in ('LB','RB')}
        cy=env(f,[(1,0),(24,0),(27,14),(S1,-16),(34,10),(37,18),(S2,-22),(45,-10),(54,0),(END,0)])
        rot_arm(arm,'RigSpine1',Y,cy*.4); rot_arm(arm,'RigChest',Y,cy*.6)
        neck(arm,Y,cy*-.4)
        rot_arm(arm,'RigJaw',X,env(f,[(1,0),(22,6),(S1,14),(S2,16),(48,6),(56,0),(END,0)]))
        for e in ('RigRigLEar1','RigRigREar1'): rot_arm(arm,e,X,env(f,[(1,0),(18,-30),(50,-30),(60,0),(END,0)]))
        # left hook (S1), then the right hook (S2): cocked out wide, swung across, reaching furthest at the hit
        for side,peak,sg,k in (('L',S1,1,.8),('R',S2,-1,1.0)):
            yaw=env(f,[(1,0),(peak-8,0),(peak-4,40*sg),(peak,-10*sg),(peak+3,-35*sg),(peak+8,-10*sg),(peak+14,0),(END,0)])
            out=env(f,[(1,0),(peak-8,0),(peak-4,35*sg),(peak,0),(peak+4,-8*sg),(peak+12,0),(END,0)])
            up=env(f,[(1,0),(peak-8,0),(peak-4,-10),(peak,-40*k),(peak+4,-38),(peak+12,-10),(peak+16,0),(END,0)])
            fold=env(f,[(1,0),(peak-8,0),(peak-4,40),(peak,0),(peak+4,15),(peak+12,0),(END,0)])
            rot_arm(arm,'Rig%sFLeg1'%side,X,up); rot_arm(arm,'Rig%sFLeg1'%side,Z,out)
            rot_arm(arm,'Rig%sFLeg1'%side,Y,yaw); rot_arm(arm,'Rig%sFLeg2'%side,X,fold)
        for k,ch in (('LB',HIND['L']),('RB',HIND['R'])): ccd(arm,ch,'Rig%sLegAnkle'%k,g[k])
        key_all(arm,f)
    export(arm,D+'Twin_Maul.FBX',1,END); print('S',END)

which=sys.argv[1:] or ['T','S']
if 'T' in which: technique()
if 'S' in which: special()
