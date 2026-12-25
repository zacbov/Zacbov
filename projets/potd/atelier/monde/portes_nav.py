# portes que l'on ne peut pas franchir avec un corps de 21 cm
import pickle,numpy as np
from base import *
Z=np.load('nav.npz'); h,ci,cj,deb=[Z[k] for k in('h','ci','cj','deb')]; N3=np.load('nav3.npz'); D=N3['D']; vc=N3['vc']; COL=np.full((1330,2430),-1,int); COL[cj,ci]=np.arange(len(ci)); K=pickle.load(open('bat3.pkl','rb')); PD={p['i']:p for p in K['PO']}; m=2*U
def d(x,z,y):
    a,b=int((x/U+OX)//2),int((z/U+OZ)//2)
    if a>=2430: return 0
    q=COL[b,a]
    if q<0: return 0
    r=[(abs(h[j]-y),D[j]*m) for j in range(deb[q],deb[q+1]) if abs(h[j]-y)<.6]; return min(r)[1] if r else 0
n=0
for i,v in enumerate(K['VANT']):
    if not v['ouvrable']: continue
    x,y,z=v['m'];u=v['u'];w=v['n']; best=[]
    for t in np.arange(-.9,.91,.09): best.append(max(d(x+u[0]*s+w[0]*t,z+u[1]*s+w[1]*t,y) for s in np.arange(-v['L']/2,v['L']/2+.01,.09)))
    b=min(best)
    if b<.20: n+=1; print(i,v['l'],[round(x/U+OX),round(z/U+OZ)],'L',round(v['L'],2),'mini',round(float(b),2),'à',round(float(np.arange(-.9,.91,.09)[int(np.argmin(best))]),2),v['nom'][:20],[PD[k]['n'][:24] if k in PD else k for k in v['p']])
print(n)
