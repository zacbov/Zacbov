#!/usr/bin/env python3
"""Extrait l'extérieur (sans organes) de living-mouse.glb (MouseBio_3D), le rigge et écrit assets/souris.glb.

Usage : python3 scripts/build_souris.py chemin/vers/living-mouse.glb [sortie.glb]
Le fichier source peut être compressé en gzip (c'est le cas de l'export MouseBio_3D).
Repère source : x latéral, y museau→queue, z vers le haut, mètres. Repère de sortie (three.js) : x latéral, y haut, z vers
l'avant (museau en +z), unités de souris = mètres × S, pattes posées sur y = 0.
"""
import sys, os, gzip, json, struct, io
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from glbread import G

S = 16.0                      # mètres → unités de la scène (corps ≈ 1,35 unité)
CX, ZG = 0.0185, -0.0072      # axe médian et plan du sol dans le repère source
Y0 = 0.052                    # milieu du corps : l'origine de la souris est au centre du tronc

src = sys.argv[1] if len(sys.argv) > 1 else 'living-mouse.glb'
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'souris.glb')
raw = open(src, 'rb').read()
if raw[:2] == b'\x1f\x8b': raw = gzip.decompress(raw)
tmp = '/tmp/_living_mouse.glb'; open(tmp, 'wb').write(raw)
g = G(tmp)
name2idx = {n['name']: i for i, n in enumerate(g.j['nodes'])}

def part(name): return g.mesh(name2idx['living:' + name])
def srgb2lin(c): c = np.clip(c, 0, 1); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def hexlin(h): return srgb2lin(np.array([int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]))
def hash3(P):  # bruit de valeur bon marché, déterministe
    return (np.sin(P[:, 0] * 91000 + P[:, 1] * 43000 + P[:, 2] * 17000) * 43758.5453) % 1.0
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def cluster(P, I, cell):
    """Décimation par regroupement de sommets dans une grille ; renvoie P', index de remappage, I'."""
    key = np.floor(P / cell).astype(np.int64)
    _, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    inv = inv.reshape(-1)
    Q = np.zeros((cnt.size, 3)); np.add.at(Q, inv, P); Q /= cnt[:, None]
    T = inv[I]; ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])
    return Q, inv, T[ok]

# ---------------------------------------------------------------- pièces conservées
# (nom, décimation, couleur) — la couleur est cuite dans les sommets
back, belly = hexlin('#7f6247'), hexlin('#d9c8ae')
parts = []
def add(name, cell, colorfn, group='fur'):
    d = part(name); P = d['POSITION'].astype(np.float64); I = d['idx'].astype(np.int64)
    N = d.get('NORMAL'); C0 = d.get('COLOR_0')
    if cell:
        Q, inv, I = cluster(P, I, cell)
        if C0 is not None: C = np.zeros((Q.shape[0], 3)); cnt = np.bincount(inv, minlength=Q.shape[0]); np.add.at(C, inv, C0); C0 = C / cnt[:, None]
        if N is not None: Nn = np.zeros_like(Q); np.add.at(Nn, inv, N); N = Nn
        P = Q
    # ne garder que les sommets utilisés
    used = np.unique(I); remap = -np.ones(P.shape[0], np.int64); remap[used] = np.arange(used.size)
    P = P[used]; I = remap[I]
    if N is not None: N = N[used]; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    if C0 is not None: C0 = C0[used]
    col = colorfn(P, N, C0)
    parts.append(dict(name=name, group=group, P=P, I=I, C=col))
    print(f'{name:10s} {P.shape[0]:7d} sommets {I.shape[0]:7d} triangles')

def coat(P, N, C0):
    nz = N[:, 2]; t = smooth(-.15, .55, nz)
    # museau et dessous de la tête plus clairs
    t = t * (1 - .35 * smooth(.012, .004, P[:, 1]))
    m = .86 + .28 * hash3(P * 1.0) + .06 * np.sin(P[:, 1] * 900 + P[:, 0] * 300)
    c = belly[None, :] * (1 - t[:, None]) + back[None, :] * t[:, None]
    return c * m[:, None]
