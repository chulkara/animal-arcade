# Victim reactions for both animals (our own animation, 2026-12-16), from the arcade's victims
# (docs/arcade-shot-log.md "Victim reactions"):
#   Brace.FBX   - the victim alone before the blow: crouched low, head tucked and turned away,
#                 ears flat, forelegs bent, a fast tremble over slow heavy breaths (2 s loop)
#   Stagger.FBX - after a blow it stays up: shoved back, head whipped aside, stumbles two steps
#                 back, sways, shakes its head dazed, ends low (1.2 s, held)
#   Down.FBX    - landed: on its side (the knockout's last frame), the slam settling, breathing,
#                 a leg kick, the head lifting once (2 s, held)
#   Splay.FBX   - flung through the air: back arched, head thrown back, jaw open, forelegs flung
#                 forward and out, hind legs back and out, limbs flailing (1 s loop; the launch
#                 spins the body, the limbs make it a rag doll, not the pack's tucked ball)
# Armature space: +Y up, +Z forward, +X the animal's left. +X rotation = nose/tip DOWN.
import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from lib import *
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
RIG={'bear':dict(neck=('RigNeck1','RigNeck2'),jaw='RigJaw',ears=('RigRigLEar1','RigRigREar1'),
                 hind={'LB':['RigLBLeg2','RigLBLeg1'],'RB':['RigRBLeg2','RigRBLeg1']},
                 fore={'LF':['RigLFLeg2','RigLFLeg1'],'RF':['RigRFLeg2','RigRFLeg1']},
                 front=('RigLFLeg1','RigRFLeg1'),elbow=('RigLFLeg2','RigRFLeg2'),back=('RigLBLeg1','RigRBLeg1'),
                 knee=('RigLBLeg2','RigRBLeg2'),jawdeg=26,crouch=13),
     'moose':dict(neck=('RigNeck1','RigNeck2','RigNeck3'),jaw='RigJaw1',ears=('RigLEar1','RigREar1'),
                 hind={'LB':['RigLBLeg3','RigLBLeg2','RigLBLeg1'],'RB':['RigRBLeg3','RigRBLeg2','RigRBLeg1']},
                 fore={'LF':['RigLFLeg3','RigLFLeg2','RigLFLeg1'],'RF':['RigRFLeg3','RigRFLeg2','RigRFLeg1']},
                 front=('RigLFLeg1','RigRFLeg1'),elbow=('RigLFLeg3','RigRFLeg3'),back=('RigLBLeg1','RigRBLeg1'),
                 knee=('RigLBLeg2','RigRBLeg2'),jawdeg=7,crouch=15)}
TAU=2*math.pi
def has(arm,b): return b in arm.pose.bones
def plant(arm,R,goals):
    for leg,chain in list(R['hind'].items())+list(R['fore'].items()):
        ccd(arm,chain,'Rig%sLegAnkle'%leg,goals[leg])
def feet(arm,R): return {k:pos(arm,'Rig%sLegAnkle'%k) for k in list(R['hind'])+list(R['fore'])}
def head(arm,R,pitch,yaw=0,roll=0):
    n=len(R['neck'])
    for b in R['neck']: rot_arm(arm,b,X,pitch*.55/n)
    rot_arm(arm,'RigHead',X,pitch*.45)
    if yaw: rot_arm(arm,'RigHead',Y,yaw)
    if roll: rot_arm(arm,'RigHead',Z,roll)
