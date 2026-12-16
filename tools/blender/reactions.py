# Victim reactions, keyed per SPECIES (our own animation; 2026-12-16, user: "the moose should
# have its own distinct skeleton and movement ... every animal should feel like its real life
# counterpart"). Same clip names for both rigs, different choreography:
#
#            MOOSE (a deer: long legs, high shoulders,       BEAR (plantigrade, heavy, front-
#            antlers, strikes with its front hooves)          heavy, swats, sits on its haunches)
# Brace    head DOWN, antlers aimed at the threat, ears     low TURTLE CROUCH (arcade): belly
#          pinned, weight back, a forehoof stamping          down, feet wide, head tucked, quick
#                                                            breaths, head darting, a look UP
# Recoil   head and rack thrown up, rears off its           shoved back onto its haunches,
#          forehooves (moose rear and box)                   forepaws up guarding its face
# Stagger  front knees BUCKLE (it drops onto its knees,     sits back on its haunches, shakes its
#          like a moose kneeling to graze), pushes back      head like a wet dog, swats the air,
#          up, the rack swinging heavily, a hind leg         drops back onto all fours
#          stepping out to catch the weight
# Splay    long legs scissor-kicking, hind legs lashing     balled: spine curled, legs bent wide,
#          out behind (moose kick hard), neck whiplash       paws paddling
# Down     on its side, legs paddling stiffly (a downed     sprawled heavy on its side, big
#          deer runs on the ground), the rack lifting        breaths, a paw twitching, the head
#          and dropping                                      lifting with a huff
# Rise     rolls onto its chest, HIND END UP FIRST (on      rolls onto its chest, FRONT END UP
#          its front knees), then one foreleg, then the      FIRST (sitting up like a dog), then
#          other - as deer and cattle get up                 the hind legs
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

# ---------------------------------------------------------------- BRACE (2 s loop, 61 f)
def brace_moose(arm,R,g,f,n):
    br=math.sin(TAU*n)
    st=lambda a:env(f,[(1,0),(a,0),(a+3,1),(a+6,1),(a+8,0),(61,0)])      # a forehoof stamp
    stamp=st(14)+st(44)
    move_arm(arm,'RigPelvis',(0,-5-1*br,-5))                               # weight back on the haunches
    rot_arm(arm,'RigChest',X,3+1.2*br)
    head(arm,R,34+2*br+5*stamp,yaw=-6*math.sin(TAU*n))                     # rack DOWN, aimed forward
    ears(arm,R,-45)
    goals=dict(g)
    goals['LF']=V((g['LF'].x+5,g['LF'].y,g['LF'].z+3))
    goals['RF']=V((g['RF'].x-5,g['RF'].y+16*stamp,g['RF'].z+3+5*stamp))
    plant(arm,R,goals)
def brace_bear(arm,R,g,f,n):
    # the arcade's bear under attack (Brown Bear y36Y_Ue2Pr0 130.6-132.9 s, 334.97 s,
    # 412.7-416.0 s): a low TURTLE CROUCH - belly down, all four legs bent and set wide,
    # head tucked low - quick shallow breaths, the head darting: a glance one way, a hold,
    # a glance the other way, then a look UP at what is coming
    br=math.sin(TAU*4*n)                                                    # four quick breaths a loop
    yaw=env(f,[(1,0),(6,0),(9,-15),(20,-15),(23,11),(35,11),(38,0),(61,0)])  # darts, not a smooth sweep
    look=env(f,[(1,0),(40,0),(44,1),(55,1),(59,0),(61,0)])                  # ...and up at the threat
    move_arm(arm,'RigPelvis',(0,-21-.8*br,-3))
    rot_arm(arm,'RigSpine1',X,-4); rot_arm(arm,'RigChest',X,12+1.2*br)
    head(arm,R,30-34*look+1.5*br,yaw=yaw,roll=-.25*yaw)
    jaw(arm,R,.18*look); ears(arm,R,-44)
    goals=dict(g)
    for k,dx,dz in (('LF',8,3),('RF',-8,3),('LB',6,-2),('RB',-6,-2)):        # feet set wide
        goals[k]=V((g[k].x+dx,g[k].y,g[k].z+dz))
    plant(arm,R,goals)
def brace(id,R,D,idle):
    arm=begin(D,'Brace'); apply_pose(arm,idle); g=feet(arm,R); END=61
    for f in range(1,END+1):
        n=(f-1)/(END-1); apply_pose(arm,idle)
        (brace_moose if id=='moose' else brace_bear)(arm,R,g,f,n)
        pin_root(arm,idle); key_all(arm,f)
    export(arm,D+'Brace.FBX',1,END); print(id,'brace',END)

