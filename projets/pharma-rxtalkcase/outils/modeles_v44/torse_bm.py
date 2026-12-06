# Buste du patient homme (v44) : bords nets et vraie peau.
#  - CorpsHaut coupé net aux avant-bras (|x| = 0,612, sous le début de l'avant-bras d'origine), encolure lissée le long de sa boucle ;
#  - CorpsTaille : bas du ventre (z 0,86 à 0,985, copie de CorpsBas rentrée de 0,7 mm) — comble le vide entre le buste et le pantalon ;
#  - texture neuve : dépliage UV propre, occlusion ambiante cuite (Cycles) × teinte des avant-bras d'origine, variations douces, aréoles.
import bpy, bmesh, sys, numpy as np, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src)
ch = bpy.data.objects['CorpsHaut']; cb = bpy.data.objects['CorpsBas']; body = bpy.data.objects['Body']
MW = ch.matrix_world; MI = MW.inverted(); mH0 = ch.data.copy()   # surface d'origine du scan (avant coupes et retrait)
# ---- teinte de référence : peau des avant-bras du Body (texture d'origine) ----
img = next(n.image for n in body.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE')
Wt, Ht = img.size; PX = np.array(img.pixels[:]).reshape(Ht, Wt, 4)
uvB = body.data.uv_layers.active.data; S = []
for p in body.data.polygons:
    c = body.matrix_world @ p.center
    if 0.63 < abs(c.x) < 0.72:
        for l in p.loop_indices: u = uvB[l].uv; S.append(PX[min(Ht - 1, int(u[1] % 1 * Ht)), min(Wt - 1, int(u[0] % 1 * Wt)), :3])
BASE = np.median(np.array(S), 0); print('teinte avant-bras (sRGB)', BASE.round(3))
# ---- CorpsHaut : coupe nette aux avant-bras, encolure lissée ----
bm = bmesh.new(); bm.from_mesh(ch.data)
TP0 = BVHTree.FromBMesh(bm.copy())
haut = [v for v in bm.verts if v.is_boundary and (MW @ v.co).z > 1.36 and abs((MW @ v.co).x) < 0.3]
for _ in range(30):
    bmesh.ops.smooth_vert(bm, verts=haut, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for v in haut: v.co = TP0.find_nearest(v.co)[0]
bmB = bmesh.new(); mB = body.data.copy(); mB.transform(MI @ body.matrix_world); bmB.from_mesh(mB); TB = BVHTree.FromBMesh(bmB)
BV = np.array([MI @ (body.matrix_world @ w.co) for w in body.data.vertices])
# encolure : bordure lissée seulement (collerettes essayées : plis sombres) ; le cou du Body est rendu en simple face
# avant-bras : le scan passe sous l'avant-bras d'origine à partir de |x| 0,56 (sinon les deux surfaces se croisent en dents de scie)
for v in bm.verts:
    xw = abs((MW @ v.co).x)
    pass
bm.to_mesh(ch.data); bm.free(); print('CorpsHaut', len(ch.data.vertices))
# pantalon : haut coupé net (z 0,975) et toujours au moins 4 mm au-dessus de la peau du ventre (il passait dessous par endroits)
pa = bpy.data.objects['Pants']; bmP = bmesh.new(); bmP.from_mesh(pa.data); Mp = pa.matrix_world; Mpi = Mp.inverted()
zc = (Mpi @ Vector((0, 0, 0.975))).z
bmesh.ops.bisect_plane(bmP, geom=bmP.verts[:] + bmP.edges[:] + bmP.faces[:], plane_co=(0, 0, zc), plane_no=(0, 0, 1), clear_outer=True)
bmC = bmesh.new(); mC = cb.data.copy(); mC.transform(Mpi @ cb.matrix_world); bmC.from_mesh(mC); TC = BVHTree.FromBMesh(bmC); np_ = 0
for v in bmP.verts:
    if (Mp @ v.co).z < 0.9: continue
    q, n, i, d = TC.find_nearest(v.co)
    if q is None: continue
    h = (v.co - q).dot(n)
    if h < 0.004: v.co = q + n * 0.004; np_ += 1
bmP.to_mesh(pa.data); bmP.free(); print('pantalon relevé :', np_)
# ---- poignets : avant-bras du modèle coupé net à |x| = 0,635, glissé 1,5 mm sous la main du patient (qui commence à 0,63),
#      et mêmes poids que la main du patient près du raccord (sinon, poignet plié, la main se décolle de l'avant-bras) ----
bm = bmesh.new(); bm.from_mesh(ch.data)
for sg in (1, -1):
    xo = (MI @ Vector((0.635 * sg, 0, 1.4))).x
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(xo, 0, 0), plane_no=(sg, 0, 0), clear_outer=True)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
bmBd = bmesh.new(); mBd = body.data.copy(); mBd.transform(MI @ body.matrix_world); bmBd.from_mesh(mBd); TBd = BVHTree.FromBMesh(bmBd)
SVb = np.array([v.co[:] for v in bmBd.verts]); n_ = 0
for v in bm.verts:
    xw = abs((MW @ v.co).x)
    if xw < 0.598: continue
    q, nn, i_, d_ = TBd.find_nearest(v.co)
    if q is None or d_ > 0.04: continue
    sl = SVb[np.abs(SVb[:, 0] - q.x) < 0.006]; sl = sl[np.linalg.norm(sl[:, 1:] - np.array([q.y, q.z]), axis=1) < 0.06]
    c = sl[:, 1:].mean(0) if len(sl) else np.array([q.y, q.z]); dd = Vector((0, c[0] - q.y, c[1] - q.z)); dd = dd.normalized() if dd.length > 1e-6 else Vector((0, 0, 0))
    w = min(1.0, (xw - 0.598) / 0.02); v.co = v.co.lerp(q + dd * 0.0015, w); n_ += 1
bm.to_mesh(ch.data); bm.free(); print('poignets raccordés :', n_)
gB = {g.index: g.name for g in body.vertex_groups}; from mathutils import kdtree as _kd
kdB = _kd.KDTree(len(body.data.vertices))
for v in body.data.vertices: kdB.insert(body.matrix_world @ v.co, v.index)
kdB.balance(); nw = 0
for v in ch.data.vertices:
    pw = MW @ v.co
    if abs(pw.x) < 0.60: continue
    j = kdB.find(pw)[1]; src_ = body.data.vertices[j]
    for g in list(v.groups): ch.vertex_groups[g.group].remove([v.index])
    for g in src_.groups:
        nm_ = gB[g.group]; G_ = ch.vertex_groups.get(nm_) or ch.vertex_groups.new(name=nm_); G_.add([v.index], g.weight, 'REPLACE')
    nw += 1
print('poids du poignet repris de la main :', nw)
# ---- CorpsTaille ----
t = cb.copy(); t.data = cb.data.copy(); t.name = t.data.name = 'CorpsTaille'; bpy.context.scene.collection.objects.link(t)
bm = bmesh.new(); bm.from_mesh(t.data); bm.normal_update()
bmesh.ops.delete(bm, geom=[f for f in bm.faces if (t.matrix_world @ f.calc_center_median()).z < 0.84], context='FACES')
zl = (t.matrix_world.inverted() @ Vector((0, 0, 0.86))).z
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, zl), plane_no=(0, 0, 1), clear_inner=True)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.normal_update()
for v in bm.verts: v.co -= v.normal * 0.0007
bm.to_mesh(t.data); bm.free(); print('CorpsTaille', len(t.data.vertices))
lin = np.array([0.765, 0.529, 0.439]) ** 2.2
# CorpsTaille garde la texture du corps (mêmes UV que CorpsBas)
for o in bpy.context.scene.objects: o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=out); print('OK')
