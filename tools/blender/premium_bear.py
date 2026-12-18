# Premium Bear build (WildMesh 3D "SK_Bear", bought by the user under the WildMesh Standard License).
# The license FORBIDS redistributing the model or anything made from it, and the repo is PUBLIC:
# everything this script writes goes ONLY to private-assets/wildmesh/bear/ (git-ignored). This
# script itself is ours (it contains no model data).
#
#   python3 tools/blender/premium_bear.py [path/to/SK_Bear.fbx]
#
# What it makes (private-assets/wildmesh/bear/):
#  - SK_Bear_Ark.fbx  the paid mesh skinned to the FREE pack bear's armature (same bone names, same
#    rest pose to 3e-6 m; verified below), exported like the free base (Bear_Animated empty ->
#    RigRoot armature as a NULL), so every clip and every bone/jaw/contact rule in the game works
#    unchanged. One skinned mesh, two materials in this order: MI_MAT-Bear_01 (body, eyes, claws, a
#    real mouth with palate, tongue and teeth) then MI_MAT-Bear_Fur_01 (8,346 fur cards). The fur cards take
#    their colour from T_Bear_Body.png (UV 0) and their strand cut-out from a second UV set (FurUV,
#    the cards' shared strand rect stretched to 0..1, root at v=0) into our own strand mask.
#  - T_Bear_Body.png  copied from the pack (the pack's T_Bear_Fur.png strand mask was not supplied).
#  - Ark_Fur_Strands.png  OUR strand cut-out (generated here; no pack data in it).
#  - clips/WM_<take>.FBX  each wanted take baked onto the free armature, armature only, RigRoot
#    pinned (the takes carry no root motion anyway), at the pack's 24 fps.
#  - manifest.json  base, textures, material bindings, clips (game key -> file) + per-clip info.
import sys,os,json,math,shutil
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy, mathutils as mu
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
OUT=os.path.join(REPO,'private-assets','wildmesh','bear'); CLIPS=os.path.join(OUT,'clips')
SRC=next((a for a in sys.argv[1:] if a.lower().endswith('.fbx')),
    "/mnt/user-data/uploads/Downloads/Noah's Arkade/extracted/100 MODELS - WildMesh3D/Realistic Animals/Bear/SK_Bear.fbx")
TEX=os.path.join(os.path.dirname(SRC),'Textures','T_Bear_Body.png')
FREE=os.path.join(REPO,'assets','models','bear','Bear Animated.fbx')
# game key -> pack take (ELITE variants where the pack has one)
TAKES={'roarQuad':'Performance_Roar','roarStand':'Performance_RoarStandupELITE','swingClaws':'Performance_SwingClaws',
       'knockDown':'Attack_KnockDownELITE','knockDownBite':'Attack_KnockDownBiteELITE','melee4':'Attack_Melee4ComboELITE',
       'meleeLeft':'Attack_MeleeLeftELITE','swingForward':'Attack_SwingForwardELITE','biteForward':'Attack_BiteForwardELITE',
       'jumpDown':'Attack_JumpDownELITE','getupR02':'Getup_Stand_R02','hitSitting':'Hit_Sitting_F01',
       'jumpStart':'Jump_start','jumpLoop':'Jump_loop','jumpEnd':'Jump_end','retreat':'Retreat'}
DIGITS=('RigLBLegDigit11','RigRBLegDigit11','RigLFLegDigit11','RigRFLegDigit11')
assert os.path.realpath(OUT).startswith(os.path.realpath(os.path.join(REPO,'private-assets'))+os.sep)
os.makedirs(CLIPS,exist_ok=True)

