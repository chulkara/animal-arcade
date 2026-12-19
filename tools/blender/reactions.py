# Victim reactions, keyed per SPECIES (our own animation). Rekeyed 2026-12-18 (user: the victims
# "flail and discombobulate"; docs/arcade-shot-log.md "Reference pass: victims never flail"):
# the arcade never animates a struck animal's limbs, so every clip is a HELD pose (a slow breath,
# the Brace's one gentle look up and the Recoil's settle are the only motion).
#
#            MOOSE (3-bone legs and neck, RigJaw1)           BEAR
# BraceUp  the Brace's low cower, chest a little up, the face TURNED UP at what is coming from
#  (loop)  above and in front (the POV shot looks down on it; arcade snow leopard pbzFslAMQBY
#          22.75-23.25 s, 68.8-69.2 s): MOOSE = neck raised, head tipped back so the face and
#          the rack's underside show, ears pinned; BEAR = muzzle ~50 deg up, ears back, jaw a
#          little open. Held, alarmed: only a slow breath.
# Brace    weight back, forelegs braced out in front,       low cower: belly near the ground, legs
#  (loop)  rack LOWERED at the threat, ears pinned           bent and set wide, chest and head low,
#                                                            eyes turned UP at the attacker
# Recoil   squashed low under the blow, legs bowed out, head ducked down and away; settles
#          over ~.4 s into a compact crouch and holds (frame 1 = the full squash)
# Stagger  a held flinch-cower turned AWAY from the attacker, head down (no steps, no shakes)
# Splay    one rigid pose in flight (the runtime rolls the whole body): MOOSE = a thrown deer,
#  (loop)  legs folded in at the knees and tucked to the belly, neck arched back, rack back;
#          BEAR = belly-up dead-bug, spine arched, all four legs raised and bent at elbow and knee,
#          head thrown back, jaw a little open
# Down     the knockout's last frame (on its side, limbs out), lying still: one slow breath
# Rise     rolls onto its chest, MOOSE hind end first (front knees), BEAR front end first
#          (unchanged; it starts from the same knockout pose Down holds)
#
# Armature space: +Y up, +Z forward, +X the animal's left; +X rotation = nose/tip DOWN.
# Every clip pins RigRoot to the idle pose (no root travel).
import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from lib import *
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
TAU=2*math.pi
RIG={'bear':dict(neck=('RigNeck1','RigNeck2'),jaw='RigJaw',ears=('RigRigLEar1','RigRigREar1'),
                 hind={'LB':['RigLBLeg2','RigLBLeg1'],'RB':['RigRBLeg2','RigRBLeg1']},
                 fore={'LF':['RigLFLeg2','RigLFLeg1'],'RF':['RigRFLeg2','RigRFLeg1']},
                 up=('RigLFLeg1','RigRFLeg1'),low=('RigLFLeg2','RigRFLeg2'),
                 thigh=('RigLBLeg1','RigRBLeg1'),shin=('RigLBLeg2','RigRBLeg2'),jawdeg=26,drop=66),
     'moose':dict(neck=('RigNeck1','RigNeck2','RigNeck3'),jaw='RigJaw1',ears=('RigLEar1','RigREar1'),
                 hind={'LB':['RigLBLeg3','RigLBLeg2','RigLBLeg1'],'RB':['RigRBLeg3','RigRBLeg2','RigRBLeg1']},
                 fore={'LF':['RigLFLeg3','RigLFLeg2','RigLFLeg1'],'RF':['RigRFLeg3','RigRFLeg2','RigRFLeg1']},
                 up=('RigLFLeg1','RigRFLeg1'),mid=('RigLFLeg2','RigRFLeg2'),low=('RigLFLeg3','RigRFLeg3'),
                 thigh=('RigLBLeg1','RigRBLeg1'),shin=('RigLBLeg2','RigRBLeg2'),cannon=('RigLBLeg3','RigRBLeg3'),jawdeg=7,drop=60)}
def has(arm,b): return b in arm.pose.bones
def feet(arm,R): return {k:pos(arm,'Rig%sLegAnkle'%k) for k in list(R['hind'])+list(R['fore'])}
def plant(arm,R,goals,legs=None):
    for leg,chain in list(R['hind'].items())+list(R['fore'].items()):
        if legs is None or leg in legs: ccd(arm,chain,'Rig%sLegAnkle'%leg,goals[leg])
