# Victim reactions re-keyed on the PAID WildMesh moose rig (105 bones, +Z up / -Y muzzle).
#
# LICENCE: the paid moose (WildMesh 3D Standard License) may NOT be redistributed, and this repo is
# PUBLIC. This script is ours and holds no model data; it READS the paid FBX from outside the repo
# ($PAID_MOOSE_FBX, default /home/claude/private-assets/premium-moose-src/SK_Moose.fbx) and WRITES
# only to $PREMIUM_MOOSE_OUT (default /home/claude/private-assets/premium-moose/clips/). It refuses to
# write inside the git worktree.
#
#   python3 tools/blender/premium_moose_rekey.py [brace,braceup,recoil,stagger,splay,down] [--rig moose_free]
#
# The pose INTENTS are the moose's from reactions.py (RIGID VICTIMS: held poses, a slow breath, no
# flailing), stated through the semantic Rig layer (lib.py / rig_table.py) instead of raw armature
# axes, so they re-express themselves in the paid rig's axes and size. `--rig moose_free` keys the
# same intents on the free rig (to a scratch folder) to check the layer against reactions.py.
#
#   Brace    weight back, forelegs braced out in front, rack LOWERED at the threat, ears pinned,
#            one gentle look up and one slow breath per 2 s loop (61 f)
#   BraceUp  the Brace's cower with the long neck raised and the face tipped UP (POV shot), 61 f
#   Recoil   squashed low under the blow, legs bowed, head ducked down and away; settles over ~.4 s
#            into a compact crouch and holds (19 f; frame 1 = the full squash)
#   Stagger  a held flinch-cower turned away from the attacker (36 f)
#   Splay    ONE rigid pose in flight: legs folded at the knees and tucked to the belly, neck arched
#            back, rack back (61 f loop; the runtime turns the whole body)
#   Down     lying on its side, limbs out, still: one slow breath (61 f). The paid pack has no death
#            take; the lying pose is the pack's own LyingBreathing frame 1 with its Root motion folded
#            into the pelvis, its travel and heading removed (it lies along its own fwd axis, at its
#            own spot), then our breath.
# Every clip pins the root bone to the idle pose; bones are keyed rotation + location only.
import sys,os,math
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from lib import *
from rig_table import RIGS
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
KEY='moose_paid'
if '--rig' in args: KEY=args[args.index('--rig')+1]; args=[a for a in args if a not in ('--rig',KEY)]
ONLY=(args[0] if args else 'brace,braceup,recoil,stagger,splay,down').split(',')
OUT=os.environ.get('PREMIUM_MOOSE_OUT','/home/claude/private-assets/premium-moose/clips/' if KEY=='moose_paid'
                   else '/home/claude/private-assets/premium-moose/free-check/')
OUT=os.path.join(os.path.realpath(OUT),'')
assert not OUT.startswith(os.path.realpath(REPO)+os.sep),'refusing to write paid-derived clips inside the repo: '+OUT
os.makedirs(OUT,exist_ok=True)
TAU=2*math.pi

def begin(name):
    arm,idle=setup_rig(KEY); start_action(arm,name); return arm,idle,Rig(arm,KEY)
# The two rigs' necks differ (the free pack's Neck1 starts high on the withers; the paid one's runs
# lower and longer), so the same neck/head pitches move the head by different amounts. The intent
# is the HEAD'S MOVE: these are the free moose's head changes at frame 1 of each pose (head joint
# height change in hip heights, muzzle elevation change in degrees, both from its idle), measured
# with `--rig moose_free` (it prints them). On another rig the neck/head pitches get a bias that
# reproduces the same two changes from that rig's own idle carriage.
HEAD_TARGETS={'Brace':(-0.23,-41.0),'BraceUp':(0.141,50.1),'Recoil':(-0.336,-58.4),
              'Stagger':(-0.291,-61.2),'Splay':(0.261,33.5)}
