# Rig table: our SEMANTIC skeleton (pelvis, spine, neck chain, head, jaw, legs, tail, ears) mapped to
# the bone names of each rig we key clips on, plus each rig's armature-space axes. Clip scripts state
# a pose INTENT once ("rack lowered 26 deg", "front knees folded") in semantic axes and the rig-aware
# layer in lib.py (`Rig`) re-expresses it in the rig's own armature space; raw rotations are never
# copied between rigs.
#
# Rigs:
#   moose_free  the free pack moose (assets/models/moose/, 37 Rig* bones, 3-bone legs and neck, RigJaw1)
#   bear_free   the free pack bear  (assets/models/bear/,  36 Rig* bones, 2-bone legs + ankle + digit)
#   moose_paid  the PAID WildMesh moose (SK_Moose.fbx, 105 bones). PRIVATE: the file is never in the
#               repo; this table holds bone NAMES only. Path: $PAID_MOOSE_FBX or the default below.
#
# AXES (armature space, measured from the idle pose; `python3 tools/blender/rig_table.py` re-measures
# them and fails if the table is wrong):
#   left  the animal's left    up  world up    fwd  the muzzle direction       (left = up x fwd)
# Universal sign rules that follow from left = up x fwd (verified per rig by the measurement):
#   PITCH = rotate about `left`: + = nose / bone tip DOWN (a foot swings BACK)
#   YAW   = rotate about `up`:   + = turn to the animal's LEFT
#   ROLL  = rotate about `fwd`:  + = top rolls to the animal's RIGHT (a LEFT foot swings OUT)
#   head up = -pitch on Head; jaw open = +pitch on the jaw.
# Joint folding (measured, `fold`): the pitch sign that CLOSES each leg joint (same on all rigs).
#
# Units: armature units differ per rig (both packs are ~cm under a 0.01 object scale, but the paid
# moose is ~1.35x bigger). `ref_hip` is the hip height above the hooves/paws (ankle heads) at idle; Rig.move() scales offsets written in
# FREE-MOOSE units by hip / RIGS['moose_free']['ref_hip'] so the same intent reads the same size.
import os
PAID_MOOSE_FBX=os.environ.get('PAID_MOOSE_FBX','/home/claude/private-assets/premium-moose-src/SK_Moose.fbx')
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.abspath(os.path.join(HERE,'..','..'))

def _legs(fmt,parts):
    return {leg:{p:(fmt%dict(leg=leg,side=leg[0],end=leg[1],n=n) if n is not None else None) for p,n in parts.items()}
            for leg in ('LF','RF','LB','RB')}

