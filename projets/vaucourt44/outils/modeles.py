# Convertit les modèles téléchargés (modeles-source/*.glb) en ressources du jeu : res/modeles.bin, res/modeles.json et atlas webp.
# Usage : python3 outils/modeles3.py   (lance tout ; il faut numpy, pillow et node)
import sys, os, json, subprocess, tempfile, numpy as np
from PIL import Image, ImageFilter, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import G
S = ICI + '/../modeles-source/'; RES = ICI + '/../res/'; TMP = tempfile.mkdtemp(); V = lambda *a: np.array(a, float)
nrm = lambda v: v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True)); lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def rot(axe, a): x, y, z = nrm(V(*axe)); c, s = np.cos(a), np.sin(a); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
def vers(a, b): a, b = nrm(a), nrm(b); ax = np.cross(a, b); n = np.linalg.norm(ax); return np.eye(3) if n < 1e-9 else rot(ax / n, np.arctan2(n, a @ b))
# maillage = dict(P,N,U,I,J,W,C,T) ; C couleur de sommet, T type (5 = atlas, 0 = uni)
def fondre(L):
    o = 0; R = {k: [] for k in 'PNUJWCI'}
    for m in L:
        n = len(m['P']); R['P'].append(m['P']); R['N'].append(m['N']); R['U'].append(m['U']); R['I'].append(m['I'] + o); R['J'].append(m.get('J', np.zeros((n, 4), int))); R['W'].append(m.get('W', np.tile([1., 0, 0, 0], (n, 1)))); R['C'].append(m.get('C', np.ones((n, 3)))); o += n
    return {k: np.concatenate(v) for k, v in R.items()}
def souder(m):
    k = np.concatenate([np.round(m['P'] * 2e5), np.round(m['N'] * 60), np.round(m['U'] * 8192), np.round(m['W'] * 50), m['J'], np.round(m['C'] * 99)], 1).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return reduire({**{c: m[c][i] for c in 'PNUJWC'}, 'I': inv.ravel()[m['I']]})
def reduire(m): u, inv = np.unique(m['I'], return_inverse=True); return {**{c: m[c][u] for c in 'PNUJWC'}, 'I': inv.ravel()}
def simplifier(m, cible, err=.02):
    m = souder(m)
    if len(m['I']) // 3 <= cible: return m
    f = TMP + '/s.bin'; open(f, 'wb').write(m['P'].astype('<f4').tobytes() + np.concatenate([m['N'], m['U']], 1).astype('<f4').tobytes() + m['I'].astype('<u4').tobytes())
    print('  ', subprocess.run(['node', ICI + '/simplifier.mjs', f, str(len(m['P'])), str(len(m['I'])), str(cible), str(err)], capture_output=True, text=True, cwd=ICI + '/..').stdout.strip() or 'ÉCHEC'); return reduire({**m, 'I': np.fromfile(f + '.o', '<u4').astype(int)})
