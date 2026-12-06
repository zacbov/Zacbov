# Bras nus du patient homme (sweat retiré : vaccin, perfusion…) :
#  - CorpsBras : peau du scan portée par les bras (os Arm/ForeArm/Hand) ;
#  - Maillot   : tee-shirt sans manches ajusté au corps du scan (copie du tronc de CorpsHaut écartée de 4 mm, couleur du débardeur).
# Le débardeur d'origine (Shirt, fait pour l'ancien corps, plus étroit que le scan) est alors caché.
import bpy, bmesh, sys, numpy as np
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
ch = bpy.data.objects['CorpsHaut']; sh = bpy.data.objects['Shirt']
G = {g.index: g.name for g in ch.vertex_groups}
def wbras(v):
    return sum(e.weight for e in v.groups if any(k in G[e.group] for k in ('Arm', 'ForeArm', 'Hand')) and 'Shoulder' not in G[e.group])
WB = np.array([wbras(v) for v in ch.data.vertices])
WN = np.array([sum(e.weight for e in v.groups if G[e.group].endswith(('Neck', 'Head'))) for v in ch.data.vertices])   # cou : peau (encolure ronde)
# couleur moyenne du débardeur (texture)
img = next(n.image for n in sh.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE')
W, H = img.size; px = np.array(img.pixels[:]).reshape(H, W, 4); uv = sh.data.uv_layers.active.data
S = np.array([px[min(H - 1, int(l.uv[1] % 1 * H)), min(W - 1, int(l.uv[0] % 1 * W)), :3] for l in uv])   # texels sous les sommets du débardeur
col = np.median(S, 0) ** 2.2; print('couleur (linéaire)', col.round(3))   # texels sRGB -> couleur linéaire du nœud
def copie(nom):
    o = ch.copy(); o.data = ch.data.copy(); o.name = o.data.name = nom; bpy.context.scene.collection.objects.link(o); return o
Bd0 = bpy.data.objects['Body']; _bv = np.array([Bd0.matrix_world @ w.co for w in Bd0.data.vertices]); _nk = _bv[(_bv[:, 2] > 1.39) & (_bv[:, 2] < 1.45) & (np.abs(_bv[:, 0]) < 0.1)]; YC0 = float((_nk[:, 1].min() + _nk[:, 1].max()) / 2); RN0 = float((_nk[:, 0].max() - _nk[:, 0].min()) / 2)
# bras : faces dont au moins un sommet est porté par le bras (léger recouvrement sous le bord du maillot)
b = copie('CorpsBras'); bm = bmesh.new(); bm.from_mesh(b.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if max(WB[v.index] for v in f.verts) < 0.3 and max(WN[v.index] for v in f.verts) < 0.12 and (lambda c: not (c.z > 1.34 and np.hypot(c.x, c.y - YC0) < RN0 + 0.04))(b.matrix_world @ f.calc_center_median())], context='FACES')   # bras, cou et bande de l'encolure
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(b.data); bm.free()
# maillot : faces du tronc, écartées le long des normales
m = copie('Maillot')
cb = bpy.data.objects['CorpsBas']; mb = cb.data.copy()                       # le bas du maillot descend sur le pantalon (z > 0,90)
bmB = bmesh.new(); bmB.from_mesh(mb); bmesh.ops.delete(bmB, geom=[f for f in bmB.faces if (cb.matrix_world @ f.calc_center_median()).z < 0.86], context='FACES'); bmB.to_mesh(mb); bmB.free()
bm = bmesh.new(); bm.from_mesh(m.data); nH = len(bm.verts); bm.from_mesh(mb)
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); bm.normal_update()
bm.verts.ensure_lookup_table()
dl = bm.verts.layers.deform.active
wb = lambda v: sum(w for g, w in v[dl].items() if any(k in G[g] for k in ('Arm', 'ForeArm', 'Hand')) and 'Shoulder' not in G[g])
wn = lambda v: sum(w for g, w in v[dl].items() if G[g].endswith(('Neck', 'Head')))
# emmanchures : coupe le long de l'iso-ligne 0,4 du poids des bras, lissé sur le maillage (bords nets, plus de dents de scie)
Bd = bpy.data.objects['Body']; BV_ = np.array([Bd.matrix_world @ w.co for w in Bd.data.vertices]); nk = BV_[(BV_[:, 2] > 1.39) & (BV_[:, 2] < 1.45) & (np.abs(BV_[:, 0]) < 0.1)]
YC = float((nk[:, 1].min() + nk[:, 1].max()) / 2); RN = float((nk[:, 0].max() - nk[:, 0].min()) / 2); print('cou : axe y', round(YC, 3), 'rayon', round(RN, 3))
def encol(v):                                          # encolure ronde : 1,8 cm autour du cou du Body
    p = ch.matrix_world @ v.co; r = np.hypot(p.x, p.y - YC)
    return float(np.clip((RN + 0.014 - r) / 0.01, 0, 1)) if p.z > 1.36 else 0.0
