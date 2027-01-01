# Les tissus du jeu : de vraies étoffes, qui tombent, se froncent et se tassent. Calculées une fois, hors du jeu.
#   python3 cuisson/tissus.py [nom…]   →   client/matieres/tissus.bin   (même format que la redingote : client/paquet.js)
# Méthode : une grille de points reliés par des fils (PBD, « position based dynamics »), la pesanteur, des obstacles, et l'étoffe qui
# ne se traverse pas elle-même. Demande numpy, scipy et numba. Unités : mètres, y vers le haut.
# RÉGLAGES : FINESSE (écart entre deux points, m : plus petit = plus de plis, plus lourd) ; IMAGES (durée de la chute)
import gzip, json, os, sys, time
import numpy as np
from numba import njit
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
ici = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(7)

@njit(cache=True)
def fils(P, A, B, L, K, W):
    for i in range(len(A)):
        a, b = A[i], B[i]; w = W[a] + W[b]
        if w == 0: continue
        dx = P[b, 0] - P[a, 0]; dy = P[b, 1] - P[a, 1]; dz = P[b, 2] - P[a, 2]; d = (dx * dx + dy * dy + dz * dz) ** .5 + 1e-9
        s = K[i] * (d - L[i]) / d / w; u, v = W[a] * s, W[b] * s
        P[a, 0] += dx * u; P[a, 1] += dy * u; P[a, 2] += dz * u; P[b, 0] -= dx * v; P[b, 1] -= dy * v; P[b, 2] -= dz * v

@njit(cache=True)
def ecarter(P, Q, paires, r, W):
    for k in range(len(paires)):
        a, b = paires[k, 0], paires[k, 1]; w = W[a] + W[b]
        if w == 0: continue
        d = P[b] - P[a]; n = (d * d).sum() ** .5 + 1e-9
        if n < r: s = .5 * (n - r) / n / w; P[a] += d * s * W[a]; P[b] -= d * s * W[b]

def grille(R, plie=.12, biais=.35):
    """Les fils d'une étoffe dont R (h, w, 2) est le patron à plat : trame, biais, et raideur à la pliure."""
    h, w = R.shape[:2]; I = np.arange(h * w).reshape(h, w); r = R.reshape(-1, 2); A, B, K = [], [], []
    for (dj, di), k in {(0, 1): 1., (1, 0): 1., (1, 1): biais, (1, -1): biais, (0, 2): plie, (2, 0): plie}.items():
        a = I[:h - dj, max(0, -di):w - max(0, di)]; b = I[dj:, max(0, di):w + min(0, di)]; A.append(a.ravel()); B.append(b.ravel()); K.append(np.full(a.size, k))
    A, B, K = map(np.concatenate, (A, B, K)); m = rng.permutation(len(A)); A, B, K = A[m], B[m], K[m]
    return A, B, np.linalg.norm(r[A] - r[B], axis=1), K

def tomber(P, F, W, images, obstacle=None, tenir=None, epais=.006, sous=6, tours=10, frein=.985, g=9.81, pression=None):
    """Laisse tomber l'étoffe. obstacle(P) repousse ; tenir(P, k) impose des points (k va de 0 à 1) ; pression(P) ajoute une accélération."""
    P = P.reshape(-1, 3).astype(np.float64).copy(); V = np.zeros_like(P); A, B, L, K = F; dt = 1 / 60 / sous; Kt = 1 - (1 - K) ** (1 / 1.); voisins = {}
    for f in range(images):
        k = f / max(1, images - 1); paires = cKDTree(P).query_pairs(epais * 1.7, output_type='ndarray') if epais else np.zeros((0, 2), int)
        if len(paires): paires = paires[np.abs(tomber.rang[paires[:, 0]] - tomber.rang[paires[:, 1]]).max(1) > 2]
        for _ in range(sous):
            V[:, 1] -= g * dt
            if pression is not None: V += pression(P, k) * dt
            Q = P.copy(); P = P + V * dt * (W[:, None] > 0)
            for _ in range(tours): fils(P, A, B, L, Kt, W)
            if len(paires): ecarter(P, Q, paires, epais, W)
            if tenir is not None: tenir(P, k)
            if obstacle is not None:
                c = obstacle(P); m = c > 0
                if m.any(): P[m] = Q[m] + (P[m] - Q[m]) * np.array([.35, 1., .35])      # l'étoffe accroche un peu
                obstacle(P)
            V = (P - Q) / dt * frein; n = np.linalg.norm(V, axis=1); V *= np.minimum(1, 3. / (n + 1e-9))[:, None]
    return P
