# 2e étape de « npm run cuire » : Blender Cycles calcule la lumière de l'appartement (directe et rebonds).
#   entrée  cuisson/tmp/scene.json + scene.bin    sortie  client/cuit/murs.webp + client/cuit/meubles.bin
# Demande le module Python « bpy » (pip install bpy) — ou : blender -b -P cuisson/cuire.py
#
# RÉGLAGES  RAYONS_MURS / RAYONS_MEUBLES : échantillons par point (128 = brouillon, 1024 = propre)
#           REBONDS : nombre de rebonds de la lumière (1 = direct seulement, 6 = pièce fermée réaliste)
import bpy, json, math, os, sys, gzip, time
import numpy as np
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree
RAYONS_MURS = int(os.environ.get('MURS', 512)); RAYONS_MEUBLES = int(os.environ.get('MEUBLES', 768)); REBONDS = 6
GAIN = (1., 1.)   # (fenêtre, flammes)
ici = os.path.dirname(os.path.abspath(__file__)); D = json.load(open(ici + '/tmp/scene.json')); B = open(ici + '/tmp/scene.bin', 'rb').read()
SCENE = D.get('scene', 'girard')
SORTIE = os.path.normpath(ici + '/../client/cuit' + ('' if SCENE == 'girard' else '/' + SCENE)); os.makedirs(SORTIE, exist_ok=True)
C = D['DECOUPE']['carte']; LMAX = D['LMAX']; t0 = time.time()
def dire(*a): print(f'[{time.time()-t0:6.1f} s]', *a, flush=True)
# trois.js : y vers le haut ; Blender : z vers le haut
def zup(a): a = a.reshape(-1, 3); return np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
def f32(o, n): return np.frombuffer(B, np.float32, n, o)
def lin(h):
    h = h.lstrip('#'); v = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; K = S.cycles