def head(arm,R,pitch,yaw=0,roll=0):
    n=len(R['neck'])
    for b in R['neck']: rot_arm(arm,b,X,pitch*.55/n)
    rot_arm(arm,'RigHead',X,pitch*.45)
    if yaw: rot_arm(arm,'RigHead',Y,yaw)
    if roll: rot_arm(arm,'RigHead',Z,roll)
def ears(arm,R,deg):
    for e in R['ears']:
        if has(arm,e): rot_arm(arm,e,X,deg)
def jaw(arm,R,k):
    if has(arm,R['jaw']) and k: rot_arm(arm,R['jaw'],X,R['jawdeg']*k)
def lrot(arm,bone,axis,deg):
    """rotate a pose bone about its OWN local axis (for poses that are not upright)"""
    pb=arm.pose.bones[bone]; pb.rotation_quaternion=pb.rotation_quaternion@Q(V(axis),math.radians(deg))
    bpy.context.view_layer.update()
def snap(arm): return {pb.name:(pb.location.copy(),pb.rotation_quaternion.copy()) for pb in arm.pose.bones}
def mix(a,b,u): return {n:(a[n][0].lerp(b[n][0],u),a[n][1].slerp(b[n][1],u)) for n in a}
def pin_root(arm,idle):
    if has(arm,'RigRoot'):
        pb=arm.pose.bones['RigRoot']; pb.location=idle['RigRoot'][0].copy(); pb.rotation_quaternion=idle['RigRoot'][1].copy()
        bpy.context.view_layer.update()
def begin(D,name):
    arm=setup(None,D+'Stand_Idle_01.FBX'); arm.animation_data.action=None; start_action(arm,name); return arm
def hip_mid(arm): return (pos(arm,'RigLBLeg1')+pos(arm,'RigRBLeg1'))*.5
def pitch_body(arm,deg,pivot):
    """pitch the whole body (pelvis and all above it) about a point: + = front DOWN"""
    rot_about(arm,'RigPelvis',X,deg,pivot)
def kneel_fold(arm,R,k,legs=(0,1)):
    """moose front knees folded: the forearm dropped vertical, the cannon folded back under"""
    for i in legs: rot_arm(arm,R['mid'][i],X,-16*k); rot_arm(arm,R['low'][i],X,104*k)

# The arcade NEVER animates a struck animal's limbs (docs/arcade-shot-log.md "Reference pass:
# victims never flail", 2026-12-18): before the blow a HELD cower, at the blow it squashes low
# under it, thrown it is ONE rigid pose that the runtime turns as a whole, landed it lies still.
# So every clip below is a held pose; the only motion is a slow breath (and the Brace's one
# gentle look up at what is coming, the Recoil's settle out of the squash).
def bow(arm,R,deg):
    """legs bowed out sideways under the weight (upper bones swung out about the body's length)"""
    for s,b in zip((1,-1),R['up']): rot_arm(arm,b,Z,s*deg)
    for s,b in zip((1,-1),R['thigh']): rot_arm(arm,b,Z,s*deg)
def neck_head(arm,R,neck,hd,yaw=0,roll=0):
    """neck pitched by `neck` in all (+ = down), the head by `hd` on top of it (+ = nose down)"""
    for b in R['neck']: rot_arm(arm,b,X,neck/len(R['neck']))
    if yaw:
        for b in R['neck']: rot_arm(arm,b,Y,yaw*.5/len(R['neck']))
    rot_arm(arm,'RigHead',X,hd)
    if yaw: rot_arm(arm,'RigHead',Y,yaw*.5)
    if roll: rot_arm(arm,'RigHead',Z,roll)
def breath(arm,k):
    rot_arm(arm,'RigChest',X,-k)
def held(id,R,D,idle,name,END,posefn,breaths=1):
    """key a held pose: posefn(arm,R,g,f,n) on top of idle every frame"""
    arm=begin(D,name); apply_pose(arm,idle); g=feet(arm,R)
    for f in range(1,END+1):
        n=(f-1)/(END-1); apply_pose(arm,idle)
        posefn(arm,R,g,f,n)
        pin_root(arm,idle); key_all(arm,f)
    export(arm,D+name+'.FBX',1,END); print(id,name,END)