def rangs(h, w): j, i = np.meshgrid(np.arange(h), np.arange(w), indexing='ij'); return np.stack([j.ravel(), i.ravel()], 1)

def pave(x, z, haut, r):
    """Un matelas ou une table : pavé de demi-largeurs x, z, arêtes arrondies r, dessus légèrement bossu."""
    def f(P):
        y = haut + bosses(P[:, 0], P[:, 2]) * pave.mou; q = np.stack([np.abs(P[:, 0]) - (x - r), P[:, 1] - (y - r), np.abs(P[:, 2]) - (z - r)], 1); d = np.maximum(q, 0); n = np.linalg.norm(d, axis=1)
        ded = (q < 0).all(1); s = np.where(ded, q.max(1), n) - r; c = np.maximum(0, .002 - s); m = c > 0
        if m.any():
            N = d / (n[:, None] + 1e-9); e = np.argmax(q, 1); N[ded] = np.eye(3)[e[ded]]; sg = np.sign(P); sg[:, 1] = 1; P[m] += (N * sg)[m] * c[m][:, None]
        return c
    return f
pave.mou = 0.
def bosses(x, z): return .010 * np.sin(x * 4.1 + .6) * np.sin(z * 3.3 + 1.1) + .006 * np.sin(x * 9 + z * 5) + .004 * np.sin(z * 13 - x * 7)

PIECES = {}
def normales(P): n = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)
def garder(nom, P, R, lisse=.7, sens=None, relief=None):
    """Lisse un peu, calcule les normales, et range la pièce. sens : direction que doit regarder l'endroit."""
    P = np.stack([gaussian_filter(P[..., c], lisse, mode='nearest') for c in range(3)], -1); n = normales(P)
    if sens is not None and (n @ np.array(sens, float)).mean() < 0: n = -n
    if relief is not None: P = P + n * relief[..., None]; m = normales(P); n = m * np.sign((m * n).sum(-1, keepdims=True))
    h, w = P.shape[:2]; I = np.arange(h * w).reshape(h, w); a, b, c, d = I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]
    t = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)]); fn = np.cross(P.reshape(-1, 3)[t[:, 1]] - P.reshape(-1, 3)[t[:, 0]], P.reshape(-1, 3)[t[:, 2]] - P.reshape(-1, 3)[t[:, 0]])
    if (fn * n.reshape(-1, 3)[t[:, 0]]).sum() < 0: t = t[:, ::-1]
    PIECES.setdefault(nom, []).append((P.reshape(-1, 3), n.reshape(-1, 3), R.reshape(-1, 2), t))

# ---------------------------------------------------------------- les pièces
def fronce(largeur, tissu, plis, n, irreg=.35):
    """Le haut d'un rideau froncé : une ligne ondulée de longueur `tissu` tenue dans `largeur`."""
    t = np.linspace(0, 1, 4000); ph = np.cumsum(1 + irreg * np.sin(t * 17 + 1) + irreg * .6 * np.sin(t * 41)); ph = ph / ph[-1] * plis * 2 * np.pi; a = .001
    for _ in range(60):
        x = t * largeur; z = a * np.sin(ph); l = np.hypot(np.diff(x), np.diff(z)).sum(); a *= (tissu / l) ** .8 if l < tissu * 1.5 else .7
    s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(z)))]); q = np.linspace(0, s[-1], n); return np.interp(q, s, x), np.interp(q, s, z)

