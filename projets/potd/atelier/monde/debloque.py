# après nav3 : retire les meubles qui ferment un passage (sol atteignable d'un côté, poche isolée de l'autre)
from nav3 import *
from base import NIV,ALT,U,OX,OZ
from meubles_dim import DIM
r=.19/m; vc=corps(R,G,D,noeud(3700,1600,0),r).astype(bool); M=pickle.load(open('meubles.pkl','rb')); garde=[]; ote=[]
nr=(~vc)&(D>=r)
@nb.njit(cache=True)
def grandes(nr,R,G,mini):
    n=len(nr); ok=np.zeros(n,np.uint8); vu=np.zeros(n,np.uint8); f=np.empty(n,np.int64)
    for s in range(n):
        if not nr[s] or vu[s]: continue
        f[0]=s; vu[s]=1; a=0;b=1
        while a<b:
            i=f[a];a+=1
            for j in (R[i,0],R[i,1],G[i,0],G[i,1]):
                if j>=0 and nr[j] and not vu[j]: vu[j]=1;f[b]=j;b+=1
        if b>=mini:
            for k in range(b): ok[f[k]]=1
    return ok
nr=grandes(nr,R,G,int(1.6/m/m)).astype(bool)
MUR={'affichage','tableau','extincteur','radiateur','ecran','pc','banc','pupitre'}
def autour(x,z,y,R_):
    a=b=0; i0,i1=int((x-R_)//2),int((x+R_)//2); j0,j1=int((z-R_)//2),int((z+R_)//2)
    for j in range(max(0,j0),min(1330,j1+1)):
        for i in range(max(0,i0),min(2430,i1+1)):
            q=COL[j,i]
            if q<0: continue
            for k in range(deb[q],deb[q+1]):
                if abs(h[k]-y)<.35: a+=vc[k]; b+=nr[k]
    return a,b
for o in M:
    if o[0] in MUR: garde.append(o); continue
    d=DIM.get(o[0],(1,1,1)); R_=max(d[0],d[1])/2/U+9; a,b=autour(o[1]/U+OX,o[3]/U+OZ,o[2],R_)
    if a>4 and b>4: ote.append(o)
    else: garde.append(o)
print('meubles qui bloquaient un passage :',len(ote)); [print('  ',o[0],o[10],round(o[1]/U+OX),round(o[3]/U+OZ)) for o in ote]
pickle.dump(garde,open('meubles.pkl','wb'))
