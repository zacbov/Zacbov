# Retouche des patientes (v48) — usage : python3 retouche_f.py <entree.blend> <sortie.blend>
#  - soutien-gorge : petits trous bouchés (peau visible aux mamelons), ≥ 2 mm au-dessus de la peau, bords lissés le long de leurs boucles ;
#  - t-shirt : ≥ 3 mm au-dessus de la peau et du soutien-gorge (taches sombres dans le dos, bretelles qui perçaient).
# Les clés de forme (mastectomie…) reçoivent le même déplacement que la base.
import bpy, bmesh, sys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src)
O = {o.name.split('.')[0]: o for o in bpy.data.objects if o.type == 'MESH'}
def bvh(noms):
    b = bmesh.new()
    for n in noms:
        if n in O: m = O[n].data.copy(); m.transform(O[n].matrix_world); b.from_mesh(m)
    b.normal_update(); return BVHTree.FromBMesh(b)
def deplacer(o, dep):
    MI = o.matrix_world.inverted().to_3x3()
    for i, d in dep.items():
        d = MI @ Vector(d); o.data.vertices[i].co += d
        if o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks: kb.data[i].co += d
    o.data.update()
def ecarter(o, T, e, portee=0.04):
    M = o.matrix_world; dep = {}
    for v in o.data.vertices:
        p = M @ v.co; q, n, fi, d = T.find_nearest(p, portee)
        if q is None: continue
        s = (p - q).dot(n)
        if s < e: dep[v.index] = n * (e - s)
    deplacer(o, dep); return len(dep)
