# Blender (bpy) helpers for keying clips on the pack rigs. Run: python3 tools/blender/roar.py (needs `pip install bpy`).
import bpy, math, mathutils as mu
M=mu.Matrix; V=mu.Vector; Q=mu.Quaternion
def setup(base, clip=None, fps=30):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=clip or base, automatic_bone_orientation=False)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    sc=bpy.context.scene; sc.render.fps=fps
    return arm
def start_action(arm,name):
    arm.animation_data_create()
    act=bpy.data.actions.new(name); arm.animation_data.action=act
    for pb in arm.pose.bones: pb.rotation_mode='QUATERNION'
    return act
def sample_base(arm,frame):
    """pose from the imported clip at a frame (to start from idle)"""
    bpy.context.scene.frame_set(frame)
    return {pb.name:(pb.location.copy(),pb.rotation_quaternion.copy()) for pb in arm.pose.bones}
def apply_pose(arm,pose):
    for n,(l,q) in pose.items():
        pb=arm.pose.bones[n]; pb.location=l; pb.rotation_quaternion=q
def rot_arm(arm,bone,axis,deg):
    """rotate a pose bone about an ARMATURE-space axis through its head"""
    pb=arm.pose.bones[bone]
    bpy.context.view_layer.update()
    m=pb.matrix.copy(); head=m.to_translation()
    R=M.Rotation(math.radians(deg),4,V(axis))
    pb.matrix=M.Translation(head)@R@M.Translation(-head)@m
    bpy.context.view_layer.update()
def move_arm(arm,bone,delta):
    pb=arm.pose.bones[bone]; bpy.context.view_layer.update()
    m=pb.matrix.copy(); m.translation=m.translation+V(delta); pb.matrix=m; bpy.context.view_layer.update()
def key_all(arm,frame):
    for pb in arm.pose.bones:
        pb.keyframe_insert('rotation_quaternion',frame=frame); pb.keyframe_insert('location',frame=frame)
def export(arm,path,f0,f1):
    sc=bpy.context.scene; sc.frame_start=f0; sc.frame_end=f1
    for o in bpy.data.objects: o.select_set(o==arm)
    bpy.context.view_layer.objects.active=arm
    bpy.ops.export_scene.fbx(filepath=path,use_selection=True,object_types={'ARMATURE'},add_leaf_bones=False,
        bake_anim=True,bake_anim_use_all_actions=False,bake_anim_use_nla_strips=False,bake_anim_force_startend_keying=True,
        bake_anim_simplify_factor=0,armature_nodetype='NULL',primary_bone_axis='Y',secondary_bone_axis='X')
def ease(u): u=max(0,min(1,u)); return u*u*(3-2*u)
def pos(arm,bone):
    bpy.context.view_layer.update(); return arm.pose.bones[bone].head.copy()
def rot_about(arm,bone,axis,deg,pivot):
    """rotate a pose bone (and so its children) about an ARMATURE-space axis through a point"""
    pb=arm.pose.bones[bone]; bpy.context.view_layer.update()
    p=V(pivot); R=M.Rotation(math.radians(deg),4,V(axis))
    pb.matrix=M.Translation(p)@R@M.Translation(-p)@pb.matrix.copy(); bpy.context.view_layer.update()
def ccd(arm,chain,eff,target,axis=(1,0,0),iters=12,keep=True):
    """planar CCD IK: rotate chain bones (nearest the effector first) about one armature axis
    until eff's head reaches target; keep=True restores the effector's own orientation"""
    a=V(axis).normalized(); t=V(target)
    bpy.context.view_layer.update(); er=arm.pose.bones[eff].matrix.to_quaternion()
    for _ in range(iters):
        for b in chain:
            h=pos(arm,b); e=pos(arm,eff)
            v1=e-h; v2=t-h; v1-=a*v1.dot(a); v2-=a*v2.dot(a)
            if v1.length<1e-3 or v2.length<1e-3: continue
            ang=math.atan2(a.dot(v1.cross(v2)),v1.dot(v2))
            rot_arm(arm,b,axis,math.degrees(ang)*.8)
        if (pos(arm,eff)-t).length<.3: break
    if keep:
        pb=arm.pose.bones[eff]; h=pos(arm,eff)
        pb.matrix=M.Translation(h)@er.to_matrix().to_4x4(); bpy.context.view_layer.update()