RIGS={
 'moose_free':dict(
    file=REPO+'/assets/models/moose/clips/Stand_Idle_01.FBX', idle=('first',1),
    root='RigRoot', pelvis='RigPelvis', spine=['RigSpine1','RigSpine2'], chest='RigChest',
    neck=['RigNeck1','RigNeck2','RigNeck3'], head='RigHead', jaw='RigJaw1', tongue_tip='RigTongue3',
    muzzle='RigTongue3', ears=['RigLEar1','RigREar1'], tail=['RigTail1','RigTail2'],
    # front: collar (scapula) / upper (humerus) / mid (radius) / lower (cannon) / foot (pastern+hoof)
    # hind:  upper (femur) / mid (tibia) / lower (cannon) / foot; tip = the hoof's contact (if any)
    legs={'LF':dict(collar='RigLFLegCollarbone',upper='RigLFLeg1',mid='RigLFLeg2',lower='RigLFLeg3',foot='RigLFLegAnkle',tip=None),
          'RF':dict(collar='RigRFLegCollarbone',upper='RigRFLeg1',mid='RigRFLeg2',lower='RigRFLeg3',foot='RigRFLegAnkle',tip=None),
          'LB':dict(collar=None,upper='RigLBLeg1',mid='RigLBLeg2',lower='RigLBLeg3',foot='RigLBLegAnkle',tip=None),
          'RB':dict(collar=None,upper='RigRBLeg1',mid='RigRBLeg2',lower='RigRBLeg3',foot='RigRBLegAnkle',tip=None)},
    axes=dict(left=(1,0,0),up=(0,1,0),fwd=(0,0,1)), ref_hip=101.0, jaw_max=7),
 'bear_free':dict(
    file=REPO+'/assets/models/bear/clips/Stand_Idle_01.FBX', idle=('first',1),
    root='RigRoot', pelvis='RigPelvis', spine=['RigSpine1','RigSpine2'], chest='RigChest',
    neck=['RigNeck1','RigNeck2'], head='RigHead', jaw='RigJaw', tongue_tip='RigTongue_3',
    muzzle='RigTongue_3', ears=['RigRigLEar1','RigRigREar1'], tail=['RigTail1','RigTail2'],
    # 2-bone legs: no `lower` (the ankle is the paw's heel/wrist), tip = the digit
    legs={'LF':dict(collar='RigLFLegCollarbone',upper='RigLFLeg1',mid='RigLFLeg2',lower=None,foot='RigLFLegAnkle',tip='RigLFLegDigit11'),
          'RF':dict(collar='RigRFLegCollarbone',upper='RigRFLeg1',mid='RigRFLeg2',lower=None,foot='RigRFLegAnkle',tip='RigRFLegDigit11'),
          'LB':dict(collar=None,upper='RigLBLeg1',mid='RigLBLeg2',lower=None,foot='RigLBLegAnkle',tip='RigLBLegDigit11'),
          'RB':dict(collar=None,upper='RigRBLeg1',mid='RigRBLeg2',lower=None,foot='RigRBLegAnkle',tip='RigRBLegDigit11')},
    axes=dict(left=(1,0,0),up=(0,1,0),fwd=(0,0,1)), ref_hip=89.7, jaw_max=26),
 'moose_paid':dict(
    file=PAID_MOOSE_FBX, idle=('action','Idle',1),
    root='Root', pelvis='Pelvis', spine=['Spine1','Spine2'], chest='Chest',
    neck=['Neck1','Neck2','Neck3'], head='Head', jaw='Jaw', tongue_tip='Tongue4',
    muzzle='Nose1', ears=['EarL1','EarR1'], ear_chains=[['EarL1','EarL2'],['EarR1','EarR2']],
    tail=['Tail1','Tail2'], beard=['Beard1','Beard2'],
    legs={'LF':dict(collar='LegFLCollarbone',upper='LegFL1',mid='LegFL2',lower='LegFL3',foot='LegFLAnkle',tip='LegFLDigit11'),
          'RF':dict(collar='LegFRCollarbone',upper='LegFR1',mid='LegFR2',lower='LegFR3',foot='LegFRAnkle',tip='LegFRDigit11'),
          'LB':dict(collar=None,upper='LegBL1',mid='LegBL2',lower='LegBL3',foot='LegBLAnkle',tip='LegBLDigit11'),
          'RB':dict(collar=None,upper='LegBR1',mid='LegBR2',lower='LegBR3',foot='LegBRAnkle',tip='LegBRDigit11')},
    # the antlers are a separate rigid mesh (Antler_Moose) parented to the Head BONE, not skinned
    rigid={'Antler_Moose':'Head'},
    axes=dict(left=(1,0,0),up=(0,0,1),fwd=(0,-1,0)), ref_hip=136.8, jaw_max=14),
}
# the paid rig's helper bones (eyes, lids, nostrils, chest/neck fixers, *_end leaves) are left as the
# idle has them.

# The pitch sign that CLOSES the joint at each leg part's head (+1: +pitch folds it), measured by
# measure() below and identical on all three rigs: front shoulder +, elbow - (forearm swings forward
# and up), carpus/knee + (cannon folds back under); hind hip -, stifle +, hock - (cannon swings forward).
FOLD={'front':dict(upper=+1,mid=-1,lower=+1),'hind':dict(upper=-1,mid=+1,lower=-1)}

def bones_of(key):
    """every bone name the table uses for a rig (for checks)"""
    R=RIGS[key]; out=[R['root'],R['pelvis'],R['chest'],R['head'],R['jaw'],R['muzzle']]+R['spine']+R['neck']+R['ears']+R['tail']
    for leg in R['legs'].values(): out+=[b for b in leg.values() if b]
    return out