def brace(id,R,D,idle):
    arm=setup(None,D+'Stand_Idle_01.FBX'); arm.animation_data.action=None; start_action(arm,'Brace')
    apply_pose(arm,idle); g=feet(arm,R); END=61
    for f in range(1,END+1):
        n=(f-1)/(END-1)          # 0..1 over the loop (f=END equals f=1)
        br=math.sin(TAU*n)       # one slow heavy breath
        tr=math.sin(TAU*n*18)*.6+math.sin(TAU*n*11+1.3)*.4   # tremble
        apply_pose(arm,idle)
        move_arm(arm,'RigPelvis',(0,-R['crouch']-1.2*br,-3))
        rot_arm(arm,'RigSpine1',X,-4+1.2*tr*.5)          # back hunched up over the hips
        rot_arm(arm,'RigChest',X,9+1.5*br)                 # shoulders sink
        head(arm,R,26+2*br+1.6*tr,yaw=-12+1.4*tr,roll=6)   # tucked, turned from the attacker
        for e in R['ears']:
            if has(arm,e): rot_arm(arm,e,X,-34)
        if has(arm,'RigTail1'): rot_arm(arm,'RigTail1',X,22)  # tail clamped down
        plant(arm,R,g)
        key_all(arm,f)
    export(arm,D+'Brace.FBX',1,END); print(id,'brace',END)
def stagger(id,R,D,idle):
    arm=setup(None,D+'Stand_Idle_01.FBX'); arm.animation_data.action=None; start_action(arm,'Stagger')
    apply_pose(arm,idle); g0=feet(arm,R); END=36
    # feet step back one after another (hind, fore, hind, fore), the body follows them back
    steps={'LB':(5,10),'RF':(8,13),'RB':(12,17),'LF':(15,20)}
    for f in range(1,END+1):
        apply_pose(arm,idle)
        hit=env(f,[(1,1),(5,.8),(12,.35),(END,.25)])        # the shove, fading
        back=env(f,[(1,0),(6,6),(20,16),(END,17)])          # body driven back
        sway=math.sin(TAU*(f-6)/14)*env(f,[(1,0),(8,1),(28,.6),(END,.3)])
        daze=math.sin(TAU*(f-10)/9)*env(f,[(1,0),(14,1),(30,.7),(END,.4)])
        low=env(f,[(1,0),(10,.6),(24,1),(END,1)])
        move_arm(arm,'RigPelvis',(1.5*sway,-6*low-2*hit,-back))
        rot_arm(arm,'RigChest',X,-14*hit+7*low)            # chest up on the shove, then sags
        rot_arm(arm,'RigChest',Z,5*sway)
        head(arm,R,-30*hit+20*low,yaw=22*hit+13*daze,roll=-12*hit+6*daze)
        if has(arm,R['jaw']): rot_arm(arm,R['jaw'],X,R['jawdeg']*.5*hit)
        for e in R['ears']:
            if has(arm,e): rot_arm(arm,e,X,-30)
        for s,b in zip((1,-1),R['front']): rot_arm(arm,b,X,-16*hit*(1.2 if s>0 else .9))
        goals={}
        for leg,p in g0.items():
            a,b=steps[leg]; k=ease((f-a)/(b-a)); lift=math.sin(math.pi*k)*(5 if leg[1]=='F' else 4)
            goals[leg]=V((p.x,p.y+lift,p.z-k*15))
        plant(arm,R,goals)
        key_all(arm,f)
    export(arm,D+'Stagger.FBX',1,END); print(id,'stagger',END)