def env(f,keys):
    """eased piecewise curve through (frame,value) keys"""
    if f<=keys[0][0]: return keys[0][1]
    for (f0,v0),(f1,v1) in zip(keys,keys[1:]):
        if f0<=f<=f1: return v0+(v1-v0)*ease((f-f0)/max(1e-6,f1-f0))
    return keys[-1][1]

# ---------------------------------------------------------------- rig-aware layer (2026-12-18)
# The helpers above take raw ARMATURE-space axes, which differ per rig (the free packs are +Y up /
# +Z muzzle; the paid WildMesh moose is +Z up / -Y muzzle). `Rig` states poses in SEMANTIC axes
# (left / up / fwd, see rig_table.py) and semantic bones, and turns them into the calls above, so one
# pose intent keys the same on every rig. Existing scripts keep using the raw helpers unchanged.
def setup_rig(key):
    """import a rig from rig_table and return (arm, idle pose dict); the armature is left with no action"""
    from rig_table import RIGS
    T=RIGS[key]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=T['file'],automatic_bone_orientation=False)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    sc=bpy.context.scene; sc.render.fps=30
    if T['idle'][0]=='action':
        act=[a for a in bpy.data.actions if a.name.split('|')[-1]==T['idle'][1]][0]
        bones_only(act); arm.animation_data_create(); arm.animation_data.action=act
        try: arm.animation_data.action_slot=act.slots[0]
        except Exception: pass
        frame=T['idle'][2]
    else: frame=int(arm.animation_data.action.frame_range[0])
    for pb in arm.pose.bones: pb.rotation_mode='QUATERNION'
    idle=sample_base(arm,frame)
    arm.animation_data.action=None
    return arm,idle
def bones_only(act):
    """drop an action's armature-OBJECT channels (FBX takes carry them; we key bones only)"""
    for layer in act.layers:
        for strip in layer.strips:
            for cb in strip.channelbags:
                for fc in [fc for fc in cb.fcurves if not fc.data_path.startswith('pose.bones')]: cb.fcurves.remove(fc)