def calibrate(r,arm,idle,g,posefn,name):
    apply_pose(arm,idle); m0=r.head_metrics()
    def delta(b):
        r.neck_bias=b; r.noplant=True; apply_pose(arm,idle); posefn(r,g,1,0.0); m=r.head_metrics(); r.noplant=False
        return V((m[0]-m0[0],m[2]-m0[2]))
    if KEY=='moose_free':
        d=delta((0,0)); print('HEAD_TARGET',name,(round(d[0],3),round(d[1],1))); return
    if name not in HEAD_TARGETS: return
    want=V(HEAD_TARGETS[name]); b=V((0.0,0.0))
    for _ in range(8):
        d=delta(tuple(b)); err=want-d
        if abs(err[0])<.01 and abs(err[1])<1: break
        e=2.0; J=M(((0,0),(0,0)))
        for i in range(2):
            bb=b.copy(); bb[i]+=e; dd=(delta(tuple(bb))-d)/e; J[0][i]=dd[0]; J[1][i]=dd[1]
        try: step=J.inverted()@err
        except ValueError: break
        if step.length>25: step*=25/step.length
        b+=step
    r.neck_bias=tuple(b); d=delta(r.neck_bias)
    print('  %s head bias neck %+.1f head %+.1f -> change %.3f hip, %.1f deg (free %.3f, %.1f)'%(name,b[0],b[1],d[0],d[1],*want))
def held(name,END,posefn):
    arm,idle,r=begin(name); apply_pose(arm,idle); g=r.feet()
    calibrate(r,arm,idle,g,posefn,name)
    for f in range(1,END+1):
        n=(f-1)/(END-1); apply_pose(arm,idle)
        posefn(r,g,f,n)
        r.pin_root(idle); key_all(arm,f)
    export(arm,OUT+name+'.FBX',1,END); print(KEY,name,END,'->',OUT+name+'.FBX')
def fwd_goal(r,g,k,f):
    return g[k]+r.vec(f=f)*r.k

# ---------------------------------------------------------------- BRACE
def brace_pose(r,g,f,n):
    br=math.sin(TAU*n); look=.5-.5*math.cos(TAU*n)
    goals=dict(g)
    r.move(r.pelvis,u=-12,f=-7)            # weight back on the haunches
    r.pitch(r.chest,5)
    r.breath(.8*br)
    r.bow(5)
    r.neck_head(26,10-9*look)             # rack lowered at the threat, one look up
    r.ears(45)
    for k in ('LF','RF'): goals[k]=fwd_goal(r,g,k,9)   # forelegs braced out in front
    r.plant(goals)
# ---------------------------------------------------------------- BRACE UP
MOOSE_UP=tuple(float(v) for v in os.environ.get('MOOSE_UP','-32,-18').split(','))
def braceup_pose(r,g,f,n):
    br=math.sin(TAU*n); goals=dict(g)
    r.move(r.pelvis,u=-14,f=-8)
    r.pitch(r.chest,-3)
    r.breath(.8*br)
    r.bow(5)
    r.neck_head(*MOOSE_UP)                 # neck raised, face tipped up, rack laid back
    r.ears(50); r.jaw(.5)
    for k in ('LF','RF'): goals[k]=fwd_goal(r,g,k,8)
    r.plant(goals)
# ---------------------------------------------------------------- RECOIL
def recoil_pose(r,g,f,n):
    k=env(f,[(1,1),(4,1),(14,.78),(19,.78)])
    r.move(r.pelvis,u=-30*k,f=-5*k)
    r.pitch(r.chest,8*k)
    r.bow(10*k)
    r.neck_head(34*k,16*k,yaw=-22*k,roll=8*k)
    r.ears(45)
    r.plant(g)
# ---------------------------------------------------------------- STAGGER
def stagger_pose(r,g,f,n):
    br=math.sin(TAU*n)*.6
    r.move(r.pelvis,u=-18,f=-8)
    r.pitch(r.chest,7); r.yaw(r.chest,-10)
    r.breath(br)
    r.bow(7)
    r.neck_head(30,14,yaw=-40,roll=10)
    r.ears(45)
    r.plant(g)
