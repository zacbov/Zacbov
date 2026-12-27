# où l'on peut marcher : tiré du décor lui-même (rayons vers le bas, puis entre cases voisines), tous étages
import pickle,math,time,json,numpy as np,numba as nb
from base import *
import scene as sc
from embreex.mesh_construction import TriangleMesh
from embreex import rtcore_scene
from scipy.ndimage import distance_transform_edt
from shapely import contains_xy
K=sc.K; Q=sc.Q; PAS=2; GW,GH=2430,1330
V=[];T=[];n=0
for f in sc.D.F: V.append(f[1]);T.append(f[2]+n);n+=len(f[1])
for d in Q:
    if d['mat'] in('feuille','neon') or (d['mat']=='tissu' and False): continue
    V.append(d['p'].astype(np.float32));T.append(d['i'][~d['fant']]+n);n+=len(d['p'])
bv,bt=sc.boites(); V.append(bv.astype(np.float32));T.append(bt+n); n+=len(bv)
for t,x,y,z,rx,ry,rz,sx,sy,sz,l,p in sc.MEUB:       # objets fins oubliés des ombres
    if t in('poubelle',):
        w,d,h=sc.DIM[t]; v=np.array([[x+a*w/2,y+b*h,z+c*d/2] for a in(-1,1) for b in(0,1) for c in(-1,1)],np.float32); V.append(v); T.append(np.array([[0,1,3],[0,3,2],[4,7,5],[4,6,7],[0,5,1],[0,4,5],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]])+n); n+=8
V=np.vstack(V).astype(np.float32);T=np.vstack(T).astype(np.int32); N=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
SCN=rtcore_scene.EmbreeScene(); TriangleMesh(scene=SCN,vertices=V,indices=T); t0=time.time()
emp=unary_union([p['g'] for p in K['PO']]+list(K['HM'].values())).buffer(8); X,Y=np.meshgrid((np.arange(GW)+.5)*PAS,(np.arange(GH)+.5)*PAS); k=contains_xy(emp,X.ravel(),Y.ravel()).reshape(GH,GW); cj,ci=np.nonzero(k); C=len(ci); print('colonnes',C)
x=mx((ci+.5)*PAS).astype(np.float32)+.0013; z=mz((cj+.5)*PAS).astype(np.float32)+.0017
haut=np.full(C,26.,np.float32); act=np.arange(C); prec=np.full(C,40.,np.float32); prec2=np.full(C,40.,np.float32); LH=[];LC=[];LK=[];LN=[]      # surfaces : hauteur, colonne, dégagement, normale
for it in range(60):
    o=np.c_[x[act],haut[act],z[act]].astype(np.float32); d=np.tile(np.array([0,-1,0],np.float32),(len(act),1)); r=SCN.run(o,d,output=1); t=r['primID']; h=r['tfar']; ok=(t>=0)&(haut[act]-h>-9.2)
    a=act[ok]; y=haut[a]-h[ok]; ny=N[t[ok],1]; up=ny>.55
    colle=prec[a]-y<.03                      # dessous d'un objet posé au ras du sol : ce n'est pas un plafond
    LH.append(y[up]);LC.append(a[up]);LK.append((np.where(colle,prec2[a],prec[a])-y)[up]);LN.append(ny[up]); nv=abs(ny)>.05; k_=nv&~colle; prec2[a[k_]]=prec[a[k_]]; prec[a[nv]]=y[nv]; haut[a]=y-.004; act=a
    if not len(act): break
h=np.concatenate(LH);c=np.concatenate(LC);dg=np.concatenate(LK); print('surfaces',len(h),round(time.time()-t0),'s')
m=dg>1.62; h=h[m];c=c[m]; o=np.lexsort((h,c)); h=h[o];c=c[o]; k_=np.r_[~((c[1:]==c[:-1])&(h[1:]-h[:-1]<.05)),True]; h=h[k_];c=c[k_]; deb=np.searchsorted(c,np.arange(C+1)); print('sols possibles',len(h))
COL=np.full((GH,GW),-1,np.int32); COL[cj,ci]=np.arange(C)
@nb.njit(cache=True)
def voisins(COL,ci,cj,deb,h,c,MAR):
    n=len(h); R=np.full((n,2),-1,np.int32)       # voisin à droite, voisin en bas
    for i in range(n):
        for k in range(2):
            a=ci[c[i]]+(1 if k==0 else 0); b=cj[c[i]]+(1 if k==1 else 0)
            if a>=COL.shape[1] or b>=COL.shape[0]: continue
            q=COL[b,a]
            if q<0: continue
            best=9.
            for j in range(deb[q],deb[q+1]):
                e=abs(h[j]-h[i])
                if e<=MAR and e<best: best=e; R[i,k]=j
    return R
