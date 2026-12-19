# Contact sheets of re-keyed clips on the PAID moose model (private: the sheets are renders of the
# paid model, so they go ONLY to $PREMIUM_MOOSE_SHEETS, default /home/claude/private-assets/premium-moose/sheets/).
# Each clip FBX is imported fresh and played on the paid model, so a sheet is also an FBX round-trip
# check of the export. Workbench (textured, studio light), 3/4 front view + side view per frame.
#
#   python3 tools/blender/premium_moose_sheet.py [Brace,Recoil,...] [clips_dir]
import sys,os,math
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy, mathutils as mu
from lib import bones_only
from rig_table import RIGS
V=mu.Vector
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
NAMES=(args[0] if args else 'Brace,BraceUp,Recoil,Stagger,Splay,Down').split(',')
CLIPS=args[1] if len(args)>1 else '/home/claude/private-assets/premium-moose/clips/'
OUT=os.path.realpath(os.environ.get('PREMIUM_MOOSE_SHEETS','/home/claude/private-assets/premium-moose/sheets/'))
assert not OUT.startswith(os.path.realpath(REPO)+os.sep),'renders of the paid model stay outside the repo'
os.makedirs(OUT,exist_ok=True)
W,H=360,270
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=RIGS['moose_paid']['file'],automatic_bone_orientation=False)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'
    sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='TEXTURE'; sh.show_shadows=True
    sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.film_transparent=False
    sc.world=bpy.data.worlds.new('w') ; sc.world.color=(.75,.8,.85)
    bpy.ops.mesh.primitive_plane_add(size=40); g=bpy.context.object
    gm=bpy.data.materials.new('g'); gm.diffuse_color=(.42,.38,.3,1); g.data.materials.append(gm)
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=28
    return arm,sc,cam
CLIP=None
def play(arm,path):
    # An armature-only clip re-imports with its frame-1 pose as REST (no bind pose in the file), so
    # its channels can't be assigned to the model's armature directly. Like three.js (which applies
    # each node's local transform), we drive the model from the clip armature's evaluated bone
    # matrices, frame by frame (see pose_from_clip).
    global CLIP
    if CLIP: bpy.data.objects.remove(CLIP,do_unlink=True)
    before=set(bpy.data.objects); acts=set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=path,automatic_bone_orientation=False)
    act=[a for a in bpy.data.actions if a not in acts][0]
    CLIP=[o for o in set(bpy.data.objects)-before if o.type=='ARMATURE'][0]; CLIP.hide_render=True
    for o in set(bpy.data.objects)-before:
        if o!=CLIP: bpy.data.objects.remove(o,do_unlink=True)
    arm.animation_data.action=None
    for pb in arm.pose.bones: pb.rotation_mode='QUATERNION'
    return act
def pose_from_clip(arm):
    bpy.context.view_layer.update()
    inv=arm.matrix_world.inverted()
    for b in arm.data.bones:                     # parents before children
        if b.name not in CLIP.pose.bones: continue
        arm.pose.bones[b.name].matrix=inv@CLIP.matrix_world@CLIP.pose.bones[b.name].matrix
        bpy.context.view_layer.update()
VIEWS=(('34',V((3.6,-4.4,1.7)),V((0,-.5,.95))),('side',V((5.6,-.4,1.2)),V((0,-.3,.95))))
LOW_VIEWS=(('34',V((3.6,-4.4,2.6)),V((0,-.5,.3))),('other side, high',V((-4.6,-.6,3.4)),V((0,-.3,.3))))   # lying poses
def shoot(arm,sc,cam,tag,frames):
    files=[]
    for f in frames:
        sc.frame_set(f)
        if CLIP: pose_from_clip(arm)
        for vn,c,t in (LOW_VIEWS if tag=='Down' else VIEWS):
            cam.location=c; cam.rotation_euler=(t-c).to_track_quat('-Z','Y').to_euler()
            p=os.path.join(OUT,'_%s_%s_f%02d.png'%(tag,vn,f)); sc.render.filepath=p
            bpy.ops.render.render(write_still=True); files.append((f,vn,p))
    return files
def sheet(tag,files):
    from PIL import Image,ImageDraw
    frames=sorted({f for f,_,_ in files}); cols=len(frames)
    im=Image.new('RGB',(W*cols,H*2+20),(30,30,30)); d=ImageDraw.Draw(im)
    for f,vn,p in files:
        x=frames.index(f)*W; y=20+(0 if vn=='34' else H)
        im.paste(Image.open(p).convert('RGB'),(x,y)); d.text((x+6,y+4),'%s f%d %s'%(tag,f,vn),fill=(255,255,0))
        os.remove(p)
    d.text((6,4),'paid moose - %s (private render, do not publish)'%tag,fill=(255,255,255))
    out=os.path.join(OUT,'sheet-%s.png'%tag); im.save(out); print('sheet',out); return out
arm,sc,cam=scene()
# idle reference
idle=[a for a in bpy.data.actions if a.name.split('|')[-1]=='Idle'][0]; bones_only(idle)
arm.animation_data_create(); arm.animation_data.action=idle
try: arm.animation_data.action_slot=idle.slots[0]
except Exception: pass
if 'Idle' in NAMES or not args: sheet('Idle',shoot(arm,sc,cam,'Idle',[1]))
for n in NAMES:
    if n=='Idle': continue
    act=play(arm,os.path.join(CLIPS,n+'.FBX')); f0,f1=map(int,act.frame_range)
    frames=sorted({f0,f0+(f1-f0)//3,f0+2*(f1-f0)//3,f1}) if f1-f0>6 else [f0,f1]
    sheet(n,shoot(arm,sc,cam,n,frames))
