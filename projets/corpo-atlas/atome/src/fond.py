"""Protéines de fond : perles (une par squelette + une par chaîne latérale) pour meubler la membrane."""
import sys, json, collections, numpy as np
sys.path.insert(0, '/home/claude/v13/labo/atome/src'); import pdbtools as T
P = '/tmp/claude-0/-home-claude/3cbefd70-72fd-56dd-9703-3dcec06b4f76/scratchpad/mol/%s.pdb'
o = []
for f, mid, ch in [('6r3q', 'AC', 'AB'), ('4hqj', 'NK', 'AB'), ('6v38', 'BK', 'ABCD'), ('7vsi', 'SG', 'A')]:
    g = collections.OrderedDict()
    for a in T.lire(P % f, chaines=set(ch)):
        g.setdefault((a['c'], a['n']), []).append(a)
    for (c, n), l in g.items():
        bb = [a['p'] for a in l if a['a'] in ('N', 'CA', 'C', 'O')]
        sc = [a['p'] for a in l if a['a'] not in ('N', 'CA', 'C', 'O')]
        if bb: o.append([mid, c, *[int(round(v * 10)) for v in np.mean(bb, 0)], 0])
        if len(sc) > 1: o.append([mid, c, *[int(round(v * 10)) for v in np.mean(sc, 0)], len(sc)])
json.dump(o, open('/home/claude/v13/labo/atome/src/fond.json', 'w'), separators=(',', ':'))
print(len(o), 'perles', collections.Counter(x[0] for x in o))
