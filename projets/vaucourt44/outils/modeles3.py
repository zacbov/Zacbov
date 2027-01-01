# Armes ajoutées : BAR, MG 42, carabine M1, StG 44, Springfield et Kar98k à lunette, Colt, Luger. Et le Panzer IV. Lance toute la conversion.
from modeles2 import *
I3 = np.eye(3); sel = lambda L, *n: [x for x in L if any(k in x['nom'] for k in n)]; sauf = lambda L, *n: [x for x in L if not any(k in x['nom'] for k in n)]
def cadre(x, R, e, t): return dict(x, P=x['P'] * e @ R.T + V(*t), N=nrm(x['N'] @ R.T))
def morceaux(x, tests):  # sépare des composantes par leur boîte : test(lo, hi) dans le repère du fichier
    c = comps(x); m = np.zeros(len(c), bool)
    for u in set(c):
        q = x['P'][c == u]
        if tests(q.min(0), q.max(0)): m |= c == u
    return extraire(x, m)
def colore(x, c): n = len(x['P']); return dict(P=x['P'], N=nrm(x['N']), U=np.zeros((n, 2)), I=x['I'], J=np.zeros((n, 4), int), W=np.tile([1., 0, 0, 0], (n, 1)), C=np.tile(V(*c), (n, 1)))
def cylindre(r, l, c, seg=22):  # axe x
    P = []; N = []; I = []
    for k in range(seg):
        a, b = 2 * np.pi * k / seg, 2 * np.pi * (k + 1) / seg; o = len(P); q = lambda t, s, R=r: V(s * l / 2, np.sin(t) * R, np.cos(t) * R)
        P += [q(a, -1), q(b, -1), q(b, 1), q(a, 1)]; N += [V(0, np.sin(t), np.cos(t)) for t in (a, b, b, a)]; I += [o, o + 2, o + 1, o, o + 3, o + 2]
        for s in (-1, 1): o = len(P); P += [V(s * l / 2, 0, 0), q(a, s), q(b, s)]; N += [V(s, 0, 0)] * 3; I += [o, o + 2, o + 1] if s < 0 else [o, o + 1, o + 2]
    return dict(P=np.array(P) + V(*c), N=np.array(N), I=np.array(I))