tint = lambda h, k=1.0: (lambda P, N, C0: srgb2lin(C0) * hexlin(h)[None, :] * (.9 + .2 * hash3(P))[:, None] * k)
flat = lambda h: (lambda P, N, C0: np.tile(hexlin(h), (P.shape[0], 1)) * (.92 + .16 * hash3(P))[:, None])
add('skin', 0, coat)
add('pinnae', 0, tint('#e0a59a'))
add('forepaws', .0003, tint('#f2c9bd'))
add('hindpaws', .0003, tint('#f2c9bd'))
add('tail', 0, tint('#d99f98'))
add('nose', 0, tint('#e58f8d'))
add('lips', 0, flat('#9a5552'))
add('vibrissae', 0, flat('#efe9de'))
add('claws', 0, flat('#e9dfcf'))
add('eyelids', 0, flat('#c98c86'))
add('eyes', 0, flat('#0a0705'), 'eyes')
add('irises', 0, flat('#1b0f0b'), 'eyes')

# ---------------------------------------------------------------- squelette (repère source)
def centroid(name, side):
    P = part(name)['POSITION']; m = P[:, 0] > CX if side > 0 else P[:, 0] <= CX; return P[m].mean(0)
paw = {'FL': centroid('forepaws', 1), 'FR': centroid('forepaws', -1), 'HL': centroid('hindpaws', 1), 'HR': centroid('hindpaws', -1)}
T = part('tail')['POSITION']; ys = np.linspace(T[:, 1].min(), T[:, 1].max(), 11)
tail_pts = [T[(T[:, 1] >= a) & (T[:, 1] < b)].mean(0) for a, b in zip(ys[:-1], ys[1:])]
tail_pts[0] = np.array([CX, tail_pts[0][1] - .004, .003])
bones = []   # name, parent, joint, end
def B(n, p, j, e): bones.append(dict(name=n, parent=p, joint=np.array(j, float), end=np.array(e, float)))
B('root', None, [CX, .052, .008], [CX, .062, .008])
B('chest', 'root', [CX, .043, .008], [CX, .030, .010])
B('head', 'chest', [CX, .028, .011], [CX, .003, .009])
B('earL', 'head', [CX + .0070, .0268, .0155], [CX + .0120, .0268, .0215])
B('earR', 'head', [CX - .0070, .0268, .0155], [CX - .0120, .0268, .0215])
B('hips', 'root', [CX, .062, .008], [CX, .080, .004])
for k, nm in (('FL', 'legFL'), ('FR', 'legFR')): B(nm, 'chest', [paw[k][0], .0275, .0085], paw[k])
for k, nm in (('HL', 'legHL'), ('HR', 'legHR')): B(nm, 'hips', [paw[k][0], .0735, .0085], paw[k])
for i in range(10):
    e = tail_pts[i + 1] if i < 9 else tail_pts[9] + (tail_pts[9] - tail_pts[8])
    B(f'tail{i}', 'hips' if i == 0 else f'tail{i-1}', tail_pts[i], e)
bidx = {b['name']: i for i, b in enumerate(bones)}

def seg_dist(P, a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / max(ab @ ab, 1e-12), 0, 1); q = a + t[:, None] * ab
    return np.linalg.norm(P - q, axis=1), t
SIG = {'root': .014, 'chest': .011, 'head': .011, 'hips': .012, 'earL': .005, 'earR': .005}
def weights(P, part_name, group):
    n = P.shape[0]; W = np.zeros((n, len(bones)))
    if group == 'eyes' or part_name in ('nose', 'lips', 'vibrissae', 'eyelids'):
        W[:, bidx['head']] = 1; return W
    for i, b in enumerate(bones):
        d, t = seg_dist(P, b['joint'], b['end']); nm = b['name']
        if nm.startswith('leg'):
            w = np.exp(-(d / .0045) ** 2) * smooth(.25, .75, t) * (P[:, 2] < b['joint'][2] + .001)
        elif nm.startswith('tail'): w = np.exp(-(d / .0042) ** 2) * (1 if part_name == 'tail' else .15)
        elif nm.startswith('ear'): w = np.exp(-(d / SIG[nm]) ** 2) * (1.0 if part_name == 'pinnae' else 0)
        else: w = np.exp(-(d / SIG[nm]) ** 2) * (0 if (part_name == 'pinnae') else 1)
        W[:, i] = w
    if part_name == 'pinnae': W[:, bidx['head']] += .08 * np.exp(-((P[:, 2] - .0155) / .004) ** 2)
    W += 1e-6 * np.eye(len(bones))[bidx['root']]
    return W

