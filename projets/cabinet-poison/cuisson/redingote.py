# La redingote pendue au portemanteau : un vrai drapé, calculé par la simulation de tissu de Blender.
#   python3 cuisson/redingote.py   →   client/matieres/redingote.bin   (gzip : en-tête JSON, puis sommets quantifiés)
# Le corps et les manches sont coupés trop larges, suspendus aux épaules, et tombent ; revers, col, poches et
# boutons sont ensuite cousus sur l'étoffe retombée. Unités : mètres, y vers le haut, devant vers +z, ourlet en y = 0.
import bpy, json, gzip, os, sys, math
import numpy as np
from scipy.ndimage import gaussian_filter as flou, map_coordinates
ici = os.path.dirname(os.path.abspath(__file__)); HT = 1.06; NU, NV = 132, 72     # NU autour du corps, NV en hauteur
IMAGES = int(os.environ.get('IMAGES', 60)); interp = lambda x, X, Y: np.interp(x, X, Y)
if not os.environ.get('COUDRE'):
    # ---------------------------------------------------------------- coupe
    v = np.linspace(0, 1, NV); y = v * HT; u = np.linspace(-1, 1, NU)                 # u = −1 bord droit … 0 milieu du dos … 1 bord gauche
    rx = interp(v, [0, .30, .52, .62, .80, .90, .955, 1], [.262, .235, .186, .188, .222, .214, .135, .066]); rz = interp(v, [0, .30, .52, .62, .80, .90, .955, 1], [.150, .128, .098, .098, .112, .098, .078, .062])
    rx, rz = flou(rx, 2, mode='nearest'), flou(rz, 2, mode='nearest')
    croise = interp(v, [0, .5, .66, .84, 1], [.05, .10, .12, -.02, -.16])               # recouvrement des devants ; négatif : le col s'ouvre
    P = np.zeros((NV, NU, 3))
    for j in range(NV):
        a = np.pi + u * (np.pi + croise[j]); plis = 1 + (.11 * np.sin(a * 9 + 1) + .07 * np.sin(a * 14 + 2)) * max(0, 1 - v[j] / .5) ** 1.2
        P[j, :, 0] = np.sin(a) * rx[j] * plis; P[j, :, 2] = np.cos(a) * rz[j] * plis + (.010 * np.sign(u) * (np.abs(u) > .93)); P[j, :, 1] = y[j] - .052 * np.clip((np.abs(P[j, :, 0]) - .06) / .16, 0, 1) ** 1.3 * (v[j] > .8) * (v[j] - .8) / .2
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.frame_start, S.frame_end = 1, IMAGES; S.gravity = (0, 0, -9.81)
    B = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); Binv = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
    def grille(p, nom, boucle=False):
        h, w = p.shape[:2]; I = np.arange(h * w).reshape(h, w); F = np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 4)
        if boucle: F = np.concatenate([F, np.stack([I[:-1, -1], I[:-1, 0], I[1:, 0], I[1:, -1]], -1)])
        m = bpy.data.meshes.new(nom); m.from_pydata(B(p).reshape(-1, 3).tolist(), [], F.tolist()); o = bpy.data.objects.new(nom, m); S.collection.objects.link(o); return o
    def tissu(o, poids, reduit=0., raideur=14, flexion=.9):
        g = o.vertex_groups.new(name='tenu')
        for i, k in enumerate(poids.ravel()):
            if k > 0: g.add([i], float(k), 'REPLACE')
        c = o.modifiers.new('t', 'CLOTH'); s = c.settings; s.quality = 5; s.mass = .35; s.tension_stiffness = s.compression_stiffness = raideur; s.shear_stiffness = 6; s.bending_stiffness = flexion; s.air_damping = 2.5; s.vertex_group_mass = 'tenu'; s.pin_stiffness = 1.; s.shrink_min = reduit
        c.collision_settings.use_self_collision = bool(os.environ.get('SOI')); c.collision_settings.self_distance_min = .004; c.collision_settings.distance_min = .004; c.collision_settings.collision_quality = 2; c.point_cache.frame_end = IMAGES
    V, U = np.meshgrid(v, u, indexing='ij')
    corps = grille(P, 'corps'); tissu(corps, np.clip((V - .885) / .05, 0, 1), 0., 20, 5.)
    # le cintre et le mât, contre lesquels l'étoffe s'appuie
    def obstacle(x, yy, z, s): bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=(x, -z, yy)); o = bpy.context.object; o.scale = (s[0], s[2], s[1]); o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .004
    obstacle(0, HT * .80, 0, (.195, .09, .080)); obstacle(0, HT * .47, 0, (.05, .5, .05))
    # les manches : deux tubes cousus à l'emmanchure, plus longs que leur chute, qui se tassent
    M, Q0, NA, NL = [], [], 32, 46
    for s in (-1, 1):
        t = np.linspace(0, 1, NL); q = np.zeros((NL, NA, 3)); a = np.arange(NA) / NA * 2 * np.pi
        # l'axe de la manche sort de l'emmanchure, tourne sur la tête d'épaule, puis tombe, coude un peu avancé
        g = np.clip(t / .17, 0, 1); ang = g * np.pi / 2 * .97; R0 = .046; ds = np.clip((t - .17) / .83, 0, 1); cx = .162 + R0 * np.sin(ang) + .012 * np.sin(ds * np.pi) ; cy = HT * .853 - R0 * (1 - np.cos(ang)) - .56 * ds; cz = .004 + .060 * ds ** 1.8
        r1 = interp(t, [0, .12, .22, .55, 1], [.074, .063, .056, .051, .046]); r2 = interp(t, [0, .12, .22, .55, 1], [.062, .060, .058, .054, .048])
        for i in range(NL): e = 1 + .035 * np.sin(t[i] * 60 + 2 * np.sin(a)) * (t[i] > .22); U1 = np.array([-np.sin(np.pi / 2 - ang[i]) * 0 + np.sin(ang[i]), np.cos(ang[i])]); q[i, :, 0] = s * (cx[i] + np.cos(a) * r1[i] * e * U1[0]); q[i, :, 1] = cy[i] + np.cos(a) * r1[i] * e * U1[1]; q[i, :, 2] = cz[i] + np.sin(a) * r2[i] * e
        o = grille(q, f'manche{s}', True); Q0.append(q.copy()); w = np.clip((.24 - t) / .08, 0, 1)[:, None] * np.ones((1, NA)); tissu(o, w, -.03, 18, 9.); M.append(o)
    corps.modifiers.new('c', 'COLLISION')
    for o in [corps] + M: o.select_set(False)
    for f in range(1, IMAGES + 1): S.frame_set(f); print('image', f, flush=True)
    D = bpy.context.evaluated_depsgraph_get()
    def lire(o, h, w): m = o.evaluated_get(D).to_mesh(); a = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', a); return Binv(a.reshape(-1, 3)).reshape(h, w, 3)
    P2 = lire(corps, NV, NU); M2 = [lire(o, NL, NA) for o in M]; np.savez(ici + '/tmp/redingote.npz', P=P2, M0=M2[0], M1=M2[1], P0=P, Q0=Q0[0], Q1=Q0[1]); print('ourlet', P2[0, :, 1].min().round(3), 'largeur', np.ptp(P2[0, :, 0]).round(3), 'manches', M2[0][-1, :, 1].mean().round(3))

