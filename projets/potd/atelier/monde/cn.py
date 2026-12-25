# cn.py x0 y0 x1 y1 alt [pas] : dégagement (cm) depuis nav.npz / nav3.npz
import sys,numpy as np
Z=np.load('nav.npz'); h,ci,cj,deb,vu=[Z[k] for k in('h','ci','cj','deb','vu')]; D=np.load('nav3.npz')['D']; COL=np.full((1330,2430),-1,int); COL[cj,ci]=np.arange(len(ci))
x0,y0,x1,y1=map(int,sys.argv[1:5]); A=float(sys.argv[5]); p=int(sys.argv[6]) if len(sys.argv)>6 else 2
print('     '+''.join(f'{v:<12d}' for v in range(x0,x1,p*4)))
for y in range(y0,y1,p):
    r=[]
    for x in range(x0,x1,p):
        q=COL[y//2,x//2]; j=[] if q<0 else [k for k in range(deb[q],deb[q+1]) if abs(h[k]-A)<.9 and vu[k]]; r.append('%2d'%min(99,D[j[0]]*8.86) if j else '..')
    print(y,' '.join(r))
