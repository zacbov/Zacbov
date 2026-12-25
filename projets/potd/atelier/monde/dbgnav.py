import numpy as np,sys,pickle
from base import *
Z=np.load('nav.npz'); h,c,vu,ci,cj,deb,BL=[Z[k] for k in('h','c','vu','ci','cj','deb','BL')]
COL=np.full((1330,2430),-1,int); COL[cj,ci]=np.arange(len(ci))
def carte(x0,y0,x1,y1,alt):
    for y in range(int(y0),int(y1),2):
        r=''
        for x in range(int(x0),int(x1),2):
            q=COL[y//2,x//2]
            if q<0: r+=' '; continue
            js=range(deb[q],deb[q+1]); j=[k for k in js if abs(h[k]-alt)<.9]
            r+='#' if not j else ('x' if BL[j[-1]] else ('o' if vu[j[-1]] else '.'))
        print(r)
if __name__=='__main__':
    a=sys.argv; carte(*map(float,a[1:5]),ALT[a[5]] if a[5] in ALT else float(a[5]))
def col(x,y):
    q=COL[int(y)//2,int(x)//2]; return None if q<0 else [(round(float(h[j]),2),int(vu[j]),int(BL[j])) for j in range(deb[q],deb[q+1])]
