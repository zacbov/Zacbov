# après nav2 : distance au bord, réseau de marche d'un corps de 25 cm, points où mesurer la lumière
import pickle,math,numpy as np,numba as nb
from base import *
from shapely import contains_xy
Z=np.load('nav.npz'); h,c,vu,ci,cj,deb,BL,R=[Z[k] for k in('h','c','vu','ci','cj','deb','BL','R')]; PAS=2; m=PAS*U
@nb.njit(cache=True)
def distances(R,vu,BL,c,ci,cj,cap):
    n=len(R); G=np.full((n,2),-1,np.int32)
    for i in range(n):
        for k in range(2):
            if R[i,k]>=0: G[R[i,k],k]=i
    # 4 voisins ; bord = case libre à qui il manque un voisin libre
    D=np.full(n,1e9,np.float32); bx=np.zeros(n,np.float32); by=np.zeros(n,np.float32); f=np.empty(n*6,np.int64); a=0;b=0
    lib=lambda j: j>=0 and vu[j] and not BL[j]
    for i in range(n):
        if not vu[i]: continue
        x=ci[c[i]];y=cj[c[i]]; e=((R[i,0],1,0),(R[i,1],0,1),(G[i,0],-1,0),(G[i,1],0,-1))
        for j,dx,dy in e:
            if not lib(j):
                d=.5
                if d<D[i]: D[i]=d;bx[i]=x+dx*.5;by[i]=y+dy*.5
        if D[i]<1: f[b]=i;b+=1
    while a<b:
        i=f[a];a+=1
        for j in (R[i,0],R[i,1],G[i,0],G[i,1]):
            if j<0 or not vu[j] or BL[j]: continue
            x=ci[c[j]];y=cj[c[j]]; d=math.sqrt((x-bx[i])**2+(y-by[i])**2)
            if d<D[j]-1e-4 and d<cap and b<len(f): D[j]=d;bx[j]=bx[i];by[j]=by[i]; f[b]=j;b+=1
    return D,G
D,G=distances(R,vu,BL,c,ci,cj,40.); D[~(vu>0)]=0; D=np.minimum(D,40)
@nb.njit(cache=True)
def corps(R,G,D,dep,r):
    vu=np.zeros(len(D),np.uint8); f=np.empty(len(D),np.int64); f[0]=dep; vu[dep]=1; a=0;b=1
    while a<b:
        i=f[a];a+=1
        for j in (R[i,0],R[i,1],G[i,0],G[i,1]):
            if j>=0 and not vu[j] and D[j]>=r: vu[j]=1;f[b]=j;b+=1
    return vu
COL=np.full((1330,2430),-1,np.int32); COL[cj,ci]=np.arange(len(ci))
def noeud(x,y,alt): q=COL[int(y//2),int(x//2)]; j=np.arange(deb[q],deb[q+1]); return j[np.argmin(abs(h[j]-alt))]
if __name__=='__main__':
    vc=corps(R,G,D,noeud(3700,1600,0),.21/m); print('corps : ',round(vc.sum()*m*m),'m² sur',round((vu>0).sum()*m*m))
    import os
    if os.environ.get('ILES'):
        K=pickle.load(open('bat3.pkl','rb')); ni=0
        for p in K['PO']:
            if p['ext'] or p['cage'] or p['t']=='outdoor' or p['a']<2.5 or p['l'] not in ALT or 'mphi' in p['n']: continue
            g=p['g'].buffer(-5)
            if g.is_empty: continue
            a=np.nonzero(contains_xy(g,(ci+.5)*PAS,(cj+.5)*PAS))[0]; S_=np.array([j for q in a for j in range(deb[q],deb[q+1]) if abs(h[j]-ALT[p['l']])<.25 and vu[j]])
            if len(S_) and vc[S_].mean()<.12:
                b=S_[np.argmax(D[S_])]
                if D[b]*m>=.12: vc=np.maximum(vc,corps(R,G,D,b,min(.21/m,D[b]*.8))); ni+=1
        print('îlots mesurés',ni)
    K=pickle.load(open('bat3.pkl','rb')); P=K['PO']; man=[]
    for p in P:
        if p['a']<6 or p['t']=='outdoor': continue
        g=p['g'].buffer(-8)
        if g.is_empty: continue
        a=np.nonzero(contains_xy(g,(ci+.5)*PAS,(cj+.5)*PAS))[0]; lo,hi=(-4,3) if 'mphi' in p['n'] else (-.7,2.6 if p['cage'] or p['ext'] else .7); ok=tot=0
        for q in a[::7]:
            s=[j for j in range(deb[q],deb[q+1]) if lo<h[j]-ALT[p['l']]<hi]; tot+=1; ok+=any(vc[j] for j in s)
        if ok<max(1,tot*.12): man.append((p['l'],p['n'][:36],round(p['a']),[int(v) for v in p['g'].bounds],round(ok/max(1,tot),2)))
    print('pièces mal atteintes par un corps',len(man)); [print(q) for q in man]
    np.savez('nav3.npz',D=D.astype(np.float32),vc=vc,G=G)