def rideau():
    """Un pan de rideau froncé, retenu par une embrasse. Largeur .36 en haut, 1.45 de haut, tiré vers x = 0."""
    H, T, G, n, m = 1.50, 1.05, .36, 107, 131; x, z = fronce(G, T, 7, n); u, v = np.meshgrid(np.linspace(0, T, n), np.linspace(0, H, m)); R = np.stack([u, v], -1); tomber.rang = rangs(m, n)
    P = np.stack(np.broadcast_arrays(x[None], 1.45 - v, z[None]), -1).copy(); W = np.ones(n * m); W[:n] = 0; j0 = int(m * .60); bande = np.arange(j0 - 3, j0 + 4)[:, None] * n + np.arange(n); y0 = 1.45 - v[j0, 0] + .06
    def tenir(P, k):
        k = min(1, k / .55); k = k * k * (3 - 2 * k); cx = .18 * (1 - k) + .055 * k; a, b = .19 * (1 - k) + .060 * k, .10 * (1 - k) + .040 * k
        q = P[bande.ravel()]; dx, dz = (q[:, 0] - cx) / a, q[:, 2] / b; r = np.hypot(dx, dz); s = np.where(r > 1, 1 / np.maximum(r, 1e-6), 1); q[:, 0] = cx + dx * a * s; q[:, 2] = dz * b * s; q[:, 1] += (y0 + (q[:, 0] - cx) * .25 - q[:, 1]) * .02 * k; P[bande.ravel()] = q
    def mur(P): c = np.maximum(0, -.075 - P[:, 2]); P[:, 2] += c; return c * 0
    P = tomber(P, grille(R, .10), W, 200, mur, tenir, epais=.0065, sous=6, tours=12); garder('rideau', P.reshape(m, n, 3), R, .8, (0, 0, 1))

def rideau_l():
    """Le même, deux fois moins fin : pour les huit pans d'un lit, qu'on voit de plus loin."""
    z = np.load(ici + '/tmp/tissus/rideau.npz'); garder('rideau_l', z['P'].reshape(131, 107, 3)[::2, ::2], z['T'].reshape(131, 107, 2)[::2, ::2], .1, (0, 0, 1))

def tenture():
    """Un pan qui pend droit, froncé : .30 de large, 1.96 de haut. Celui du couloir des Nozière."""
    H, T, G, n, m = 1.96, .80, .30, 84, 120; x, z = fronce(G, T, 5, n, .5); u, v = np.meshgrid(np.linspace(0, T, n), np.linspace(0, H, m)); R = np.stack([u, v], -1); tomber.rang = rangs(m, n); s = np.linspace(0, 1, m)[:, None]
    P = np.stack(np.broadcast_arrays(x[None] - .15 + .012 * np.sin(s * 5 + x[None] * 9) * s, H - v, z[None] * (1 + .25 * s * np.sin(x[None] * 31 + 2)) + .01 * s * np.sin(s * 7)), -1).copy(); W = np.ones(n * m); W[:n] = 0
    P = tomber(P, grille(R, .10), W, 110, None, None, epais=.0065, tours=12, frein=.97); garder('tenture', P.reshape(m, n, 3), R, .8, (0, 0, 1))

def lambrequin(nom, L):
    """La frange du ciel de lit : une bande froncée, haute de .32, longue de L."""
    H, T, n, m = .33, L * 1.55, int(L * 120), 24; x, z = fronce(L, T, int(L * 13), n, .3); u, v = np.meshgrid(np.linspace(0, T, n), np.linspace(0, H, m)); R = np.stack([u, v], -1); tomber.rang = rangs(m, n); s = np.linspace(0, 1, m)[:, None]
    P = np.stack(np.broadcast_arrays(x[None] - L / 2, -v, z[None] * (1 + .5 * s * np.sin(x[None] * 11 + 1))), -1).copy(); W = np.ones(n * m); W[:n] = 0
    P = tomber(P, grille(R, .06), W, 70, None, None, epais=.006, tours=10, frein=.97); garder(nom, P.reshape(m, n, 3), R, .7, (0, 0, 1))

