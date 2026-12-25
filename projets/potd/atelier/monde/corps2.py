import sys; from nav3 import *
r=float(sys.argv[1]); vc=corps(R,G,D,noeud(3700,1600,0),r/m); K=pickle.load(open('bat3.pkl','rb')); P=K['PO']; print(round(vc.sum()*m*m))
for p in P:
    if p['a']<6 or p['t']=='outdoor': continue
    g=p['g'].buffer(-8)
    if g.is_empty: continue
    a=np.nonzero(contains_xy(g,(ci+.5)*PAS,(cj+.5)*PAS))[0]; lo,hi=(-4,3) if 'mphi' in p['n'] else (-.7,2.6 if p['cage'] or p['ext'] else .7); ok=tot=lib=0
    for q in a[::7]:
        s=[j for j in range(deb[q],deb[q+1]) if lo<h[j]-ALT[p['l']]<hi]; tot+=1; ok+=any(vc[j] for j in s); lib+=any(D[j]*m>r for j in s)
    if ok<max(1,lib*.8): print(p['l'],p['n'][:36],round(p['a']),[int(v) for v in p['g'].bounds],ok,lib,tot)