class Rig:
    """semantic view of an armature: r=Rig(arm,'moose_paid'); r.pitch(r.head,-20) lifts the head on any rig.
    PITCH + = nose / bone tip down, YAW + = turn left, ROLL + = top to the right (rig_table.py)."""
    def __init__(self,arm,key):
        from rig_table import RIGS,FOLD
        self.arm=arm; self.key=key; self.T=T=RIGS[key]; self.FOLD=FOLD
        self.L=V(T['axes']['left']); self.U=V(T['axes']['up']); self.F=V(T['axes']['fwd'])
        self.k=T['ref_hip']/RIGS['moose_free']['ref_hip']     # size vs the free moose (offset units)
        self.root,self.pelvis,self.chest,self.head,self.jaw_bone=T['root'],T['pelvis'],T['chest'],T['head'],T['jaw']
        self.spine=T['spine']; self.neck=T['neck']; self.tail=T['tail']; self.ears_=T['ears']
        self.legs=T['legs']
        self.neck_bias=(0.0,0.0)   # (neck, head) pitch added by neck_head (set by a calibration)
        self.noplant=False         # skip IK planting (cheap evaluations while calibrating)
    def has(self,b): return bool(b) and b in self.arm.pose.bones
    def vec(self,l=0,u=0,f=0): return self.L*l+self.U*u+self.F*f
    def leg(self,k,part): return self.legs[k][part]
    def chain(self,k):
        """IK chain for a leg, effector first-nearest order as ccd() wants: lower, mid, upper"""
        L=self.legs[k]; return [b for b in (L['lower'],L['mid'],L['upper']) if b]
    def foot(self,k): return self.legs[k]['foot']
    def front(self,part): return [self.legs[k][part] for k in ('LF','RF')]
    def hind(self,part): return [self.legs[k][part] for k in ('LB','RB')]
    # rotations about the semantic axes (through the bone's head)
    def pitch(self,b,deg):
        if deg and self.has(b): rot_arm(self.arm,b,self.L,deg)
    def yaw(self,b,deg):
        if deg and self.has(b): rot_arm(self.arm,b,self.U,deg)
    def roll(self,b,deg):
        if deg and self.has(b): rot_arm(self.arm,b,self.F,deg)
    def fold(self,b,end,part,deg):
        """close (deg>0) or open a leg joint by deg, whatever the rig's sign"""
        self.pitch(b,self.FOLD[end][part]*deg)
    def pitch_about(self,b,deg,pivot): rot_about(self.arm,b,self.L,deg,pivot)
    def roll_about(self,b,deg,pivot): rot_about(self.arm,b,self.F,deg,pivot)
    def move(self,b,l=0,u=0,f=0):
        """translate a bone by an offset written in FREE-MOOSE units (scaled to this rig's size)"""
        move_arm(self.arm,b,tuple(self.vec(l,u,f)*self.k))
    def pos(self,b): return pos(self.arm,b)
    def feet(self): return {k:pos(self.arm,self.foot(k)) for k in self.legs}
    def plant(self,goals,legs=None):
        if self.noplant: return
        for k in self.legs:
            if legs is None or k in legs: ccd(self.arm,self.chain(k),self.foot(k),goals[k],axis=tuple(self.L))
    def hip_mid(self): return (pos(self.arm,self.legs['LB']['upper'])+pos(self.arm,self.legs['RB']['upper']))*.5
    def neck_head(self,neck,hd,yaw=0,roll=0):
        """neck pitched by `neck` over all its bones (+ = down), the head by `hd` on top (+ = nose down)"""
        n=len(self.neck); neck+=self.neck_bias[0]; hd+=self.neck_bias[1]
        for b in self.neck: self.pitch(b,neck/n)
        if yaw:
            for b in self.neck: self.yaw(b,yaw*.5/n)
        self.pitch(self.head,hd)
        if yaw: self.yaw(self.head,yaw*.5)
        if roll: self.roll(self.head,roll)
    def jaw(self,k):
        """open the jaw by k x the rig's jaw_max (degrees)"""
        self.pitch(self.jaw_bone,self.T['jaw_max']*k)
    def ears(self,deg):
        """pin the ears BACK by deg: each ear root swings toward -fwd about its own perpendicular, so
        upright ears (free pack) and sideways ears (paid moose) both lay back"""
        for e in self.ears_:
            if not self.has(e): continue
            bpy.context.view_layer.update(); pb=self.arm.pose.bones[e]
            d=(pb.tail-pb.head).normalized()
            kids=[c for c in pb.children]
            if kids: d=(kids[0].head-pb.head).normalized() if (kids[0].head-pb.head).length>1e-4 else d
            ax=d.cross(-self.F)
            if ax.length<1e-3: continue
            rot_arm(self.arm,e,tuple(ax.normalized()),abs(deg))
    def breath(self,k): self.pitch(self.chest,-k)
    def head_metrics(self):
        """(head joint height, head joint reach) above/ahead of the hips in hip heights, muzzle elevation deg"""
        hip=self.hip_mid(); hj=self.pos(self.head); m=self.pos(self.T['muzzle'])-hj
        return ((hj-hip).dot(self.U)/self.T['ref_hip'],(hj-hip).dot(self.F)/self.T['ref_hip'],
                math.degrees(math.atan2(m.dot(self.U),m.dot(self.F))))
    def bow(self,deg):
        """legs bowed out sideways (upper bones swung out about the body's length)"""
        for s,b in zip((1,-1),self.front('upper')): self.roll(b,s*deg)
        for s,b in zip((1,-1),self.hind('upper')): self.roll(b,s*deg)
    def pin_root(self,idle):
        if self.has(self.root):
            pb=self.arm.pose.bones[self.root]; pb.location=idle[self.root][0].copy(); pb.rotation_quaternion=idle[self.root][1].copy()
            bpy.context.view_layer.update()