def couvre(nom, x, z0, z1, haut, chute, r=.05, mou=1., trop=.02, pique=0., plie=.14, epais=.008, pas=.017):
    """Une couverture jetée sur un matelas : elle couvre de z0 à z1, tombe de `chute` sur les côtés ; trop : ampleur en plus, qui fait les plis."""
    l = 2 * x + 2 * chute; n, m = int(l / pas) + 1, int((z1 - z0) / pas) + 1; k = 1 + trop; zc = (z0 + z1) / 2; u, v = np.meshgrid(np.linspace(-l / 2, l / 2, n), np.linspace(z0, z1, m)); R = np.stack([u, v - zc], -1) * k; tomber.rang = rangs(m, n); pave.mou = mou
    P = np.stack([u, haut + .05 + .012 * np.sin(u * 7 + v * 5) + .010 * np.sin(v * 11 - u * 4) + .006 * rng.standard_normal(u.shape), v], -1); P[..., 2] = zc + (v - zc) * .985; W = np.ones(n * m); ob = pave(x, 9., haut, r)
    P = tomber(P, grille(R, plie), W, 130, ob, None, epais=epais, tours=10, frein=.97); P = P.reshape(m, n, 3); re = None
    if pique: a, b = np.sin(R[..., 0] * np.pi / .13 + R[..., 1] * np.pi / .13), np.sin(R[..., 0] * np.pi / .13 - R[..., 1] * np.pi / .13); re = pique * (np.sqrt(np.abs(a * b)) - .55)
    garder(nom, P, R, .8, (0, 1, 0), re)

def nappe():
    """La toile cirée des Nozière : raide, elle casse aux quatre coins de la table."""
    x, z, H, c = .525, .39, .745, .15; l, L = 2 * (x + c), 2 * (z + c); pas = .014; n, m = int(l / pas) + 1, int(L / pas) + 1; u, v = np.meshgrid(np.linspace(-l / 2, l / 2, n), np.linspace(-L / 2, L / 2, m)); R = np.stack([u, v], -1); tomber.rang = rangs(m, n); pave.mou = 0
    P = np.stack([u, H + .012 + 0 * u + .003 * np.sin(u * 5 + v * 9), v], -1); P = tomber(P, grille(R, .55, .5), np.ones(n * m), 130, pave(x, z, H, .010), None, epais=.008, tours=14, frein=.97); garder('nappe', P.reshape(m, n, 3), R, .6, (0, 1, 0))

