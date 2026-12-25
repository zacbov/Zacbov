import sys; from nav3 import *
from base import NIV,ALT,U,OX,OZ
x0,y0,x1,y1,lo,hi,p=[float(v) for v in sys.argv[1:8]]; vc=corps(R,G,D,noeud(3700,1600,0),.17/m)
print('      '+' '.join(f'{int(x):5d}' for x in np.arange(x0,x1,p)))
for y in np.arange(y0,y1,p):
    r=[]
    for x in np.arange(x0,x1,p):
        q=COL[int(y//2),int(x//2)]; s='  .  '
        if q>=0:
            j=[j for j in range(deb[q],deb[q+1]) if lo<h[j]<hi]
            if j: k=j[-1]; s=f'{h[k]:.1f}'+('*' if vc[k] else ('-' if D[k]*m>=.17 else ' ')); s=f'{s:>5}'
        r.append(s)
    print(int(y),' '.join(r))