R=voisins(COL,ci,cj,deb,h,c,.30); BL=np.zeros(len(h),bool)
for k in range(2):
    i=np.nonzero(R[:,k]>=0)[0]; j=R[i,k]; b=np.zeros(len(i),bool)
    for e in(.36,.8,1.35):
        A=np.c_[x[c[i]],np.maximum(h[i],h[j])+e,z[c[i]]].astype(np.float32); B=np.c_[x[c[j]],np.maximum(h[i],h[j])+e,z[c[j]]].astype(np.float32); d=B-A; L=np.linalg.norm(d,axis=1); 
        r=SCN.run(A,d/L[:,None],query='DISTANCE'); b|=r<L
    BL[i[b]]=1; BL[j[b]]=1; R[i[b],k]=-1
print('cloisons fines',BL.sum(),round(time.time()-t0),'s')
@nb.njit(cache=True)
def remplit(R,dep,BL):
    n=len(R); G=np.full((n,2),-1,np.int32)
    for i in range(n):
        for k in range(2):
            if R[i,k]>=0: G[R[i,k],k]=i
    vu=np.zeros(n,np.uint8); f=np.empty(n,np.int32); a=0;b=0
    for d in dep: vu[d]=1; f[b]=d; b+=1
    while a<b:
        i=f[a]; a+=1
        for k in range(2):
            for j in (R[i,k],G[i,k]):
                if j>=0 and not vu[j] and not BL[j]: vu[j]=1; f[b]=j; b+=1
    return vu
def noeud(px_,py_,alt):
    q=COL[int(py_//PAS),int(px_//PAS)]; j=np.arange(deb[q],deb[q+1]); return j[np.argmin(abs(h[j]-alt))]
vu=remplit(R,np.array([noeud(3700,1600,0)]),BL); print('atteint',vu.sum(),'cases',round(vu.sum()*(PAS*U)**2),'m²')
import os
ILE=[]
if os.environ.get('ILES'):      # pièces que rien ne relie à pied : on les mesure quand même, pour qu'elles soient éclairées et visibles
    for p in K['PO']:
        if p['ext'] or p['cage'] or p['t']=='outdoor' or p['a']<2.5 or p['l'] not in ALT or 'mphi' in p['n']: continue
        g=p['g'].buffer(-5)
        if g.is_empty: continue
        a=np.nonzero(contains_xy(g,(ci+.5)*PAS,(cj+.5)*PAS))[0]; S_=[j for q in a for j in range(deb[q],deb[q+1]) if abs(h[j]-ALT[p['l']])<.25 and not BL[j]]
        if len(S_) and np.mean([vu[j] for j in S_])<.12:
            for s_ in S_:
                if not vu[s_]: vu=np.maximum(vu,remplit(R,np.array([s_]),BL)); ILE.append(s_)
    print('îlots',len(ILE))
NL=['ssol2','ssol1','rdc','e1','e2','e3','e4','e5']; AL=np.array([ALT[l] for l in NL]); lay=np.clip(np.searchsorted(AL-.6,h,side='right')-1,0,7)
# étroitesse : on ne garde que ce qu'un corps de 25 cm de rayon peut atteindre
np.savez('nav.npz',h=h,c=c,vu=vu,lay=lay,ci=ci,cj=cj,deb=deb,BL=BL,R=R)
for l in range(8): print(NL[l],round((vu[lay==l]).sum()*(PAS*U)**2),'m²',end=' | ')
print()
P=K['PO']
from shapely.geometry import Point
HP=lambda p: 2.6 if p['cage'] or 'mphi' in p['n'] or p['ext'] else .7
manque=[]
for p in P:
    if p['a']<6 or p['t']=='outdoor': continue
    g=p['g'].buffer(-6)
    if g.is_empty: continue
    a=np.nonzero(contains_xy(g,(ci+.5)*PAS,(cj+.5)*PAS))[0]; ok=0
    for q in a[::7]: ok+=any(vu[j] and (-4 if 'mphi' in p['n'] else -.7)<h[j]-ALT[p['l']]<HP(p) for j in range(deb[q],deb[q+1]))
    if ok<max(1,len(a[::7])*.15): manque.append((p['l'],p['n'][:34],round(p['a']),[int(v) for v in p['g'].bounds]))
print('pièces mal atteintes',len(manque)); [print(m) for m in manque]
_R=pickle.load(open('reseau.pkl','rb')); A_=_R[2]; PD={p['i']:p for p in P}; ouv=set(PD)
at=set()
for p in P:
    g=p['g'].buffer(-6); 
    if g.is_empty: g=p['g']
    a=np.nonzero(contains_xy(g,(ci+.5)*PAS,(cj+.5)*PAS))[0]
    if len(a) and np.mean([any(vu[j] and (-4 if 'mphi' in p['n'] else -.7)<h[j]-ALT[p['l']]<HP(p) for j in range(deb[q],deb[q+1])) for q in a[::7]])>.15: at.add(p['i'])
print('--- blocages')
for i in at:
    for j,t,k in A_.get(i,()):
        if j in ouv and j not in at: 
            q=_R[1][k] if t=='p' else None
            print(PD[i]['l'],PD[i]['n'][:28],'|',PD[j]['l'],PD[j]['n'][:28],round(PD[j]['a']),t,([round(v) for v in q['ax'][:2]] if t=='p' else k if t=='e' else [round(v) for v in PD[i]['g'].buffer(1.3).intersection(PD[j]['g'].buffer(1.3)).centroid.coords[0]]))
