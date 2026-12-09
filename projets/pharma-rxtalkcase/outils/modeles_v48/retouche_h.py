# Retouche du corps du patient homme (v48) — usage : python3 retouche_h.py <entree.blend> <sortie.blend>
#  1. bras du scan (CorpsHaut, CorpsBras) recentrés sur l'axe des os : ils étaient ~5,5 cm en arrière et 2–4 cm au-dessus
#     (reste de la pose A) → avant-bras décollé du poignet dès que le bras bouge ;
#     avant-bras amincis vers le poignet jusqu'à la section du poignet d'origine (Poignet / Body), un peu en dessous ;
#  2. cou : la peau du scan passe sous la peau du visage (Body) là où les deux se recouvrent (plus de taches qui se battent),
#     bord bas du cou du Body lissé le long de sa boucle ;
#  3. pantalon : haut toujours ≥ 5 mm au-dessus de la peau (CorpsHaut, CorpsTaille, CorpsBas) ;
#  4. carte de relief de la peau du corps : canal vert inversé (convention DirectX → glTF ; relief_corps_h.png = Image_2.png avec 255 − G), intensité 0,8.
import bpy, bmesh, sys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils import kdtree
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src)
O = bpy.data.objects
arm = [o for o in O if o.type == 'ARMATURE'][0]
def tete(n): return np.array(arm.matrix_world @ arm.data.bones['mixamorig_' + n].head_local)
def lisse(t, s=0.5):
    return 0.0 if t <= 0 else 1.0 if t >= 1 else t * t * (3 - 2 * t)
def pts(o): return np.array([o.matrix_world @ v.co for v in o.data.vertices])
def poser(o, P):
    MI = o.matrix_world.inverted()
    for v, p in zip(o.data.vertices, P): v.co = MI @ Vector(p)
    o.data.update()

# ---------- 1. bras ----------
ref = O['CorpsHaut']; PR = pts(ref)
sec_cible = {}
for nom in ('Poignet', 'Body'):
    if nom in O:
        Q = pts(O[nom])
        for x in np.arange(0.50, 0.66, 0.01):
            for sg in (1, -1):
                s = Q[np.abs(Q[:, 0] - sg * x) < 0.005]
                if len(s) > 6: sec_cible.setdefault((sg, round(x, 2)), []).append(s)
def axe(sg, x):
    S = 'Left' if sg > 0 else 'Right'
    a, f, h = tete(S + 'Arm'), tete(S + 'ForeArm'), tete(S + 'Hand')
    x = abs(x)
    if x <= abs(f[0]): t = (x - abs(a[0])) / (abs(f[0]) - abs(a[0])); return a + (f - a) * t
    t = (x - abs(f[0])) / (abs(h[0]) - abs(f[0])); return f + (h - f) * t
