import sys; A=sys.argv[1:]; sys.argv=['x']
from nav3 import corps,noeud,R as RN,G as GN,D as DN,h as HN,c as CN,ci as CI,cj as CJ,m as MN
import numpy as np
# grille.py x0 y0 x1 y1 pas hmin hmax : hauteurs atteintes (*) ou non, espace libre en cm
x0,y0,x1,y1,p,h0,h1=[float(v) for v in A]
vc=corps(RN,GN,DN,noeud(3700,1600,0),.21/MN); X=(CI[CN]+.5)*2;Y=(CJ[CN]+.5)*2; m=(X>x0-3)&(X<x1+3)&(Y>y0-3)&(Y<y1+3)&(HN>h0)&(HN<h1)
i=np.nonzero(m)[0]
for y in np.arange(y0,y1,p):
    r=[]
    for x in np.arange(x0,x1,p):
        k=i[(abs(X[i]-x)<=1.1)&(abs(Y[i]-y)<=1.1)]
        r.append(f'{HN[k[0]]:4.1f}'+('*' if vc[k[0]] else '-')+f'{min(99,DN[k[0]]*MN*100):2.0f}' if len(k) else '   .   ')
    print(int(y),' '.join(r))