BIN = []; OFF = 0; CAT = {'maillages': {}}
def ecrire(nom, m):
    global OFF
    m = souder(m); lo, hi = m['P'].min(0), m['P'].max(0); e = np.maximum(hi - lo, 1e-6); n = len(m['P']); W = np.round(m['W'] * 255).astype(int); W[:, 0] += 255 - W.sum(1); U = m['U']; assert n < 65536
    B = [np.round((m['P'] - lo) / e * 65535).astype('<u2'), np.round(np.clip(U, 0, 1) * 65535).astype('<u2'), m['I'].astype('<u2'), np.round(nrm(m['N']) * 127).astype('i1'), np.round(np.clip(m['C'], 0, 1) * 255).astype('u1')] + ([m['J'].astype('u1'), W.astype('u1')] if m['J'].any() else [])
    d = b''.join(x.tobytes() for x in B); d += b'\0' * (-len(d) % 4); CAT['maillages'][nom] = dict(o=OFF, v=n, i=len(m['I']), lo=lo.round(5).tolist(), e=e.round(5).tolist(), s=int(m['J'].any())); BIN.append(d); OFF += len(d); print(nom, n, 'sommets', len(m['I']) // 3, 'triangles', len(d) // 1024, 'Ko')
def piece(x, ech=1, R=np.eye(3), t=V(0, 0, 0), uv=(0, 0, 1, 1)):  # uv : case dans l'atlas (x, y, l, h), origine en haut à gauche
    U = x['U'] * [uv[2], uv[3]] + [uv[0], uv[1]]; U[:, 1] = 1 - U[:, 1]; return dict(P=x['P'] * ech @ R.T + t, N=nrm(x['N'] @ R.T), U=U, I=x['I'].copy())
# ---------------------------------------------------------------- images
def mat(g, i): m = g.g['materials'][i]; p = m['pbrMetallicRoughness']; f = lambda t: np.asarray(g.img(t['index']).convert('RGB'), float) / 255; return f(p['baseColorTexture']), f(p['metallicRoughnessTexture']), f(m['normalTexture'])
def taille(a, l, h=None): return np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).resize((l, h or l), Image.LANCZOS), float) / 255
def flou(a, s):
    r = int(s * 3) + 1; k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)); k /= k.sum()
    for ax in (0, 1): p = [(0, 0), (0, 0)]; p[ax] = (r, r); q = np.pad(a, p, 'edge'); a = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), ax, q)
    return a
def creux(n, k=1.): x, y = n[..., 0] * 2 - 1, n[..., 1] * 2 - 1; d = np.gradient(x, axis=1) - np.gradient(y, axis=0); f = lambda q: flou(d, q); return np.clip(1 - k * (f(1.2) * 1.2 + f(4) * 4 + f(12) * 10), .45, 1.45)[..., None]
lin = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); LUM = V(.3, .59, .11)
def teinte(c, n, coul, det=.35, k=1.): L = c @ LUM; m = np.median(L); d = np.clip(L / max(m, .02), .6, 1.5)[..., None]; return np.clip(lin(coul) * (1 + (d - 1) * det) * creux(n, k), 0, 1)
def masque(x, t): im = Image.new('L', (t, t)); d = ImageDraw.Draw(im); [d.polygon([tuple(p) for p in tr], fill=255) for tr in (x['U'] * t)[x['I'].reshape(-1, 3)]]; return np.asarray(im.filter(ImageFilter.MaxFilter(5)), float)[..., None] / 255
class Atlas:
    def __init__(s, l, h): s.c = np.zeros((h, l, 3)) + .2; s.r = np.zeros((h, l, 3)) + V(1, .8, 0); s.n = np.zeros((h, l, 3)) + V(.5, .5, 1); s.l, s.h = l, h
    def poser(s, x, y, t, c, r, n): s.c[y:y + t, x:x + t] = taille(c, t); s.r[y:y + t, x:x + t] = taille(r, t); s.n[y:y + t, x:x + t] = taille(n, t); return (x / s.l, y / s.h, t / s.l, t / s.h)
    def garder(s, nom):
        for k, q in (('c', 86), ('r', 78), ('n', 88)): Image.fromarray(np.uint8(np.clip(getattr(s, k), 0, 1) * 255)).save(f'{RES}mod_{nom}_{k}.webp', quality=q, method=6)