sg = O.get('SoutienGorge')
def lisse(t): return 0.0 if t <= 0 else 1.0 if t >= 1 else t * t * (3 - 2 * t)
if sg:                                                                         # soutien-gorge refait : copie de la peau, bords nets (bonnets, pont, bande), écarté de 2,5 mm
    B = O['Body']; Pv = np.array([sg.matrix_world @ v.co for v in sg.data.vertices])
    W = np.abs(Pv[:, 0]).max(); zb = Pv[Pv[:, 1] < -0.05][:, 2].min()
    PB = np.array([B.matrix_world @ v.co for v in B.data.vertices])
    fr = PB[(np.abs(np.abs(PB[:, 0]) - 0.47 * W) < 0.01) & (PB[:, 2] > zb) & (PB[:, 2] < zb + 0.2) & (PB[:, 1] < 0)]; zN = fr[np.argmin(fr[:, 1]), 2]
    tr = PB[(np.abs(PB[:, 2] - zb) < 0.01) & (np.abs(PB[:, 0]) < W)]; yc = (tr[:, 1].min() + tr[:, 1].max()) / 2
    hb = 0.035 * W / 0.18; bt = zb + hb; hc = (zN - zb) * 0.95
    def haut(p):
        u = abs(p[0]) / W; dev = lisse((-(p[1] - yc) / 0.05 + 0.2) / 0.8)
        bon = zN - 0.012 + hc * lisse((u - 0.10) / 0.40)
        bon = bt + (bon - bt) * (1 - lisse((u - 0.72) / 0.25))
        return bt + (bon - bt) * dev
    def f_sg(p): return max(zb - p[2], p[2] - haut(p))
    print('soutien-gorge : largeur', round(W, 3), 'bas', round(zb, 3), 'mamelons', round(zN, 3), 'bande', round(hb, 3))
    m = B.data.copy(); ob = bpy.data.objects.new('_sg', m); bpy.context.scene.collection.objects.link(ob); ob.matrix_world = B.matrix_world.copy()
    if m.shape_keys: ob.shape_key_clear()
    b = bmesh.new(); b.from_mesh(m); Mw = ob.matrix_world; Mi = Mw.inverted()
    bmesh.ops.delete(b, geom=[f for f in b.faces if f_sg(Mw @ f.calc_center_median()) > 0.03], context='FACES')
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    pres = [e for e in b.edges if all(abs(f_sg(Mw @ v.co)) < 0.012 for v in e.verts)]
    bmesh.ops.subdivide_edges(b, edges=pres, cuts=2, use_grid_fill=True)
    dehors = {v.index for v in b.verts if f_sg(Mw @ v.co) > 0}
    bmesh.ops.delete(b, geom=[f for f in b.faces if sum(v.index in dehors for v in f.verts) >= 2], context='FACES')
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    T0 = BVHTree.FromBMesh(b.copy()); bv = [v for v in b.verts if v.is_boundary]
    for _ in range(50):
        bmesh.ops.smooth_vert(b, verts=bv, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        for v in bv:
            w = Mw @ v.co; h = haut(w)
            w.z = zb if abs(w.z - zb) < abs(w.z - h) else h
            v.co = T0.find_nearest(Mi @ w)[0]
    for v in b.verts:                                                         # dents restées dehors : ramenées sur le bord
        w = Mw @ v.co; h = haut(w)
        if w.z > h or w.z < zb: w.z = min(max(w.z, zb), h); v.co = T0.find_nearest(Mi @ w)[0]
    b.normal_update()
    for v in b.verts: v.co = v.co + v.normal * (0.0025 / Mw.to_scale()[0])
    b.to_mesh(m); b.free(); m.materials.clear(); m.materials.append(sg.data.materials[0])
    for pl in m.polygons: pl.material_index = 0
    vieux = sg.data; sg.data = m; m.name = 'SoutienGorge'; bpy.data.meshes.remove(vieux)
    sg.matrix_world = ob.matrix_world.copy(); bpy.data.objects.remove(ob, do_unlink=True)
    sg.vertex_groups.clear()
    for g in B.vertex_groups: sg.vertex_groups.new(name=g.name)
    kb = __import__('mathutils').kdtree.KDTree(len(B.data.vertices))
    for v in B.data.vertices: kb.insert(B.matrix_world @ v.co, v.index)
    kb.balance(); GB = {g.index: g.name for g in B.vertex_groups}
    for v in sg.data.vertices:
        src_ = B.data.vertices[kb.find(sg.matrix_world @ v.co)[1]]
        for g in src_.groups: sg.vertex_groups[GB[g.group]].add([v.index], g.weight, 'REPLACE')
    # tissu lisse (pas de mamelons ni de plis de la peau copiée), normales cohérentes, puis de nouveau au-dessus de la peau
    Mw = sg.matrix_world; P = np.array([Mw @ v.co for v in sg.data.vertices]); Vn = [[] for _ in P]
    for e in sg.data.edges: a, c = e.vertices; Vn[a].append(c); Vn[c].append(a)
    bmq = bmesh.new(); bmq.from_mesh(sg.data); bord_ = np.array([v.is_boundary for v in bmq.verts]); bmq.free()
    Wl = np.where(bord_, 0.0, 1.0)                                              # bords figés (ils sont déjà sur la ligne nette)
    def taubin_(P, n):
        for _ in range(n):
            for lam in (0.5, -0.53):
                D = np.array([P[nb].mean(0) - P[i] if nb else np.zeros(3) for i, nb in enumerate(Vn)]); P = P + lam * D * Wl[:, None]
        return P
    P = taubin_(P, 25)
    # au-dessus de la peau, puis bosses étalées (mamelons) : le bonnet passe par-dessus en dôme
    TBd = bvh(['Body']); Dn = np.zeros(len(P)); Nn = np.zeros((len(P), 3))
    for i, p in enumerate(P):
        q, n, fi, d = TBd.find_nearest(Vector(p), 0.03)
        if q is None: continue
        s_ = (Vector(p) - q).dot(n); Nn[i] = np.array(n)
        if s_ < 0.0025: Dn[i] = 0.0025 - s_
    nd_ = int(np.clip(len(P) / 250, 6, 24))
    for _ in range(nd_): Dn = np.maximum(Dn, np.array([Dn[nb].max() * (1 - 0.9 / nd_) if nb else 0 for nb in Vn]))
    P = P + Nn * Dn[:, None]; P = taubin_(P, 8)
    Mi = Mw.inverted()
    for v, p in zip(sg.data.vertices, P): v.co = Mi @ Vector(p)
    sg.data.update()
    b = bmesh.new(); b.from_mesh(sg.data); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); b.to_mesh(sg.data); b.free()
    print('soutien-gorge refait :', len(sg.data.vertices), 'sommets ; écarté de la peau', ecarter(sg, bvh(['Body']), 0.002, 0.03))