def oreiller(nom, l, h, gonfle, creux):
    """Deux toiles cousues bord à bord, gonflées, posées, puis creusées par une tête."""
    pas = .0125; n, m = int(l / pas) | 1, int(h / pas) | 1; u, v = np.meshgrid(np.linspace(-l / 2, l / 2, n), np.linspace(-h / 2, h / 2, m)); R = np.stack([u, v], -1); N = n * m; A, B, L, K = grille(R, .10); I = np.arange(N).reshape(m, n); bord = np.unique(np.concatenate([I[0], I[-1], I[:, 0], I[:, -1]]))
    F = [np.concatenate(q) for q in ((A, A + N, bord), (B, B + N, bord + N), (L, L, np.zeros(len(bord)) + .0005), (K, K, np.ones(len(bord))))]; P = np.concatenate([np.stack([u, .06 + e * .008 * np.cos(u / l * np.pi) * np.cos(v / h * np.pi) + .001 * rng.standard_normal(u.shape), v], -1).reshape(-1, 3) for e in (1, -1)]); tomber.rang = np.concatenate([rangs(m, n), rangs(m, n) + 999])
    def souffle(P, k):
        o = np.empty_like(P)
        for e, s in ((0, 1), (1, -1)): q = P[e * N:(e + 1) * N].reshape(m, n, 3); nn = np.cross(np.gradient(q, axis=0), np.gradient(q, axis=1)); nn *= s; o[e * N:(e + 1) * N] = (nn / pas ** 2).reshape(-1, 3) * gonfle * (min(1, k * 3) if k < .6 else .62)
        return o
    def sol(P):
        c = np.maximum(0, .001 - P[:, 1]); P[:, 1] += c
        if creux and sol.k > .45: d = P - np.array([l * .06, .24 - .075 * min(1, (sol.k - .45) / .15), .01]); r = np.linalg.norm(d * np.array([.8, 1, 1]), axis=1); e = np.maximum(0, .125 - r) * (sol.k < .85); P += d / (r[:, None] + 1e-9) * e[:, None]
        return c
    def t(P, k): sol.k = k
    P = tomber(P, F, np.ones(2 * N), 150, sol, t, epais=0, tours=10, frein=.93, pression=souffle)
    for e, s in ((0, 1), (1, -1)): garder(nom, P[e * N:(e + 1) * N].reshape(m, n, 3), R + (0, e), .7, (0, s, 0))

def jete(nom, l, h, graine, etendue):
    """Un linge laissé en tas : on le lâche froissé."""
    global rng; rng = np.random.default_rng(graine); pas = .0105; n, m = int(l / pas) + 1, int(h / pas) + 1; u, v = np.meshgrid(np.linspace(-l / 2, l / 2, n), np.linspace(-h / 2, h / 2, m)); R = np.stack([u, v], -1); tomber.rang = rangs(m, n); b = lambda s: gaussian_filter(rng.standard_normal(u.shape), s, mode='nearest') / (gaussian_filter(rng.standard_normal(u.shape), s).std() + 1e-9)
    P = np.stack([u * etendue + .012 * b(5), .10 + .028 * b(6), v * etendue + .012 * b(5)], -1)
    def sol(P): c = np.maximum(0, .002 - P[:, 1]); P[:, 1] += c; return c
    P = tomber(P, grille(R, .08), np.ones(n * m), 120, sol, None, epais=.007, tours=12, frein=.96); garder(nom, P.reshape(m, n, 3), R, .7, (0, 1, 0))

def pantalon():
    """Le pantalon de pyjama de la cave : deux jambes tenues par la ceinture. Origine au milieu, comme on le tient. Haut .46."""
    n, m = 45, 66; a = np.linspace(0, 2 * np.pi, n); s = np.linspace(0, 1, m)[:, None]
    for e in (-1, 1):
        cx = e * (.060 + .030 * s); rx = .064 + .012 * s; rz = .034 + .010 * s; R = np.stack(np.broadcast_arrays(a[None] * .064, .50 * s), -1); tomber.rang = rangs(m, n)
        P = np.stack(np.broadcast_arrays(cx + np.cos(a)[None] * rx * (1 + .10 * s * np.sin(a * 5 + e)[None]), .222 - .44 * s, np.sin(a)[None] * rz * (1 + .25 * s * np.sin(a * 4 + 1)[None])), -1).copy(); W = np.ones(n * m); W[:n * 2] = 0; F = grille(R, .10); I = np.arange(n * m).reshape(m, n)
        F = [np.concatenate(q) for q in zip(F, (I[:, 0], I[:, -1], np.full(m, .0004), np.ones(m)))]
        def genou(P, k): c = np.maximum(0, .16 - np.abs(P[:, 1] + .02)) / .16; P[:, 2] += .0004 * c * np.sin(P[:, 1] * 90)
        P = tomber(P, F, W, 90, None, genou, epais=.005, tours=12, frein=.96); garder('pantalon', P.reshape(m, n, 3), R + (0 if e < 0 else .5, 0), .6)
    for q in range(2):   # l'endroit est dehors
        P, N, T, I = PIECES['pantalon'][q]; c = P.copy(); c[:, 0] -= P[:, 0].mean(); c[:, 1] = 0
        if (c * N).sum() < 0: PIECES['pantalon'][q] = (P, -N, T, I[:, ::-1])