# ---------------------------------------------------------------- BRACE (2 s loop, 61 f): the held cower
def brace_pose(id):
    def fn(arm,R,g,f,n):
        br=math.sin(TAU*n)                          # one slow breath a loop
        look=.5-.5*math.cos(TAU*n)                   # one gentle look up at the attacker
        goals=dict(g)
        if id=='moose':
            # weight back on the haunches, forelegs braced out in front, rack LOWERED at the threat
            move_arm(arm,'RigPelvis',(0,-12,-7))
            rot_arm(arm,'RigChest',X,5)
            breath(arm,.8*br)
            bow(arm,R,5)
            neck_head(arm,R,26,10-9*look)
            ears(arm,R,-45)
            for k in ('LF','RF'): goals[k]=V((g[k].x,g[k].y,g[k].z+9))
        else:
            # low: belly near the ground, legs bent and set wide, chest and head low,
            # the eyes turned UP at what is coming
            # (2026-12-19: a braced WIDE stand - legs set wide and fairly straight, body a little
            # low, head low and level at the threat; the arcade black bear waiting for the blow,
            # lDg1uRG3rrM 161.5-165.2 s. The half squat on bent legs read as sitting down.)
            move_arm(arm,'RigPelvis',(0,-13,-5))
            rot_arm(arm,'RigSpine1',X,-2); rot_arm(arm,'RigChest',X,9)
            breath(arm,1.0*br)
            bow(arm,R,5)
            neck_head(arm,R,20,-26-10*look)
            ears(arm,R,-44)
            for k in g: goals[k]=V((g[k].x*1.45,g[k].y,g[k].z+(6 if k[1]=='F' else -3)))
        plant(arm,R,goals)
    return fn

# ---------------------------------------------------------------- BRACE UP (2 s loop, 61 f): the cower, face up
# The POV shot (camera high in front, ~50 deg down) saw only Brace's dark back; the arcade's victim,
# cowering, turns its face UP at what is coming. No look-about: a held alarm with one slow breath.
def braceup_pose(id):
    def fn(arm,R,g,f,n):
        br=math.sin(TAU*n)
        goals=dict(g)
        if id=='moose':
            # low on the haunches like the Brace, chest lifted, the long neck raised and the head
            # tipped back: muzzle up at the threat, the rack laid back over the withers
            move_arm(arm,'RigPelvis',(0,-14,-8))
            rot_arm(arm,'RigChest',X,-3)
            breath(arm,.8*br)
            bow(arm,R,5)
            neck_head(arm,R,MOOSE_UP[0],MOOSE_UP[1])
            ears(arm,R,-50); jaw(arm,R,.5)
            for k in ('LF','RF'): goals[k]=V((g[k].x,g[k].y,g[k].z+8))
        else:
            # the Brace's turtle crouch (belly near the ground, legs bent and wide), chest a little
            # up, neck raised and the muzzle pointed up at the lens, ears back, jaw a little open
            move_arm(arm,'RigPelvis',(0,-24,-6))
            rot_arm(arm,'RigSpine1',X,-3); rot_arm(arm,'RigChest',X,8)
            breath(arm,1.0*br)
            bow(arm,R,7)
            neck_head(arm,R,BEAR_UP[0],BEAR_UP[1])
            ears(arm,R,-50); jaw(arm,R,.35)
            for k in ('LF','RF'): goals[k]=V((g[k].x,g[k].y,g[k].z+4))
        plant(arm,R,goals)
    return fn
BEAR_UP=tuple(float(v) for v in os.environ.get('BEAR_UP','-6,-52').split(','))
MOOSE_UP=tuple(float(v) for v in os.environ.get('MOOSE_UP','-32,-18').split(','))