# ---------------------------------------------------------------- conversion vers le repère de sortie + écriture
def to_out(P): return np.stack([(P[:, 0] - CX) * S, (P[:, 2] - ZG) * S, -(P[:, 1] - Y0) * S], 1)
for b in bones: b['joint_o'] = to_out(b['joint'][None])[0]

groups = {}
for p in parts:
    W = weights(p['P'], p['name'], p['group'])
    top = np.argsort(-W, axis=1)[:, :4]; w4 = np.take_along_axis(W, top, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-12)
    w8 = np.round(w4 * 255).astype(np.int64); w8[np.arange(w8.shape[0]), w8.argmax(1)] += 255 - w8.sum(1)
    p['J'] = top.astype(np.uint8); p['W'] = w8.astype(np.uint8)
    groups.setdefault(p['group'], []).append(p)

def merge(lst):
    off = 0; Ps, Is, Cs, Js, Ws = [], [], [], [], []
    for p in lst:
        Ps.append(to_out(p['P'])); Is.append(p['I'] + off); off += p['P'].shape[0]
        Cs.append(np.clip(np.round(p['C'] * 255), 0, 255)); Js.append(p['J']); Ws.append(p['W'])
    P = np.concatenate(Ps).astype(np.float32); I = np.concatenate(Is)   # rotation propre (det +1) : l'orientation des faces est conservée
    C = np.concatenate(Cs).astype(np.uint8); C = np.concatenate([C, np.full((C.shape[0], 1), 255, np.uint8)], 1)
    return P, I.astype(np.uint32).reshape(-1), C, np.concatenate(Js).astype(np.uint8), np.concatenate(Ws).astype(np.uint8)

blob = bytearray(); views, accs, meshes, nodes = [], [], [], []
def push(arr, target, ctype, typ, normalized=False, minmax=False):
    while len(blob) % 4: blob.append(0)
    views.append(dict(buffer=0, byteOffset=len(blob), byteLength=arr.nbytes, target=target)); blob.extend(arr.tobytes())
    a = dict(bufferView=len(views) - 1, componentType=ctype, count=int(arr.shape[0]) if typ != 'SCALAR' else int(arr.size), type=typ)
    if normalized: a['normalized'] = True
    if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
for gname, lst in groups.items():
    P, I, C, J, W = merge(lst)
    attrs = dict(POSITION=push(P, 34962, 5126, 'VEC3', minmax=True), COLOR_0=push(C, 34962, 5121, 'VEC4', True),
                 JOINTS_0=push(J, 34962, 5121, 'VEC4'), WEIGHTS_0=push(W, 34962, 5121, 'VEC4', True))
    meshes.append(dict(name=gname, primitives=[dict(attributes=attrs, indices=push(I, 34963, 5125, 'SCALAR'), mode=4)]))
    nodes.append(dict(name=gname, mesh=len(meshes) - 1)); print(gname, P.shape[0], 'sommets,', I.size // 3, 'triangles')
extras = dict(scale=S, bones=[dict(name=b['name'], parent=b['parent'], joint=[round(float(v), 5) for v in b['joint_o']]) for b in bones])
J = dict(asset=dict(version='2.0', generator='jardin-spore build_souris.py (extérieur de MouseBio_3D living mouse)'), scene=0,
         scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, accessors=accs, bufferViews=views,
         buffers=[dict(byteLength=len(blob))], extras=extras)
js = json.dumps(J, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
while len(blob) % 4: blob.append(0)
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
with open(out, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js); f.write(struct.pack('<II', len(blob), 0x004E4942)); f.write(blob)
print('écrit', os.path.abspath(out), os.path.getsize(out) // 1024, 'Ko')
np.savez('/tmp/souris_debug.npz', **{f'{g}_{k}': v for g, lst in groups.items() for k, v in zip('PICJW', merge(lst))}, bones=np.array([b['joint_o'] for b in bones]), parents=np.array([bidx.get(b['parent'], -1) if b['parent'] else -1 for b in bones]))