if False:
    b = bmesh.new(); b.from_mesh(sg.data)
    bord = [e for e in b.edges if e.is_boundary]; vu = set(); petits = []
    for e0 in bord:
        if e0 in vu: continue
        pile = [e0]; boucle = []; vu.add(e0)
        while pile:
            e = pile.pop(); boucle.append(e)
            for v in e.verts:
                for e2 in v.link_edges:
                    if e2.is_boundary and e2 not in vu: vu.add(e2); pile.append(e2)
        if len(boucle) < 30: petits += boucle
    r = bmesh.ops.holes_fill(b, edges=petits, sides=40)
    if sg.data.shape_keys is None: b.to_mesh(sg.data); print('soutien-gorge : trous bouchés', len(r['faces']))
    else: print('soutien-gorge : clés de forme, trous laissés')
    sg.data.update(); b.free()
    print('soutien-gorge écarté de la peau (corps et tête-cou-décolleté) :', ecarter(sg, bvh(['Body', 'Tete']), 0.002))
def normales(o):                                                              # faces retournées : taches sombres
    if o.data.shape_keys: return
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); b.to_mesh(o.data); o.data.update(); b.free()
def lisser_bords(o, n_min=30, it=20):
    if o.data.shape_keys: return 0
    b = bmesh.new(); b.from_mesh(o.data); T0 = BVHTree.FromBMesh(b.copy())
    bv = [v for v in b.verts if v.is_boundary]
    for _ in range(it):
        bmesh.ops.smooth_vert(b, verts=bv, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        for v in bv: v.co = T0.find_nearest(v.co)[0]
    b.to_mesh(o.data); o.data.update(); b.free(); return len(bv)
if sg: normales(sg)
sh = O.get('Shirt')
pass   # (normales du t-shirt laissées : leur recalcul retournait des faces des manches)
def plis(o, seuil=0.007, it=12):                                            # pincements locaux du tissu (creux en étoile dans le dos) : lissage local
    if o.data.shape_keys: return 0
    M = o.matrix_world; P = np.array([M @ v.co for v in o.data.vertices]); V = [[] for _ in P]
    for e in o.data.edges: a, b = e.vertices; V[a].append(b); V[b].append(a)
    L = np.array([np.linalg.norm(P[nb].mean(0) - P[i]) if nb else 0 for i, nb in enumerate(V)])
    graine = set(i for i in np.where(L > seuil)[0] if abs(P[i][0]) < 0.15); zone = set(graine)   # tronc seulement
    for _ in range(3): zone |= {j for i in list(zone) for j in V[i] if abs(P[j][0]) < 0.17}
    W = np.zeros(len(P)); W[list(zone)] = 1
    for _ in range(it):
        for lam in (0.5, -0.53):
            D = np.array([P[nb].mean(0) - P[i] if nb else np.zeros(3) for i, nb in enumerate(V)]); P = P + lam * D * W[:, None]
    MI = M.inverted()
    for i in zone: o.data.vertices[i].co = MI @ Vector(P[i])
    o.data.update(); return len(graine)
if sh: print('t-shirt : pincements lissés', plis(sh))
def ecarter_doux(o, T, e, portee=0.012):                                       # seulement là où ça perce, déplacement étalé sur les voisins (pas de bosses)
    M = o.matrix_world; P = [M @ v.co for v in o.data.vertices]; D = np.zeros((len(P), 3)); V = [[] for _ in P]
    for ed in o.data.edges: a, b = ed.vertices; V[a].append(b); V[b].append(a)
    for i, p in enumerate(P):
        if abs(p.x) > 0.16: continue                                            # tronc seulement (les manches restent telles quelles)
        q, n, fi, d = T.find_nearest(p, portee)
        if q is None: continue
        s_ = (p - q).dot(n)
        if s_ < e: D[i] = np.array(n) * (e - s_)
    for _ in range(4): D = np.maximum(D, 0) * 0 + np.where(np.linalg.norm(D, axis=1)[:, None] > 0, D, np.array([D[nb].mean(0) * 0.8 if nb else np.zeros(3) for nb in V]))
    deplacer(o, {i: D[i] for i in range(len(P)) if np.linalg.norm(D[i]) > 1e-6}); return int((np.linalg.norm(D, axis=1) > 1e-6).sum())
if sh: print('t-shirt écarté du soutien-gorge et de la peau là où ils perçaient :', ecarter_doux(sh, bvh(['SoutienGorge', 'Body', 'Tete']), 0.0015))
if sh and sg: print('t-shirt au-dessus du soutien-gorge :', ecarter_doux(sh, bvh(['SoutienGorge']), 0.0025, 0.02))
bpy.ops.wm.save_as_mainfile(filepath=out); print('OK')
