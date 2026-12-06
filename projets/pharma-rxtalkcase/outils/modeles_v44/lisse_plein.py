# lissage laplacien complet (taubin) de la zone sternale, puis le tissu ne recule jamais derrière l'original
import bpy, bmesh, sys, numpy as np, mathutils
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
o = bpy.data.objects['Shirt']; M = o.matrix_world; Mi = M.inverted()
bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
P = np.array([(M @ v.co)[:] for v in bm.verts])
z0, z1, X = float(sys.argv[-5]), float(sys.argv[-4]), float(sys.argv[-3])
reg = [i for i in range(len(P)) if abs(P[i,0]) < X and z0 < P[i,2] < z1 and P[i,1] < -0.07 and not bm.verts[i].is_boundary]
nb = {i: [e.other_vert(bm.verts[i]).index for e in bm.verts[i].link_edges] for i in reg}
w = {i: max(0, min(1, (X - abs(P[i,0])) / 0.02, (P[i,2]-z0)/0.025, (z1-P[i,2])/0.025)) for i in reg}
Q = P.copy()
for it in range(40):
    for lam in (0.5, -0.53):
        Q2 = Q.copy()
        for i in reg: Q2[i] = Q[i] + lam * w[i] * (Q[nb[i]].mean(0) - Q[i])
        Q = Q2
Q[:,1] = np.minimum(Q[:,1], P[:,1])
d = np.linalg.norm(Q-P,axis=1); print('max mm', round(d.max()*1000,1), 'bougés', int((d>5e-4).sum()))
for v in bm.verts: v.co = Mi @ mathutils.Vector(Q[v.index])
bm.to_mesh(o.data); bm.free(); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1]); print('OK')
