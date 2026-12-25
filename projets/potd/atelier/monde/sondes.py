# points supplémentaires où mesurer la lumière : meubles, portes, fenêtres, et une grille de sondes pour tout ce qui bouge
import pickle,math,numpy as np
from base import *
from meubles_dim import DIM
from shapely import contains_xy
K=pickle.load(open('bat3.pkl','rb')); MEUB=pickle.load(open('meubles.pkl','rb')); Z=np.load('nav.npz'); Y=np.load('nav3.npz'); h,c,vu,ci,cj,lay=[Z[k] for k in('h','c','vu','ci','cj','lay')]; D=Y['D'];vc=Y['vc']
NL=['ssol2','ssol1','rdc','e1','e2','e3','e4','e5']
EXT={l:unary_union([p['g'].buffer(2) for p in K['PO'] if p['l']==l and p['ext']]) for l in NL+['entresol']}; EXT['ssol1']=EXT['ssol1'].union(EXT['entresol'])
P=[];N=[];E=[]
def ext(l,x,y): 
    g=EXT.get(l); return bool(g is not None and not g.is_empty and contains_xy(g,x/U+OX,y/U+OZ))
def aj(p,n,e): P.append(p);N.append(n);E.append(e)
for t,x,y,z,rx,ry,rz,sx,sy,sz,l,i in MEUB:
    w,d,ht=DIM[t]; w*=sx; e=ext(l,x,z); s,co=math.sin(ry),math.cos(ry); m=y+ht*.55
    aj((x,y+ht+.04,z),(0,1,0),e)
    for a,b,k in((s,co,d/2),(-s,-co,d/2),(co,-s,min(w,1.2)/2),(-co,s,min(w,1.2)/2)): aj((x+a*(k+.05),m,z+b*(k+.05)),(a,0,b),e)
nM=len(P)
for v in K['VANT']:
    x,y,z=v['m'];n=v['n']; o=min(.14,v['ep']/2+.05)
    for s in(1,-1): aj((x+n[0]*s*o,y+1.2,z+n[1]*s*o),(n[0]*s,0,n[1]*s),ext(v['l'],x+n[0]*s*.5,z+n[1]*s*.5))
nV=len(P)-nM
for f,z,O_,u,w,hh in K['FENP']:
    n=np.cross(u,[0,1,0]); p=np.array(O_)+[0,hh/2,0]+n*.1; aj(tuple(p),tuple(n),False)
nF=len(P)-nM-nV
# grille : une sonde par case de 1,42 m et par hauteur, à l'endroit le plus dégagé
s=np.nonzero(vc>0)[0]; kx=ci[c[s]]//16; ky=cj[c[s]]//16; kh=np.floor((h[s]+20)/1.2).astype(int); key=(kx.astype(np.int64)*4096+ky)*64+kh; o=np.lexsort((-D[s],key)); s=s[o];key=key[o]; f=np.r_[True,key[1:]!=key[:-1]]; G=s[f]; print('sondes',len(G))
gx=mx((ci[c[G]]+.5)*2);gz=mz((cj[c[G]]+.5)*2); ex=np.zeros(len(G),bool)
for l in range(8):
    m=lay[G]==l
    if m.any() and not EXT[NL[l]].is_empty: ex[m]=contains_xy(EXT[NL[l]],gx[m]/U+OX,gz[m]/U+OZ)
A=[(0,1,0),(1,0,0),(-1,0,0),(0,0,1),(0,0,-1)]
Pg=np.repeat(np.c_[gx,h[G]+1.15,gz],5,0)+np.tile(np.array(A)*.1,(len(G),1)); Ng=np.tile(np.array(A,float),(len(G),1))
np.savez('sondes.npz',P=np.vstack([np.array(P),Pg]).astype(np.float32),N=np.vstack([np.array(N),Ng]).astype(np.float32),E=np.r_[np.array(E),np.repeat(ex,5)],nM=nM,nV=nV,nF=nF,G=G,ex=ex,gx=gx,gz=gz,gh=h[G],gl=lay[G]); print('meubles',nM,'portes',nV,'fenêtres',nF,'sondes',len(Pg),'dehors',ex.mean())
