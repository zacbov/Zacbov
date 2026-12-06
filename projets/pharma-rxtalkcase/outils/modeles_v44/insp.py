import bpy, sys, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[-1])
for o in bpy.data.objects:
    print(o.type, o.name, 'parent', o.parent and o.parent.name)
    if o.type=='MESH':
        co=np.array([o.matrix_world @ v.co for v in o.data.vertices])
        print('  verts', len(co), 'faces', len(o.data.polygons), 'min', co.min(0).round(3), 'max', co.max(0).round(3), 'uv', [u.name for u in o.data.uv_layers], 'mats', [m.name for m in o.data.materials], 'groups', len(o.vertex_groups), 'shapekeys', o.data.shape_keys and len(o.data.shape_keys.key_blocks))
    if o.type=='ARMATURE': print('  os', [b.name for b in o.data.bones][:30])
for i in bpy.data.images: print('image', i.name, i.size[:])
