import voirlum as v, numpy as np
from base import *
V=v.Vue(v.sc.D)
D=v.sc.D; TF=[]; 
for k,f in enumerate(D.F): TF+= [k]*len(f[2])
TF=np.array(TF)
def suit(px,py,h,dx,dz,n=5):
    o=np.array([[mx(px),h,mz(py)]]); d=np.array([[dx,0,dz]],float); l,i,t=V.R.intersects_location(o,d,multiple_hits=True); a=np.argsort(np.linalg.norm(l-o,axis=1))[:n]
    for k in a: f=D.F[TF[t[k]]]; print(round(float(np.linalg.norm(l[k]-o)),3),'m',f[3],f[4],'niv',f[7],'zone',f[6],'N',np.round(V.N[t[k]],2),'carte',f[0])
print('labo9 nord'); suit(3000,350,ALT['e2']+1.0-.2,0,-1); print('couloir 700'); suit(1500,275,ALT['ssol1']+.8,0,-1); suit(1500,275,ALT['ssol1']+.8,0,1)
q=v.q
for ci in (D.F[TF[V.R.intersects_first(np.array([[mx(3000),ALT['e2']+.8,mz(350)]]),np.array([[0,0,-1.]]))[0]]][0],):
    c=D.C[ci]; print(c, v.sc.W[ci],v.sc.Hh[ci]); X,Y=q['X'][ci],q['Y'][ci]; j=Y+2; print(q['P'][j,X+5],q['N'][j,X+5],q['M'][j,X+5],v.IL[j,X:X+12])