bm.verts.ensure_lookup_table(); F = {v.index: max(wb(v), encol(v)) for v in bm.verts}   # bras et encolure
for _ in range(12):
    F = {v.index: 0.5 * F[v.index] + 0.5 * sum(F[e.other_vert(v).index] for e in v.link_edges) / max(1, len(v.link_edges)) for v in bm.verts}
LF = bm.verts.layers.float.new('f')
for v in bm.verts: v[LF] = F[v.index]
ISO = 0.4; coupe = []
for e in list(bm.edges):
    a_, b_ = e.verts; fa, fb = a_[LF] - ISO, b_[LF] - ISO
    if fa * fb < 0:
        ne, nv = bmesh.utils.edge_split(e, a_, fa / (fa - fb)); nv[LF] = ISO; coupe.append(nv)
cs = set(coupe)
for f in list(bm.faces):
    vs = [v for v in f.verts if v in cs]
    if len(vs) == 2 and not bm.edges.get(vs):
        try: bmesh.utils.face_split(f, vs[0], vs[1])
        except Exception: pass
bmesh.ops.delete(bm, geom=[f for f in bm.faces if sum(v[LF] for v in f.verts) / len(f.verts) > ISO + 1e-4], context='FACES')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
from mathutils import Vector
from mathutils.bvhtree import BVHTree
zl = (ch.matrix_world.inverted() @ Vector((0, 0, 0.885))).z                          # ourlet droit (plan horizontal)
r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, zl), plane_no=(0, 0, 1), clear_inner=True)
bmP = bmesh.new(); bmP.from_mesh(ch.data); bmP.from_mesh(cb.data); TP = BVHTree.FromBMesh(bmP)          # surface de la peau (repère de l'objet)
bord = [v for v in bm.verts if v.is_boundary]
for _ in range(6):                                   # bords (emmanchures, encolure, bas) adoucis le long de leur boucle, puis reposés sur la peau
    bmesh.ops.smooth_vert(bm, verts=bord, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for v in bord:
        q, n, i, d = TP.find_nearest(v.co); v.co = q
bm.verts.ensure_lookup_table(); pres = set()
for v in bord:                                       # près des bords le tissu s'écarte un peu plus (la peau des bras ne le traverse pas)
    for e in v.link_edges:
        pres.add(e.other_vert(v))
for v in bm.verts:
    q, n, i, d = TP.find_nearest(v.co); zw = (ch.matrix_world @ q).z; v.co = q + n * ((0.009 if (v.is_boundary or v in pres) else 0.006) + 0.014 * max(0, min(1, (1.0 - zw) / 0.04)))   # bas : par-dessus le haut du pantalon
pa = bpy.data.objects['Pants']; mP = pa.data.copy(); mP.transform(ch.matrix_world.inverted() @ pa.matrix_world)   # pantalon dans le repère du maillot
bmPa = bmesh.new(); bmPa.from_mesh(mP); TPa = BVHTree.FromBMesh(bmPa); npa = 0
for v in bm.verts:                                   # bas du maillot : toujours par-dessus le pantalon (le jean dépassait en dents de scie)
    if (ch.matrix_world @ v.co).z > 1.02: continue
    q, n, i, d = TP.find_nearest(v.co)
    h = TPa.ray_cast(q - n * 0.03, n, 0.15)
    if h[0] is not None:
        t = (h[0] - q).dot(n)
        if (v.co - q).dot(n) < t + 0.012: v.co = q + n * (t + 0.012); npa += 1
print('maillot écarté du pantalon :', npa)
bm.to_mesh(m.data); bm.free()
mat = bpy.data.materials.new('Tissu_Maillot'); mat.use_nodes = True
p = mat.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = 0.9
m.data.materials.clear(); m.data.materials.append(mat)
# bande de peau d'origine au-dessus du poignet (0,52 < |x| < 0,6, gardée pour raccorder la main sous la manche du sweat) : objet à part,
# caché quand la peau du scan (CorpsBras ou CorpsHaut) est montrée — sinon elle flotte, plus pâle, sur l'avant-bras
B = bpy.data.objects['Body']; pg_ = B.copy(); pg_.data = B.data.copy(); pg_.name = pg_.data.name = 'Poignet'; bpy.context.scene.collection.objects.link(pg_)
def couper(o, garde):                                # coupes nettes (plans |x| = 0,52 et 0,605) ; garde = la bande (Poignet) ou le reste (Body)
    bm2 = bmesh.new(); bm2.from_mesh(o.data); Mi = o.matrix_world.inverted()
    for X in (0.52, 0.605):
        for sg in (1, -1):
            co = Mi @ Vector((X * sg, 0, 1.4)); no = (Mi.to_3x3() @ Vector((sg, 0, 0))).normalized()
            bmesh.ops.bisect_plane(bm2, geom=bm2.verts[:] + bm2.edges[:] + bm2.faces[:], plane_co=co, plane_no=no)
    bande = lambda f: 0.52 < abs((o.matrix_world @ f.calc_center_median()).x) < 0.605
    bmesh.ops.delete(bm2, geom=[f for f in bm2.faces if bande(f) != garde], context='FACES')
    bmesh.ops.delete(bm2, geom=[v for v in bm2.verts if not v.link_faces], context='VERTS'); bm2.to_mesh(o.data); bm2.free()
if pg_.data.shape_keys: pg_.shape_key_clear()
def couper(o, garde):                                # bande d'avant-bras d'origine (|x| 0,52 à 0,645) : à part, cachée quand l'avant-bras du modèle est montré
    bm2 = bmesh.new(); bm2.from_mesh(o.data); Mi = o.matrix_world.inverted()
    for X in (0.52, 0.63):
        for sg in (1, -1):
            co = Mi @ Vector((X * sg, 0, 1.4)); no = (Mi.to_3x3() @ Vector((sg, 0, 0))).normalized()
            bmesh.ops.bisect_plane(bm2, geom=bm2.verts[:] + bm2.edges[:] + bm2.faces[:], plane_co=co, plane_no=no)
    bande = lambda f: 0.52 < abs((o.matrix_world @ f.calc_center_median()).x) < 0.63
    bmesh.ops.delete(bm2, geom=[f for f in bm2.faces if bande(f) != garde], context='FACES')
    bmesh.ops.delete(bm2, geom=[v for v in bm2.verts if not v.link_faces], context='VERTS'); bm2.to_mesh(o.data); bm2.free()
if pg_.data.shape_keys: pg_.shape_key_clear()
couper(pg_, True); couper(B, False)

print('CorpsBras', len(b.data.vertices), 'Maillot', len(m.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1]); print('OK')
