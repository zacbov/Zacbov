from nav3 import *
import heapq
@nb.njit(cache=True)
def large(R,G,D,dep):
    n=len(D); W=np.zeros(n,np.float64); pa=np.full(n,-1,np.int32); h=[(float(-D[dep]),int(dep))]; W[dep]=D[dep]
    while h:
        w0,i=heapq.heappop(h); w=-w0
        if w<W[i]: continue
        for j in (R[i,0],R[i,1],G[i,0],G[i,1]):
            if j<0: continue
            v=min(w,D[j])
            if v>W[j]: W[j]=v;pa[j]=i;heapq.heappush(h,(float(-v),int(j)))
    return W,pa
W,pa=large(R.astype(np.int64),G.astype(np.int64),np.minimum(D,2.5).astype(np.float64),int(noeud(3700,1600,0)))
K=pickle.load(open('bat3.pkl','rb')); P=K['PO']; from collections import defaultdict; T=defaultdict(list)
NLV=['ssol2','ssol1','rdc','e1','e2','e3','e4','e5']
for p in P:
    if p['a']<6 or p['t']=='outdoor': continue
    g=p['g'].buffer(-8)
    if g.is_empty: continue
    a=np.nonzero(contains_xy(g,(ci+.5)*PAS,(cj+.5)*PAS))[0]; lo,hi=(-4,3) if 'mphi' in p['n'] else (-.7,2.6 if p['cage'] or p['ext'] else .7)
    s=[j for q in a[::5] for j in range(deb[q],deb[q+1]) if lo<h[j]-ALT[p['l']]<hi and vu[j] and D[j]>2.4]
    if not s: s=[j for q in a[::3] for j in range(deb[q],deb[q+1]) if lo<h[j]-ALT[p['l']]<hi and vu[j]]
    if not s: print('rien',p['l'],p['n']); continue
    j=max(s,key=lambda j:W[j])
    if W[j]>=2.37: continue
    w=W[j]; k=j; 
    while pa[k]>=0 and W[pa[k]]<=w+1e-3: k=pa[k]
    T[(int(ci[c[k]]*2),int(cj[c[k]]*2),round(float(h[k]),1),round(float(w*m),2))].append(p['l']+' '+p['n'][:24])
for k,v in sorted(T.items(),key=lambda q:-len(q[1])): print(k,len(v),v[:4])