# ---------------------------------------------------------------- RECOIL (16 f; frame 1 = the full recoil)
def recoil(id,R,D,idle):
    arm=begin(D,'Recoil'); apply_pose(arm,idle); g=feet(arm,R); END=16
    for f in range(1,END+1):
        apply_pose(arm,idle)
        k=env(f,[(1,.85),(4,1),(9,.85),(END,.6)]); tw=env(f,[(1,1),(6,1.15),(END,.8)])
        if id=='moose':
            # rears off its forehooves, head and rack thrown up and twisted, forelegs tucked
            pitch_body(arm,-14*k,hip_mid(arm))
            head(arm,R,-34*k,yaw=18*tw*k,roll=-14*tw*k); jaw(arm,R,.9*k); ears(arm,R,-35*k)
            for s,b in zip((1,-1),R['up']): rot_arm(arm,b,X,(-26-6*s)*k)
            for s,b in zip((1,-1),R['low']): rot_arm(arm,b,X,(58+10*s)*k)
        else:
            # knocked back onto its haunches, forepaws up guarding its face
            move_arm(arm,'RigPelvis',(0,-12*k,-9*k))
            pitch_body(arm,-16*k,hip_mid(arm))
            head(arm,R,-14*k,yaw=26*tw*k,roll=-10*tw*k); jaw(arm,R,.8*k); ears(arm,R,-35*k)
            for s,b in zip((1,-1),R['up']): rot_arm(arm,b,X,(-46-6*s)*k)
            for s,b in zip((1,-1),R['low']): rot_arm(arm,b,X,(62+8*s)*k)
        plant(arm,R,g,legs=('LB','RB'))
        pin_root(arm,idle); key_all(arm,f)
    export(arm,D+'Recoil.FBX',1,END); print(id,'recoil',END)

# ---------------------------------------------------------------- STAGGER (36 f, held)
def stagger(id,R,D,idle):
    arm=begin(D,'Stagger'); apply_pose(arm,idle); g0=feet(arm,R); END=36
    for f in range(1,END+1):
        apply_pose(arm,idle)
        hit=env(f,[(1,1),(5,.8),(12,.3),(END,.15)])
        if id=='moose':
            # the front knees buckle: down onto its knees, then back up
            kneel=env(f,[(1,0),(3,0),(8,1),(16,1),(25,.35),(30,0),(END,0)])   # down within the stagger shot
            pitch_body(arm,30*kneel,hip_mid(arm))
            swing=math.sin(TAU*(f-4)/16)*env(f,[(1,.2),(8,1),(26,.6),(END,.25)])   # the heavy rack swings
            head(arm,R,-26*hit+10*kneel,yaw=24*hit+14*swing,roll=-12*hit+8*swing)
            jaw(arm,R,.6*hit); ears(arm,R,-35)
            kneel_fold(arm,R,kneel*env(f,[(1,1),(18,1),(21,.6),(END,1)]),legs=(0,))   # the left knee lifts first
            kneel_fold(arm,R,kneel,legs=(1,))
            # a hind leg steps out sideways to catch the weight
            goals=dict(g0); a=ease((f-8)/8)
            goals['RB']=V((g0['RB'].x-12*a,g0['RB'].y+5*math.sin(math.pi*min(1,max(0,(f-8)/8))),g0['RB'].z-6*a))
            plant(arm,R,goals,legs=('LB','RB'))
            if kneel<.05: plant(arm,R,g0,legs=('LF','RF'))
        else:
            # sits back on its haunches, shakes its head, swats, drops back down
            sit=env(f,[(1,0),(4,.3),(10,1),(24,1),(31,.2),(END,0)])
            move_arm(arm,'RigPelvis',(0,-26*sit-4*hit,-12*sit))
            pitch_body(arm,-26*sit,hip_mid(arm))
            shake=math.sin(TAU*(f-12)/5)*env(f,[(1,0),(12,0),(14,1),(21,1),(23,0),(END,0)])
            head(arm,R,-20*hit+8*sit,yaw=24*hit+26*shake,roll=10*shake); jaw(arm,R,.5*hit+.3*abs(shake))
            ears(arm,R,-35)
            swat=env(f,[(1,0),(22,0),(25,1),(28,.2),(31,0),(END,0)])
            rot_arm(arm,R['up'][1],X,-70*swat); rot_arm(arm,R['up'][1],Z,-30*swat); rot_arm(arm,R['low'][1],X,40*swat)
            plant(arm,R,g0,legs=('LB','RB'))
            if sit<.5: plant(arm,R,g0,legs=('LF',) if swat>.05 else ('LF','RF'))
        pin_root(arm,idle); key_all(arm,f)
    export(arm,D+'Stagger.FBX',1,END); print(id,'stagger',END)