# ---------------------------------------------------------------- couture sur l'étoffe retombée
z = np.load(ici + '/tmp/redingote.npz'); P = z['P'].copy(); M = [z['M0'] * .3 + z['Q0'] * .7, z['M1'] * .3 + z['Q1'] * .7]; h_ = np.linspace(0, 1, len(P))[:, None, None]; k_ = np.interp(h_, [0, .35, .55, .75, 1], [.92, .80, .45, .35, .5]); P = P * k_ + z['P0'] * (1 - k_)   # l'entoilage du buste retient la coupe
NV, NU = P.shape[:2]; PIECES = []
for c in range(3): P[..., c] = flou(P[..., c], (.8, .8), mode='nearest')
def normales(p, boucle=False):
    q = np.concatenate([p[:, -1:], p, p[:, :1]], 1) if boucle else p; n = np.cross(np.gradient(q, axis=1), np.gradient(q, axis=0)); n = n[:, 1:-1] if boucle else n; return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)
def piece(mat, p, n, uv, envers=False, boucle=False):
    h, w = p.shape[:2]; i = np.arange(h * w).reshape(h, w); q = i if not boucle else np.concatenate([i, i[:, :1]], 1); a, b, c, d = q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]
    g = np.cross(p[0 if h < 2 else h // 2, 1] - p[h // 2, 0], p[min(h - 1, h // 2 + 1), 0] - p[h // 2, 0]) @ n[h // 2, 0]; t = np.stack([a, b, c, a, c, d], -1) if g > 0 else np.stack([a, c, b, a, d, c], -1)
    PIECES.append((mat, p.reshape(-1, 3), n.reshape(-1, 3), uv.reshape(-1, 2), t.reshape(-1)))
N = normales(P); ext = np.sign((N[..., 0] * P[..., 0] + N[..., 2] * P[..., 2]).mean()); N *= ext
L = np.concatenate([np.zeros((NV, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=-1), 1)], 1); UV = np.stack([L, np.linspace(0, HT, NV)[:, None] * np.ones((1, NU))], -1); e = .0016
piece(0, P + N * e, N, UV); piece(2, P - N * e, -N, UV)
def bord(a, b, uv): n = b - a; n = -n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9); piece(0, np.stack([a, b]), np.stack([n, n]), np.stack([uv, uv + .004]))
bord(P[0] + N[0] * e, P[0] - N[0] * e, UV[0]); bord(P[:, 0] + N[:, 0] * e, P[:, 0] - N[:, 0] * e, UV[:, 0]); bord(P[:, -1] + N[:, -1] * e, P[:, -1] - N[:, -1] * e, UV[:, -1])
lig = lambda v: np.asarray(v, float) * (NV - 1)
def prendre(v, d, cote):
    """Point de l'étoffe à la hauteur v (0 à 1) et à d mètres du bord avant ; cote : −1 premier bord, +1 dernier."""
    v, d = np.broadcast_arrays(np.asarray(v, float), np.asarray(d, float)); r = np.clip(lig(v), 0, NV - 1.001); c = np.empty(v.shape)
    for k in np.ndindex(v.shape):
        i = int(r[k]); w = r[k] - i; c[k] = sum(q * np.interp(d[k] if cote < 0 else L[j][-1] - d[k], L[j], np.arange(NU)) for j, q in ((i, 1 - w), (i + 1, w)))
    f = lambda A: np.stack([map_coordinates(A[..., q], [r, c], order=1, mode='nearest') for q in range(3)], -1); n = f(N); return f(P), n / np.linalg.norm(n, axis=-1, keepdims=True)
def poser(mat, V, Dd, cote, ep, uv=None):
    p, n = prendre(V, Dd, cote); q = p + n * ep[..., None]; m = normales(q); m *= np.sign((m * n).sum(-1).mean()); piece(mat, q, m, np.stack([Dd, V * HT], -1) if uv is None else uv); return q, m
t, k = np.meshgrid(np.linspace(0, 1, 34), np.linspace(0, 1, 12), indexing='ij')
for c in (-1, 1):                                                                 # revers à pointe
    V = .56 + .385 * t; lar = np.interp(t, [0, .25, .70, .84, .845, 1], [.004, .046, .086, .098, .060, .050]); poser(1, V, lar * k, c, .0034 + .0075 * np.sin(np.pi * k) ** .8 * np.minimum(1, t * 3) + .001)
t, k = np.meshgrid(np.linspace(0, 1, 90), np.linspace(0, 1, 9), indexing='ij')    # col rabattu, tout autour de l'encolure
Lt = L[-3, -1]
def tour(v, t):   # même proportion du tour à chaque rang : le col ne se vrille pas
    r = np.clip(lig(v), 0, NV - 1.001); c = (.03 + .94 * t) * (NU - 1); f = lambda A: np.stack([map_coordinates(A[..., q], [r, c], order=1, mode='nearest') for q in range(3)], -1); n = f(N); return f(P), n / np.linalg.norm(n, axis=-1, keepdims=True)
q, n = tour(1 - .062 * k, t); q = q + n * (.006 + .010 * np.sin(np.pi * np.minimum(1, k * 1.15)))[..., None]; q[..., 1] += .010 * (1 - k) ** 2; m = normales(q); m *= np.sign((m * n).sum(-1).mean()); piece(1, q, m, np.stack([t * Lt, k * .07], -1)); piece(1, q - m * .003, -m, np.stack([t * Lt, k * .07], -1))
t, k = np.meshgrid(np.linspace(0, 1, 12), np.linspace(0, 1, 22), indexing='ij')
for c in (-1, 1):                                                                 # rabats des poches de hanche
    q, m = poser(0, .445 - .062 * t * (1 - .10 * np.cos(np.pi * (k - .5))), .185 + .150 * k, c, .0036 + .0040 * np.sin(np.pi * np.clip(t, .1, .9)) + .003 * t); h, w = q.shape[:2]
    for ligne in (q[-1], q[:, 0], q[:, -1]): b = prendre(np.full(1, .4), np.full(1, .2), c)[1][0]; bord(ligne, ligne - b * .006, np.zeros((len(ligne), 2)))
poser(0, .786 + .024 * t, .128 + .100 * k, 1, .0030 + .0028 * np.sin(np.pi * t))   # poche de poitrine passepoilée
t, k = np.meshgrid(np.linspace(0, 1, 8), np.linspace(0, 1, 26), indexing='ij'); poser(4, .806 + t * (.012 + .017 * np.abs(np.sin(k * np.pi * 2.5 + .4))), .136 + .084 * k, 1, .0020 + .0035 * t + .0022 * np.sin(k * 24) * t)
def bouton(p, n, r=.0098):
    T = np.cross(n, [0, 1, 0]); T /= np.linalg.norm(T); W = np.cross(n, T); a = np.linspace(0, 2 * np.pi, 19); pr = [(1., 0), (1.02, .22), (.92, .36), (.74, .26), (.5, .24), (.01, .24)]; q = np.array([[p + (T * np.cos(b) + W * np.sin(b)) * r * x + n * (r * y + .002) for b in a] for x, y in pr]); m = normales(q); m *= np.sign((m @ n).mean() or 1); piece(3, q, m, np.zeros(q.shape[:2] + (2,)))
for v in (.545, .635, .725):
    for d in (.028, .150): p, n = prendre(np.array([v]), np.array([d]), 1); bouton(p[0], n[0])
for s, m in zip((-1, 1), M):
    for c in range(3): m[..., c] = flou(m[..., c], (.8, .8), mode=('nearest', 'wrap'))
    n = normales(m, True); ce = m.mean(1, keepdims=True); n *= np.sign(((m - ce) * n).sum(-1).mean()); h, w = m.shape[:2]; la = np.arange(w) / w * .42; lb = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(m.mean(1), axis=0), axis=-1))]); uv = np.stack(np.broadcast_arrays(la[None, :], lb[:, None]), -1)
    piece(0, m, n, uv, boucle=True); piece(2, m[-14:] - n[-14:] * .003, -n[-14:], uv[-14:], boucle=True); k0 = h - 9; piece(0, m[k0:] + n[k0:] * .0036, n[k0:], uv[k0:], boucle=True); r0 = m[k0]; piece(0, np.stack([r0, r0 + n[k0] * .0036]), np.stack([[[0, 1, 0]] * w] * 2).astype(float).reshape(2, w, 3), np.stack([uv[k0]] * 2), boucle=True)
    i = int(np.argmin(m[-5, :, 2] * 1.0 + 0 * m[-5, :, 0]))
    for a in (-4, -7): bouton(m[a, i] + n[a, i] * .003, n[a, i], .0072)
