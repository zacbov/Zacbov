"""Prépare les données 3D d'une page : superpose les deux états, mesure les liaisons,
empaquette les atomes. Les fichiers PDB viennent de la base OPM (protéines orientées
dans la membrane : z = normale, z<0 = côté intérieur de la cellule)."""
import sys, json, collections, numpy as np
sys.path.insert(0, '/home/claude/v13/labo/atome/src')
import pdbtools as T

PDB = '/tmp/claude-0/-home-claude/3cbefd70-72fd-56dd-9703-3dcec06b4f76/scratchpad/mol/%s.pdb'

SYS = {
 'salbutamol': dict(
    a=('7dhi', 'RABG'), b=('2rh1', 'C'), morph='R', cmap={'C': 'R'}, bmax=400,
    ligs=[('68H', '7dhi', 'R', 'sal'), ('CAU', '2rh1', 'C', 'car')],
    poche='R'),
 'morphine': dict(
    a=('8ef6', 'RABC'), b=('4dkl', 'A'), morph='R', cmap={'A': 'R'}, bmax=400, align=1,
    ligs=[('MOI', '8ef6', 'R', 'mor'), ('BF0', '4dkl', 'A', 'bfn')],
    poche='R'),
 'omeprazole': dict(
    a=('5ylu', 'AB'), b=('6jxh', 'AB'), morph='AB', bmax=2000,
    ligs=[('HKT', '5ylu', 'A', 'von'), ('K', '6jxh', 'A', 'k')],
    poche='A'),
 'benzodiazepine': dict(
    a=('6x3x', 'ABCDE'), b=('6x3u', 'ABCDE'), morph='', bmax=400,
    ligs=[('DZP', '6x3x', None, 'dzp'), ('ABU', '6x3x', None, 'gaba'), ('FYP', '6x3u', 'D', 'flu')],
    poche='ABCDE'),
 'lidocaine': dict(
    a=('6lqa', 'B'), b=('7dtc', 'A'), morph='B', cmap={'A': 'B'}, bmax=2000,
    ligs=[('QDN', '6lqa', 'B', 'qui')],
    poche='B'),
 'gliflozine': dict(
    a=('7vsi', 'AB'), b=None, morph='', bmax=2000,
    ligs=[('7R3', '7vsi', 'A', 'emp')],
    poche='A'),
}

def prep(nom):
    S = SYS[nom]; out = {}
    fa = PDB % S['a'][0]
    A = T.lire(fa, chaines=set(S['a'][1]))
    A = [x for x in A if x['n'] < S['bmax'] or len(S['a'][1]) > 1]
    out['ep'] = T.epaisseur(fa)
    sources = [S['a'][0].upper()]
    # ---- état B : superposition sur l'état A ----
    carte = {}
    if S['b']:
        fb = PDB % S['b'][0]; sources.append(S['b'][0].upper())
        B = [x for x in T.lire(fb, chaines=set(S['b'][1])) if x['n'] < S['bmax']]
        ca1 = {(a['c'], a['n']): a['p'] for a in A if a['a'] == 'CA'}
        ca2 = {(b['c'], b['n']): b['p'] for b in B if b['a'] == 'CA'}
        cm = S.get('cmap') or {c: c for c in S['b'][1]}
        if S.get('align'):                      # numérotations différentes : alignement de séquence
            for cB, cA in cm.items():
                s1, k1 = T.sequence(A, cA); s2, k2 = T.sequence(B, cB)
                for i, j in T.aligner(s1, s2):
                    if s1[i] == s2[j]: carte[(cB, k2[j])] = (cA, k1[i])
            print('  alignement', len(carte), 'résidus, décalage médian',
                  int(np.median([a[1] - b[1] for b, a in carte.items()])))
        else:
            for c, n in ca2:
                if (cm.get(c, c), n) in ca1: carte[(c, n)] = (cm.get(c, c), n)
        com = [k for k in ca2 if k in carte and carte[k] in ca1]
        M, t, rms, ec = T.superposer({k: ca2[k] for k in com}, {k: ca1[carte[k]] for k in com},
                                     com)
        out['rmsd'] = round(rms, 2)
        print(f'  superposition : {len(com)} Cα, rmsd {rms:.2f} Å')
        out['bouge'] = sorted(((round(ec[k], 1), carte[k][0], carte[k][1]) for k in com),
                              reverse=True)[:12]
        pos2 = {}
        for b in B:
            k = (b['c'], b['n'])
            if k in carte: pos2[(carte[k][0], carte[k][1], b['a'])] = M @ b['p'] + t
        # décalage local pour les atomes sans équivalent
        dec = {carte[k]: (M @ ca2[k] + t) - ca1[carte[k]] for k in com}
        cles = sorted(dec)
        for a in A:
            k = (a['c'], a['n'], a['a'])
            if k in pos2: a['q'] = pos2[k]
            else:
                v = [c for c in cles if c[0] == a['c']]
                j = min(v, key=lambda c: abs(c[1] - a['n'])) if v else None
                a['q'] = a['p'] + (dec[j] if j else 0)
        out['M'] = [list(map(float, r)) for r in M]; out['t'] = list(map(float, t))
    else:
        for a in A: a['q'] = a['p']
    out['prot'] = T.paquet(A, deux=bool(S['b']))
    # ---- ligands ----
    out['ligs'] = {}; out['hb'] = []; out['proche'] = {}
    poche = [a for a in A if a['c'] in S['poche']]
    for code, pdb, ch, cle in S['ligs']:
        L = [x for x in T.lire(PDB % pdb, chaines=set(), lig={code}) if ch is None or x['c'] == ch]
        if not L: print('  !! ligand absent', code); continue
        if pdb == (S['b'] or ('',))[0]:
            M = np.array(out['M']); t = np.array(out['t'])
            for x in L: x['p'] = M @ x['p'] + t
        for x in L: x['q'] = x['p']
        cops = collections.defaultdict(list)
        for x in L: cops[(x['c'], x['n'])].append(x)
        out['ligs'][cle] = dict(code=code, pdb=pdb.upper(), n=len(cops), **T.paquet(L))
        # un ligand venu de l'état B se mesure sur les coordonnées de l'état B
        cible = poche if pdb != (S['b'] or ('',))[0] else [dict(x, p=x['q']) for x in poche]
        pol, pr = T.contacts(L, cible)
        for k, v in sorted(pol.items(), key=lambda x: x[1][0]):
            out['hb'].append([cle, v[1]['c'], v[1]['n'], *k, v[0], v[1]['a'], v[2]])
        out['proche'][cle] = [[*k, v[0], v[1]['c'], v[1]['n']] for k, v in sorted(pr.items(), key=lambda x: x[1][0])[:22]]
    out['sources'] = sources
    return out

if __name__ == '__main__':
    tout = {}
    for n in (sys.argv[1:] or SYS):
        print('==', n); tout[n] = prep(n)
        d = tout[n]
        print('  atomes', len(d['prot']['b64']) * 3 // 4 // 20, 'ligands',
              {k: v['n'] for k, v in d['ligs'].items()}, 'liaisons', len(d['hb']))
        for h in d['hb'][:6]: print('   ', h)
        json.dump(d, open(f'/home/claude/v13/labo/atome/src/{n}.json', 'w'))
