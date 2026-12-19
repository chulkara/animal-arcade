# Premium Moose build (WildMesh 3D "SK_Moose", bought by the user under the WildMesh Standard License).
# The licence FORBIDS redistributing the model or anything made from it, and the repo is PUBLIC:
# everything this script writes goes ONLY to $PREMIUM_MOOSE_DIR (default
# /home/claude/private-assets/premium-moose/wildmesh-moose/, outside any repo; it refuses a path
# inside this repo). This script itself is ours and holds no model data.
#
#   python3 tools/blender/premium_moose.py [path/to/SK_Moose.fbx]
#
# Approach (docs/premium-moose-rig.md "Re-skin"): the paid mesh is CONFORMED to the FREE pack moose's
# skeleton, whose rest pose is kept exactly (bone names, joints, rolls). Every free moose clip carries a
# translation key on every bone (= the free bone offsets), so in three.js the skeleton always has the
# free proportions whatever the bind pose says; the clips' foot contacts, the grounding IK, look-at,
# jaw caps and contact targets are all tuned on those proportions. So instead of moving bones, each
# paid bone gets an affine map T_b (paid joint -> free joint, its paid direction turned onto the free
# one, stretched along the bone to the free length, a global girth scale across it) and every vertex
# is moved by its own skin weights' blend of those maps (linear blend skinning from the paid rest to
# the free rest). Then the paid weights are renamed onto the free bones (paid extras -> their free
# parent), normalised, cut to 4 influences. The head (and everything on it: jaw, tongue, ears, eyes,
# lids, nose, beard, the antlers) moves as one rigid piece: the free jaw / ear joints sit a few cm off
# the paid mesh's own hinges, which at the free moose's 0.12 rad jaw cap moves the lips < 1 cm.
#
# Writes ($PREMIUM_MOOSE_DIR):
#  - SK_Moose_Ark.fbx  ONE skinned mesh `MoosePremium` (material M_Moose) + the antlers as the rigid mesh
#    `Chifre_Moose` (material M_Moose_Antler) parented to the RigHead bone, on the free armature,
#    exported like premium_bear.py's base (Moose_Animated empty -> RigRoot as a LIMBNODE bone).
#  - T_Moose_Body.png (4096, as supplied), T_Moose_Body_2k.png (2048 copy), T_Moose_Antler.png.
#  - manifest.json  the shape NoahsArena3DCore.premiumPlan validates (id, base, textures, materials, clips={}).
#  - build.json  numbers from the build (stretches, offsets, weight stats) for the docs.
import sys,os,json,math,shutil
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy, mathutils as mu
import numpy as np
V=mu.Vector; M=mu.Matrix
REPO=os.path.realpath(os.path.join(HERE,'..','..'))
OUT=os.path.realpath(os.environ.get('PREMIUM_MOOSE_DIR','/home/claude/private-assets/premium-moose/wildmesh-moose/'))
assert not (OUT+os.sep).startswith(REPO+os.sep),'refusing to write paid-derived files inside the repo: '+OUT
SRC=next((a for a in sys.argv[1:] if a.lower().endswith('.fbx')),
    os.environ.get('PAID_MOOSE_FBX','/home/claude/private-assets/premium-moose-src/SK_Moose.fbx'))
SRCDIR=os.path.dirname(SRC)
FREE=os.path.join(REPO,'assets','models','moose','Moose Animated.fbx')
GIRTH=float(os.environ.get('MOOSE_GIRTH','0'))   # 0 = derived below
os.makedirs(OUT,exist_ok=True)

# ---- the map: free bone <- paid bone, and which joint each one points at (head -> "aim" joint) ----
# (free aim joint, paid aim joint); None = the bone follows its parent's map rigidly (head-pinned)
CHAIN={'RigPelvis':('Pelvis','RigSpine1','Spine1'),'RigSpine1':('Spine1','RigSpine2','Spine2'),
       'RigSpine2':('Spine2','RigChest','Chest'),'RigChest':('Chest','RigNeck1','Neck1'),
       'RigNeck1':('Neck1','RigNeck2','Neck2'),'RigNeck2':('Neck2','RigNeck3','Neck3'),
       'RigNeck3':('Neck3','RigHead','Head'),
       # head: rigid (girth scale), turned so its muzzle line (head -> tongue tip) lies on the free one
       'RigHead':('Head','RigTongue3','Tongue3'),
       'RigTail1':('Tail1','RigTail2','Tail2'),'RigTail2':('Tail2',None,None)}
