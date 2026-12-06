# Base mesh d'homme (Sketchfab, fourni par Tice) -> objet « Scan » en mètres, recalé sur le patient homme (comme le scan Fredi pour corps.py)
import bpy, bmesh, sys, numpy as np, math
from mathutils import Vector, Matrix
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
o = bpy.data.objects['Object_4']; dg = bpy.context.evaluated_depsgraph_get()
me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
for x in list(bpy.data.objects): bpy.data.objects.remove(x, do_unlink=True)
s = bpy.data.objects.new('Scan', me); bpy.context.scene.collection.objects.link(s)
P = np.array([v.co[:] for v in me.vertices])
H = P[:, 2].max() - P[:, 2].min(); k = 1.793 / H
tr = Vector((-(P[:, 0].min() + P[:, 0].max()) / 2, 0, -P[:, 2].min()))
P2 = (P + np.array(tr[:])) * k
z = P2[:, 2]; hip = P2[(np.abs(z - 1.0) < 0.02) & (np.abs(P2[:, 0]) < 0.15)]; dy = -0.011 - (hip[:, 1].min() + hip[:, 1].max()) / 2
me.transform(Matrix.Scale(k, 4) @ Matrix.Translation(tr)); me.transform(Matrix.Translation((0, dy, 0)))
P = np.array([v.co[:] for v in me.vertices])
print('échelle', round(k * 100, 4), 'cm->m ; hauteur', round(P[:, 2].max() - P[:, 2].min(), 3))
# longueur des bras : épaule du patient (0,162 ; 1,445) -> bout des doigts du modèle (pose A)
piv = np.array([0.162, 0, 1.445]); L = P[P[:, 0] > 0.3]; tip = L[np.argmax(np.linalg.norm(L - piv, axis=1))]
lb = np.linalg.norm(tip - piv); print('bras du modèle (épaule -> doigts)', round(lb, 3), 'patient', 0.705)
print('pointe', tip.round(3))
bm = bmesh.new(); bm.from_mesh(me); n0 = len(bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free(); print('soudure des coutures', n0, '->', len(me.vertices))
md = s.modifiers.new('sub', 'SUBSURF'); md.levels = 1; md.render_levels = 1; md.uv_smooth = 'PRESERVE_BOUNDARIES'
bpy.context.view_layer.objects.active = s; bpy.ops.object.modifier_apply(modifier='sub'); print('subdivisé :', len(s.data.vertices), 'sommets')   # silhouette lisse (le modèle est léger, détails dans la carte de relief)
bpy.ops.wm.save_as_mainfile(filepath=out); print('OK')
