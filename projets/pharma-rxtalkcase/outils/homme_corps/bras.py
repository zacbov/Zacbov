# Bras nus du patient homme (sweat retiré : vaccin, perfusion…) :
#  - CorpsBras : peau du scan portée par les bras (os Arm/ForeArm/Hand) ;
#  - Maillot   : tee-shirt sans manches ajusté au corps du scan (copie du tronc de CorpsHaut écartée de 4 mm, couleur du débardeur).
# Le débardeur d'origine (Shirt, fait pour l'ancien corps, plus étroit que le scan) est alors caché.
import bpy, bmesh, sys, numpy as np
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
# bras : faces dont au moins un sommet est porté par le bras (léger recouvrement sous le bord du maillot)
b = copie('CorpsBras'); bm = bmesh.new(); bm.from_mesh(b.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if max(WB[v.index] for v in f.verts) < 0.45 and max(WN[v.index] for v in f.verts) < 0.12], context='FACES')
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
bmesh.ops.delete(bm, geom=[f for f in bm.faces if min(wb(v) for v in f.verts) > 0.55 or min(wn(v) for v in f.verts) > 0.2], context='FACES')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
from mathutils import Vector
from mathutils.bvhtree import BVHTree
zl = (ch.matrix_world.inverted() @ Vector((0, 0, 0.885))).z                          # ourlet droit (plan horizontal)
r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, zl), plane_no=(0, 0, 1), clear_inner=True)
bmP = bmesh.new(); bmP.from_mesh(ch.data); bmP.from_mesh(cb.data); TP = BVHTree.FromBMesh(bmP)          # surface de la peau (repère de l'objet)
bord = [v for v in bm.verts if v.is_boundary]
for _ in range(30):                                  # bords (emmanchures, encolure, bas) adoucis le long de leur boucle, puis reposés sur la peau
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
bande = lambda o, f: 0.52 < abs((o.matrix_world @ f.calc_center_median()).x) < 0.605
for o, garde in ((pg_, True), (B, False)):
    if o is pg_ and o.data.shape_keys: o.shape_key_clear()
    bm2 = bmesh.new(); bm2.from_mesh(o.data); bmesh.ops.delete(bm2, geom=[f for f in bm2.faces if bande(o, f) != garde], context='FACES')
    bmesh.ops.delete(bm2, geom=[v for v in bm2.verts if not v.link_faces], context='VERTS')
    if o is B:   # Body a des formes : on passe par le maillage de base sans toucher aux clés (faces seules, sommets gardés)
        pass
    bm2.to_mesh(o.data); bm2.free()
print('Poignet', len(pg_.data.vertices), 'Body', len(B.data.vertices))
print('CorpsBras', len(b.data.vertices), 'Maillot', len(m.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1]); print('OK')