for s in 'LR':
    CHAIN['Rig%sFLegCollarbone'%s]=('LegF%sCollarbone'%s,'Rig%sFLeg1'%s,'LegF%s1'%s)
    for e in 'FB':
        for i,n in ((1,2),(2,3)):
            CHAIN['Rig%s%sLeg%d'%(s,e,i)]=('Leg%s%s%d'%(e,s,i),'Rig%s%sLeg%d'%(s,e,n),'Leg%s%s%d'%(e,s,n))
        CHAIN['Rig%s%sLeg3'%(s,e)]=('Leg%s%s3'%(e,s),'Rig%s%sLegAnkle'%(s,e),'Leg%s%sAnkle'%(e,s))
        CHAIN['Rig%s%sLegAnkle'%(s,e)]=('Leg%s%sAnkle'%(e,s),'ANKLE',None)
RIGID_HEAD=('RigHead',)   # these maps get no stretch, only the girth scale
# paid weight group -> free bone (every weighted paid bone must be here; checked)
WMAP={p:f for f,(p,_,_) in CHAIN.items()}
WMAP.update({'Root':'RigPelvis','Jaw':'RigJaw1','Tongue1':'RigTongue1','Tongue2':'RigTongue2','Tongue3':'RigTongue3',
    'Tongue4':'RigTongue3','EarL1':'RigLEar1','EarL2':'RigLEar1','EarL3':'RigLEar1','EarR1':'RigREar1','EarR2':'RigREar1',
    'EarR3':'RigREar1','EyelidLU':'RigLEyelid','EyelidLD':'RigLEyelid','EyelidRU':'RigREyelid','EyelidRD':'RigREyelid',
    'EyeL':'RigHead','EyeR':'RigHead','Nose1':'RigHead','Nose2':'RigHead','NoseL':'RigHead','NoseR':'RigHead',
    'Beard1':'RigHead','Beard2':'RigHead','Beard3':'RigHead',
    # fixers: the hump over the withers rides the chest; the throat under the neck root the first neck bone
    'NeckFix1':'RigChest','NeckFix2':'RigNeck1','ChestL':'RigChest','ChestR':'RigChest',
    'LegFLDigit11':'RigLFLegAnkle','LegFRDigit11':'RigRFLegAnkle','LegBLDigit11':'RigLBLegAnkle','LegBRDigit11':'RigRBLegAnkle'})
# which paid bone's MAP moves a paid group's vertices (head furniture moves with the head, extras
# with the bone they are re-weighted to)
MOVE_BY={}
for p,f in WMAP.items():
    MOVE_BY[p]=CHAIN[f][0] if f in CHAIN else 'Head'