# ---------------------------------------------------------------- measurement (run this file with bpy)
def measure(key,verbose=True):
    import bpy, math, mathutils as mu
    V=mu.Vector
    R=RIGS[key]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=R['file'],automatic_bone_orientation=False)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    if R['idle'][0]=='action':
        act=[a for a in bpy.data.actions if a.name.split('|')[-1]==R['idle'][1]][0]
        arm.animation_data.action=act
        try: arm.animation_data.action_slot=act.slots[0]
        except Exception: pass
        f=R['idle'][2]
    else: f=int(arm.animation_data.action.frame_range[0])
    bpy.context.scene.frame_set(f); bpy.context.view_layer.update()
    missing=[b for b in bones_of(key) if b not in arm.pose.bones]
    assert not missing,(key,'missing bones',missing)
    P=lambda b:arm.pose.bones[b].head.copy()
    hips=(P(R['legs']['LB']['upper'])+P(R['legs']['RB']['upper']))/2
    feet=sum((P(R['legs'][k]['foot']) for k in R['legs']),V())/4
    fp={k:P(R['legs'][k]['foot']) for k in R['legs']}
    up=(fp['LF']-fp['RB']).cross(fp['RF']-fp['LB']).normalized()   # normal of the ground the hooves stand on
    if up.dot(hips-feet)<0: up=-up
    f0=P(R['head'])-P(R['pelvis']); fwd=(f0-up*f0.dot(up)).normalized()
    left=up.cross(fwd)
    side=P(R['legs']['LF']['upper'])-P(R['legs']['RF']['upper'])
    out=dict(up=up,fwd=fwd,left=left,hip=(hips-feet).dot(up),lside=side.dot(left)>0)
    # sign checks on the live pose (each rotation undone after)
    def turned(bone,axis,deg,probe):
        pb=arm.pose.bones[bone]; m=pb.matrix.copy(); h=m.to_translation()
        before=P(probe); Rm=mu.Matrix.Rotation(math.radians(deg),4,axis)
        pb.matrix=mu.Matrix.Translation(h)@Rm@mu.Matrix.Translation(-h)@m; bpy.context.view_layer.update()
        after=P(probe); pb.matrix=m; bpy.context.view_layer.update(); return after-before
    out['head_up']=turned(R['head'],left,-20,R['muzzle']).dot(up)>0          # -pitch lifts the muzzle
    out['jaw_open']=turned(R['jaw'],left,15,R['tongue_tip']).dot(up)<0       # +pitch drops the jaw
    out['yaw_left']=turned(R['head'],up,20,R['muzzle']).dot(left)>0
    def angle_at(a,b,c):
        u=(P(a)-P(b)); w=(P(c)-P(b)); return u.angle(w)
    fold={}
    for end,legs in (('front',('LF',)),('hind',('LB',))):
        L=R['legs'][legs[0]]; chain=[L['upper'],L['mid']]+([L['lower']] if L['lower'] else [])+[L['foot']]
        top=L['collar'] or R['pelvis']
        if end=='hind': top=R['chest']   # a point in front of the hip, to measure the hip angle
        pts=[top]+chain
        for i,part in enumerate(('upper','mid','lower')):
            if part=='lower' and not L['lower']: continue
            j=i+1
            if j+1>=len(pts): continue
            bone=pts[j]; a0=angle_at(pts[j-1],bone,pts[j+1])
            pb=arm.pose.bones[pts[j]]
            # rotating the bone whose head is the joint closes/opens the angle at that joint
            m=pb.matrix.copy(); h=m.to_translation()
            pb.matrix=mu.Matrix.Translation(h)@mu.Matrix.Rotation(math.radians(10),4,left)@mu.Matrix.Translation(-h)@m
            bpy.context.view_layer.update(); a1=angle_at(pts[j-1],bone,pts[j+1]); pb.matrix=m; bpy.context.view_layer.update()
            fold[(end,part)]=-1 if a1>a0 else 1    # +1: +pitch closes the joint
    out['fold']=fold
    if verbose:
        print(key,'up',tuple(round(x,3) for x in up),'fwd',tuple(round(x,3) for x in fwd),'left',tuple(round(x,3) for x in left),
              'hip %.1f'%out['hip'],'L side ok',out['lside'],'head up=-pitch',out['head_up'],'jaw open=+pitch',out['jaw_open'],
              'yaw+ = left',out['yaw_left'],'fold',fold)
    return out,arm

if __name__=='__main__':
    import sys
    keys=[a for a in sys.argv[1:] if a in RIGS] or [k for k in RIGS if k!='moose_paid' or os.path.exists(PAID_MOOSE_FBX)]
    ok=True
    for k in keys:
        m,_=measure(k); ax=RIGS[k]['axes']
        for name in ('left','up','fwd'):
            d=m[name].dot(type(m[name])(ax[name]))
            if d<.95: ok=False; print('  AXIS MISMATCH',k,name,'measured',tuple(m[name]),'table',ax[name])
        for (end,part),sgn in m['fold'].items():
            if FOLD[end][part]!=sgn: ok=False; print('  FOLD MISMATCH',k,end,part,sgn)
        if abs(m['hip']/RIGS[k]['ref_hip']-1)>.03: ok=False; print('  HIP HEIGHT MISMATCH',k,m['hip'],RIGS[k]['ref_hip'])
        for flag in ('lside','head_up','jaw_open','yaw_left'):
            if not m[flag]: ok=False; print('  SIGN RULE BROKEN',k,flag)
    print('rig table OK' if ok else 'rig table WRONG'); sys.exit(0 if ok else 1)
