from modeles import *
# ================================================================ armes
def placer(L, R, ech, t): return [dict(x, P=x['P'] * ech @ R.T + t, N=nrm(x['N'] @ R.T)) for x in L]
def comps(x):
    k = np.round(x['P'] * 20000).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); par = np.arange(inv.max() + 1)
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, b, c in inv[x['I'].reshape(-1, 3)]: a, b, c = f(a), f(b), f(c); par[b] = a; par[f(c)] = a
    c = np.array([f(i) for i in inv]); return c
def extraire(x, garde): T = x['I'].reshape(-1, 3); k = garde[T[:, 0]]; f = lambda t: {**{q: x[q] for q in 'PNU'}, 'I': t.ravel(), 'nom': x['nom'], 'm': x['m']}; return f(T[k]), f(T[~k])
DEMI = rot((0, 1, 0), np.pi); X2Z = rot((0, 1, 0), -np.pi / 2)
def charger(nom):
    if nom == 'garand':
        L = placer(G(S + '1be4bb0f.glb').parts(), DEMI, .55, V(-.0145 * .55, 0, 0)); gun = next(x for x in L if 'Gun' in x['nom']); clip = next(x for x in L if 'pack' in x['nom']); c = comps(gun); sel = np.zeros(len(c), bool)
        for u in set(c):
            q = gun['P'][c == u]; a, b = q.min(0) / .55, q.max(0) / .55
            if (abs(a[2] + .169) < .01 and abs(b[2] - .151) < .01) or (abs(a[2] + .285) < .01 and abs(b[2] + .118) < .01): sel |= c == u
        cu, co = extraire(gun, sel); return co, cu, clip, 1, '1be4bb0f'
    if nom == 'kar':
        L = placer(G(S + 'd2e0c387.glb').parts(), X2Z, .555, V(0, 0, 0)); R = [x for x in L if 'Ammunition' in x['nom'] or ('Rifle' in x['nom'] and len(x['I']) > 3000)]; cu = [x for x in L if any(k in x['nom'] for k in ('Bolt', 'Cocking', 'Safety'))]; co = [x for x in L if any(k in x['nom'] for k in ('Body', 'Kar98k', 'Trigger', 'Magazine'))]
        return unir(co), unir(cu), unir(R), 0, 'd2e0c387'
    if nom == 'thompson':
        L = placer(G(S + 'c206d286.glb').parts(), DEMI, .945, V(0, 0, 0)); ot = ('Round45', 'Shell45', 'Swivel'); return unir([x for x in L if not any(k in x['nom'] for k in ot + ('Magazine', 'Shutter'))]), unir([x for x in L if 'Shutter' in x['nom']]), unir([x for x in L if 'Magazine' in x['nom']]), 0, 'c206d286'
    L = placer(G(S + '527929da.glb').parts(), np.eye(3), .4165, V(0, 0, 0)); a = [next(x for x in L if k in x['nom']) for k in ('Cube.011', 'Cube.005', 'Cube.003')]; return a[0], a[1], a[2], 0, '527929da'
def unir(L): o = 0; I = []; [I.append(x['I'] + o) or (o := o + len(x['P'])) for x in L]; return dict(P=np.concatenate([x['P'] for x in L]), N=np.concatenate([x['N'] for x in L]), U=np.concatenate([x['U'] for x in L]), I=np.concatenate(I), nom='', m=0)
# décalage : pour que la poignée tombe à l'origine et l'axe du canon à y≈0,035
if __name__ == '__main__' and 'mesure' in sys.argv:
    for n in ('garand', 'kar', 'thompson', 'mp40'):
        co, cu, ch, *_ = charger(n); P = co['P']; print('##', n, P.min(0).round(3), P.max(0).round(3), 'culasse', cu['P'].min(0).round(3), cu['P'].max(0).round(3), 'chargeur', ch['P'].min(0).round(3), ch['P'].max(0).round(3)); z0, z1 = P[:, 2].min(), P[:, 2].max()
        for z in np.linspace(z0 + .005, z1 - .005, 34): q = P[abs(P[:, 2] - z) < .012]; m = q[abs(q[:, 0]) < .003]; print('  z %.3f' % z, 'y', q[:, 1].min().round(3), q[:, 1].max().round(3), 'centre', m[:, 1].max().round(4) if len(m) else '', 'x', abs(q[:, 0]).max().round(3)) if len(q) else None
