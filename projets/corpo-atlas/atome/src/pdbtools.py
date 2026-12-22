"""Lecture PDB (fichiers OPM : membrane orientée, z = normale, intérieur z<0), alignement,
superposition et empaquetage binaire des atomes pour les pages 3D."""
import math, base64, struct, collections, json
import numpy as np

AA = dict(zip('ALA ARG ASN ASP CYS GLN GLU GLY HIS ILE LEU LYS MET PHE PRO SER THR TRP TYR VAL'.split(),
              'ARNDCQEGHILKMFPSTWYV'))
RAY = {'C': 1.70, 'N': 1.55, 'O': 1.52, 'S': 1.80, 'P': 1.80, 'F': 1.47, 'CL': 1.75, 'BR': 1.85,
       'NA': 1.3, 'K': 1.6, 'MG': 1.2, 'CA': 1.4, 'ZN': 1.2, 'RB': 1.7, 'I': 1.98}

def lire(f, chaines=None, lig=None, eau=False):
    """Atomes d'un fichier PDB OPM. lig : codes de ligands à garder (HETATM)."""
    A = []
    for l in open(f, errors='replace'):
        if l[:6] not in ('ATOM  ', 'HETATM'):
            continue
        r = l[17:20].strip()
        if r == 'DUM':                       # pseudo-atomes de membrane OPM
            continue
        if r == 'HOH' and not eau:
            continue
        e = (l[76:78].strip() or l[12:16].strip()[0]).upper()
        if e == 'H':
            continue
        c = l[21]
        het = l[:6] == 'HETATM'
        if het and (lig is None or r not in lig):
            continue
        if not het and chaines is not None and c not in chaines:
            continue
        A.append(dict(a=l[12:16].strip(), r=r, c=c, n=int(l[22:26]), i=l[26],
                      p=np.array([float(l[30:38]), float(l[38:46]), float(l[46:54])]), e=e, het=het))
    return A

def epaisseur(f):
    for l in open(f, errors='replace'):
        if l.startswith('REMARK') and 'bilayer thickness' in l:
            return float(l.split(':')[-1])
    return 15.0

def sequence(A, c):
    r = {}
    for a in A:
        if not a['het'] and a['c'] == c and a['a'] == 'CA':
            r[a['n']] = AA.get(a['r'], 'X')
    k = sorted(r)
    return ''.join(r[i] for i in k), k

def aligner(s1, s2):
    """Needleman-Wunsch simple : rend les paires d'indices appariés."""
    n, m = len(s1), len(s2)
    S = np.zeros((n + 1, m + 1)); T = np.zeros((n + 1, m + 1), dtype=np.int8)
    S[0, 1:] = -np.arange(1, m + 1) * 1.0; T[0, 1:] = 2
    S[1:, 0] = -np.arange(1, n + 1) * 1.0; T[1:, 0] = 1
    for i in range(1, n + 1):
        d = S[i - 1, :-1] + np.where(np.frombuffer(s1[i-1].encode(), 'u1')[0] == np.frombuffer(s2.encode(), 'u1'), 2.0, -1.0)
        for j in range(1, m + 1):
            v = (d[j - 1], S[i - 1, j] - 1.0, S[i, j - 1] - 1.0)
            k = int(np.argmax(v)); S[i, j] = v[k]; T[i, j] = k
    i, j, out = n, m, []
    while i or j:
        t = T[i, j]
        if t == 0: i -= 1; j -= 1; out.append((i, j))
        elif t == 1: i -= 1
        else: j -= 1
    return out[::-1]

def kabsch(X, Y):
    mx, my = X.mean(0), Y.mean(0)
    U, S, V = np.linalg.svd((X - mx).T @ (Y - my))
    D = np.diag([1, 1, np.sign(np.linalg.det(V.T @ U.T))])
    M = V.T @ D @ U.T
    return M, my - M @ mx

def superposer(ca2, ca1, cles, seuil=2.0, tours=8):
    """Place l'état 2 sur l'état 1 (dictionnaires clé -> point). Rend (M, t, rmsd, écarts)."""
    sel = list(cles)
    for _ in range(tours):
        M, t = kabsch(np.array([ca2[k] for k in sel]), np.array([ca1[k] for k in sel]))
        d = {k: float(np.linalg.norm(M @ ca2[k] + t - ca1[k])) for k in cles}
        n = [k for k in cles if d[k] < seuil]
        if len(n) < 30 or n == sel: break
        sel = n
    return M, t, math.sqrt(np.mean([d[k] ** 2 for k in sel])), d

def contacts(L, P, pol=3.9, prox=4.3):
    """Liaisons polaires et contacts proches entre un ligand et une protéine."""
    o, h = {}, {}
    for a in L:
        for b in P:
            d = float(np.linalg.norm(a['p'] - b['p']))
            if d > prox: continue
            k = (b['c'], b['n'], b['r'])
            if d < h.get(k, (9,))[0]: h[k] = (round(d, 2), a, b['a'])
            if a['e'] in 'NO' and b['e'] in 'NO' and d < pol:
                if d < o.get(k, (9,))[0]: o[k] = (round(d, 2), a, b['a'])
    return o, h

def paquet(atomes, deux=False):
    """Empaquette des atomes en binaire base64.
    atome : dict(c chaîne, n° résidu, r nom résidu, a nom atome, e élément, p, q)"""
    chs = sorted({a['c'] for a in atomes})
    res, ridx = [], {}
    for a in atomes:
        k = (a['c'], a['n'], a['r'])
        if k not in ridx:
            ridx[k] = len(res); res.append(k)
    noms = sorted({a['a'] for a in atomes}); nidx = {n: i for i, n in enumerate(noms)}
    els = sorted({a['e'] for a in atomes}); eidx = {e: i for i, e in enumerate(els)}
    assert len(res) < 65535 and len(noms) < 256, (len(res), len(noms))
    br = bytearray(); ba = bytearray()
    for c, n, r in res:
        br += struct.pack('<BhB', chs.index(c), n, len(r))
        br += r.encode()
    for a in atomes:
        q = a.get('q', a['p'])
        ba += struct.pack('<HBB6h', ridx[(a['c'], a['n'], a['r'])], nidx[a['a']], eidx[a['e']],
                          *[int(round(v * 100)) for v in (*a['p'], *q)])
    b = struct.pack('<HI', len(res), len(atomes)) + bytes(br) + bytes(ba)
    return dict(ch=''.join(chs), noms=noms, els=els, deux=deux,
                b64=base64.b64encode(b).decode())