# un seul paquet, trié par matière
PIECES.sort(key=lambda q: q[0]); V, Nn, T, I, G = [], [], [], [], []; base = 0; n0 = 0
for mat, p, n, uv, t in PIECES:
    V.append(p); Nn.append(n); T.append(uv); I.append(t + base); base += len(p)
    if G and G[-1][0] == mat: G[-1][2] += len(t)
    else: G.append([mat, n0, len(t)])
    n0 += len(t)
V, Nn, T, I = np.concatenate(V), np.concatenate(Nn), np.concatenate(T), np.concatenate(I); mn, mx = V.min(0), V.max(0); ep = float((mx - mn).max())
if os.environ.get('VOIR'): np.savez(ici + '/tmp/coud.npz', V=V, N=Nn, I=I, G=np.array(G))
tete = json.dumps(dict(n=len(V), t=len(I), min=mn.tolist(), ech=ep, groupes=G)).encode(); tete += b' ' * (-(4 + len(tete)) % 4)
q = np.round((V - mn) / ep * 65535).astype('<u2'); u = np.round((T % 4) / 4 * 65535).astype('<u2'); nn = np.round(np.clip(Nn, -1, 1) * 127).astype('i1'); brut = np.array([len(tete)], '<u4').tobytes() + tete + I.astype('<u4').tobytes() + q.tobytes() + u.tobytes() + nn.tobytes()
open(ici + '/../client/matieres/redingote.bin', 'wb').write(gzip.compress(brut, 9, mtime=0)); print(len(V), 'sommets', len(I) // 3, 'triangles', os.path.getsize(ici + '/../client/matieres/redingote.bin') // 1024, 'Ko')