def boite(w, h, d, c):
    P = []; N = []; I = []
    for a in range(3):
        for s in (-1, 1):
            n = np.zeros(3); n[a] = s; u = np.roll(n, 1) * s; v = np.cross(n, u); D = V(w, h, d) / 2; o = len(P); P += [(n + i * u + j * v) * D for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; N += [n] * 4; I += [o, o + 1, o + 2, o, o + 2, o + 3]
    return dict(P=np.array(P) + V(*c), N=np.array(N), I=np.array(I))
NOIR = (.035, .036, .04); ACIER = (.12, .12, .125)
def lunette(y, z0): # lunette teintée en noir, axe à la hauteur y, oculaire à z0
    return fondre([colore(cadre(x, I3, 1.05, (0, y - .1149 * 1.05, z0 + .046 * 1.05)), NOIR if 'lens' not in x['nom'] else (.008, .01, .016)) for x in G(S + '37874b9b.glb').parts() if 'Mount' not in x['nom'] and 'screw' not in x['nom'] and 'clamp' not in x['nom']])
def bagues(y, zs, bas): return [colore(boite(.016, y - bas, .016, (0, (y + bas) / 2 - .008, z)), NOIR) for z in zs]
PISTOLET_G = lambda p: dict(c='l', F=V(-.25, -.3, .92), N=V(-1, .1, -.15), contact=V(*p), coude=V(.24, -.42, -.5), doigts=dict(index=(30, 84, 122), middle=(34, 88, 126), ring=(38, 92, 130), pinky=(42, 96, 134), e=dict(index=.05)), pouce=[(.7, .6, .25), (.9, .35, .15), (.95, .2, .05)])
LAME_G = None
def defs():
    D = {}
    # BAR : tout d'un bloc, pièces retrouvées par leur boîte
    x = G(S + '027745f8.glb').parts()[0]; x = cadre(x, X2Z, .6075, (-.0188, 0, .33)); B = lambda a, b: (V(*a) * 1, V(*b) * 1)
    poi, x = morceaux(x, lambda lo, hi: lo[1] > .055 and lo[2] > .25 and hi[2] < .37)                        # poignée de transport retirée
    cu, x = morceaux(x, lambda lo, hi: lo[0] > .014 and hi[2] < .14 and lo[2] > -.02 and hi[1] < .028 and lo[1] > 0); ch, x = morceaux(x, lambda lo, hi: lo[1] < -.1 and lo[2] > .1 and hi[2] < .22)
    D['bar'] = dict(src='027745f8', im=[(0, 0, 0, 1024)], at=(1024, 1024), corps=[(x, 0)], culasse=[(cu, 0)], chargeur=[(ch, 0)], gain=V(.9, .88, .84), d=prise_d(V(-.02, -.024, -.075), -.2, .05, (30, 62, 88)), g=prise_g(V(.001, -.028, .33)), vise=(.0775, -.005, .0765, .84), bouche=[0, .037, .935], ejec=[-.02, .05, .14], tri=15000)
    # MG 42
    L = [cadre(x, I3, .61, (-.0095, 0, .25)) for x in G(S + '325abbe1.glb').parts()]; tam = [colore(cylindre(.062, .085, (.082, -.004, .15)), NOIR), colore(cylindre(.064, .012, (.05, -.004, .15)), ACIER), colore(cylindre(.064, .012, (.112, -.004, .15)), ACIER)]
    D['mg42'] = dict(src='325abbe1', im=[(0, 0, 0, 1024)], at=(1024, 1024), corps=[(x, 0) for x in sauf(L, 'pCube12/', 'pCube13/')], culasse=[(x, 0) for x in sel(L, 'pCube12/', 'pCube13/')], chargeur=[(t, None) for t in tam], gain=V(1.15, 1.1, 1.05), d=prise_d(V(-.018, -.055, -.005), .25, .5), g=prise_g(V(.001, .004, .33)), vise=(.1115, .25, .1115, .677), bouche=[0, .034, .86], ejec=[0, -.03, .12], tri=15000)
    # carabine M1
    x = cadre(G(S + '381b1653.glb').parts()[0], I3, .0109, (0, -.077, .2)); cu, x = morceaux(x, lambda lo, hi: lo[0] < -.035 and hi[0] < .0); ch, x = morceaux(x, lambda lo, hi: hi[2] < .112 and lo[2] > .05 and hi[1] < .04 and hi[0] - lo[0] < .025 and lo[0] > -.012)
    D['carabine'] = dict(src='381b1653', im=[(0, 0, 0, 1024)], at=(1024, 1024), corps=[(x, 0)], culasse=[(cu, 0)], chargeur=[(ch, 0)], gain=V(1.35, 1.2, 1.05), d=prise_d(V(-.02, -.036, -.056), -.32, .05, (30, 62, 88)), g=prise_g(V(.001, -.006, .25)), vise=(.0532, 0, .0535, .56), bouche=[0, .036, .58], ejec=[-.02, .05, .08], tri=15000)
    # StG 44 : quatre textures
    L = [cadre(x, I3, .47, (.0042, -.06, .15)) for x in G(S + '99e0c531.glb').parts()]; P4 = [(0, 0, 0, 1024), (1, 1024, 0, 512), (2, 1536, 0, 512), (3, 1024, 512, 512)]
    D['stg44'] = dict(src='99e0c531', im=P4, at=(2048, 1024), corps=[(x, x['m']) for x in sauf(L, 'Magazin', 'Zatvor')], culasse=[(x, x['m']) for x in sel(L, 'Zatvor')], chargeur=[(x, x['m']) for x in sel(L, 'Magazin')], gain=V(1.1, 1.05, 1), d=prise_d(V(-.019, -.055, -.006), .3, .5), g=prise_g(V(.001, .008, .33)), vise=(.099, .19, .0985, .593), bouche=[0, .034, .62], ejec=[-.025, .05, .12], tri=15000)
    # Springfield à lunette
    a, b = [cadre(x, DEMI, 1, (-.0125, -.012, .29)) for x in G(S + 'a5b4ea23.glb').parts()]; bx, by = (a, b) if 'Box' in a['nom'] else (b, a)
    cu, bx = morceaux(bx, lambda lo, hi: lo[2] > -.05 and hi[2] < .06 and lo[1] > .0 and hi[1] < .056); cl = charger('kar')[2]; t = mat(G(S + 'd2e0c387.glb'), 0)[0]; uv = cl['U'] % 1; cl = dict(plein(cl, C=np.clip(t[(uv[:, 1] * 1023).astype(int), (uv[:, 0] * 1023).astype(int)], .02, .98)))
    cl['U'] = cl['U'] * 0
    D['springfield'] = dict(src='a5b4ea23', im=[(0, 0, 0, 1024), (1, 1024, 0, 1024)], at=(2048, 1024), corps=[(bx, 1), (by, 0), (lunette(.083, -.01), None)] + [(q, None) for q in bagues(.083, (.05, .14), .05)], culasse=[(cu, 1)], chargeur=[(cl, None)], gain=V(1.25, 1.15, 1.05), d=prise_d(V(-.02, -.014, -.07), -.2, .05, (30, 62, 88)), g=prise_g(V(.001, .002, .34)), vise=(.083, -.01, .083, .2), bouche=[0, .023, .82], ejec=[-.02, .05, .05], pc=(0, .05, .1), pb=(0, .023, .03), tri=17000, lame=1)
    # Kar98k à lunette : même arme, lunette en plus
    co, cu, ch, _, _ = charger('kar'); q = co['P'][co['P'][:, 2] > .5]; d = V(-(q[:, 0].min() + q[:, 0].max()) / 2, .022, .21); co = dict(co, P=co['P'] + d); cu = dict(cu, P=cu['P'] + d)
    D['kar_l'] = dict(src='d2e0c387', memes='kar', corps=[(co, 0), (lunette(.075, -.02), None)] + [(q, None) for q in bagues(.075, (.04, .14), .04)], culasse=[(cu, 0)], chargeur=[(cl, None)], d=REG['kar']['d'], g=REG['kar']['g'], vise=(.075, -.02, .075, .2), bouche=[0, .034, .765], ejec=[-.02, .055, .1], pc=(0, .045, .1), pb=(0, .034, .06), tri=17000, lame=1)
    # Colt M1911
    L = [cadre(x, DEMI, 1, (0, -.067, -.155)) for x in sel(G(S + '80a0b8a6.glb').parts(), '.001/')]; G2 = ('slide_low', 'sight', 'extractor', 'pin_firing', 'bushing')
    D['colt'] = dict(src='80a0b8a6', im=[(0, 0, 0, 1024), (1, 1024, 0, 1024)], at=(2048, 1024), corps=[(x, x['m']) for x in sauf(L, 'magazine', *G2)], culasse=[(x, x['m']) for x in sel(L, *G2)], chargeur=[(x, x['m']) for x in sel(L, 'magazine')], gain=V(1.1, 1.05, 1), d=prise_d(V(-.0145, -.026, -.004), .0, .35, (14, 40, 60)), g=PISTOLET_G((.021, -.032, .008)), vise=(.0645, 0, .0635, .15), bouche=[0, .045, .168], ejec=[-.02, .055, .03], tri=12000, poing=1)
    # Luger
    x = cadre(G(S + '365c3bfd.glb').parts()[0], I3, .001665, (0, .0045, .05)); cu, x = morceaux(x, lambda lo, hi: hi[1] > .0595 - .001 and lo[1] > .038 and hi[2] < .01)
    D['luger'] = dict(src='365c3bfd', im=[(0, 0, 0, 1024)], at=(1024, 1024), corps=[(x, 0)], culasse=[(cu, 0)], chargeur=[(colore(boite(.0095, .1, .026, (0, 0, 0)), NOIR), None)], incline=(.62, (0, -.03, -.005)), gain=V(1.1, 1.05, 1), d=prise_d(V(-.0145, -.026, -.006), .0, .35, (14, 40, 60)), g=PISTOLET_G((.02, -.034, .004)), vise=(.0595, -.03, .0556, .173), bouche=[0, .045, .178], ejec=[0, .06, .0], tri=12000, poing=1)
    return D
def faire_armes3():
    for n, r in defs().items():
        cases = {}
        if 'memes' not in r:
            A = Atlas(*r['at']); g = G(S + r['src'] + '.glb')
            for i, x, y, t in r['im']: c, rr, nn = mat(g, i); met = rr[..., 2:3]; c = np.clip(c * r['gain'], 0, 1); rr = rr.copy(); rr[..., 0] = 1; rr[..., 1] = np.clip(rr[..., 1], .28, .95); c = np.where(met > .5, np.minimum(c, .42), c); cases[i] = A.poser(x, y, t, c, rr, nn)
            A.garder(n)
        else: cases[0] = (0, 0, 1, 1)
        fin = lambda L: reduire(fondre([x if m is None else plein(x, cases[m]) for x, m in L])); co, cu, ch = fin(r['corps']), fin(r['culasse']), fin(r['chargeur'])
        yr, zr, yf, zf = r['vise']; Rv = rot((1, 0, 0), (yf - yr) / (zf - zr)); pv = V(0, yr, zr)
        for x in (co, cu) + (() if r.get('lame') else (ch,)): x['P'] = (x['P'] - pv) @ Rv.T + pv; x['N'] = x['N'] @ Rv.T
        if r.get('lame'): q = ch['P']; ch['P'] = q - V((q[:, 0].min() + q[:, 0].max()) / 2, q[:, 1].min(), (q[:, 2].min() + q[:, 2].max()) / 2); pc = V(*r['pc'])
        else: q = ch['P']; pc = V(0, q[:, 1].max(), (q[:, 2].min() + q[:, 2].max()) / 2); ch['P'] = q - pc
        if 'incline' in r: a, p = r['incline']; ch['P'] = ch['P'] @ rot((1, 0, 0), a).T; ch['N'] = ch['N'] @ rot((1, 0, 0), a).T; pc = V(*p)
        q = cu['P']; pb = V(*r['pb']) if 'pb' in r else V(0, (q[:, 1].min() + q[:, 1].max()) / 2, q[:, 2].mean()); cu['P'] = q - pb
        ecrire(n + '_corps', simplifier(co, r['tri'], .01)); ecrire(n + '_culasse', simplifier(cu, 3000, .01)); ecrire(n + '_chargeur', simplifier(ch, 2200, .02))
        if not r.get('poing'): ecrire(n + '_tout', simplifier(fondre([co, {**cu, 'P': cu['P'] + pb}] + ([] if r.get('lame') else [{**ch, 'P': ch['P'] + pc}])), 3200, .05))
        uv = (0, 0, .5, 1); M = {}
        if 'memes' in r: M = {k: V(*v) for k, v in CAT['armes']['kar']['poignets'].items()}
        else:
            for k, hau in (('d', V(-.1, -.75, -.6)), ('g', V(.1, -.8, -.55))): m = MAIN.poser(uv=uv, avb=.22, **r[k]); M[k] = MAIN.w.copy(); ecrire(n + '_main_' + k, simplifier(fondre([m, manche(M[k], r[k]['coude'], hau)]), 4200))
        CAT['armes'][n] = dict(culasse=pb.round(5).tolist(), chargeur=pc.round(5).tolist(), poignets={k: v.round(4).tolist() for k, v in M.items()}, clipCouleur=0, mire=[0, yr, zr], bouche=r['bouche'], garde=[float(v) for v in r['g']['contact']], ejec=r['ejec'], lame=int(bool(r.get('lame'))), poing=int(bool(r.get('poing'))), atlas=r.get('memes', n), mains=r.get('memes', n))
def faire_panzer():
    g = G(S + '14c74d14.glb'); A = Atlas(2048, 2048); C = {0: (0, 0), 1: (1024, 0), 2: (0, 512), 3: (1024, 512), 4: (0, 1024), 6: (1024, 1024), 5: (0, 1536)}; uv = {}; rs = np.random.RandomState(3)
    for i, (x, y) in C.items():
        l, h = (1024, 512) if i != 5 else (512, 512); c = np.asarray(g.img(g.g['materials'][i]['pbrMetallicRoughness']['baseColorTexture']['index']).convert('RGB').resize((l, h), Image.LANCZOS), float) / 255; L = c @ LUM; gx, gy = np.gradient(flou(L, .8), axis=1), np.gradient(flou(L, .8), axis=0); nn = nrm(np.stack([-gx * 3.2, gy * 3.2, np.ones_like(L)], -1)) * .5 + .5
        su = np.asarray(Image.fromarray(np.uint8(rs.rand(8, 16) * 255)).resize((l, h), Image.BICUBIC), float)[..., None] / 255; su = lis(.35, .7, su); c = c * (1 - .55 * su) * V(1.0, .97, .9); ro = np.stack([np.ones_like(L), .72 + .2 * su[..., 0], .25 * (1 - su[..., 0])], -1)
        A.c[y:y + h, x:x + l] = np.clip(c, 0, 1); A.n[y:y + h, x:x + l] = nn; A.r[y:y + h, x:x + l] = ro; uv[i] = (x / 2048, y / 2048, l / 2048, h / 2048)
    A.garder('panzer'); L = []
    for x in g.parts(): x['U'] = x['U'] % 1.0001 if x['m'] == 5 else x['U']; L.append(plein(cadre(x, I3, .0218, (0, 0, 0)), uv[x['m']]))
    ecrire('panzer', fondre(L))
if __name__ == '__main__':
    import modeles
    faire_armes(); faire_armes3(); faire_us(); faire_de(); faire_panzer(); open(RES + 'modeles.bin', 'wb').write(b''.join(BIN)); json.dump(CAT, open(RES + 'modeles.json', 'w'), separators=(',', ':')); print('total', modeles.OFF // 1024, 'Ko', sum(os.path.getsize(RES + f) for f in os.listdir(RES) if f.startswith('mod')) // 1024)