# ---------------------------------------------------------------- SPLAY (one rigid pose)
SPLAY_FRONT=tuple(float(v) for v in os.environ.get('SPLAY_FRONT','30,15,120').split(','))   # shoulder/elbow/knee fold
SPLAY_HIND=tuple(float(v) for v in os.environ.get('SPLAY_HIND','68,72,72').split(','))     # hip/stifle/hock fold
def splay_pose(r,g,f,n):
    br=math.sin(TAU*n)
    r.pitch(r.spine[0],-5); r.pitch(r.chest,-6)
    r.breath(1.2*br)
    r.neck_head(-22,-4); r.jaw(.6); r.ears(45)
    # reactions.py (free rig): upper -30, mid -15, lower +120 / thigh -68, shin +72, cannon -72,
    # i.e. per joint: front upper swung FORWARD (-pitch), elbow and knee folded; hind thigh forward,
    # stifle and hock folded. Stated as folds so the sign comes from the measured FOLD table.
    fs,fe,fk=SPLAY_FRONT; hh,hs,hk=SPLAY_HIND
    for s,b in zip((1,-1),r.front('upper')): r.pitch(b,-fs); r.roll(b,s*6)
    for b in r.front('mid'): r.pitch(b,-fe)
    for b in r.front('lower'): r.fold(b,'front','lower',fk)
    for s,b in zip((1,-1),r.hind('upper')): r.fold(b,'hind','upper',hh); r.roll(b,s*6)
    for b in r.hind('mid'): r.fold(b,'hind','mid',hs)
    for b in r.hind('lower'): r.fold(b,'hind','lower',hk)
    if r.tail: r.pitch(r.tail[0],-20)

def brace(): held('Brace',61,brace_pose)
def braceup(): held('BraceUp',61,braceup_pose)
def recoil(): held('Recoil',19,recoil_pose)
def stagger(): held('Stagger',36,stagger_pose)
def splay(): held('Splay',61,splay_pose)

# ---------------------------------------------------------------- DOWN
def lying_pose(arm,idle,r):
    """the pack's LyingBreathing frame 1 (paid rig) / the free pack's knockout end (free rig), with the
    root's motion folded into the pelvis so the root can stay pinned, travel and heading removed"""
    if KEY=='moose_paid':
        act=[a for a in bpy.data.actions if a.name.split('|')[-1]=='LyingBreathing'][0]; bones_only(act); frame=1
    else:
        bpy.ops.import_scene.fbx(filepath=os.path.dirname(RIGS[KEY]['file'])+'/Death_Stand_R01.FBX',automatic_bone_orientation=False)
        src=[o for o in bpy.data.objects if o.type=='ARMATURE' and o!=arm][0]; act=src.animation_data.action
        frame=int(act.frame_range[1]); bpy.data.objects.remove(src,do_unlink=True)
    arm.animation_data.action=act
    try: arm.animation_data.action_slot=act.slots[0]
    except Exception: pass
    bpy.context.scene.frame_set(frame); bpy.context.view_layer.update()
    pel=arm.pose.bones[r.pelvis].matrix.copy()
    lie={pb.name:(pb.location.copy(),pb.rotation_quaternion.copy()) for pb in arm.pose.bones}
    arm.animation_data.action=None
    apply_pose(arm,lie); r.pin_root(idle)
    # heading: turn the lying body so its pelvis->chest line points along fwd (horizontally);
    # travel: put the pelvis back over its idle spot (keep the lying height)
    apply_pose(arm,{n:v for n,v in idle.items() if n==r.root}); bpy.context.view_layer.update()
    arm.pose.bones[r.pelvis].matrix=pel; bpy.context.view_layer.update()
    body=r.pos(r.chest)-r.pos(r.pelvis); body-=r.U*body.dot(r.U); body.normalize()
    ang=math.degrees(math.atan2(body.cross(r.F).dot(r.U),body.dot(r.F)))   # turns body onto fwd
    rot_about(arm,r.pelvis,tuple(r.U),ang,r.pos(r.pelvis))
    snapshot=sample_now(arm)
    apply_pose(arm,idle); p0=r.pos(r.pelvis)
    apply_pose(arm,snapshot); p1=r.pos(r.pelvis); d=p0-p1; d-=r.U*d.dot(r.U)
    move_arm(arm,r.pelvis,tuple(d))
    ground(arm,idle,r)
    return sample_now(arm)