# ---------------------------------------------------------------- RECOIL (19 f; frame 1 = the full squash)
def recoil_pose(id):
    # 2026-12-19 (docs/arcade-shot-log.md "Reaction pass 2026-12-19"): no arcade victim ducks its
    # face to the dirt under a blow. The blow JOLTS it up and back as one stiff body - front end
    # thrown up off its forefeet, legs gathered, head thrown up and aside (the black bear popped
    # off the ground lDg1uRG3rrM 165.35-165.5 s, the ray bounced by each bison pyfDUI6MCqE
    # 27.0-28.4 s) - and it comes down leaning AWAY, head turned aside, braced wide (the elephant
    # under the tiger, TiedAK 23.4-24.1 s). Frame 1 = the full jolt (the hit-stop holds it);
    # forefeet are back on the ground by frame 12; held from frame 14.
    def fn(arm,R,g,f,n):
        k=env(f,[(1,1),(4,1),(14,.42),(19,.42)])      # body pitch / lean away
        up=env(f,[(1,1),(4,1),(12,0),(19,0)])         # forefeet off the ground
        M=id=='moose'
        move_arm(arm,'RigPelvis',(0,-(5 if M else 7)*k,-(9 if M else 8)*k))
        pitch_body(arm,-(15 if M else 17)*k,hip_mid(arm))
        bow(arm,R,(4 if M else 8)*(1-up))
        neck_head(arm,R,-(16 if M else 14)*k,-(6 if M else 12)*k,yaw=-(26 if M else 30)*k,roll=(7 if M else 9)*k)
        jaw(arm,R,.6*k); ears(arm,R,-45)
        goals=dict(g)
        lift=(34 if M else 24)*up
        for i,kf in enumerate(('LF','RF')):
            goals[kf]=V((g[kf].x,g[kf].y+lift*(1 if i==0 else .7),g[kf].z-(4 if M else 3)*up+(6 if i==0 else 0)*(1-up)))
        plant(arm,R,goals)
    return fn

# ---------------------------------------------------------------- STAGGER (36 f, held): flinch-cower turned away
def stagger_pose(id):
    def fn(arm,R,g,f,n):
        br=math.sin(TAU*n)*.6
        if id=='moose':
            move_arm(arm,'RigPelvis',(0,-18,-8))
            rot_arm(arm,'RigChest',X,7); rot_arm(arm,'RigChest',Y,-10)
            breath(arm,br)
            bow(arm,R,7)
            neck_head(arm,R,30,14,yaw=-40,roll=10)
        else:
            move_arm(arm,'RigPelvis',(0,-26,-8))
            rot_arm(arm,'RigChest',X,12); rot_arm(arm,'RigChest',Y,-12)
            breath(arm,br)
            bow(arm,R,9)
            neck_head(arm,R,30,20,yaw=-42,roll=12)
        ears(arm,R,-45)
        plant(arm,R,g)
    return fn

# ---------------------------------------------------------------- SPLAY (2 s loop, 61 f): ONE rigid pose in flight
# Keyed in the body's own frame; the runtime rolls the whole body (belly up / onto its side).
# foot goals of the hang pose: (up, forward) from the standing foot, armature units (cm)
HANG={'moose':{'LF':(14,36),'RF':(7,14),'LB':(9,-24),'RB':(16,-44)},
      'bear':{'LF':(11,26),'RF':(5,10),'LB':(6,-16),'RB':(11,-30)}}
def splay_pose(id):
    # 2026-12-19 (docs/arcade-shot-log.md "Reaction pass 2026-12-19"): a thrown arcade quadruped is
    # its STANDING shape picked up off the ground - legs hanging stiff under the body with only a
    # slight bend, one pair a little ahead of the other, head up and back, mouth open (the black
    # bear lifted by the pillar lDg1uRG3rrM 165.35-166.05 s, the bison pyfDUI6MCqE 430.8-431.5 s
    # and 58.4-59.2 s). The folded / dead-bug poses read as a bundle of limbs from below.
    def fn(arm,R,g,f,n):
        br=math.sin(TAU*n)                          # at most a ~1 deg breath
        if id=='moose':
            rot_arm(arm,'RigSpine1',X,-3); rot_arm(arm,'RigChest',X,-4)
            breath(arm,.8*br)
            neck_head(arm,R,-20,-8); jaw(arm,R,.7); ears(arm,R,-45)
            # legs hang under it: forefeet a little forward and drawn up, hind feet trailing (IK)
            plant(arm,R,{k:V((g[k].x,g[k].y+dy,g[k].z+dz)) for k,(dy,dz) in HANG['moose'].items()})
            if has(arm,'RigTail1'): rot_arm(arm,'RigTail1',X,-20)
        else:
            rot_arm(arm,'RigSpine1',X,-4); rot_arm(arm,'RigChest',X,-5)
            breath(arm,1.0*br)
            neck_head(arm,R,-14,-14); jaw(arm,R,.55); ears(arm,R,-40)
            plant(arm,R,{k:V((g[k].x,g[k].y+dy,g[k].z+dz)) for k,(dy,dz) in HANG['bear'].items()})
            if has(arm,'RigTail1'): rot_arm(arm,'RigTail1',X,-20)
    return fn

