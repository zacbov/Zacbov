# t-shirt : pont tendu entre les deux seins (corde horizontale), le tissu ne fait qu'avancer (devant = -y)
import bpy, bmesh, sys, numpy as np, mathutils
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
o = bpy.data.objects['Shirt']; M = o.matrix_world; Mi = M.inverted()
bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
P = np.array([(M @ v.co)[:] for v in bm.verts])
av = P[(np.abs(P[:, 0]) < 0.15) & (P[:, 2] > 1.15) & (P[:, 2] < 1.4)]; apex = av[np.argmin(av[:, 1])]; zb = apex[2]
W = float(sys.argv[-3]) if len(sys.argv) > 3 else 0.065
front = P[:, 1] < apex[1] + 0.10
Q = P.copy(); n = 0
for i in np.where(front & (np.abs(P[:, 0]) < W) & (P[:, 2] > zb - 0.13) & (P[:, 2] < zb + 0.09))[0]:
    z = P[i, 2]; ys = []
    for s in (-1, 1):
        m = front & (np.abs(P[:, 2] - z) < 0.006) & (np.abs(P[:, 0] - s * W) < 0.008)
        if not m.any(): break
        ys.append(P[m, 1].min())
    if len(ys) < 2: continue
    t = (P[i, 0] + W) / (2 * W); yc = ys[0] * (1 - t) + ys[1] * t        # corde
    wz = np.clip(min((z - (zb - 0.13)) / 0.04, ((zb + 0.09) - z) / 0.04), 0, 1)
    wx = np.clip((W - abs(P[i, 0])) / 0.02, 0, 1)
    if yc < P[i, 1]:
        Q[i, 1] = P[i, 1] + (yc - P[i, 1]) * wz * wx; n += 1
# lissage léger de la zone déplacée
mv = np.where(np.abs(Q[:, 1] - P[:, 1]) > 1e-5)[0]; S = set(mv.tolist())
for it in range(4):
    Q2 = Q.copy()
    for i in mv:
        nb = [e.other_vert(bm.verts[i]).index for e in bm.verts[i].link_edges]; Q2[i, 1] = min(Q[i, 1], 0.5 * Q[i, 1] + 0.5 * Q[nb, 1].mean())
    Q = Q2
d = np.abs(Q[:, 1] - P[:, 1]); print('sommet', apex.round(3), 'max mm', round(d.max() * 1000, 1), 'bougés', int((d > 5e-4).sum()))
for v in bm.verts: v.co = Mi @ mathutils.Vector(Q[v.index])
bm.to_mesh(o.data); bm.free(); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1]); print('OK')