def imp(p):
    bpy.ops.import_scene.fbx(filepath=p,automatic_bone_orientation=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
imp(FREE)
free=bpy.data.objects['RigRoot']; root=bpy.data.objects['Bear_Animated']
for o in [o for o in bpy.data.objects if o.type=='MESH']: bpy.data.objects.remove(o,do_unlink=True)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
if free.animation_data: free.animation_data_clear()
def rest(arm):
    for pb in arm.pose.bones:
        pb.rotation_mode='QUATERNION'; pb.location=(0,0,0); pb.rotation_quaternion=(1,0,0,0); pb.scale=(1,1,1)
    bpy.context.view_layer.update()
rest(free)
imp(SRC)
fps=bpy.context.scene.render.fps
prem=next(o for o in bpy.data.objects if o.type=='ARMATURE' and o!=free)
mesh=next(o for o in bpy.data.objects if o.type=='MESH' and o.parent==prem)
# ---- same skeleton? (positions must match; the toe bones' rolls differ a few degrees) ----
worst=0
for b in free.data.bones:
    q=prem.data.bones[b.name]
    worst=max(worst,((free.matrix_world@b.matrix_local).translation-(prem.matrix_world@q.matrix_local).translation).length)
assert worst<1e-4,'premium rest pose differs from the free rig by %.5f m'%worst
print('rest pose match: max %.2e m'%worst)

# ---- the takes, baked onto the free armature (before the mesh moves) ----
prem.animation_data_create(); free.animation_data_create()
sc=bpy.context.scene
fwd=None
def wpos(arm,b,tail=False):
    pb=arm.pose.bones[b]; return arm.matrix_world@(pb.tail if tail else pb.head)
info={}
for key,take in TAKES.items():
    src=next(a for a in bpy.data.actions if a.name.split('|')[-1]==take)
    prem.animation_data.action=src
    if getattr(src,'slots',None): prem.animation_data.action_slot=src.slots[0]
    f0,f1=(int(round(x)) for x in src.frame_range)
    act=bpy.data.actions.new('WM_'+take); free.animation_data.action=act
    rest(prem); rest(free)
    if fwd is None:
        sc.frame_set(f0); h=wpos(free,'RigHead'); p=wpos(free,'RigPelvis'); fwd=mu.Vector((h.x-p.x,h.y-p.y,0)).normalized()
    reach=[];jaw=[];travel=0
    for f in range(f0,f1+1):
        sc.frame_set(f)
        for pb in free.pose.bones:
            s=prem.pose.bones[pb.name]
            loc,rot,_=s.matrix_basis.decompose(); pb.location=loc; pb.rotation_quaternion=rot; pb.scale=(1,1,1)
        bpy.context.view_layer.update()
        for d in DIGITS:   # match the toes' world orientation exactly (their rest rolls differ)
            free.pose.bones[d].matrix=prem.pose.bones[d].matrix.copy()
        bpy.context.view_layer.update()
        for pb in free.pose.bones:
            pb.keyframe_insert('rotation_quaternion',frame=f); pb.keyframe_insert('location',frame=f)
        # contact metrics in world metres along the bear's facing
        pts={n:wpos(free,n) for n in ('RigLFLegDigit11','RigRFLegDigit11','RigHead')}
        pts['jawTip']=wpos(free,'RigJaw',True)
        reach.append({n:round(v.dot(fwd),4) for n,v in pts.items()})
        jaw.append(math.degrees(free.pose.bones['RigJaw'].matrix_basis.to_quaternion().angle))
        pv=wpos(free,'RigPelvis')
        if f==f0: p0=pv
        travel=max(travel,abs((pv-p0).dot(fwd)))
    sc.frame_start=f0; sc.frame_end=f1
    for o in bpy.data.objects: o.select_set(o==free)
    bpy.context.view_layer.objects.active=free
    path=os.path.join(CLIPS,'WM_%s.FBX'%take)
    bpy.ops.export_scene.fbx(filepath=path,use_selection=True,object_types={'ARMATURE'},add_leaf_bones=False,
        bake_anim=True,bake_anim_use_all_actions=False,bake_anim_use_nla_strips=False,bake_anim_force_startend_keying=True,
        bake_anim_simplify_factor=0,armature_nodetype='NULL',primary_bone_axis='Y',secondary_bone_axis='X')
    # contact = the frame of furthest reach (front paws, head or jaw tip) past the first frame's
    lead=[max(r.values())-max(reach[0].values()) for r in reach]
    c=max(range(len(lead)),key=lambda i:lead[i]); who=max(reach[c],key=reach[c].get)
    j=max(range(len(jaw)),key=lambda i:jaw[i])
    info[key]=dict(take=take,file='clips/WM_%s.FBX'%take,frames=f1-f0+1,fps=fps,seconds=round((f1-f0+1)/fps,3),
        # three.js times: frame f sits at f/fps (as in every Blender-exported clip here)
        contactFrame=c+1,contactMs=round((c+1)*1000/fps),contactBy=who,reach=round(lead[c],3),
        jawMaxFrame=j+1,jawMaxMs=round((j+1)*1000/fps),jawMaxDeg=round(jaw[j],1),pelvisTravel=round(travel,3))
    print(key,info[key])
    free.animation_data.action=None
rest(free)

# ---- the mesh onto the free armature ----
mw=mesh.matrix_world.copy()
mesh.parent=free; mesh.matrix_world=mw
for m in mesh.modifiers:
    if m.type=='ARMATURE': m.object=free
bpy.data.objects.remove(prem,do_unlink=True)
me=mesh.data
# fur cards (material 0 in the pack): their second UV set holds one shared strand rect -> FurUV 0..1 (root at v=0)
ex=me.uv_layers['EXTRAUV0']; fur_loops=[li for p in me.polygons if p.material_index==0 for li in p.loop_indices]
us=[ex.data[li].uv.x for li in fur_loops]; vs=[ex.data[li].uv.y for li in fur_loops]
u0,u1,v0,v1=min(us),max(us),min(vs),max(vs)
for p in me.polygons:
    for li in p.loop_indices:
        uv=ex.data[li].uv
        ex.data[li].uv=((uv.x-u0)/(u1-u0),(uv.y-v0)/(v1-v0)) if p.material_index==0 else (0,0)
ex.name='FurUV'
# each card moves as one piece with the skin under its ROOT: cards across the lip line had their
# root on the jaw and their tip on the head (or the reverse), and opening the jaw stretched them
# into long streaky fans below the mouth
# Cards rooted across the lip line (part jaw, part head) go wholly to the bigger of the two, or
# they float in the gap of an open mouth (a dark patch over the teeth).
import bmesh
bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
fl=bm.loops.layers.uv['FurUV']; dl=bm.verts.layers.deform.verify(); seen=set(); cards=lips=0
JAW=mesh.vertex_groups['RigJaw'].index; HEAD=mesh.vertex_groups['RigHead'].index
for f in bm.faces:
    if f.material_index!=0 or f.index in seen: continue
    st=[f]; seen.add(f.index); vv={}
    while st:
        g=st.pop()
        for l in g.loops: vv[l.vert]=min(vv.get(l.vert,9),l[fl].uv.y)
        for e in g.edges:
            for h in e.link_faces:
                if h.material_index==0 and h.index not in seen: seen.add(h.index); st.append(h)
    lo=min(vv.values()); roots=[v for v,y in vv.items() if y<=lo+.05]
    acc={}
    for v in roots:
        for gi,w in v[dl].items(): acc[gi]=acc.get(gi,0)+w/len(roots)
    if acc.get(JAW,0)>.05 and acc.get(HEAD,0)>.05:
        keep,drop=(JAW,HEAD) if acc[JAW]>=acc[HEAD] else (HEAD,JAW)
        acc[keep]+=acc.pop(drop); lips+=1
    tot=sum(acc.values()) or 1
    for v in vv:
        d=v[dl]; d.clear()
        for gi,w in acc.items():
            if w/tot>1e-3: d[gi]=w/tot
    cards+=1
bm.to_mesh(me); me.update(); bm.free()
print('fur cards rigid to their roots:',cards,'(lip line, one side only:',lips,')')
# no image nodes in the exported materials: the game binds its own textures by name
for mat in me.materials:
    if mat and mat.node_tree:
        for n in [n for n in mat.node_tree.nodes if n.type in ('TEX_IMAGE','NORMAL_MAP')]: mat.node_tree.nodes.remove(n)
# ONE skinned mesh (two skinned meshes make FBXLoader duplicate every shared bone as a child
# "sub-bone", and the runtime's bone layers would move only one of them). Body first (material 0),
# fur cards after it, faces sorted so each is one contiguous draw group: the loader hands the
# runtime a body-only view of the geometry for the halo/ink shells.
mats=[m for m in me.materials]; fur_i=next(i for i,m in enumerate(mats) if 'Fur' in m.name)
order=[i for i in range(len(mats)) if i!=fur_i]+[fur_i]
old=[p.material_index for p in me.polygons]
me.materials.clear()   # (resets every face to 0)
for i in order: me.materials.append(mats[i])
for p,o in zip(me.polygons,old): p.material_index=order.index(o)
for o in bpy.data.objects: o.select_set(o==mesh)
bpy.context.view_layer.objects.active=mesh
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.sort_elements(type='MATERIAL',elements={'FACE'}); bpy.ops.object.mode_set(mode='OBJECT')
mesh.name=me.name='BearPremium'
print(mesh.name,len(me.vertices),'verts',[(m.name,sum(1 for p in me.polygons if p.material_index==i)) for i,m in enumerate(me.materials)],[u.name for u in me.uv_layers])
for o in bpy.data.objects: o.select_set(o.type in ('ARMATURE','MESH','EMPTY'))
bpy.ops.export_scene.fbx(filepath=os.path.join(OUT,'SK_Bear_Ark.fbx'),use_selection=True,
    # LIMBNODE: three.js makes RigRoot a Bone, as in the free base (the runtime's root anchor
    # only latches onto a Bone called RigRoot)
    object_types={'ARMATURE','MESH','EMPTY'},add_leaf_bones=False,bake_anim=False,armature_nodetype='LIMBNODE',
    primary_bone_axis='Y',secondary_bone_axis='X',path_mode='STRIP',mesh_smooth_type='FACE')
shutil.copyfile(TEX,os.path.join(OUT,'T_Bear_Body.png'))

# ---- our own strand cut-out: tapered strands rising from a solid root band ----
from PIL import Image,ImageDraw,ImageFilter
import random
rnd=random.Random(7); W,H=256,512
im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im)
# the cards' rect is a trapezoid (narrower at the tip): keep strands inside it
def edge(v): return .03+.08*v
for i in range(70):
    x0=rnd.uniform(edge(0)+.02,1-edge(0)-.02); L=rnd.uniform(.55,1.0); sway=rnd.uniform(-.12,.12); w=rnd.uniform(3.5,7)
    pts=[]
    for k in range(13):
        t=k/12; v=t*L; x=x0+(.5-x0)*.18*t+sway*t*t
        x=min(max(x,edge(v)+.01),1-edge(v)-.01); pts.append((x*W,(1-v)*H,w*(1-t)**.8+.6))
    for (xa,ya,wa),(xb,yb,wb) in zip(pts,pts[1:]):
        r=(wa+wb)/2; d.line((xa,ya,xb,yb),fill=255,width=max(1,int(round(r)))); d.ellipse((xb-r/2,yb-r/2,xb+r/2,yb+r/2),fill=255)
d.rectangle((int(edge(0)*W),int(H*(1-.10)),int((1-edge(0))*W),H),fill=255)   # root band
im=im.filter(ImageFilter.GaussianBlur(.7))
im.save(os.path.join(OUT,'Ark_Fur_Strands.png'))

manifest=dict(id='bear',source='WildMesh 3D SK_Bear (Standard License: private, never commit or publish)',
    generator='tools/blender/premium_bear.py',base='SK_Bear_Ark.fbx',mouth='native',
    textures=dict(body='T_Bear_Body.png',furMask='Ark_Fur_Strands.png'),
    materials={'MI_MAT-Bear_01':dict(role='body',map='body'),
               'MI_MAT-Bear_Fur_01':dict(role='fur',map='body',alphaMap='furMask',alphaUv=1,alphaTest=.5,doubleSide=True)},
    clips={k:v['file'] for k,v in info.items()},clipInfo=info)
with open(os.path.join(OUT,'manifest.json'),'w') as f: json.dump(manifest,f,indent=1)
print('wrote',OUT)
