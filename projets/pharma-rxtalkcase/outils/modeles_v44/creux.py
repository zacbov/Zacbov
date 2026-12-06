# t-shirt des MetaHumans : creux entre les seins comblé (lissage qui ne fait qu'avancer le tissu, devant = -y)
import bpy, bmesh, sys, numpy as np
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
o = bpy.data.objects['Shirt']; M = o.matrix_world; Mi = M.inverted()
bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
P = np.array([(M @ v.co)[:] for v in bm.verts])
av = P[(np.abs(P[:, 0]) < 0.15) & (P[:, 2] > 1.15) & (P[:, 2] < 1.4)]; apex = av[np.argmin(av[:, 1])]; zb = apex[2]
print('sommet de poitrine', apex.round(3))
reg = [v for v in bm.verts if abs(P[v.index, 0]) < 0.08 and zb - 0.11 < P[v.index, 2] < zb + 0.07 and P[v.index, 1] < apex[1] + 0.09]
poids = {v.index: min(1, (0.07 - abs(P[v.index, 0])) / 0.025) * min(1, (P[v.index, 2] - (zb - 0.09)) / 0.03, ((zb + 0.07) - P[v.index, 2]) / 0.03) for v in reg}
Q = P.copy(); n = 0
for it in range(int(sys.argv[-3]) if len(sys.argv) > 3 and sys.argv[-3].isdigit() else 60):
    Q2 = Q.copy()
    for v in reg:
        nb = [e.other_vert(v).index for e in v.link_edges]; a = Q[nb].mean(0)
        if a[1] < Q[v.index, 1]:                                         # le voisinage est plus en avant : le tissu avance (jamais ne recule)
            Q2[v.index] = Q[v.index] + (a - Q[v.index]) * 0.6 * max(0, poids[v.index])
    Q = Q2
d = np.linalg.norm(Q - P, axis=1); print('déplacement max (mm)', round(d.max() * 1000, 1), 'sommets bougés', int((d > 0.0005).sum()))
for v in bm.verts: v.co = Mi @ __import__('mathutils').Vector(Q[v.index])
bm.to_mesh(o.data); bm.free()
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1]); print('OK')
