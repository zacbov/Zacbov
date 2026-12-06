# patiente v5 : coins de la bouche — les écarts des formes d'ouverture sont lissés autour des commissures (plus de déchirure à grande ouverture)
import bpy, bmesh, sys, numpy as np
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
o = bpy.data.objects['Body']; kb = o.data.shape_keys.key_blocks; print([k.name for k in kb])
B = np.array([v.co[:] for v in kb['Basis'].data])
cles = [k for k in ('BoucheOuverte', 'Jaw_Down', 'MouthOpen') if k in kb]
D0 = np.array([v.co[:] for v in kb[cles[0]].data]) - B
coins = []                                                   # commissure = sommet qui bouge le plus dans le sourire de ce côté
for k in ('Smile_Left', 'Smile_Right'):
    Ds = np.linalg.norm(np.array([v.co[:] for v in kb[k].data]) - B, axis=1); coins.append(B[int(np.argmax(Ds))]); print('commissures', [c.round(3) for c in coins])
bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
nb = [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]
reg = np.zeros(len(B))
for c in coins: reg = np.maximum(reg, np.clip((0.009 - np.linalg.norm(B - c, axis=1)) / 0.005, 0, 1))
idx = np.where(reg > 0)[0]; print('sommets lissés', len(idx))
for k in cles:
    D = np.array([v.co[:] for v in kb[k].data]) - B
    for _ in range(25):
        D2 = D.copy()
        for i in idx: D2[i] = D[i] + (D[nb[i]].mean(0) - D[i]) * 0.5 * reg[i]
        D = D2
    for i in idx: kb[k].data[i].co = (B[i] + D[i]).tolist()
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1]); print('OK')
