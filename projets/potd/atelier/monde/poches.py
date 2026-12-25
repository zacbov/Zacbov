# poches de sol où un corps ne peut pas entrer : à examiner
import sys; from nav3 import *
from base import NIV,ALT,U,OX,OZ
from scipy.sparse.csgraph import connected_components
r=.17/m; vc=corps(R,G,D,noeud(3700,1600,0),r); M=pickle.load(open('meubles.pkl','rb')); K=pickle.load(open('bat3.pkl','rb')); PO=K['PO']
nr=(~vc)&(D>=r)
qc=np.repeat(np.arange(len(ci)),np.diff(deb)); idx=np.nonzero(nr)[0]; X=ci[qc[idx]];Y=cj[qc[idx]];H=h[idx]
key={}
for a,(x,y,z) in enumerate(zip(X,Y,H)): key.setdefault((x,y),[]).append((z,a))
import scipy.sparse as sp
I=[];J=[]
for a,(x,y,z) in enumerate(zip(X,Y,H)):
    for dx,dy in((1,0),(0,1)):
        for z2,b in key.get((x+dx,y+dy),()):
            if abs(z2-z)<.4: I.append(a);J.append(b)
n,l=connected_components(sp.coo_matrix((np.ones(len(I)),(I,J)),shape=(len(X),len(X))),False)
for k in np.argsort(-np.bincount(l)):
    s=l==k; a=s.sum()*m*m
    if a<2.: break
    x0,x1,y0,y1=X[s].min()*2,X[s].max()*2,Y[s].min()*2,Y[s].max()*2; z=float(np.median(H[s])); c=(np.median(X[s])*2,np.median(Y[s])*2)
    lv=min(NIV,key=lambda q:abs(ALT[q]-z)); nm=next((p['n'] for p in PO if p['l']==lv and p['g'].contains(Point(*c))),'-')
    mb=sorted({o[0] for o in M if o[10]==lv and x0-25<o[1]/U+OX<x1+25 and y0-25<o[3]/U+OZ<y1+25})
    print(round(a,1),lv,round(z,2),nm[:34],[int(v) for v in(x0,y0,x1,y1)],mb[:8])