DEC = dict(garand=(0, .02, .225), kar=(None, .022, .21), thompson=(0, -.127, .062), mp40=(0, -.07, .13))
REG = dict(  # gain de couleur ; prises de main ; ligne de mire (hauteur et z du cran, hauteur et z du guidon) ; bouche, éjection
  garand=dict(gain=V(1.6, 1.5, 1.3), d=prise_d(V(-.02, -.022, -.05), -.2, .05, (30, 62, 88)), g=prise_g(V(.001, -.010, .35)), vise=(.0648, .035, .0643, .745), bouche=[0, .036, .775], garde=[0, -.006, .35], ejec=[-.02, .06, .1]),
  kar=dict(gain=V(1.2, 1.1, 1.), d=prise_d(V(-.02, -.024, -.062), -.2, .05, (30, 62, 88)), g=prise_g(V(.001, -.005, .32)), vise=(.0562, .262, .0541, .755), bouche=[0, .034, .765], garde=[0, -.004, .32], ejec=[-.02, .055, .1]),
  thompson=dict(gain=.62, d=prise_d(V(-.019, -.055, -.012), .1, .5), g=prise_g(V(.001, -.014, .29)), vise=(.056, -.095, .0625, .445), bouche=[0, .03, .45], garde=[0, -.01, .29], ejec=[-.025, .045, .1]),
  mp40=dict(gain=V(1.15, 1.1, 1.02), d=prise_d(V(-.018, -.055, -.012), .12, .5), g=prise_g(V(.001, -.03, .165)), vise=(.0615, .14, .0605, .52), bouche=[0, .034, .545], garde=[0, -.03, .165], ejec=[-.02, .05, .16]))
def plein(x, atl=(0, 0, 1, 1), C=None): U = x['U'] * [atl[2], atl[3]] + [atl[0], atl[1]]; U[:, 1] = 1 - U[:, 1]; n = len(x['P']); return reduire(dict(P=x['P'], N=nrm(x['N']), U=U, I=x['I'], J=np.zeros((n, 4), int), W=np.tile([1., 0, 0, 0], (n, 1)), C=np.ones((n, 3)) if C is None else C))
def manche(w, coude, haut, decal=.012, ech=None):
    x = G(S + 'e80b2307.glb').parts()[1]; k = x['P'][:, 0] < -.05; x, _ = extraire(x, k); x = reduire({**x, 'J': np.zeros((len(k), 4), int), 'W': np.ones((len(k), 4)), 'C': np.ones((len(k), 3))}); P = x['P']; c0 = P[P[:, 2] < .205].mean(0); c0 = (P[P[:, 2] < .205].min(0) + P[P[:, 2] < .205].max(0)) / 2; q = P[(P[:, 2] > .3) & (P[:, 2] < .46) & (P[:, 0] < -.66)]; e0 = (q.min(0) + q.max(0)) / 2; s0 = P[P[:, 0] > -.43].mean(0)
    f = lambda u, v: (lambda a, b: np.stack([a, b, np.cross(a, b)], 1))(nrm(u), nrm(v - nrm(u) * (v @ nrm(u)))); A = f(e0 - c0, s0 - e0); D = nrm(coude - w); B = f(D, haut); R = B @ A.T; e = ech or .6
    U = x['U'] * [.5, 1] + [.5, 0]; U[:, 1] = 1 - U[:, 1]; n = len(P); return dict(P=(P - c0) * e @ R.T + w + D * decal, N=nrm(x['N'] @ R.T), U=U, I=x['I'], J=np.zeros((n, 4), int), W=np.tile([1., 0, 0, 0], (n, 1)), C=np.zeros((n, 3)))  # C = 0 : étoffe, teintée par camp dans le jeu