# ---------------------------------------------------------------- squelette commun
OS = json.load(open(ICI + '/squelette.json')); NOMS = [o[0] for o in OS]; ix = {n: i for i, n in enumerate(NOMS)}; SA, CA = np.sin(.26), np.cos(.26)
def reposer(P, N, J0, jupe=False):  # J0 : articulations du modèle (épaule, coude, poignet, hanche, cheville côté +x). Rend sommets en pose de repos + poids + articulations de repos
    H = {'ep': J0['ep'], 'co': J0['co'], 'po': J0['po'], 'ha': J0['ha'], 'ch': J0['ch']}; n = len(P); W = np.zeros((n, 18)); y = P[:, 1]
    L1, L2 = np.linalg.norm(H['co'] - H['ep']), np.linalg.norm(H['po'] - H['co']); repos = {k: V(*o[2]) for k, o in zip(NOMS, OS)}
    a = lis(1.03, 1.15, y); b = lis(1.22, 1.36, y); c = lis(1.475, 1.535, y); d = lis(1.535, 1.585, y); W[:, ix['bassin']] = 1 - a; W[:, ix['colonne']] = a * (1 - b); W[:, ix['poitrine']] = b * (1 - c); W[:, ix['cou']] = c * (1 - d); W[:, ix['tete']] = d
    T = {}; Ar = V(SA, -CA, 0)
    for s, k in ((1, 'g'), (-1, 'd')):
        m = V(s, 1, 1); e, co, po = H['ep'] * m, H['co'] * m, H['po'] * m; u1, u2 = nrm(co - e), nrm(po - co); ar = Ar * m
        t = (P - e) @ u1; dist = np.linalg.norm(P - e - np.clip(t, 0, L1)[:, None] * u1, axis=1); t2 = (P - co) @ u2; d2 = np.linalg.norm(P - co - np.clip(t2, 0, L2 + .25)[:, None] * u2, axis=1)
        q = np.maximum(lis(-.05, .085, t) * (1 - lis(.1, .15, dist)), lis(-.06, .02, t2) * (1 - lis(.11, .16, d2))) * (P[:, 0] * s > .09); bi = nrm(u1 + u2); cc = lis(-.045, .045, (P - co) @ bi); W *= (1 - q)[:, None]; W[:, ix['bras_' + k]] += q * (1 - cc); W[:, ix['avant_bras_' + k]] += q * cc
        R1, R2 = vers(u1, ar), vers(u2, ar); ec, = [repos['bras_' + k]]; ec = V(e[0], e[1], e[2]); E1 = ec + ar * L1; T[ix['bras_' + k]] = (R1, e, ec); T[ix['avant_bras_' + k]] = (R2, co, E1); repos['bras_' + k] = ec; repos['avant_bras_' + k] = E1; repos['main_' + k] = E1 + ar * L2
    # jambes
    hh = (1 - lis(.84, .97, y)) if not jupe else (1 - lis(.78, 1.0, y)) * .8; cote = lis(-.035, .035, P[:, 0]); brasW = W[:, [ix[z + k] for z in ('bras_', 'avant_bras_') for k in 'gd']].sum(1); hh = hh * (brasW < .01)
    W *= (1 - hh)[:, None]; kn = 1 - lis(.44, .56, y); an = 1 - lis(.075, .135, y)
    for s, k, w in ((1, 'g', cote), (-1, 'd', 1 - cote)):
        W[:, ix['cuisse_' + k]] += hh * w * (1 - kn); W[:, ix['jambe_' + k]] += hh * w * kn * (1 - an); W[:, ix['pied_' + k]] += hh * w * kn * an
        m = V(s, 1, 1); ha, ch = H['ha'] * m, H['ch'] * m; R = vers(ch - ha, V(0, -1, 0)); rh = ha.copy(); ge = ha + (ch - ha) * (ha[1] - .5) / (ha[1] - ch[1]); repos['cuisse_' + k] = rh; repos['jambe_' + k] = V(rh[0], .5, rh[2]); repos['pied_' + k] = V(rh[0], .08, rh[2])
        T[ix['cuisse_' + k]] = (R, ha, rh); T[ix['jambe_' + k]] = (R, ge, repos['jambe_' + k]); T[ix['pied_' + k]] = (np.eye(3), ch, repos['pied_' + k])
    W /= W.sum(1, keepdims=True); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); W4 = np.zeros_like(W); np.put_along_axis(W4, o, w, 1)
    P2 = np.zeros_like(P); N2 = np.zeros_like(N)
    for i in range(18): R, p0, p1 = T.get(i, (np.eye(3), V(0, 0, 0), V(0, 0, 0))); P2 += W4[:, [i]] * ((P - p0) @ R.T + p1); N2 += W4[:, [i]] * (N @ R.T)
    return P2, nrm(N2), o, w, repos, L1, L2
