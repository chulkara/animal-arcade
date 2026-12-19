# Probe (2026-12-18): can the paid WildMesh moose replace our free pack moose?
# Retargets one of our keyed moose clips (free Rig* rig) onto the paid rig by a world-space
# rotation transfer about each rig's own idle pose, and renders the free and paid moose side by
# side. The paid model is licensed for private use only: it is read from the user's uploads and
# everything made from it goes under private-assets/ (git-ignored). Nothing from it is committed.
# Run: python3 tools/blender/premium_moose_probe.py [Clip.FBX] [frames,comma] [outdir]
import bpy,sys,os,math,mathutils as mu
V=mu.Vector; M=mu.Matrix
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.abspath(os.path.join(HERE,'..','..'))
PAID=os.environ.get('PAID_MOOSE',"/mnt/user-data/uploads/Downloads/Noah's Arkade/extracted/100 MODELS - WildMesh3D/Realistic Animals/Moose/")
FREE=os.path.join(REPO,'assets/models/moose/')
args=[a for a in sys.argv[sys.argv.index('--')+1:]] if '--' in sys.argv else []
CLIP=args[0] if args else 'Antler_Sweep.FBX'
FRAMES=[int(x) for x in (args[1] if len(args)>1 else '8,21,32').split(',')]
OUT=args[2] if len(args)>2 else os.path.join(REPO,'private-assets/premium-moose')
os.makedirs(OUT,exist_ok=True)
# free Rig* bone -> paid WildMesh bone (same layout; the paid rig adds hoof digits, 3-bone ears,
# beard/dewlap, nose/nostrils, eyes + 4 eyelids, neck/chest fix bones)
MAP={'RigPelvis':'Pelvis','RigSpine1':'Spine1','RigSpine2':'Spine2','RigChest':'Chest',
     'RigNeck1':'Neck1','RigNeck2':'Neck2','RigNeck3':'Neck3','RigHead':'Head','RigJaw1':'Jaw',
     'RigTongue1':'Tongue1','RigTongue2':'Tongue2','RigTongue3':'Tongue3',
     'RigLEar1':'EarL1','RigREar1':'EarR1','RigTail1':'Tail1','RigTail2':'Tail2'}
for s,p in (('L','L'),('R','R')):
    MAP['Rig%sFLegCollarbone'%s]='LegF%sCollarbone'%p
    for i in (1,2,3): MAP['Rig%sFLeg%d'%(s,i)]='LegF%s%d'%(p,i); MAP['Rig%sBLeg%d'%(s,i)]='LegB%s%d'%(p,i)
    MAP['Rig%sFLegAnkle'%s]='LegF%sAnkle'%p; MAP['Rig%sBLegAnkle'%s]='LegB%sAnkle'%p
def imp(path):
    before=set(bpy.data.objects); acts=set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=path,automatic_bone_orientation=False)
    new=set(bpy.data.objects)-before
    arm=[o for o in new if o.type=='ARMATURE'][0]
    return arm,new,list(set(bpy.data.actions)-acts)
def bones_only(act):
    # FBX takes also animate the armature OBJECT (clip armatures: +90 deg, scale .01); keep only
    # pose-bone channels so each animal stays where we place it
    for layer in act.layers:
        for strip in layer.strips:
            for cb in strip.channelbags:
                for fc in [fc for fc in cb.fcurves if not fc.data_path.startswith('pose.bones')]: cb.fcurves.remove(fc)
def play(arm,act):
    arm.animation_data_create(); arm.animation_data.action=act
    try: arm.animation_data.action_slot=act.slots[0]
    except Exception: pass
def wrot(arm,b): return (arm.matrix_world@arm.pose.bones[b].matrix).decompose()[1]
def wpos(arm,b): return arm.matrix_world@arm.pose.bones[b].head
def upd(): bpy.context.view_layer.update()
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.fps=30
armI,newI,aI=imp(FREE+'clips/Stand_Idle_01.FBX'); play(armI,aI[0])
armS,newS,aS=imp(FREE+'clips/'+CLIP); play(armS,aS[0])
armF,newF,_=imp(FREE+'Moose Animated.fbx')
# the free base file has no RigRoot bone (it is the armature object) while the clips do, so in
# Blender the clip's bone channels put the base upside down; the reference free moose is driven
# by the same world-space transfer instead (free clip -> free base, rest pose to rest pose)
armP,newP,aP=imp(PAID+'SK_Moose.fbx')
for a in bpy.data.actions: bones_only(a)
idleP=[a for a in aP if a.name.endswith('|Idle')][0]; play(armP,idleP)
for o in newI|newS: o.hide_render=True
# textures
TEX={'Moose_Body':FREE+'Moose Body.png','Moose_Head':FREE+'Moose Head.png','Moose_Chifre':FREE+'Moose Horn.png',
     'M_Moose':PAID+'Textures/T_Moose_Body.png','M_Moose_Antler':PAID+'Textures/T_Moose_Antler.png'}
for o in bpy.data.objects:
    if o.type!='MESH': continue
    for i,m in enumerate(o.data.materials):
        if m is None or m.name not in TEX: continue
        nm=bpy.data.materials.new(m.name+'_r'); nm.use_nodes=True; b=nm.node_tree.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value=.85
        t=nm.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(TEX[m.name])
        nm.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color']); o.data.materials[i]=nm
# normalise both visible animals to a 2.5 m body, side by side (free left, paid right)
sc.frame_set(1); upd(); dg=bpy.context.evaluated_depsgraph_get()
def bbox(objs):
    mn=V((1e9,)*3); mx=V((-1e9,)*3)
    for o in objs:
        e=o.evaluated_get(dg); me=e.to_mesh()
        for v in me.vertices: w=e.matrix_world@v.co; mn=V(map(min,mn,w)); mx=V(map(max,mx,w))
        e.to_mesh_clear()
    return mn,mx