def faire_armes():
    CAT['armes'] = {}
    for n in ('garand', 'kar', 'thompson', 'mp40'):
        co, cu, ch, cm, src = charger(n); d = list(DEC[n]); g = G(S + src + '.glb'); r = REG[n]
        if d[0] is None: q = co['P'][co['P'][:, 2] > .5]; d[0] = -(q[:, 0].min() + q[:, 0].max()) / 2
        if n == 'kar': P = co['P'] + V(*d); q = P[:, 2]; co['P'] = co['P'] + np.stack([0 * q, ((q > .225) & (q < .345)) * lis(.040, .049, P[:, 1]) * .007 + (q > .7) * lis(.042, .053, P[:, 1]) * .006, 0 * q], 1)  # hausse et guidon relevés : la ligne de mire passe au-dessus de la culasse
        yr, zr, yf, zf = r['vise']; Rv = rot((1, 0, 0), (yf - yr) / (zf - zr)); pv = V(0, yr, zr); r['mire'] = [0, yr, zr]
        for x in (co, cu, ch): x['P'] = (x['P'] + V(*d) - pv) @ Rv.T + pv; x['N'] = x['N'] @ Rv.T
        im = mat(g, 1 if n == 'garand' else 0); A = Atlas(1024, 1024); c = im[0]; L = (c @ LUM)[..., None]; met = im[1][..., 2:3]; c = c * r['gain']
        if n == 'thompson': c = np.where(met > .5, np.clip(L * .55, .1, .42) * V(1.02, 1, .96), np.clip(im[0] * 1.15, 0, 1))
        if n == 'kar': c = np.where(met > .5, np.clip(c * .62, 0, .5), c)
        rr = im[1].copy(); rr[..., 0] = 1; rr[..., 1] = np.clip(rr[..., 1], .28, .95); A.poser(0, 0, 1024, c, rr, im[2]); A.garder(n)
        co, cu = plein(co), plein(cu); cc = None
        if cm: t = mat(g, 0)[0]; uv = ch['U'] % 1; cc = np.clip(t[(uv[:, 1] * 1023).astype(int), (uv[:, 0] * 1023).astype(int)], .02, 1); ch['U'] = ch['U'] * 0
        ch = plein(ch, C=cc); cl = reduire(ch)['P']; pc = (cl.min(0) + cl.max(0)) / 2; pc = V(0, cl[:, 1].max(), pc[2]) if n in ('thompson', 'mp40') else V(0, cl[:, 1].min(), pc[2]); ch['P'] = ch['P'] - pc; pb = reduire(cu)['P']; pb = V(0, (pb[:, 1].min() + pb[:, 1].max()) / 2, pb[:, 2].mean()) if n != 'kar' else V(d[0], .034, .06); cu['P'] = cu['P'] - pb
        if n in ('garand', 'kar'): pc = V(0, .045, .1)
        ecrire(n + '_corps', co); ecrire(n + '_culasse', cu); ecrire(n + '_chargeur', simplifier(ch, 2600)); T = [{**co}, {**cu, 'P': cu['P'] + pb}] + ([{**ch, 'P': ch['P'] + pc}] if n in ('thompson', 'mp40') else []); ecrire(n + '_tout', simplifier(fondre(T), 3200, .05))
        uv = (0, 0, .5, 1); M = {}
        for k, hau in (('d', V(-.1, -.75, -.6)), ('g', V(.1, -.8, -.55))):
            m = MAIN.poser(uv=uv, avb=.22, **r[k]); w = MAIN.w.copy(); M[k] = w; ecrire(n + '_main_' + k, simplifier(fondre([m, manche(w, r[k]['coude'], hau)]), 5200))
        if n in ('garand', 'kar'):  # main gauche qui tient la lame-chargeur et l'enfonce
            k = dict(c='l', F=V(-.8, -.2, .5), N=V(-.45, -.8, -.25), contact=V(.012, .1, .085), coude=V(.5, -.3, .0), doigts=dict(index=(28, 60, 85), middle=(34, 70, 98), ring=(45, 88, 120), pinky=(52, 100, 135), e=dict(index=.05)), pouce=[(.35, .75, .45), (.5, .55, .6), (.55, .3, .75)])
            m = MAIN.poser(uv=uv, avb=.22, **k); ecrire(n + '_main_p', simplifier(fondre([m, manche(MAIN.w.copy(), k['coude'], V(.3, -.9, -.2))]), 5200))
        CAT['armes'][n] = dict(culasse=pb.round(5).tolist(), chargeur=pc.round(5).tolist(), poignets={k: v.round(4).tolist() for k, v in M.items()}, clipCouleur=cm, **{k: r[k] for k in ('mire', 'bouche', 'garde', 'ejec')})
    A = Atlas(2048, 1024); c, r, nn = peau_(1024); A.poser(0, 0, 1024, c, r, nn); g = G(S + 'e80b2307.glb'); nm = np.asarray(g.img(2).convert('RGB'), float) / 255; A.poser(1024, 0, 1024, np.clip(.72 * creux(taille(nm, 1024), .9) + np.zeros(3), 0, 1), np.zeros((1024, 1024, 3)) + V(1, .95, 0), nm); A.garder('mains')
