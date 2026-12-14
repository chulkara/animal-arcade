# Moose Technique / Power / Special strikes keyed on the pack rig (our own animation).
# Armature space: +Y up, +Z forward (muzzle), +X the moose's left. Frame = 1 + ms*0.03 (30 fps);
# lengths and contacts match MOOSE_CONTACT / AUTHORED_LENGTH (T 1300/680, P 1840/1220, S 2280/1330).
import sys,os,math; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from lib import *
REPO=os.path.abspath(os.path.join(HERE,'..','..')); D=REPO+'/assets/models/moose/clips/'
X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
NECK=(('RigNeck1',.4),('RigNeck2',.3),('RigNeck3',.3))
LEGS={'LF':['RigLFLeg3','RigLFLeg2','RigLFLeg1'],'RF':['RigRFLeg3','RigRFLeg2','RigRFLeg1'],
      'LB':['RigLBLeg3','RigLBLeg2','RigLBLeg1'],'RB':['RigRBLeg3','RigRBLeg2','RigRBLeg1']}
ANK={k:'Rig%sLegAnkle'%k for k in LEGS}
def sample(clip,n):
    arm=setup(None,D+clip); fr=arm.animation_data.action.frame_range; N=int(fr[1]-fr[0])
    return [sample_base(arm,int(fr[0])+min(i,N)) for i in range(n)],N
def fresh(name):
    arm=setup(None,D+'Stand_Idle_01.FBX'); arm.animation_data.action=None; start_action(arm,name); return arm
def neck(arm,axis,deg):
    for b,s in NECK: rot_arm(arm,b,axis,deg*s)
def ears(arm,deg):
    rot_arm(arm,'RigLEar1',X,deg); rot_arm(arm,'RigREar1',X,deg)
def plant(arm,legs,ground,shift=None):
    for k in legs:
        t=ground[k].copy()
        if shift: t+=V(shift.get(k,(0,0,0)))
        ccd(arm,LEGS[k],ANK[k],t)
idle,_=sample('Stand_Idle_01.FBX',80)
jump,JN=sample('JumpStand.FBX',60)

# ---------------- TECHNIQUE: cross-antler sweep (wind left, sweep low through to the right) ----------
def technique():
    arm=fresh('Antler_Sweep'); END=40; C=21.4
    for f in range(1,END+1):
        apply_pose(arm,idle[f]); g={k:pos(arm,ANK[k]) for k in LEGS}
        dip=env(f,[(1,0),(13,-6),(C,-9),(C+4,-7),(32,-2),(END,0)])
        move_arm(arm,'RigPelvis',(0,dip,0))
        tw=env(f,[(1,0),(7,5),(13,9),(C-2,-4),(C+2,-10),(30,-4),(END,0)])     # chest twist (yaw)
        rot_arm(arm,'RigChest',Y,tw*.6); rot_arm(arm,'RigSpine1',Y,tw*.4)
        ny=env(f,[(1,0),(7,12),(13,26),(C-3,4),(C+2,-30),(C+6,-26),(31,-8),(END,0)])
        hy=env(f,[(1,0),(7,14),(13,24),(C-3,0),(C+2,-32),(C+6,-26),(31,-8),(END,0)])
        hp=env(f,[(1,0),(7,10),(13,20),(C,24),(C+5,18),(31,6),(END,0)])          # head down (antlers low)
        hr=env(f,[(1,0),(13,-16),(C-2,4),(C+2,20),(C+6,16),(31,4),(END,0)])       # roll = tilt the rack
        neck(arm,X,hp*.6); neck(arm,Y,ny)
        rot_arm(arm,'RigHead',Y,hy); rot_arm(arm,'RigHead',X,hp*.5)
        rot_arm(arm,'RigHead',Z,hr)
        ears(arm,env(f,[(1,0),(8,-30),(C+6,-30),(34,0),(END,0)]))
        plant(arm,LEGS,g)
        key_all(arm,f)
    export(arm,D+'Antler_Sweep.FBX',1,END); print('T',END)