TOUT = {
    'rideau': rideau, 'rideau_l': rideau_l, 'tenture': tenture, 'lambrequin_l': lambda: lambrequin('lambrequin_l', 2.16), 'lambrequin_p': lambda: lambrequin('lambrequin_p', 1.66),
    'drap': lambda: couvre('drap', .77, -1.0, -.36, .66, .13, trop=.03, mou=.8), 'courtepointe': lambda: couvre('courtepointe', .785, -.36, .985, .684, .31, trop=.03, pique=.010), 'revers': lambda: couvre('revers', .792, -.56, -.27, .702, .28, trop=.035),
    'couverture': lambda: couvre('couverture', .625, -.30, .86, .672, .22, r=.045, trop=.035), 'revers_fer': lambda: couvre('revers_fer', .632, -.47, -.21, .688, .20, r=.045, trop=.035), 'drap_fer': lambda: couvre('drap_fer', .62, -.90, -.30, .655, .09, r=.045, trop=.03, mou=.8),
    'nappe': nappe, 'oreiller': lambda: oreiller('oreiller', .66, .46, 62, 1), 'traversin': lambda: oreiller('traversin', 1.18, .42, 70, 0), 'pantalon': pantalon, 'linge_a': lambda: jete('linge_a', .42, .40, 21, .62), 'linge_b': lambda: jete('linge_b', .38, .44, 11, .60),
}
if __name__ == '__main__':
    dossier = ici + '/tmp/tissus'; os.makedirs(dossier, exist_ok=True)
    for nom in sys.argv[1:] or TOUT:
        if nom == 'assembler': continue
        t0 = time.time(); PIECES.clear(); rng = np.random.default_rng(7); TOUT[nom](); P, N, T, I = zip(*PIECES[nom]); b = np.cumsum([0] + [len(p) for p in P[:-1]]); np.savez(f'{dossier}/{nom}.npz', P=np.concatenate(P), N=np.concatenate(N), T=np.concatenate(T), I=np.concatenate([i + k for i, k in zip(I, b)]))
        q = np.concatenate(P); print(f'{nom:14s} {len(q):6d} points  {time.time()-t0:5.1f} s  boîte', q.min(0).round(3), q.max(0).round(3), flush=True)
    V, Nn, T, I, G, base, n0 = [], [], [], [], [], 0, 0
    for nom in TOUT:
        if not os.path.exists(f'{dossier}/{nom}.npz'): continue
        z = np.load(f'{dossier}/{nom}.npz'); V.append(z['P']); Nn.append(z['N']); u = z['T'] - z['T'].min(0); T.append(u); I.append(z['I'] + base); G.append([nom, n0, int(z['I'].size)]); base += len(z['P']); n0 += z['I'].size
    V, Nn, T, I = np.concatenate(V), np.concatenate(Nn), np.concatenate(T), np.concatenate(I).ravel(); mn, ep = V.min(0), float(np.ptp(V, axis=0).max()); tete = json.dumps(dict(n=len(V), t=len(I), min=mn.tolist(), ech=ep, groupes=G)).encode(); tete += b' ' * (-(4 + len(tete)) % 4)
    brut = np.array([len(tete)], '<u4').tobytes() + tete + I.astype('<u4').tobytes() + np.round((V - mn) / ep * 65535).astype('<u2').tobytes() + np.round((T % 4) / 4 * 65535).astype('<u2').tobytes() + np.round(np.clip(Nn, -1, 1) * 127).astype('i1').tobytes()
    s = ici + '/../client/matieres/tissus.bin'; open(s, 'wb').write(gzip.compress(brut, 9, mtime=0)); print(len(V), 'points,', os.path.getsize(s) // 1024, 'Ko')