# ================================================================ soldats
def mains_corps(rest, arme, uv):  # mains posées sur l'arme, ramenées dans le repère de repos de chaque poignet
    L = []; Q = {}
    for k, s in (('g', 1), ('d', -1)):
        r = REG[arme][k]; m = MAIN.poser(uv=uv, avb=.3, **r); w = MAIN.w.copy(); a = V(SA * s, -CA, 0); E = nrm(w - r['coude']); Sx = nrm(MAIN.S - E * (MAIN.S @ E)); z = V(0, 0, 1); A = np.stack([a, z, np.cross(a, z)], 1); B = np.stack([E, Sx, np.cross(E, Sx)], 1); R = A @ B.T; n = len(m['P'])
        m = simplifier(m, 1100, .03); n = len(m['P']); m['P'] = (m['P'] - w) @ R.T + rest['main_' + k]; m['N'] = m['N'] @ R.T; m['J'] = np.tile([ix['main_' + k], 0, 0, 0], (n, 1)); L.append(m); Qi = R.T; t = np.sqrt(max(0, 1 + np.trace(Qi))) / 2; q = V(Qi[2, 1] - Qi[1, 2], Qi[0, 2] - Qi[2, 0], Qi[1, 0] - Qi[0, 1]) / (4 * t); Q[k] = [*q.round(5).tolist(), round(float(t), 5)]
    return L, Q
def habiller(parts, J0, nom, arme, uvm, lods, jupes=(), rigides={}):
    L = []
    for x in parts:
        m = x; n = len(m['P']); P, N, j, w, rest, L1, L2 = reposer(m['P'], m['N'], J0, any(k in x['nom'] for k in jupes))
        for k, o in rigides.items():
            if any(q in x['nom'] for q in k): j = np.tile([ix[o], 0, 0, 0], (n, 1)); w = np.tile([1., 0, 0, 0], (n, 1)); P, N = m['P'], m['N']
        L.append(dict(P=P, N=N, U=m['U'], I=m['I'], J=j, W=w, C=np.ones((n, 3))))
    mm, Q = mains_corps(rest, arme, uvm); B = fondre(L)
    for i, (c, e) in enumerate(lods): ecrire(f'{nom}{i}', fondre([simplifier(B, c, e)] + ([simplifier(m, 1100 if i == 0 else 260, .2) for m in mm])))
    par = {o[0]: o[1] for o in OS}; CAT.setdefault('soldats', {})[nom] = dict(os=[dict(n=n, p=ix[par[n]] if par[n] in ix else -1, x=(rest[n] - (rest[par[n]] if par[n] in ix else 0)).round(5).tolist()) for n in NOMS], L1=round(float(L1), 5), L2=round(float(L2), 5), qg=Q['g'], qd=Q['d'])
def faire_us():
    g = G(S + 'dcbe89cd.glb'); raw = g.parts(); s = .915; A = Atlas(2048, 1024); I = [mat(g, i) for i in range(6)]; c = I[4][0] * 0 + .1; r = I[4][1] * 0 + V(1, .8, 0); n = I[4][2].copy()
    for x in raw:
        m = masque(x, 1024); q = x['m']; col = I[q][0]
        if q == 4: col = teinte(col, I[4][2], '#665839' if 'r.018' in x['nom'] else '#50462f', .9, .8) if any(k in x['nom'] for k in ('r.018', 'r.011')) else np.clip(col * V(2.1, 2.0, 1.55), 0, 1)
        if q == 2: col = teinte(col, I[2][2], '#43452f', .25, 1)
        if q == 3: col = np.clip(col * 1.7, 0, 1)
        if q == 1: col = np.clip(col * V(.9, .81, .74), 0, 1)
        rr = I[q][1].copy(); rr[..., 0] = 1; rr[..., 1] = np.clip(rr[..., 1], .5 if q in (1, 3) else .72 if q == 2 else .85 if q == 4 else .3, 1); rr[..., 2] *= q == 0; c = c * (1 - m) + col * m; r = r * (1 - m) + rr * m; n = n * (1 - m) + I[q][2] * m
    uv = A.poser(0, 0, 1024, c, r, n); a, b, d = peau_(512); um = A.poser(1024, 0, 512, a, b, d); A.garder('us'); P = []
    for x in raw:
        if any(k in x['nom'] for k in ('r.025', 'r.026')): continue
        m = piece(x, s, t=V(0, s, .075), uv=uv); m['nom'] = x['nom'] + '/'; P.append(m)
    J = dict(ep=V(.2, 1.455, -.045), co=V(.365, 1.255, -.025), po=V(.528, 1.125, .165), ha=V(.095, .93, 0), ch=V(.145, .08, 0)); habiller(P, J, 'us', 'garand', um, ((12500, .02), (3600, .06)), rigides={('r.023', 'r.024', 'r.019', 'r.027', 'r.028'): 'tete', ('r.014', 'r.015', 'r.016', 'r.017', 'r.035', 'r.036', 'r.037', 'r.038', 'r.039', 'r.007/'): 'bassin'})