def splay(id,R,D,idle):
    # limp, not stiff: every joint bent, each limb its own angle and its own lagging flail
    # (the arcade bear flung belly-up, 270-280 s: legs wide but folded at the joints)
    arm=setup(None,D+'Stand_Idle_01.FBX'); arm.animation_data.action=None; start_action(arm,'Splay')
    END=31
    for f in range(1,END+1):
        n=(f-1)/(END-1)
        w=lambda ph,k=2: math.sin(TAU*(k*n+ph))
        apply_pose(arm,idle)
        rot_arm(arm,'RigSpine1',X,-10+2*w(.1)); rot_arm(arm,'RigChest',X,-12+2*w(.3))
        rot_arm(arm,'RigChest',Z,6*w(.2,1))
        head(arm,R,-26+6*w(.6),yaw=10*w(.2,1),roll=12*w(.45,1))
        if has(arm,R['jaw']): rot_arm(arm,R['jaw'],X,R['jawdeg']*(.7+.3*w(.15)))
        for e in R['ears']:
            if has(arm,e): rot_arm(arm,e,X,-35)
        if has(arm,'RigTail1'): rot_arm(arm,'RigTail1',X,-25+12*w(.7))
        # forelegs: thrown forward and out, elbows folded back, left and right out of step
        for i,(s,b) in enumerate(zip((1,-1),R['front'])):
            rot_arm(arm,b,X,(-22 if i==0 else -8)+12*w(.25+.4*i)); rot_arm(arm,b,Z,s*((42 if i==0 else 34)+9*w(.5+.3*i)))
        for i,(s,b) in enumerate(zip((1,-1),R['elbow'])): rot_arm(arm,b,X,(38 if i==0 else 54)+14*w(.45+.35*i))
        # hind legs: kicked back and out, knees and hocks bent
        for i,(s,b) in enumerate(zip((1,-1),R['back'])):
            rot_arm(arm,b,X,(18 if i==0 else 32)+10*w(.6+.3*i)); rot_arm(arm,b,Z,s*((38 if i==0 else 30)+9*w(.9+.3*i)))
        for i,(s,b) in enumerate(zip((1,-1),R['knee'])): rot_arm(arm,b,X,(-30 if i==0 else -16)+12*w(.35+.4*i))
        key_all(arm,f)
    export(arm,D+'Splay.FBX',1,END); print(id,'splay',END)
def lrot(arm,bone,axis,deg):
    """rotate a pose bone about its OWN local axis (for poses that are not upright)"""
    pb=arm.pose.bones[bone]; pb.rotation_quaternion=pb.rotation_quaternion@Q(V(axis),math.radians(deg))
    bpy.context.view_layer.update()
def down(id,R,D):
    # it lies where it landed (the arcade's Hornbill lies through the whole landing, 194.3-196.4 s):
    # the knockout's last frame on its side, the slam settling through the body, heavy breaths,
    # a hind leg kicking, the head lifting once and dropping back (2 s, held)
    src=setup(None,D+'Death_Stand_R01.FBX'); fe=int(src.animation_data.action.frame_range[1]); lie=sample_base(src,fe)
    arm=setup(None,D+'Death_Stand_R01.FBX'); arm.animation_data.action=None; start_action(arm,'Down')
    END=61; neck=R['neck']
    for f in range(1,END+1):
        apply_pose(arm,lie)
        slam=env(f,[(1,1),(3,.6),(6,-.25),(10,.1),(14,0),(END,0)])     # the impact running through the spine
        br=math.sin(TAU*(f-1)/26)*env(f,[(1,0),(10,1),(END,.8)])
        kick=env(f,[(1,0),(16,0),(20,1),(24,-.4),(28,.3),(32,0),(END,0)])
        lift=env(f,[(1,0),(34,0),(42,1),(46,1),(54,0),(END,0)])
        for b in ('RigSpine1','RigSpine2','RigChest'):
            if has(arm,b): lrot(arm,b,X,9*slam+1.6*br)
        for b in neck: lrot(arm,b,X,-6*slam-9*lift)
        lrot(arm,'RigHead',X,-8*slam-8*lift)
        if has(arm,R['jaw']): lrot(arm,R['jaw'],X,R['jawdeg']*(.4*abs(slam)+.3*lift))
        lrot(arm,R['back'][0],X,22*kick); lrot(arm,R['knee'][0],X,-16*kick)
        lrot(arm,R['front'][1],X,-8*slam+6*kick)
        key_all(arm,f)
    export(arm,D+'Down.FBX',1,END); print(id,'down',END)
def make(id):
    R=RIG[id]; D=REPO+'/assets/models/%s/clips/'%id
    src=setup(None,D+'Stand_Idle_01.FBX'); idle=sample_base(src,1)
    only=os.environ.get('ONLY','brace,stagger,splay,down').split(',')
    if 'brace' in only: brace(id,R,D,idle)
    if 'stagger' in only: stagger(id,R,D,idle)
    if 'splay' in only: splay(id,R,D,idle)
    if 'down' in only: down(id,R,D)
for id in (sys.argv[1:] or ['bear','moose']): make(id)