# ---------------------------------------------------------------- mains articulées
class Main:
    def __init__(s):
        g = s.g = G(S + '76f4c7ae.glb'); sk = g.g['skins'][0]; ib = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); nm = [g.g['nodes'][j]['name'] for j in sk['joints']]; s.j = {n: np.linalg.inv(m)[:3, 3] for n, m in zip(nm, ib)}; s.nm = nm
        L = []; 
        for n in g.g['nodes']:
            if 'mesh' in n:
                for p in g.g['meshes'][n['mesh']]['primitives']:
                    a = p['attributes']
                    if 'JOINTS_0' in a: L.append(dict(P=g.acc(a['POSITION']).astype(float), N=g.acc(a['NORMAL']).astype(float), U=g.acc(a['TEXCOORD_0']).astype(float), I=g.acc(p['indices']).ravel().astype(int), J=g.acc(a['JOINTS_0']).astype(int), W=g.acc(a['WEIGHTS_0']).astype(float)))
        s.m = {k: np.concatenate([x[k] for x in L]) if k != 'I' else None for k in 'PNUJW'}; o = 0; I = []; [I.append(x['I'] + o) or (o := o + len(x['P'])) for x in L]; s.m['I'] = np.concatenate(I); s.ech = .098
    def q(s, pre): return next(n for n in s.nm if n.startswith(pre))
    def poser(s, c, F, N, contact, coude, doigts, pouce, avb=.45, ep=.012, uv=(0, 0, 1, 1)):  # c 'l' ou 'r' ; F direction des doigts, N normale de paume, angles absolus par phalange (degrés, 0 = tendu, 90 = vers la paume)
        j = s.j; h = j[s.q('hand_' + c)]; m1 = j[s.q('middle_01_' + c)]; f = nrm(m1 - h); si = j[s.q('index_01_' + c)] - j[s.q('pinky_01_' + c)]; si = nrm(si - f * (si @ f)); sg = 1 if c == 'l' else -1; n = np.cross(f, si) * sg; F = nrm(F); N = nrm(N - F * (N @ F)); Sx = np.cross(N, F) * sg
        B0 = np.stack([f, si, n], 1); B1 = np.stack([F, Sx, N], 1); R = B1 @ B0.T; pc = h + (m1 - h) * .72; w = contact - N * ep - R @ (pc - h) * s.ech; s.w = w; s.S = Sx; M = {}; X = lambda p: R @ (p - h) * s.ech + w
        M[s.q('hand_' + c)] = (R, h, w); la = j[s.q('lowerarm_' + c)]; Rl = vers(R @ (la - h), nrm(coude - w)) @ R; M[s.q('lowerarm_' + c)] = (Rl, h, w); M[s.q('upperarm_' + c)] = (Rl, h, w)
        for d in ('index', 'middle', 'ring', 'pinky', 'thumb'):
            jo = [j[s.q(f'{d}_0{k}_{c}')] for k in (1, 2, 3)] + [j[s.q(f'{d}_03_{c}_end')]]; p = X(jo[0]); base = nrm(R @ (jo[1] - jo[0]))
            for k in range(3):
                d0 = R @ (jo[k + 1] - jo[k]); 
                if d == 'thumb': v = pouce[k]; dr = nrm(F * v[0] + Sx * v[1] + N * v[2])
                else: a = np.radians(doigts[d][k]); e = doigts.get('e', {}).get(d, 0); dr = nrm(F * np.cos(a) + N * np.sin(a) + Sx * e)
                Rk = vers(d0, dr) @ R; M[s.q(f'{d}_0{k + 1}_{c}')] = (Rk, jo[k], p); M[s.q(f'{d}_03_{c}_end')] = (Rk, jo[k], p); p = p + Rk @ (jo[k + 1] - jo[k]) * s.ech
        m = s.m; P = np.zeros_like(m['P']); Nn = np.zeros_like(P); tot = np.zeros(len(P))
        for i, nn in enumerate(s.nm):
            if nn not in M: continue
            Rk, p0, p1 = M[nn]; ww = (m['W'] * (m['J'] == i)).sum(1); P += ww[:, None] * ((m['P'] - p0) @ Rk.T * s.ech + p1); Nn += ww[:, None] * (m['N'] @ Rk.T); tot += ww
        ky, iv = np.unique(np.round(m['P'] * 4000).astype(np.int64), axis=0, return_inverse=True); iv = iv.ravel(); T = m['I'].reshape(-1, 3); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ac = np.zeros((len(ky), 3)); [np.add.at(ac, iv[T[:, k]], fn) for k in range(3)]; Nn = nrm(ac[iv])
        ax = nrm(la - h); t = (m['P'] - h) @ ax / np.linalg.norm(la - h); ok = (tot > .98) & (t < avb); T = m['I'].reshape(-1, 3); T = T[ok[T].all(1)]; U = m['U'] * [uv[2], uv[3]] + [uv[0], uv[1]]; U[:, 1] = 1 - U[:, 1]
        return reduire(dict(P=P, N=nrm(Nn), U=U, I=T.ravel(), J=np.zeros((len(P), 4), int), W=np.tile([1., 0, 0, 0], (len(P), 1)), C=np.ones((len(P), 3))))