def faire_de():
    g = G(S + 'cfaa6e4b.glb'); raw = g.parts(); A = Atlas(2048, 2048); I = [mat(g, i) for i in range(7)]; rug = lambda q, a: np.stack([np.ones_like(I[q][1][..., 1]), np.clip(I[q][1][..., 1], a, 1), np.zeros_like(I[q][1][..., 1])], -1); K = {}
    c = teinte(I[3][0], I[3][2], '#4b5145', .25, .6); boutons = '40_ 41_ 42_ 43_ 27_ 28_ 29_ 30_ 31_ 32_ 33_ 34_ 35_ 36_'.split(); ep = ('38_', '39_')
    for x in raw:
        if x['m'] != 3: continue
        b = x['nom'].split('/')[-1]; m = masque(x, 1024)
        if b.startswith(tuple(boutons)): c = c * (1 - m) + lin('#8d8e84') * m
        elif b.startswith(ep): c = c * (1 - m) + lin('#3a4038') * m
        elif b.startswith(('24_', '25_', '26_')): c = c * (1 - m) + teinte(I[3][0], I[3][2], '#3b4139', .1, 1) * m
    K[3] = A.poser(0, 0, 1024, c, rug(3, .88), I[3][2]); K[1] = A.poser(1024, 0, 1024, teinte(I[1][0], I[1][2], '#4e504c', .2, .65), rug(1, .88), I[1][2]); f = I[5][0] * V(.9, .78, .69) * .86; K[5] = A.poser(0, 1024, 1024, f, rug(5, .5), I[5][2])
    K[2] = A.poser(1024, 1024, 512, teinte(I[2][0], I[2][2], '#1d1813', .5, .7), rug(2, .45), I[2][2]); K[0] = A.poser(1536, 1024, 512, np.clip(teinte(I[0][0], I[0][2], '#211d19', .4, 1), 0, 1), rug(0, .42), I[0][2]); a, b, d = peau_(512); um = A.poser(1024, 1536, 512, a, b, d); z = np.ones((64, 64, 1)); uc = A.poser(1536, 1536, 256, z * lin('#3c423a'), z * V(1, .66, 0), z * V(.5, .5, 1)); ui = A.poser(1792, 1536, 256, z * lin('#2a211a'), z * V(1, .8, 0), z * V(.5, .5, 1)); uf = A.poser(1536, 1792, 256, z * lin('#77786f'), z * V(1, .45, 1), z * V(.5, .5, 1)); A.garder('de'); P = []
    for x in raw:
        b = x['nom'].split('/')[-1]; q = x['m']
        if q in (4, 6) or 'RootNode/2_low/2_low_vojak' in x['nom']: continue
        if q == 2 and not b.startswith(('1_', '2_', '3_', '4_')): continue
        m = piece(x, 1, t=V(0, .018, 0), uv=uf if b.startswith('4_low_Opasok') else K[q]); 
        if 'vojak' in b and not b.startswith('oci'): m['P'] = m['P'] * 1
        m['nom'] = b + '/'; P.append(m)
    for x, uu in zip(G(S + 'd2306e21.glb').parts(), (uc, ui)):
        R = rot((1, 0, 0), .05) @ rot((0, 1, 0), np.pi / 2); x['U'] = np.zeros_like(x['U']) + .5; m = piece(x, .00193, R, V(0, 1.716, .004), uu); m['P'][:, 0] *= .95; m['nom'] = 'casque/'; P.append(m)
    J = dict(ep=V(.2, 1.452, -.03), co=V(.4, 1.272, -.03), po=V(.585, 1.122, .018), ha=V(.095, .93, 0), ch=V(.14, .08, -.02)); habiller(P, J, 'de', 'kar', um, ((13500, .02), (3800, .06)), jupes=('37_low', '32_low', '31_low'), rigides={('casque', 'oci_low'): 'tete'})