# ---------------------------------------------------------------- SPLAY (1 s loop, 31 f)
def splay(id,R,D,idle):
    arm=begin(D,'Splay'); END=31
    for f in range(1,END+1):
        n=(f-1)/(END-1); w=lambda ph,k=2: math.sin(TAU*(k*n+ph))
        apply_pose(arm,idle)
        if id=='moose':
            # long legs scissor-kicking, hind legs lashing out behind, neck whipping
            rot_arm(arm,'RigSpine1',X,-6+2*w(.1)); rot_arm(arm,'RigChest',X,-8+3*w(.3))
            head(arm,R,-34+10*w(.55),yaw=14*w(.2,1),roll=12*w(.4,1)); jaw(arm,R,.8); ears(arm,R,-40)
            for i,(s,b) in enumerate(zip((1,-1),R['up'])):
                rot_arm(arm,b,X,-18+34*w(.5*i)); rot_arm(arm,b,Z,s*(12+5*w(.3+.5*i)))
            for i,b in enumerate(R['low']): rot_arm(arm,b,X,22+18*w(.15+.5*i))
            for i,(s,b) in enumerate(zip((1,-1),R['thigh'])):
                rot_arm(arm,b,X,30+30*w(.25+.5*i)); rot_arm(arm,b,Z,s*(10+5*w(.7+.5*i)))
            for i,b in enumerate(R['cannon']): rot_arm(arm,b,X,-10+14*w(.4+.5*i))
        else:
            # balled up and heavy: spine curled, legs bent wide, paws paddling
            rot_arm(arm,'RigSpine1',X,10+3*w(.1)); rot_arm(arm,'RigChest',X,12+3*w(.3))
            rot_arm(arm,'RigChest',Z,6*w(.2,1))
            head(arm,R,-14+8*w(.6),yaw=12*w(.2,1),roll=12*w(.45,1)); jaw(arm,R,.7+.3*w(.15)); ears(arm,R,-35)
            for i,(s,b) in enumerate(zip((1,-1),R['up'])):
                rot_arm(arm,b,X,(-30 if i==0 else -16)+14*w(.25+.4*i)); rot_arm(arm,b,Z,s*((40 if i==0 else 32)+9*w(.5+.3*i)))
            for i,b in enumerate(R['low']): rot_arm(arm,b,X,(52 if i==0 else 66)+16*w(.45+.35*i))
            for i,(s,b) in enumerate(zip((1,-1),R['thigh'])):
                rot_arm(arm,b,X,(-8 if i==0 else 6)+12*w(.6+.3*i)); rot_arm(arm,b,Z,s*((36 if i==0 else 28)+9*w(.9+.3*i)))
            for i,b in enumerate(R['shin']): rot_arm(arm,b,X,(-38 if i==0 else -26)+12*w(.35+.4*i))
        if has(arm,'RigTail1'): rot_arm(arm,'RigTail1',X,-25+12*w(.7))
        pin_root(arm,idle); key_all(arm,f)
    export(arm,D+'Splay.FBX',1,END); print(id,'splay',END)

# ---------------------------------------------------------------- DOWN (2 s, held) from the knockout's last frame
def ko_pose(D):
    src=setup(None,D+'Death_Stand_R01.FBX'); fe=int(src.animation_data.action.frame_range[1]); return sample_base(src,fe)
def down(id,R,D,idle):
    lie=ko_pose(D); arm=setup(None,D+'Death_Stand_R01.FBX'); arm.animation_data.action=None; start_action(arm,'Down')
    END=61
    for f in range(1,END+1):
        apply_pose(arm,lie)
        slam=env(f,[(1,1),(3,.6),(6,-.25),(10,.1),(14,0),(END,0)])
        br=math.sin(TAU*(f-1)/(22 if id=='bear' else 30))*env(f,[(1,0),(10,1),(END,.8)])
        lift=env(f,[(1,0),(34,0),(42,1),(46,1),(54,0),(END,0)])
        for b in ('RigSpine1','RigSpine2','RigChest'):
            if has(arm,b): lrot(arm,b,X,9*slam+(2.4 if id=='bear' else 1.4)*br)
        if id=='moose':
            # a downed deer runs on the ground: stiff legs paddling, fading; the rack lifts heavily
            pad=env(f,[(1,0),(6,1),(30,.7),(44,.15),(END,0)])
            for i,b in enumerate(R['up']): lrot(arm,b,X,26*pad*math.sin(TAU*(f/14)+i*math.pi))
            for i,b in enumerate(R['thigh']): lrot(arm,b,X,22*pad*math.sin(TAU*(f/14)+.5+i*math.pi))
            for b in R['neck']: lrot(arm,b,X,-5*slam-6*lift)
            lrot(arm,'RigHead',X,-6*slam-10*lift)
        else:
            # heavy breaths, a forepaw twitching, the head lifting with a huff
            tw=env(f,[(1,0),(18,0),(21,1),(24,0),(27,.6),(30,0),(END,0)])
            lrot(arm,R['up'][0],X,-18*tw); lrot(arm,R['low'][0],X,22*tw)
            for b in R['neck']: lrot(arm,b,X,-6*slam-9*lift)
            lrot(arm,'RigHead',X,-8*slam-8*lift)
            if has(arm,R['jaw']): lrot(arm,R['jaw'],X,R['jawdeg']*(.3*abs(slam)+.6*lift))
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
    only=os.environ.get('ONLY','brace,recoil,stagger,splay,down,rise').split(',')
    for name,fn in (('brace',brace),('recoil',recoil),('stagger',stagger),('splay',splay),('down',down),('rise',rise)):
        if name in only: fn(id,R,D,idle)
for id in (sys.argv[1:] or ['bear','moose']): make(id)