# ---- scene: the free armature (rest pose), the paid model ----
def imp(p): bpy.ops.import_scene.fbx(filepath=p,automatic_bone_orientation=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
imp(FREE)
free=bpy.data.objects['RigRoot']
free_meshes={o.name:o for o in bpy.data.objects if o.type=='MESH'}
fmesh=free_meshes['sm_1_0_1']
# free sole height and girth reference before the free meshes go
fw=fmesh.matrix_world; fco=[fw@v.co for v in fmesh.data.vertices]
FREE_SOLE=min(c.z for c in fco)
free_body_len=max(c.y for c in fco)-min(c.y for c in fco)
free_antler_bb=[free_meshes['Chifre_Moose'].matrix_world@V(c) for c in free_meshes['Chifre_Moose'].bound_box]
FREE_ANTLER_MW=free_meshes['Chifre_Moose'].matrix_world.copy()
FREE_ANTLER_TOP=max((FREE_ANTLER_MW@v.co).z for v in free_meshes['Chifre_Moose'].data.vertices)
for o in free_meshes.values(): bpy.data.objects.remove(o,do_unlink=True)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
for o in bpy.data.objects:
    if o.animation_data: o.animation_data_clear()
for pb in free.pose.bones:
    pb.rotation_mode='QUATERNION'; pb.location=(0,0,0); pb.rotation_quaternion=(1,0,0,0); pb.scale=(1,1,1)
before=set(bpy.data.objects)
imp(SRC)
new=set(bpy.data.objects)-before
paid=next(o for o in new if o.type=='ARMATURE')
body=next(o for o in new if o.type=='MESH' and o.vertex_groups)
antl=next(o for o in new if o.type=='MESH' and not o.vertex_groups)
if paid.animation_data: paid.animation_data.action=None
for pb in paid.pose.bones:
    pb.rotation_mode='QUATERNION'; pb.location=(0,0,0); pb.rotation_quaternion=(1,0,0,0); pb.scale=(1,1,1)
bpy.context.view_layer.update()
FJ=lambda n:(free.matrix_world@free.data.bones[n].head_local)
PJ=lambda n:(paid.matrix_world@paid.data.bones[n].head_local)
# both armatures stand in the same world frame after import (Z up, muzzle -Y): checked, not assumed
fup=(FJ('RigHead')-FJ('RigLFLegAnkle')).z>0 and (PJ('Head')-PJ('LegFLAnkle')).z>0
ffw=(FJ('RigHead')-FJ('RigPelvis')).y<0 and (PJ('Head')-PJ('Pelvis')).y<0
assert fup and ffw,'rigs not in the same world frame'

# ---- the maps ----
stretch={}
for f,(p,fa,pa) in CHAIN.items():
    if fa and fa!='ANKLE':
        stretch[f]=(FJ(fa)-FJ(f)).length/(PJ(pa)-PJ(p)).length
# girth: the length-weighted mean stretch of the trunk + leg bones (keeps the paid build's
# thickness-to-length ratio on average)
trunk=[f for f in stretch if f not in RIGID_HEAD]
wsum=sum((FJ(CHAIN[f][1])-FJ(f)).length for f in trunk)
G=GIRTH or sum(stretch[f]*(FJ(CHAIN[f][1])-FJ(f)).length for f in trunk)/wsum
print('girth scale %.3f'%G)
maps={}   # paid bone -> 4x4 world affine
def affine(p0,d_paid,f0,d_free,s_axis,s_perp):
    dp=d_paid.normalized(); df=d_free.normalized()
    R=dp.rotation_difference(df).to_matrix().to_4x4()
    S=M.Identity(3)*s_perp
    for i in range(3):
        for j in range(3): S[i][j]+=(s_axis-s_perp)*dp[i]*dp[j]
    return M.Translation(f0)@R@S.to_4x4()@M.Translation(-p0)
order=[b.name for b in free.data.bones]   # parents first
for f in order:
    if f not in CHAIN: continue
    p,fa,pa=CHAIN[f]
    if fa=='ANKLE':
        # the hoof: rigid on the cannon's turn, girth across, its height (ankle joint -> sole) to the free one
        par=CHAIN[free.data.bones[f].parent.name][0]
        Rp=maps[par].to_3x3().normalized()
        sole_p=min((body.matrix_world@v.co).z for v in body.data.vertices
                   if any(body.vertex_groups[g.group].name in (p,p.replace('Ankle','Digit11')) and g.weight>.5 for g in v.groups))
        sz=(FJ(f).z-FREE_SOLE)/(PJ(p).z-sole_p)
        S=M.Diagonal((G,G,sz)).to_4x4()
        maps[p]=M.Translation(FJ(f))@Rp.to_4x4()@S@M.Translation(-PJ(p))
        stretch[f]=sz
    elif fa is None:
        par=CHAIN[free.data.bones[f].parent.name][0]
        A=maps[par]; maps[p]=M.Translation(FJ(f)-A@PJ(p))@A
    else:
        s=G if f in RIGID_HEAD else stretch[f]
        maps[p]=affine(PJ(p),PJ(pa)-PJ(p),FJ(f),FJ(fa)-FJ(f),s,G)
for p in MOVE_BY: assert MOVE_BY[p] in maps,(p,MOVE_BY[p])
off={}
for f in ('RigJaw1','RigTongue1','RigLEar1','RigLEyelid'):
    src=[k for k,v in WMAP.items() if v==f][0]; off[f]=round((maps['Head']@PJ(src)-FJ(f)).length,4)
print('head furniture hinge offsets (m):',off)

# ---- move the vertices (LBS from the paid rest to the free rest) ----
me=body.data; bw=body.matrix_world
gname=[g.name for g in body.vertex_groups]
unknown={gname[g.group] for v in me.vertices for g in v.groups if g.weight>0}-set(WMAP)
assert not unknown,'paid groups with no free bone: %s'%sorted(unknown)
def lbs():
    mats={p:np.array(maps[MOVE_BY[p]]) for p in WMAP}
    newco=[]; newW=[]; cut=0; infl=[]
    for v in me.vertices:
        w=bw@v.co; x=np.array([w.x,w.y,w.z,1.0])
        gs=[(gname[g.group],g.weight) for g in v.groups if g.weight>0]
        tot=sum(wt for _,wt in gs) or 1
        acc=np.zeros(4)
        for n,wt in gs: acc+=wt/tot*(mats[n]@x)
        newco.append(V(acc[:3]))
        fwgt={}
        for n,wt in gs: fwgt[WMAP[n]]=fwgt.get(WMAP[n],0)+wt/tot
        top=sorted(fwgt.items(),key=lambda t:-t[1])
        if len(top)>4: cut+=1
        top=top[:4]; s=sum(t[1] for t in top); top=[(n,wt/s) for n,wt in top if wt/s>1e-4]
        infl.append(len(top)); newW.append(top)
    return newco,newW,cut,infl
# two passes: the hooves' lowest skinned points (blends included) land exactly on the free sole height
for it in range(3):
    newco,newW,cut,infl=lbs()
    worst=0
    for k in ('LF','RF','LB','RB'):
        f='Rig%s%sLegAnkle'%(k[0],k[1]); p=CHAIN[f][0]
        lo=min(c.z for c,w in zip(newco,newW) if w and w[0][0]==f)
        worst=max(worst,abs(lo-FREE_SOLE))
        A=maps[p]; j=FJ(f); k_=(j.z-FREE_SOLE)/(j.z-lo)
        S=M.Translation(j)@M.Diagonal((1,1,k_,1))@M.Translation(-j)   # squash/stretch the hoof height only
        maps[p]=S@A; stretch[f]*=k_
    print('hoof sole pass %d: worst %.4f m'%(it,worst))
    if worst<.0005: break
newco,newW,cut,infl=lbs()
print('lowest body point %.4f (free sole %.4f)'%(min(c.z for c in newco),FREE_SOLE))
# bake: world coords into the mesh, identity object transform, then onto the free armature
body.parent=None; body.matrix_world=M.Identity(4)
for v,c in zip(me.vertices,newco): v.co=c
for g in list(body.vertex_groups): body.vertex_groups.remove(g)
groups={}
for i,top in enumerate(newW):
    for n,wt in top:
        if n not in groups: groups[n]=body.vertex_groups.new(name=n)
        groups[n].add([i],wt,'REPLACE')
body.parent=free; body.matrix_world=M.Identity(4)
for m in list(body.modifiers): body.modifiers.remove(m)
mod=body.modifiers.new('Armature','ARMATURE'); mod.object=free
# second UV set (unused by the game) dropped
for u in [u for u in me.uv_layers if u.name!=me.uv_layers[0].name]: me.uv_layers.remove(u)
body.name=me.name='MoosePremium'
print('weights: %d verts, groups %d, >4 influences cut on %d, max %d'%(len(me.vertices),len(groups),cut,max(infl)))

# ---- antlers: rigid on the head ----
am=antl.data; aw=antl.matrix_world; H=maps['Head']
co=[H@(aw@v.co) for v in am.vertices]
# The game fits every model to the stage by its bounding box, antlers included (makeActor: height to
# 2.75, length/width to 3.1). The paid rack, at the body's girth scale, stands lower than the free one,
# so the whole moose would be fitted ~2.5% bigger and the clips' foot heights would no longer match.
# The rack is scaled about the head joint until its top is the free rack's top (it also comes out as
# wide as the free one), so the paid moose fits on stage exactly like the free one.
# (matched on the true top of the free rack's vertices, measured in the build)
hj=FJ('RigHead'); free_top=FREE_ANTLER_TOP; top=max(c.z for c in co)
ANTLER_SCALE=(free_top-hj.z)/(top-hj.z)
co=[hj+(c-hj)*ANTLER_SCALE for c in co]
print('antler scale %.3f'%ANTLER_SCALE)
# stored in the free rack's own object frame (same local axes), so three.js boxes it the same way
# (Box3.setFromObject transforms the LOCAL box's corners: other axes would fit the moose differently)
antl.parent=None; antl.matrix_world=M.Identity(4); inv=FREE_ANTLER_MW.inverted()
for v,c in zip(am.vertices,co): v.co=inv@c
for u in [u for u in am.uv_layers if u.name!=am.uv_layers[0].name]: am.uv_layers.remove(u)
antl.parent=free; antl.parent_type='BONE'; antl.parent_bone='RigHead'
bpy.context.view_layer.update(); antl.matrix_world=FREE_ANTLER_MW
antl.name=am.name='Chifre_Moose'
bpy.data.objects.remove(paid,do_unlink=True)
for o in [o for o in bpy.data.objects if o.type=='EMPTY' and o.name not in ('Moose_Animated',) and o.parent is None]:
    bpy.data.objects.remove(o,do_unlink=True)
# no image nodes in the exported materials: the game binds its textures by material name (manifest)
for o in (body,antl):
    for mat in o.data.materials:
        if mat and mat.node_tree:
            for n in [n for n in mat.node_tree.nodes if n.type in ('TEX_IMAGE','NORMAL_MAP')]: mat.node_tree.nodes.remove(n)
bpy.context.view_layer.update()
bb=[V(c) for c in (body.matrix_world@V(c) for c in body.bound_box)]
abb=[antl.matrix_world@V(c) for c in antl.bound_box]
rng=lambda pts:[[round(min(p[i] for p in pts),3) for i in range(3)],[round(max(p[i] for p in pts),3) for i in range(3)]]
print('body bbox',rng(bb),'antler bbox',rng(abb),'free antler bbox',rng(free_antler_bb))

# The free base's RigRoot carries a MIRROR (FBX Lcl Rotation (0,-180,-180) x Lcl Scaling (-1,-1,-1)
# = scale (-1,1,1) in three.js): Blender's importer drops it, three.js keeps it, so in the game every
# free clip plays mirrored relative to what Blender shows. The paid base must carry the same root
# mirror or the clips would play the other way round on it (turns, sweeps, a one-sided stamp).
# Mirroring the armature object (mesh and antlers ride along) exports RigRoot with scale (-1,1,1).
if os.environ.get('MOOSE_NO_MIRROR')!='1':
    free.matrix_world=M.Diagonal((-1,1,1,1))@free.matrix_world
    bpy.context.view_layer.update()
for o in bpy.data.objects: o.select_set(o.type in ('ARMATURE','MESH','EMPTY'))
base=os.path.join(OUT,'SK_Moose_Ark.fbx')
bpy.ops.export_scene.fbx(filepath=base,use_selection=True,object_types={'ARMATURE','MESH','EMPTY'},
    add_leaf_bones=False,bake_anim=False,armature_nodetype='LIMBNODE',primary_bone_axis='Y',secondary_bone_axis='X',
    path_mode='STRIP',mesh_smooth_type='FACE')
# textures (resolution kept) + a 2048 body copy
from PIL import Image
shutil.copyfile(os.path.join(SRCDIR,'T_Moose_Body.png'),os.path.join(OUT,'T_Moose_Body.png'))
shutil.copyfile(os.path.join(SRCDIR,'T_Moose_Antler.png'),os.path.join(OUT,'T_Moose_Antler.png'))
im=Image.open(os.path.join(SRCDIR,'T_Moose_Body.png'))
im.resize((2048,2048),Image.LANCZOS).save(os.path.join(OUT,'T_Moose_Body_2k.png'),optimize=True)
use2k=os.environ.get('MOOSE_BODY_4K')!='1'
manifest=dict(id='moose',source='WildMesh 3D SK_Moose (Standard License: private, never commit or publish)',
    generator='tools/blender/premium_moose.py',base='SK_Moose_Ark.fbx',
    textures=dict(body='T_Moose_Body_2k.png' if use2k else 'T_Moose_Body.png',antler='T_Moose_Antler.png'),
    materials={'M_Moose':dict(role='body',map='body'),'M_Moose_Antler':dict(role='body',map='antler')},
    clips={},note='re-skinned onto the free pack moose armature: every free moose clip plays unchanged')
with open(os.path.join(OUT,'manifest.json'),'w') as f: json.dump(manifest,f,indent=1)
sizes={n:os.path.getsize(os.path.join(OUT,n)) for n in os.listdir(OUT) if os.path.isfile(os.path.join(OUT,n))}
with open(os.path.join(OUT,'build.json'),'w') as f:
    json.dump(dict(girth=round(G,4),antlerScale=round(ANTLER_SCALE,4),stretch={k:round(v,3) for k,v in stretch.items()},headHingeOffsets=off,
        freeSole=round(FREE_SOLE,4),sizes=sizes,cutInfluences=cut),f,indent=1)
print('stretch',{k:round(v,3) for k,v in stretch.items()})
print('wrote',OUT,sizes)
