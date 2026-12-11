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