XS = np.arange(0.27, 0.645, 0.01)
# correspondance CorpsBras → CorpsHaut (CorpsBras est une partie de CorpsHaut : mêmes positions) ; CorpsBras recevra les positions finales
PB0 = pts(O['CorpsBras']); kdh = kdtree.KDTree(len(PR))
for i, p in enumerate(PR): kdh.insert(Vector(p), i)
kdh.balance(); MAPB = [kdh.find(Vector(p)) for p in PB0]
print('CorpsBras → CorpsHaut : écart max', max(m[2] for m in MAPB))
corr = {}
for sg in (1, -1):
    D = []; R = []; T = []
    for x in XS:
        s = PR[(np.abs(PR[:, 0] - sg * x) < 0.006)]
        c = (s.min(0) + s.max(0)) / 2; D.append(axe(sg, x) - c); R.append((s.max(0) - s.min(0)) / 2)
        k = (sg, round(x, 2)); t = np.concatenate(sec_cible[k]) if k in sec_cible else None
        T.append((t.max(0) - t.min(0)) / 2 * 0.96 if t is not None else None)
    D = np.array(D); R = np.array(R)
    K = np.ones((len(XS), 3))
    for i, t in enumerate(T):
        if t is not None: K[i, 1:] = np.minimum(1.0, t[1:] / np.maximum(R[i, 1:], 1e-4))
    def lis(A, r=2):
        B = A.copy()
        for i in range(len(A)): B[i] = A[max(0, i - r): i + r + 1].mean(0)
        return B
    Dl = lis(lis(D)); Dl[:, 0] = 0; K = lis(K, 1)
    corr[sg] = (Dl, K)
    print('bras', sg, 'décalage épaule', Dl[0].round(3), 'coude', Dl[len(XS) // 2].round(3), 'poignet', Dl[-1].round(3), 'amincissement poignet', K[-1].round(2))
def interp(A, x):
    u = np.clip((x - XS[0]) / 0.01, 0, len(XS) - 1.0001); j = int(u); t = u - j
    return A[j] * (1 - t) + A[j + 1] * t
def corrige(P):
    P = P.copy()
    for i, p in enumerate(P):
        sg = 1 if p[0] > 0 else -1; x = abs(p[0])
        f = lisse((x - 0.19) / 0.11)
        if f <= 0: continue
        Dl, K = corr[sg]
        q = p + interp(Dl, x) * f
        tt = lisse((x - 0.50) / 0.085)
        if tt > 0:
            c = axe(sg, x); k = interp(K, x); q = c + (q - c) * (1 + (k - 1) * tt); q[0] = p[0]
        P[i] = q
    return P
ch = O['CorpsHaut']; poser(ch, corrige(pts(ch))); print('bras recentrés (interpolés)')
def voisins(o):
    V = [[] for _ in o.data.vertices]
    for e in o.data.edges: a_, b_ = e.vertices; V[a_].append(b_); V[b_].append(a_)
    return V
def taubin(o, W, n=20):
    P = pts(o); Vn = voisins(o)
    for it in range(n):
        for lam in (0.5, -0.53):
            L = np.array([P[nb].mean(0) - P[i] if nb else np.zeros(3) for i, nb in enumerate(Vn)])
            P = P + lam * L * W[:, None]
    poser(o, P)
# avant-bras refaits en surface lisse : section d'origine au haut de l'avant-bras (x0) → section du poignet du patient (x1), interpolées
#  (l'avant-bras du scan, retourné de la pose A, avait des replis : « gant » froissé et plus clair)
X0, X1, NT = 0.465, 0.628, 48
def profil(P, sg, x, ec=0.006, fac=1.0):
    c = axe(sg, x); s_ = P[np.abs(P[:, 0] - sg * x) < ec]
    th = np.arctan2(s_[:, 2] - c[2], s_[:, 1] - c[1]); r = np.hypot(s_[:, 2] - c[2], s_[:, 1] - c[1])
    R = np.full(NT, np.nan)
    for k in range(NT):
        lo = -np.pi + k * 2 * np.pi / NT; m_ = (th >= lo) & (th < lo + 2 * np.pi / NT)
        if m_.any(): R[k] = np.percentile(r[m_], 75)
    ok = ~np.isnan(R); kk = np.arange(NT); R = np.interp(kk, kk[ok], R[ok], period=NT)
    for _ in range(2): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
    return R * fac
PP = pts(ch); PW = np.concatenate([pts(O[n]) for n in ('Poignet', 'Body') if n in O])
PRO = {sg: (profil(PP, sg, X0, 0.006, 0.95), profil(PW, sg, X1, 0.004, 0.97)) for sg in (1, -1)}
for sg in (1, -1): print('avant-bras', sg, 'rayon moyen haut', PRO[sg][0].mean().round(4), 'poignet', PRO[sg][1].mean().round(4))
def rint(R, th): u = (th + np.pi) / (2 * np.pi) * NT - 0.5; return np.interp(u % NT, np.arange(NT + 1), np.append(R, R[0]))
def rayonner(P):
    for i, p in enumerate(P):
        sg = 1 if p[0] > 0 else -1; x = abs(p[0])
        if x < X0 - 0.01: continue
        c = axe(sg, x); th = np.arctan2(p[2] - c[2], p[1] - c[1]); t = lisse((x - X0) / (X1 - X0))
        rt = rint(PRO[sg][0], th) * (1 - t) + rint(PRO[sg][1], th) * t
        w = lisse((x - (X0 - 0.01)) / 0.02); r0 = np.hypot(p[2] - c[2], p[1] - c[1])
        rn = r0 * (1 - w) + rt * w; P[i] = [p[0], c[1] + np.cos(th) * rn, c[2] + np.sin(th) * rn]
    return P
WA = np.array([lisse((abs(p[0]) - 0.40) / 0.05) for p in pts(ch)])
for cycle in range(4):                                                       # forme imposée, puis lissage (démêle les replis), puis forme de nouveau
    poser(ch, rayonner(pts(ch))); taubin(ch, WA, 12)
poser(ch, rayonner(pts(ch))); taubin(ch, WA * 0.5, 3); print('avant-bras refaits (surface lisse)')
# maillot : même correction des bras (emmanchures), puis ≥ 3 mm au-dessus de la peau, bords lissés le long de leurs boucles
ma = O['Maillot']

# ---------- 2. cou ----------
# 2a. haut du buste (encolure, trapèzes) : plis et froissures du bord découpé → lissage de Taubin pondéré
P = pts(ch); Vn = voisins(ch)
W = np.array([lisse((p[2] - 1.40) / 0.06) * (1 - lisse((abs(p[0]) - 0.20) / 0.05)) for p in P])
for it in range(24):
    for lam in (0.5, -0.53):
        L = np.array([P[nb].mean(0) - P[i] if nb else np.zeros(3) for i, nb in enumerate(Vn)])
        P = P + lam * L * W[:, None]
poser(ch, P); print('encolure lissée (Taubin) :', int((W > 0.01).sum()), 'sommets')
# 2b. bord bas du cou du Body lissé le long de sa boucle ; petits îlots de peau du Body sous le cou retirés (taches pâles sur la clavicule)
body = O['Body']
bm = bmesh.new(); bm.from_mesh(body.data); bm.faces.ensure_lookup_table(); vu = set(); morte = []
for f0 in bm.faces:
    if f0.index in vu: continue
    pile = [f0]; comp = []; vu.add(f0.index)
    while pile:
        f = pile.pop(); comp.append(f)
        for e in f.edges:
            for g in e.link_faces:
                if g.index not in vu: vu.add(g.index); pile.append(g)
    zs = [(body.matrix_world @ v.co).z for f in comp for v in f.verts]
    if len(comp) < 400 and max(zs) < 1.56 and min(zs) > 1.25: morte += comp
bmesh.ops.delete(bm, geom=morte, context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
bm.to_mesh(body.data); body.data.update(); bm.free(); print('îlots du Body retirés :', len(morte), 'faces')
bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table()
MW = body.matrix_world; MI = MW.inverted()
T0 = BVHTree.FromBMesh(bm.copy())
bord = [v for v in bm.verts if v.is_boundary and 1.30 < (MW @ v.co).z < 1.56 and abs((MW @ v.co).x) < 0.2]
for _ in range(40):
    bmesh.ops.smooth_vert(bm, verts=bord, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for v in bord: v.co = T0.find_nearest(v.co)[0]
def bouger_body(dep):                                                      # base et toutes les clés de forme (le visage garde ses expressions)
    for i, d in dep.items():
        d = Vector(d); body.data.vertices[i].co = body.data.vertices[i].co + d
        if body.data.shape_keys:
            for kb_ in body.data.shape_keys.key_blocks: kb_.data[i].co = kb_.data[i].co + d
    body.data.update()
bouger_body({v.index: v.co - body.data.vertices[v.index].co for v in bord}); print('bord du cou lissé :', len(bord))
def bvh_monde(o):
    b_ = bmesh.new(); m_ = o.data.copy(); m_.transform(o.matrix_world); b_.from_mesh(m_); b_.normal_update(); return BVHTree.FromBMesh(b_)
TB = bvh_monde(body)
kb = kdtree.KDTree(len(bord))
for i, v in enumerate(bord): kb.insert(MW @ v.co, i)
kb.balance()
NK, HD = tete('Neck'), tete('Head')
def dehors(q, n):                                                            # normale du Body orientée vers l'extérieur du cou (certaines faces sont retournées)
    q = np.array(q); t = np.clip((q[2] - NK[2]) / (HD[2] - NK[2]), -1, 2); c = NK + (HD - NK) * t; r = q - c; r[2] *= 0.3
    n = np.array(n); return n if n.dot(r) >= 0 else -n
# 2c. couture du cou : le buste (CorpsHaut, CorpsBras) passe PAR-DESSUS le bas du cou du Body et s'arrête sur une ligne nette,
#     1,2 cm au-dessus du bord du Body (dont le bord déchiqueté est ainsi caché) ; sous la ligne, le Body passe 1,5 mm dessous.
cb_ = O['CorpsBras']; PH = pts(ch); poser(cb_, np.array([PH[m[1]] for m in MAPB])); print('CorpsBras recopié')
GH = {g.index: g.name for g in ch.vertex_groups}; nw_ = 0                      # mêmes poids que CorpsHaut (les sommets du bord des emmanchures avaient des poids interpolés : échardes bras baissés)
for v, m in zip(cb_.data.vertices, MAPB):
    src_ = ch.data.vertices[m[1]]
    for g in list(v.groups): cb_.vertex_groups[g.group].remove([v.index])
    for g in src_.groups:
        G_ = cb_.vertex_groups.get(GH[g.group]) or cb_.vertex_groups.new(name=GH[g.group]); G_.add([v.index], g.weight, 'REPLACE')
    nw_ += 1
print('CorpsBras : poids repris de CorpsHaut', nw_)
BZ = np.array([MW @ v.co for v in bord]); C0 = np.array([NK[0], NK[1]])
def az(p): return np.arctan2(p[1] - C0[1], p[0] - C0[0])
def rayon(p): return np.hypot(p[0] - C0[0], p[1] - C0[1])
AZ = az(BZ.T); NB = 36; zb = np.full(NB, np.nan)
for k in range(NB):
    lo = -np.pi + k * 2 * np.pi / NB; m_ = (AZ >= lo) & (AZ < lo + 2 * np.pi / NB) & (BZ[:, 2] < 1.53)
    if m_.any(): zb[k] = BZ[m_, 2].max()
ok = ~np.isnan(zb); kk = np.arange(NB); zb = np.interp(kk, kk[ok], zb[ok], period=NB)
for _ in range(3): zb = (np.roll(zb, 1) + 2 * zb + np.roll(zb, -1)) / 4
ZS = zb + 0.012; print('couture du cou z min/max', ZS.min().round(3), ZS.max().round(3))
def z_seam(p):                                                              # remonte doucement vers l'épaule (pas de marche au bout de la couture)
    u = (az(p) + np.pi) / (2 * np.pi) * NB - 0.5; z = np.interp(u % NB, np.arange(NB + 1), np.append(ZS, ZS[0]))
    return z + lisse((rayon(p) - 0.085) / 0.045) * 0.08
def dehors_c(q, n):
    r = np.array([q[0] - C0[0], q[1] - C0[1], 0.0]); n = np.array(n); return n if n.dot(r) >= 0 else -n
for o in (ch,):
    b_ = bmesh.new(); b_.from_mesh(o.data); M_ = o.matrix_world; MI_ = M_.inverted(); Tfull = BVHTree.FromBMesh(b_.copy())
    proches = [e for e in b_.edges if all(rayon(M_ @ v.co) < 0.16 and abs((M_ @ v.co).z - z_seam(M_ @ v.co)) < 0.03 for v in e.verts)]
    bmesh.ops.subdivide_edges(b_, edges=proches, cuts=2, use_grid_fill=True)   # maillage plus fin près de la couture : bord plus net
    haut = {v.index for v in b_.verts if rayon(M_ @ v.co) < 0.17 and (M_ @ v.co).z > z_seam(M_ @ v.co)}
    morte = [f for f in b_.faces if any(v.index in haut for v in f.verts) and sum(v.index in haut for v in f.verts) >= 2]
    bmesh.ops.delete(b_, geom=morte, context='FACES'); bmesh.ops.delete(b_, geom=[v for v in b_.verts if not v.link_faces], context='VERTS')
    T0c = BVHTree.FromBMesh(b_.copy())
    lig = [v for v in b_.verts if v.is_boundary and rayon(M_ @ v.co) < 0.18 and (M_ @ v.co).z > 1.36]
    for _ in range(30):
        bmesh.ops.smooth_vert(b_, verts=lig, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        for v in lig:                                                        # glissé sur la surface d'origine jusqu'à la ligne de couture
            w_ = M_ @ v.co; w_.z = w_.z + (z_seam(w_) - w_.z) * 0.5; v.co = Tfull.find_nearest(MI_ @ w_)[0]
    b_.to_mesh(o.data); o.data.update(); b_.free()
    n_ = 0
    print(o.name, 'couture du cou : coupé net,', len(morte), 'faces retirées')
# 2d. Body sous la couture : 1,5 mm sous le buste (son bord déchiqueté reste caché)
TC = bvh_monde(ch); dep = {}
for v in body.data.vertices:                                                 # rayon horizontal depuis l'axe du cou : le Body reste 1,5 mm à l'intérieur du buste
    p = np.array(MW @ v.co)
    if p[2] < 1.25 or rayon(p) > 0.20: continue
    h = z_seam(p) - p[2]
    if h < 0.0: continue
    o_ = Vector((C0[0], C0[1], p[2])); dr = Vector((p[0] - C0[0], p[1] - C0[1], 0)); r = dr.length
    if r < 1e-4: continue
    dr.normalize(); hit = TC.ray_cast(o_ + dr * 0.01, dr, 0.3)
    if hit[0] is None: continue
    rc = (hit[0] - o_).length; w = lisse(h / 0.003)
    if r > rc - 0.0015: dep[v.index] = MI.to_3x3() @ (dr * ((rc - 0.0015 - r) * w))
bouger_body(dep); print('Body passé sous le buste :', len(dep))
# 2e. maillot refait : copie du buste (mêmes poids), coupes nettes par plans (emmanchures, encolure, ourlet), écarté de 4 mm
mat_m = ma.data.materials[0]; vieux = ma.data
ma.data = ch.data.copy(); ma.data.name = 'Maillot'; bpy.data.meshes.remove(vieux)
ct = O['CorpsBas']; bt_ = bmesh.new(); bt_.from_mesh(ma.data); mt_ = ct.data.copy(); mt_.transform(ma.matrix_world.inverted() @ ct.matrix_world)
n0_ = len(bt_.verts); bt_.from_mesh(mt_); bt_.to_mesh(ma.data); bt_.free()                       # haut de CorpsBas : même surface que le buste (coupée à 0,97), le maillot descend sur le pantalon
ma.vertex_groups.clear()
for src_o, off in ((ch, 0), (ct, n0_)):
    for g in src_o.vertex_groups:
        if g.name not in ma.vertex_groups: ma.vertex_groups.new(name=g.name)
    Gs = {g.index: g.name for g in src_o.vertex_groups}
    for v in src_o.data.vertices:
        for g in v.groups: ma.vertex_groups[Gs[g.group]].add([v.index + off], g.weight, 'REPLACE')
ma.data.materials.clear(); ma.data.materials.append(mat_m); ma.matrix_world = ch.matrix_world.copy()
b_ = bmesh.new(); b_.from_mesh(ma.data); Mw = ma.matrix_world; Mi = Mw.inverted()
bmesh.ops.delete(b_, geom=[f for f in b_.faces if (Mw @ f.calc_center_median()).z < 0.85], context='FACES')
bmesh.ops.delete(b_, geom=[v for v in b_.verts if not v.link_faces], context='VERTS')
bmesh.ops.remove_doubles(b_, verts=b_.verts[:], dist=2e-5)                      # buste + bas soudés
def couper(pt, no, garde_neg=True, filtre=None):
    """coupe par le plan (monde) et retire le côté positif de la normale"""
    P_ = Mi @ Vector(pt); N_ = (Mi.to_3x3().inverted().transposed() @ Vector(no)).normalized()
    geom = b_.verts[:] + b_.edges[:] + b_.faces[:]
    if filtre: geom = [x for x in geom if filtre(x)]
    bmesh.ops.bisect_plane(b_, geom=geom, plane_co=P_, plane_no=N_, clear_outer=garde_neg, dist=1e-5)
    bmesh.ops.delete(b_, geom=[v for v in b_.verts if not v.link_faces], context='VERTS')
couper((0, 0, 0.872), (0, 0, -1))                                             # ourlet
for sg in (1, -1): couper((sg * 0.192, 0, 1.38), (sg * 1, 0, 0.28))          # emmanchures
# encolure en U (devant) et ras du cou (dos) : ellipses dans le plan (x, z), bord affiné puis glissé sur la courbe
def f_enc(p):
    if p[1] < 0.02: return (p[0] / 0.088) ** 2 + ((p[2] - 1.53) / 0.16) ** 2 - 1
    return 1.0                                                                # dos : le bord du buste (couture du cou) sert d'encolure
# coupe exacte : polygone de 40 côtés par ellipse, chaque côté coupé par un plan (limité aux faces de son secteur), puis l'intérieur retiré
for devant, (a_, b2_, c_) in ((True, (0.088, 0.16, 1.53)),):
    NS = 40
    for k in range(NS):
        t0, t1 = -np.pi + 2 * np.pi * k / NS, -np.pi + 2 * np.pi * (k + 1) / NS
        E0 = np.array([a_ * np.cos(t0), c_ + b2_ * np.sin(t0)]); E1 = np.array([a_ * np.cos(t1), c_ + b2_ * np.sin(t1)])
        d_ = E1 - E0; n2 = np.array([d_[1], -d_[0]]); n2 /= np.linalg.norm(n2)
        if n2.dot((E0 + E1) / 2 - np.array([0, c_])) < 0: n2 = -n2
        def secteur(f):
            w_ = Mw @ f.calc_center_median()
            if (w_.y < 0.02) != devant or w_.z < 1.25: return False
            t_ = np.arctan2((w_.z - c_) / b2_, w_.x / a_); dt = (t_ - (t0 + t1) / 2 + np.pi) % (2 * np.pi) - np.pi
            return abs(dt) < 1.6 * np.pi / NS and abs(f_enc(w_)) < 0.5 if devant == (w_.y < 0.02) else False
        F_ = [f for f in b_.faces if secteur(f)]
        if not F_: continue
        E_ = list({e for f in F_ for e in f.edges}); V_ = list({v for f in F_ for v in f.verts})
        P_ = Mi @ Vector((E0[0], 0, E0[1])); N_ = (Mi.to_3x3().inverted().transposed() @ Vector((n2[0], 0, n2[1]))).normalized()
        bmesh.ops.bisect_plane(b_, geom=V_ + E_ + F_, plane_co=P_, plane_no=N_, dist=1e-6)
bmesh.ops.delete(b_, geom=[f for f in b_.faces if (Mw @ f.calc_center_median()).z > 1.25 and f_enc(Mw @ f.calc_center_median()) < -0.02], context='FACES')
bmesh.ops.delete(b_, geom=[v for v in b_.verts if not v.link_faces], context='VERTS')
# morceaux détachés (bouts d'avant-bras, etc.) : on garde la plus grande pièce
b_.faces.ensure_lookup_table(); vu = set(); pieces = []
for f0 in b_.faces:
    if f0.index in vu: continue
    pile = [f0]; comp = []; vu.add(f0.index)
    while pile:
        f = pile.pop(); comp.append(f)
        for e in f.edges:
            for g in e.link_faces:
                if g.index not in vu: vu.add(g.index); pile.append(g)
    pieces.append(comp)
pieces.sort(key=len)
for comp in pieces[:-1]:
    if len(comp) < 150: bmesh.ops.delete(b_, geom=comp, context='FACES')
bmesh.ops.delete(b_, geom=[v for v in b_.verts if not v.link_faces], context='VERTS')
b_.normal_update()
for v in b_.verts: v.co = v.co + v.normal * (0.004 / Mw.to_scale()[0])
bordm = [v for v in b_.verts if v.is_boundary]; T0m = BVHTree.FromBMesh(b_.copy())
for _ in range(8):
    bmesh.ops.smooth_vert(b_, verts=bordm, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for v in bordm: v.co = T0m.find_nearest(v.co)[0]
b_.to_mesh(ma.data); ma.data.update(); b_.free(); print('maillot refait :', len(ma.data.vertices), 'sommets ; pièces écartées', len(pieces) - 1)
TH = bvh_monde(ch); P = pts(ma); n_ = 0
for i, p in enumerate(P):
    q, n, fi, d = TH.find_nearest(Vector(p), 0.05)
    if q is None: continue
    n = np.array(n); sd = (p - np.array(q)).dot(n)
    if sd < 0.003: P[i] = p + n * (0.003 - sd); n_ += 1
poser(ma, P); print('maillot écarté de la peau :', n_)
# 2f. CorpsBras refait : copie du buste moins ce que le maillot recouvre (à plus de 1,2 cm de ses bords) — mêmes poids, même peau
vieux = cb_.data; cb_.data = ch.data.copy(); cb_.data.name = 'CorpsBras'; bpy.data.meshes.remove(vieux); cb_.matrix_world = ch.matrix_world.copy()
cb_.vertex_groups.clear()
Gh = {g.index: g.name for g in ch.vertex_groups}
for g in ch.vertex_groups: cb_.vertex_groups.new(name=g.name)
for v in ch.data.vertices:
    for g in v.groups: cb_.vertex_groups[Gh[g.group]].add([v.index], g.weight, 'REPLACE')
TM = bvh_monde(ma); bm_ = bmesh.new(); bm_.from_mesh(ma.data); Mm = ma.matrix_world
bv_ = [Mm @ v.co for v in bm_.verts if v.is_boundary]; kbm = kdtree.KDTree(len(bv_))
for i_, c_ in enumerate(bv_): kbm.insert(c_, i_)
kbm.balance(); bm_.free()
b_ = bmesh.new(); b_.from_mesh(cb_.data); Mc = cb_.matrix_world
def sous_maillot(p):
    q, n, fi, d = TM.find_nearest(p, 0.012)
    return q is not None and kbm.find(q)[2] > 0.012
morte = [f for f in b_.faces if sous_maillot(Mc @ f.calc_center_median()) or ((Mc @ f.calc_center_median()).z < 1.12 and abs((Mc @ f.calc_center_median()).x) < 0.25)]
bmesh.ops.delete(b_, geom=morte, context='FACES'); bmesh.ops.delete(b_, geom=[v for v in b_.verts if not v.link_faces], context='VERTS')
b_.to_mesh(cb_.data); cb_.data.update(); b_.free(); print('CorpsBras refait : buste moins', len(morte), 'faces sous le maillot')

# 2h. Poignet (bande de peau d'origine sous la manche du sweat) : bord haut évasé et remonté dans la manche — plus de fente claire à l'ourlet
if 'Poignet' in O:
    pg = O['Poignet']; P = pts(pg); x_ = np.abs(P[:, 0]); x0 = x_.min()
    for i, p in enumerate(P):
        w = 1 - lisse((abs(p[0]) - x0) / 0.03)
        if w <= 0: continue
        sg = 1 if p[0] > 0 else -1; c = axe(sg, abs(p[0])); r = p - c; r[0] = 0
        P[i] = c + r * (1 + 0.04 * w); P[i][0] = p[0] - sg * 0.035 * w
    poser(pg, P); print('poignet évasé dans la manche')

# ---------- 3. pantalon ----------
bmS = bmesh.new()
for nom in ('CorpsHaut', 'CorpsTaille', 'CorpsBas'):
    m = O[nom].data.copy(); m.transform(O[nom].matrix_world); bmS.from_mesh(m)
bmS.normal_update(); TS = BVHTree.FromBMesh(bmS)
pa = O['Pants']; P = pts(pa); n_ = 0
for i, p in enumerate(P):
    if p[2] < 0.80: continue
    q, n, fi, d = TS.find_nearest(Vector(p), 0.05)
    if q is None: continue
    s = (Vector(p) - q).dot(n); w = lisse((p[2] - 0.80) / 0.05)
    if s < 0.005: P[i] = p + np.array(n) * (0.005 - s) * w; n_ += 1
poser(pa, P); print('pantalon décollé de la peau :', n_)
b_ = bmesh.new(); b_.from_mesh(pa.data); Mp = pa.matrix_world; T0p = BVHTree.FromBMesh(b_.copy())
hautp = [v for v in b_.verts if v.is_boundary and (Mp @ v.co).z > 0.93]
for _ in range(25):
    bmesh.ops.smooth_vert(b_, verts=hautp, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for v in hautp: v.co = T0p.find_nearest(v.co)[0]
b_.to_mesh(pa.data); pa.data.update(); b_.free(); print('bord du pantalon lissé :', len(hautp))

# ---------- 4. relief ----------
mt = bpy.data.materials['Peau_corps_h']
for nd in mt.node_tree.nodes:
    if nd.type == 'NORMAL_MAP': nd.inputs['Strength'].default_value = 0.8
    if nd.type == 'TEX_IMAGE' and nd.image and 'Image_2' in nd.image.name:
        im2 = bpy.data.images.load('/home/claude/mh/basemesh/relief_corps_h.png'); im2.colorspace_settings.name = 'Non-Color'; nd.image = im2   # vert inversé (fait avec PIL : 255 − G)
        print('relief : vert inversé')
bpy.ops.wm.save_as_mainfile(filepath=out); print('OK')
