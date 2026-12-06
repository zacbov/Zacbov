import bpy, sys, math, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[-2])
for m in bpy.data.materials:
    if m.node_tree:
        print('mat', m.name, [n.image.name for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image])
for i in bpy.data.images:
    if i.size[0]: i.save(filepath=f'/home/claude/mh/basemesh/{i.name}.png') if i.packed_file or True else None
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=16; sc.cycles.device='CPU'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=1.2
sc.render.resolution_x=900; sc.render.resolution_y=1000
cam=bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'
ms=[o for o in bpy.data.objects if o.type=='MESH']; co=np.vstack([[o.matrix_world @ v.co for v in o.data.vertices] for o in ms]); c=(co.min(0)+co.max(0))/2; H=co.max(0)-co.min(0)
for nom,(off,rot,scale,zc) in {'face':((0,-400,0),(math.pi/2,0,0),max(H[0],H[2])*1.05,c[2]),'dos':((0,400,0),(math.pi/2,0,math.pi),max(H[0],H[2])*1.05,c[2]),'tete':((0,-400,0),(math.pi/2,0,0),40,co[:,2].max()-18)}.items():
    cam.location=(c[0]+off[0], c[1]+off[1], zc); cam.rotation_euler=rot; cam.data.ortho_scale=scale; cam.data.clip_end=2000
    sc.render.filepath=sys.argv[-1]+nom+'.png'; bpy.ops.render.render(write_still=True)
