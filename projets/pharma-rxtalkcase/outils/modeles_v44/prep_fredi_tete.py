# tête de Fredi (scan acheté) : maillage du scan à haute résolution, faces texturées par l'image du visage (Image_1), au-dessus du cou
import bpy, bmesh, sys
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
M = [o for o in bpy.data.objects if o.type == 'MESH']
for o in M:
    print(o.name, len(o.data.polygons), [ (m.name, [n.image.name for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image]) for m in o.data.materials])
dg = bpy.context.evaluated_depsgraph_get(); objs = []
for o in M:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); n = bpy.data.objects.new('S', me); bpy.context.scene.collection.objects.link(n); objs.append(n)
for o in list(bpy.data.objects):
    if o not in objs: bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
if len(objs) > 1: bpy.ops.object.join()
s = bpy.context.active_object; s.name = s.data.name = 'Scan'
mats = list(s.data.materials); iv = [i for i, m in enumerate(mats) if any(n.type == 'TEX_IMAGE' and n.image and n.image.name.endswith('1') for n in m.node_tree.nodes)]
print('matériau du visage', iv, [m.name for m in mats])
bm = bmesh.new(); bm.from_mesh(s.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if (iv and f.material_index not in iv) or f.calc_center_median().z < 1.40], context='FACES')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
bm.to_mesh(s.data); bm.free()
f0 = len(s.data.polygons)
if f0 > 120000:
    md = s.modifiers.new('d', 'DECIMATE'); md.ratio = 120000 / f0; bpy.ops.object.modifier_apply(modifier='d')
print('tête : faces', f0, '->', len(s.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath=out); print('OK')