for new,x in ((newF,-1.7),(newP,1.7)):
    meshes=[o for o in new if o.type=='MESH']; body=max(meshes,key=lambda o:len(o.data.vertices))
    mn,mx=bbox([body]); s=2.5/(mx.y-mn.y); tops=[o for o in new if o.parent is None]
    for o in tops: o.scale=o.scale*s; o.location=o.location*s
    upd(); mn,mx=bbox(meshes)
    for o in tops: o.location=o.location-V(((mn.x+mx.x)/2-x,(mn.y+mx.y)/2,mn.z))
    upd()
# idle references: free (Stand_Idle_01 frame 1) and paid (Idle frame 1)
sc.frame_set(int(aI[0].frame_range[0])); upd()
srcI={b:wrot(armI,b) for b in MAP}; pelI=wpos(armI,'RigPelvis')
sc.frame_set(1); upd()
locP={pb.name:(pb.location.copy(),pb.rotation_quaternion.copy() if pb.rotation_mode=='QUATERNION' else pb.rotation_euler.to_quaternion()) for pb in armP.pose.bones}
dstI={p:wrot(armP,p) for p in MAP.values()}; pelP=wpos(armP,'Pelvis')
ratio=(pelP.z)/(pelI.z)  # pelvis height ratio, world
armP.animation_data.action=None
def wrest(arm,b): return (arm.matrix_world@arm.data.bones[b].matrix_local).decompose()[1]
srcR={b:wrest(armS,b) for b in MAP}; dstF={b:wrest(armF,b) for b in MAP}
pelSR=armS.matrix_world@armS.data.bones['RigPelvis'].head_local; pelFR=armF.matrix_world@armF.data.bones['RigPelvis'].head_local
ratioF=pelFR.z/pelSR.z
for pb in armF.pose.bones: pb.rotation_mode='QUATERNION'
def transfer_free():
    for pb in armF.pose.bones: pb.location=(0,0,0); pb.rotation_quaternion=(1,0,0,0)
    upd()
    for b in [x.name for x in armF.data.bones]:
        if b not in MAP: continue
        pb=armF.pose.bones[b]; q=(wrot(armS,b)@srcR[b].inverted())@dstF[b]
        loc,_,scl=(armF.matrix_world@pb.matrix).decompose()
        if b=='RigPelvis': loc=pelFR+(wpos(armS,'RigPelvis')-pelSR)*ratioF
        pb.matrix=armF.matrix_world.inverted()@M.LocRotScale(loc,q,scl); upd()
for pb in armP.pose.bones: pb.rotation_mode='QUATERNION'
order=[b.name for b in armP.data.bones]   # parents first
inv={p:s for s,p in MAP.items()}
def retarget():
    for n,(l,q) in locP.items(): pb=armP.pose.bones[n]; pb.location=l; pb.rotation_quaternion=q
    upd()
    for p in order:
        if p not in inv: continue
        s=inv[p]; pb=armP.pose.bones[p]
        q=(wrot(armS,s)@srcI[s].inverted())@dstI[p]
        mw=armP.matrix_world@pb.matrix; loc,_,scl=mw.decompose()
        if p=='Pelvis': loc=pelP+(wpos(armS,'RigPelvis')-pelI)*ratio
        pb.matrix=armP.matrix_world.inverted()@M.LocRotScale(loc,q,scl); upd()
def keyall(f):
    for pb in armP.pose.bones:
        pb.keyframe_insert('rotation_quaternion',frame=f); pb.keyframe_insert('location',frame=f)
# light, ground, camera
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.72,.82,1)
sun=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN')); sun.data.energy=3.2; sc.collection.objects.link(sun)
sun.rotation_euler=(math.radians(50),0,math.radians(30))
bpy.ops.mesh.primitive_plane_add(size=60); g=bpy.context.object
gm=bpy.data.materials.new('g'); gm.use_nodes=True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.32,.3,.2,1); g.data.materials.append(gm)
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=32
c=V((3.2,-7.4,1.9)); t=V((0,-0.4,1.15)); cam.location=c; cam.rotation_euler=(t-c).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES'; sc.cycles.samples=int(os.environ.get('SAMPLES','20')); sc.cycles.use_denoising=False
sc.render.resolution_x=640; sc.render.resolution_y=360
fr=aS[0].frame_range; act=bpy.data.actions.new('Retarget_'+CLIP); play(armP,None) if False else None
outs=[]
for f in range(int(fr[0]),int(fr[1])+1):
    sc.frame_set(f); upd(); retarget(); keyall(f); transfer_free()
    if f in FRAMES:
        sc.render.filepath=os.path.join(OUT,'retarget_%s_f%02d.png'%(CLIP.split('.')[0],f))
        bpy.ops.render.render(write_still=True); outs.append(sc.render.filepath); print('wrote',sc.render.filepath)
# baked retargeted clip (paid rig, armature only) -> private-assets only
if os.environ.get('EXPORT','1')=='1':
    sc.frame_start=int(fr[0]); sc.frame_end=int(fr[1])
    for o in bpy.data.objects: o.select_set(o==armP)
    bpy.context.view_layer.objects.active=armP
    p=os.path.join(OUT,'SK_Moose_'+CLIP); bpy.ops.export_scene.fbx(filepath=p,use_selection=True,object_types={'ARMATURE'},
        add_leaf_bones=False,bake_anim=True,bake_anim_use_all_actions=False,bake_anim_use_nla_strips=False,armature_nodetype='NULL')
    print('exported',p)
print('OUTS',outs)