def brace(id,R,D,idle): held(id,R,D,idle,'Brace',61,brace_pose(id))
def braceup(id,R,D,idle): held(id,R,D,idle,'BraceUp',61,braceup_pose(id))
def recoil(id,R,D,idle): held(id,R,D,idle,'Recoil',19,recoil_pose(id))
def stagger(id,R,D,idle): held(id,R,D,idle,'Stagger',36,stagger_pose(id))
def splay(id,R,D,idle): held(id,R,D,idle,'Splay',61,splay_pose(id))

# ---------------------------------------------------------------- DOWN (2 s, held) = the knockout's last frame, lying still
def ko_pose(D):
    src=setup(None,D+'Death_Stand_R01.FBX'); fe=int(src.animation_data.action.frame_range[1]); return sample_base(src,fe)
def down(id,R,D,idle):
    lie=ko_pose(D); arm=setup(None,D+'Death_Stand_R01.FBX'); arm.animation_data.action=None; start_action(arm,'Down')
    END=61
    for f in range(1,END+1):
        apply_pose(arm,lie)
        br=.5-.5*math.cos(TAU*(f-1)/(END-1))           # one slow breath, nothing else moves
        for b in ('RigSpine2','RigChest'):
            if has(arm,b): lrot(arm,b,X,(1.6 if id=='bear' else 1.0)*br)
        pin_root(arm,idle); key_all(arm,f)
    export(arm,D+'Down.FBX',1,END); print(id,'down',END)

# ---------------------------------------------------------------- RISE (get up from Down)
def chest_pose(arm,R,idle,g):
    """lying on its chest, legs folded under it (rebuilt from idle)"""
    apply_pose(arm,idle); move_arm(arm,'RigPelvis',(0,-R['drop'],0))
    plant(arm,R,{k:V((v.x,v.y,v.z+(10 if k[1]=='B' else -6))) for k,v in g.items()})
    return snap(arm)
def rise(id,R,D,idle):
    lie=ko_pose(D); arm=begin(D,'Rise'); apply_pose(arm,idle); g=feet(arm,R)
    apply_pose(arm,lie); pin_root(arm,idle); start=snap(arm)
    chest=chest_pose(arm,R,idle,g)
    if id=='moose':
        # hind end up first, kneeling on both front knees; then one foreleg; then the other
        apply_pose(arm,idle); pitch_body(arm,30,hip_mid(arm)); kneel_fold(arm,R,1); plant(arm,R,g,legs=('LB','RB')); knees=snap(arm)
        apply_pose(arm,idle); pitch_body(arm,14,hip_mid(arm)); kneel_fold(arm,R,1,legs=(1,)); plant(arm,R,g,legs=('LB','RB','LF')); one=snap(arm)
        keys=[(1,start),(12,chest),(24,knees),(32,one),(42,idle)]
    else:
        # front end up first, sitting on its haunches like a dog; then the hind legs
        apply_pose(arm,idle); move_arm(arm,'RigPelvis',(0,-30,-10)); pitch_body(arm,-26,hip_mid(arm)); plant(arm,R,g); sit=snap(arm)
        keys=[(1,start),(12,chest),(24,sit),(36,idle)]
    END=keys[-1][0]
    for f in range(1,END+1):
        for (f0,p0),(f1,p1) in zip(keys,keys[1:]):
            if f0<=f<=f1: apply_pose(arm,mix(p0,p1,ease((f-f0)/(f1-f0)))); break
        pin_root(arm,idle); key_all(arm,f)
    export(arm,D+'Rise.FBX',1,END); print(id,'rise',END)

def make(id):
    R=RIG[id]; D=REPO+'/assets/models/%s/clips/'%id
    src=setup(None,D+'Stand_Idle_01.FBX'); idle=sample_base(src,1)
    only=os.environ.get('ONLY','brace,braceup,recoil,stagger,splay,down,rise').split(',')
    for name,fn in (('brace',brace),('braceup',braceup),('recoil',recoil),('stagger',stagger),('splay',splay),('down',down),('rise',rise)):
        if name in only: fn(id,R,D,idle)
for id in (sys.argv[1:] or ['bear','moose']): make(id)