# ---------------- POWER: rear up on the hind legs, forelegs folded, two-hoof slam ----------------
def power():
    arm=fresh('Rear_Stomp'); END=56; C=37.6
    for f in range(1,END+1):
        apply_pose(arm,idle[f]); g={k:pos(arm,ANK[k]) for k in LEGS}
        sink=env(f,[(1,0),(7,-6),(12,-12),(17,-4),(20,0),(C-1,0),(C+1,-10),(44,-7),(50,-2),(END,0)])
        rear=env(f,[(1,0),(12,0),(20,-22),(26,-38),(29,-36),(33,-18),(C,0),(END,0)])
        move_arm(arm,'RigPelvis',(0,sink+rear*.35,rear*-.2))     # sit back onto the hocks as it rears
        rot_about(arm,'RigPelvis',X,rear,pos(arm,'RigPelvis'))     # pivot at the hips; IK keeps the hind hooves
        # forelegs: fold at the carpus in the air, reach forward, strike the ground on the contact
        fold=env(f,[(1,0),(14,0),(20,55),(26,85),(30,70),(33,20),(C-1,0),(END,0)])
        reach=env(f,[(1,0),(16,0),(22,-25),(28,-30),(32,-40),(C-1,-10),(C,0),(END,0)])
        for s in ('L','R'):
            o=4 if s=='L' else -4
            rot_arm(arm,'Rig%sFLeg1'%s,X,reach+o)
            rot_arm(arm,'Rig%sFLeg2'%s,X,-fold*.35)
            rot_arm(arm,'Rig%sFLeg3'%s,X,fold)
            rot_arm(arm,'Rig%sFLegAnkle'%s,X,fold*.5)
        hp=env(f,[(1,0),(10,10),(16,-6),(26,-22),(31,-6),(C-2,6),(C+1,28),(44,20),(50,6),(END,0)])
        neck(arm,X,hp*.6); rot_arm(arm,'RigHead',X,hp*.6)
        rot_arm(arm,'RigChest',X,env(f,[(1,0),(10,4),(26,-6),(C,5),(44,3),(END,0)]))
        ears(arm,env(f,[(1,0),(10,-25),(C+6,-30),(50,0),(END,0)]))
        plant(arm,['LB','RB'],g)
        w=env(f,[(1,1),(12,1),(16,0),(C-2,0),(C,1),(END,1)])          # front hooves on the ground
        if w>.001:
            fwd=env(f,[(1,0),(16,0),(C-2,14),(END,0)])
            for k in ('LF','RF'):
                cur=pos(arm,ANK[k]); t=g[k]+V((0,0,fwd)); t=cur.lerp(t,w)
                ccd(arm,LEGS[k],ANK[k],t)
        key_all(arm,f)
    export(arm,D+'Rear_Stomp.FBX',1,END); print('P',END)

# ---------------- SPECIAL: the pack's own JumpStand leap, in place, retimed, antlers driven down -------
def special():
    arm=fresh('Leap_Drive'); END=69; C=40.9
    MAP=[(1,1),(9,10),(14,13),(21,18),(32,26),(C,32.5),(47,36),(52,40),(60,50),(END,57)]
    p0=jump[0]['RigPelvis'][0]
    for f in range(1,END+1):
        jf=env(f,MAP)                       # source frame (fractional)
        a=jump[min(int(jf)-1,JN)]; b=jump[min(int(jf),JN)]; u=jf-int(jf)
        pose={n:(a[n][0].lerp(b[n][0],u),a[n][1].slerp(b[n][1],u)) for n in a}
        pose['RigRoot']=idle[1]['RigRoot']   # the source walks RigRoot 2.8 m forward: the film's
        apply_pose(arm,pose)                  # contact placement measured it as the antler tip
        # strip the source's forward root motion (the film carries travel); its own flight stays,
        # so take-off and landing keep the hooves on the dirt
        # and a lower arc, so it comes down onto the victim instead of sailing over it
        world=pos(arm,'RigPelvis'); dy=world.y-112.0
        k=env(f,[(1,1),(14,1),(21,.6),(32,.55),(C,.62),(47,1),(END,1)])
        move_arm(arm,'RigPelvis',(-world.x,-(dy*(1-k)) if dy>0 else 0,-(world.z+63.7)))
        # soften the dive: the source pitches 50° nose-down as it comes in; level it to <= 20°
        # through the contact, then hand back to the source for its own landing
        v=pos(arm,'RigNeck1')-pos(arm,'RigPelvis'); pitch=math.degrees(math.atan2(-v.y,v.z))
        w=env(f,[(1,1),(C+2,1),(49,0),(END,0)])
        if pitch>20 and w>0: rot_about(arm,'RigPelvis',X,-(pitch-20)*w,pos(arm,'RigPelvis'))
        hd=env(f,[(1,0),(28,0),(34,5),(C,10),(C+4,6),(52,2),(60,0),(END,0)])    # antlers forward/down
        neck(arm,X,hd*.5); rot_arm(arm,'RigHead',X,hd*.6)
        ears(arm,env(f,[(1,0),(10,-25),(C+6,-30),(58,0),(END,0)]))
        key_all(arm,f)
    export(arm,D+'Leap_Drive.FBX',1,END); print('S',END)

which=sys.argv[1:] or ['T','P','S']
if 'T' in which: technique()
if 'P' in which: power()
if 'S' in which: special()