K.device = 'CPU'; K.max_bounces = REBONDS; K.diffuse_bounces = REBONDS; K.glossy_bounces = 0; K.sample_clamp_indirect = 6; K.use_adaptive_sampling = False; K.caustics_reflective = K.caustics_refractive = False
w = bpy.data.worlds.new('nuit'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
mats = {}
def matiere(c, img=None):
    k = tuple(round(x, 3) for x in c)
    if k in mats: return mats[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree; N.nodes.clear()
    d = N.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*k, 1); o = N.nodes.new('ShaderNodeOutputMaterial'); N.links.new(d.outputs[0], o.inputs[0]); mats[k] = m
    return m
def maille(l, nom, ombre=True):
    """Fusionne une liste d'éléments en un seul maillage : une seule cuisson au lieu d'une par objet."""
    P, N, I, M, base, mt = [], [], [], [], 0, []
    for e in l:
        i = np.frombuffer(B, np.uint32, e['t'] * 3, e['i']).reshape(-1, 3); m = matiere(e['couleur'])
        if m not in mt: mt.append(m)
        P.append(zup(f32(e['p'], e['n'] * 3))); N.append(zup(f32(e['nr'], e['n'] * 3))); I.append(i + base); M.append(np.full(len(i), mt.index(m), np.int32)); base += e['n']
    P, N, I, M = map(np.concatenate, (P, N, I, M)); me = bpy.data.meshes.new(nom); t = len(I)
    me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.loops.add(t * 3); me.loops.foreach_set('vertex_index', I.astype(np.int32).ravel())
    me.polygons.add(t); me.polygons.foreach_set('loop_start', np.arange(0, t * 3, 3, dtype=np.int32)); me.update()
    for m in mt: me.materials.append(m)
    me.polygons.foreach_set('material_index', M); me.polygons.foreach_set('use_smooth', np.ones(t, bool)); me.normals_split_custom_set_from_vertices(N.tolist())
    o = bpy.data.objects.new(nom, me); S.collection.objects.link(o); o.visible_shadow = o.visible_diffuse = ombre
    return o, P, I
mur, _, _ = maille(D['coque'], 'murs'); u = mur.data.uv_layers.new(name='uvL'); L = np.empty(len(mur.data.loops), np.int32); mur.data.loops.foreach_get('vertex_index', L); U = []
for e in D['coque']:
    uv = f32(e['uv'], e['n'] * 2).reshape(-1, 2); x, y, lw, lh = e['place']; U.append(np.stack([(x + uv[:, 0] * lw) / C, 1 - (y + (1 - uv[:, 1]) * lh) / C], 1))
u.data.foreach_set('uv', np.concatenate(U)[L].astype(np.float32).ravel())
pleins = [e for e in D['objets'] if e['ombre']]; minces = [e for e in D['objets'] if not e['ombre']]; meubles = []; Ps = Is = None
for l, nom, om in ((pleins, 'meubles', True), (minces, 'etiquettes', False)):
    o, P, I = maille(l, nom, om); a = o.data.attributes.new('aL', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; meubles.append((o, l))
    if om: Ps, Is = [P], [I]
# ------------------------------------------------------------ les sources
src = D['SOURCES']; F = D['fenetre']; jour = []; feux = []
sal = D['PLAN'].get('salon') or D['PLAN']['sejour']   # la pièce qui a la fenêtre principale
def lampe(nom, typ, p, coul, force, groupe, **k):
    l = bpy.data.lights.new(nom, typ); l.color = lin(coul); l.energy = force
    for a, v in k.items(): setattr(l, a, v)
    o = bpy.data.objects.new(nom, l); o.location = p; S.collection.objects.link(o); groupe.append(o); return o
def viser(o, vers): o.rotation_euler = (Vector(vers) - o.location).to_track_quat('-Z', 'Y').to_euler()
yc = F['y'] + F['h'] / 2
# le jour : une nappe devant la fenêtre, et un trait de lumière rasant (soleil bas, ou bec de gaz de la rue)
DEHORS = ('ciel', 'rayon') if 'ciel' in src else ('aube', 'reverbere')
# (px, py) : le milieu de la fenêtre ; (nx, ny) : vers l'intérieur ; (tx, ty) : le long du mur. Mur ouest par défaut, ou mur nord.
if F.get('mur') == 'nord': px, py, nx, ny, tx, ty = F['x'], -sal['z0'], 0, -1, 1, 0
else: px, py, nx, ny, tx, ty = sal['x0'], -F['z'], 1, 0, 0, 1
ciel = lampe('ciel', 'AREA', (px - .16 * nx, py - .16 * ny, yc), src[DEHORS[0]]['couleur'], src[DEHORS[0]]['force'], jour, shape='RECTANGLE', size=F['w'] + .5, size_y=F['h'] + .5); viser(ciel, (px + 3 * nx, py + 3 * ny, yc - 1.3))
r = lampe('rayon', 'AREA', (px - 3.6 * nx + 1.15 * tx, py - 3.6 * ny + 1.15 * ty, 4.25), src[DEHORS[1]]['couleur'], src[DEHORS[1]]['force'], jour, shape='DISK', size=.34, spread=math.radians(34)); viser(r, (px, py, yc))
# une seconde fenêtre, s'il y en a une (la cuisine des Nozière)
if 'fenetre2' in D:
    F2 = D['fenetre2']; y2 = F2['y'] + F2['h'] / 2
    c2 = lampe('ciel2', 'AREA', (F2['x'] - .16, -F2['z'], y2), src[DEHORS[0]]['couleur'], src[DEHORS[0]]['force'] * .55, jour, shape='RECTANGLE', size=F2['w'] + .4, size_y=F2['h'] + .4); viser(c2, (F2['x'] + 3, -F2['z'], y2 - 1.1))
for f in D['flammes']:
    x, y, z = f['p']; s = src[f['src']]; lampe(f['id'], 'POINT', (x, -z, y), s['couleur'], s['force'], feux, shadow_soft_size=s.get('rayon', .05))
S.render.bake.use_pass_direct = S.render.bake.use_pass_indirect = True; S.render.bake.use_pass_color = False; S.render.bake.margin = 3
def allumer(g):
    for o in jour + feux: o.hide_render = o not in g
def choisir(l):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in l: o.select_set(True)
    bpy.context.view_layer.objects.active = l[0]
def cuire_murs(g):
    allumer(g); K.samples = RAYONS_MURS; img = bpy.data.images.new('murs', C, C, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
    for m in mats.values():
        n = m.node_tree.nodes.get('cible') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'cible'; n.image = img; m.node_tree.nodes.active = n
    choisir([mur]); bpy.ops.object.bake(type='DIFFUSE', target='IMAGE_TEXTURES', use_clear=True); a = np.empty(C * C * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(C, C, 4)[:, :, :3].copy()
def cuire_meubles(g):
    allumer(g); K.samples = RAYONS_MEUBLES; R = {}
    for o, l in meubles:
        choisir([o]); bpy.ops.object.bake(type='DIFFUSE', target='VERTEX_COLORS'); a = np.empty(len(o.data.vertices) * 4, np.float32); o.data.attributes['aL'].data.foreach_get('color', a); a = a.reshape(-1, 4)[:, :3]; k = 0
        for e in l: R[e['p']] = a[k:k + e['n']].copy(); k += e['n']
    return [R[e['p']] for e in D['objets']]
if os.environ.get('ECRIRE'):      # reprend le dernier calcul : utile pour régler la suite sans tout recuire
    z = np.load(ici + f'/tmp/brut-{SCENE}.npz'); MJ, MF, oj, of = z['MJ'], z['MF'], z['OJ'].copy(), z['OF'].copy(); co = np.cumsum([e['n'] for e in D['objets']])[:-1]; OJ, OF = np.split(oj, co), np.split(of, co)
else:
    dire(len(D['coque']), 'murs,', sum(e['n'] for e in D['objets']), 'sommets'); MJ = cuire_murs(jour); dire('murs, jour'); MF = cuire_murs(feux); dire('murs, flammes'); OJ = cuire_meubles(jour); dire('meubles, jour'); OF = cuire_meubles(feux); dire('meubles, flammes')
    np.savez(ici + f'/tmp/brut-{SCENE}.npz', MJ=MJ, MF=MF, OJ=np.concatenate(OJ), OF=np.concatenate(OF))
# GAIN : la lumière se règle aussi après coup, sans recuire
MJ, MF = MJ * GAIN[0], MF * GAIN[1]; OJ = [a * GAIN[0] for a in OJ]; OF = [a * GAIN[1] for a in OF]
# ------------------------------------------------------------ débruitage des murs, mur par mur, pour ne pas mélanger deux surfaces
def lisser(a):
    try: import pyoidn
    except ImportError: dire('pyoidn absent : murs non débruités (pip install pyoidn)'); return a
    r = a.copy()
    for e in D['coque']:
        x, y, lw, lh = e['place']; m = 2; z = np.s_[C - y - lh - m:C - y + m, x - m:x + lw + m]
        r[z] = np.maximum(pyoidn.denoise(np.ascontiguousarray(a[z], np.float32), filter_type='RTLightmap'), 0)
    return r
MJ, MF = lisser(MJ), lisser(MF)
# ------------------------------------------------------------ sommets enfouis dans un autre meuble : ils prennent la lumière de leurs voisins
arbre = BVHTree.FromPolygons(np.concatenate(Ps).tolist(), np.concatenate(Is).tolist(), epsilon=0.)
dirs = [Vector((math.cos(a) * r, math.sin(a) * r, z)) for a, r, z in [(0, 0, 1)] + [(i * 1.2566, .8, .6) for i in range(5)]]; caches = 0
for e, a, b in zip(D['objets'], OJ, OF):
    P = zup(f32(e['p'], e['n'] * 3)); N = zup(f32(e['nr'], e['n'] * 3)); I = np.frombuffer(B, np.uint32, e['t'] * 3, e['i']).reshape(-1, 3); mauvais = np.zeros(e['n'], bool); tot = a.sum(1) + b.sum(1); seuil = np.median(tot) * .35
    for i in np.nonzero(tot <= seuil)[0]:
        n = Vector(N[i]); q = Vector((0, 0, 1)).rotation_difference(n); p = Vector(P[i]) + n * .0012; c = 0
        for d in dirs:
            v = q @ d; h = arbre.ray_cast(p, v, 4.)
            if h[0] is not None and (h[1].dot(v) > 0 or h[3] < .004): c += 1
        # noir sans raison (rien devant lui) : sa face est collée à une autre face, qui l'aveugle
        mauvais[i] = c >= 4 or (tot[i] < seuil * .06 and sum(1 for d in dirs if (arbre.ray_cast(p, q @ d, .06))[0] is None) >= 4)
    caches += int(mauvais.sum()); _, inv = np.unique(np.round(P * 5000).astype(np.int64), axis=0, return_inverse=True)
    A = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); A = np.concatenate([A, A[:, ::-1]])
    for _ in range(12):
        if not mauvais.any(): break
        ok = A[~mauvais[A[:, 1]] & mauvais[A[:, 0]]]
        if not len(ok): break
        s = np.zeros((e['n'], 6)); c = np.zeros(e['n']); np.add.at(s, ok[:, 0], np.concatenate([a, b], 1)[ok[:, 1]]); np.add.at(c, ok[:, 0], 1); g = c > 0; a[g] = (s[g] / c[g, None])[:, :3]; b[g] = (s[g] / c[g, None])[:, 3:]; mauvais[g] = False
    # léger lissage le long de la surface : le grain du calcul ne doit pas se voir
    for _ in range(2):
        s = np.zeros((e['n'], 6)); c = np.zeros(e['n']); ab = np.concatenate([a, b], 1); np.add.at(s, A[:, 0], ab[A[:, 1]]); np.add.at(c, A[:, 0], 1); g = c > 0; a[g] = a[g] * .6 + .4 * (s[g] / c[g, None])[:, :3]; b[g] = b[g] * .6 + .4 * (s[g] / c[g, None])[:, 3:]
dire(caches, 'sommets enfouis corrigés')
# ------------------------------------------------------------ écriture : racine carrée sur 8 bits, et part des flammes à côté
lum = np.array([.2126, .7152, .0722])
def coder(j, f): t = np.maximum(j + f, 0); return np.clip(np.sqrt(t / LMAX), 0, 1), np.clip((np.maximum(f, 0) @ lum) / np.maximum(t @ lum, 1e-5), 0, 1)
from PIL import Image
c, p = coder(MJ, MF); im = np.concatenate([c, np.repeat(p[:, :, None], 3, 2)], 0) if False else np.concatenate([np.repeat(p[:, :, None], 3, 2), c], 0)
im = np.flipud(im); im = (im * 255 + np.random.default_rng(1).random(im.shape)).clip(0, 255).astype(np.uint8); Image.fromarray(im).save(SORTIE + '/murs.webp', quality=88, method=6)
c, p = coder(np.concatenate(OJ), np.concatenate(OF)); a = np.round(np.concatenate([c, p[:, None]], 1) * 255).astype(np.uint8); open(SORTIE + '/meubles.bin', 'wb').write(gzip.compress(a.tobytes(), 9, mtime=0))
t = np.concatenate(OJ) @ lum + np.concatenate(OF) @ lum; dire('lumière des meubles : médiane %.3f, 95e centile %.3f, max %.2f' % (np.median(t), np.percentile(t, 95), t.max()))
for f in ('murs.webp', 'meubles.bin'): dire(f, os.path.getsize(SORTIE + '/' + f) // 1024, 'Ko')