MAIN = Main()
gm = MAIN.g; peau = np.asarray(gm.img(gm.g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']).convert('RGB'), float) / 255
def peau_(t, k=(.74, .61, .53)): c = np.clip(taille(peau, t) * V(*k), 0, 1); L = (c @ LUM)[..., None]; c = np.clip(L + (c - L) * .9, 0, 1); rs = np.random.RandomState(4); b = np.asarray(Image.fromarray(np.uint8(rs.rand(64, 64) * 255)).resize((t, t), Image.BICUBIC).filter(ImageFilter.GaussianBlur(2)), float)[..., None] / 255; c = c * (1.06 - .2 * lis(.45, .8, b)) ; return c, np.zeros((t, t, 3)) + V(1, .6, 0), np.zeros((t, t, 3)) + V(.5, .5, 1)
# prises : tout est en repère d'arme (origine poignée, canon +z, dessus +y, droite du tireur −x)
def prise_d(contact, phi, psi=.45, index=(18, 42, 62), courbe=(58, 128, 176), coude=V(-.2, -.42, -.5)):
    up = V(0, 1, 0); N = V(np.cos(psi), 0, np.sin(psi)); F0 = V(-np.sin(psi), 0, np.cos(psi)); F = np.cos(phi) * F0 - np.sin(phi) * up; c = courbe
    return dict(c='r', F=F, N=N, contact=contact, coude=coude, doigts=dict(index=index, middle=c, ring=(c[0] + 2, c[1] + 2, c[2]), pinky=(c[0] + 2, c[1], c[2]), e=dict(index=.32, middle=.05)), pouce=[(.35, .55, .75), (.62, .3, .72), (.8, .0, .6)])
def prise_g(contact, courbe=(78, 138, 185), coude=V(.24, -.42, -.4), F=V(-.86, .0, .5), N=V(.12, 1, 0), pouce=((.3, .75, .55), (.5, .72, .45), (.6, .74, .25))):
    c = courbe; return dict(c='l', F=F, N=N, contact=contact, coude=coude, doigts=dict(index=(c[0] - 6, c[1] - 6, c[2] - 8), middle=c, ring=c, pinky=(c[0] + 2, c[1] + 2, c[2]), e=dict(index=.1, pinky=-.1)), pouce=list(pouce))