def lows(arm):
    """lowest point (world metres) of the skinned body and of the rigid meshes (antlers), or None
    when the rig file has no mesh (the free clips)"""
    dg=bpy.context.evaluated_depsgraph_get(); body=rigid=None
    for o in bpy.data.objects:
        if o.type!='MESH' or (o.parent!=arm): continue
        e=o.evaluated_get(dg); me=e.to_mesh(); z=min((e.matrix_world@v.co).z for v in me.vertices); e.to_mesh_clear()
        if o.parent_type=='BONE': rigid=z if rigid is None else min(rigid,z)
        else: body=z if body is None else min(body,z)
    return body,rigid
def ground(arm,idle,r):
    """lying: the body rests ON the ground (as low as the idle's hooves), and the head turns up off
    the ground until the rigid rack no longer passes through it (the pack's take buries it ~30 cm)"""
    cur=sample_now(arm); apply_pose(arm,idle); bpy.context.view_layer.update(); g0,_=lows(arm)
    apply_pose(arm,cur); b,rk=lows(arm)
    if b is None: return
    per=1/(arm.matrix_world.to_3x3()@r.U).length            # armature units per metre
    move_arm(arm,r.pelvis,tuple(r.U*((g0-b)*per)))
    tries=[(r.neck,'yaw',-3),(r.neck,'pitch',-3),([r.head],'roll',3),([r.head],'roll',-3)]
    for _ in range(24):
        b,rk=lows(arm)
        if rk is None or rk>=g0-.01: break
        best=None
        for bones,kind,deg in tries:
            keep=sample_now(arm)
            for bn in bones: getattr(r,kind)(bn,deg/len(bones) if len(bones)>1 else deg)
            nb,nrk=lows(arm); apply_pose(arm,keep); bpy.context.view_layer.update()
            if nb is not None and nb<g0-.03: continue                   # don't push the head into the ground
            if best is None or nrk>best[0]: best=(nrk,bones,kind,deg)
        if best is None or best[0]<=rk+1e-4: break
        _,bones,kind,deg=best
        for bn in bones: getattr(r,kind)(bn,deg/len(bones) if len(bones)>1 else deg)
    b,rk=lows(arm); print('  down: body low %.3f m, rack low %s m (idle ground %.3f)'%(b,None if rk is None else round(rk,3),g0))
def sample_now(arm):
    bpy.context.view_layer.update()
    return {pb.name:(pb.location.copy(),pb.rotation_quaternion.copy()) for pb in arm.pose.bones}
def down():
    arm,idle,r=begin('Down'); lie=lying_pose(arm,idle,r)
    arm.animation_data.action=bpy.data.actions['Down']
    END=61
    for f in range(1,END+1):
        apply_pose(arm,lie)
        br=.5-.5*math.cos(TAU*(f-1)/(END-1))           # one slow breath, nothing else moves
        for b in r.spine[1:]+[r.chest]: lrot(arm,b,(1,0,0),1.0*br)
        r.pin_root(idle); key_all(arm,f)
    export(arm,OUT+'Down.FBX',1,END); print(KEY,'Down',END,'->',OUT+'Down.FBX')
def lrot(arm,bone,axis,deg):
    pb=arm.pose.bones[bone]; pb.rotation_quaternion=pb.rotation_quaternion@Q(V(axis),math.radians(deg))
    bpy.context.view_layer.update()

for name,fn in (('brace',brace),('braceup',braceup),('recoil',recoil),('stagger',stagger),('splay',splay),('down',down)):
    if name in ONLY: fn()
