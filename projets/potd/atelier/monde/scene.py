# réunit tout ce qui reçoit ou arrête la lumière ; prépare les points à éclairer
import pickle,math,numpy as np,numba as nb,sys
from base import *
from zones import *
import heros as HE
K=pickle.load(open('bat3.pkl','rb')); D=K['D']; Q=pickle.load(open('her2.pkl','rb'))['M']; MEUB=pickle.load(open('meubles.pkl','rb'))
from meubles_dim import DIM
ALB=np.array([.60,.50,.62,.72,.74,.30,.40,.34,.24,.34,.38,.16,.3,.30,.10,.2,.08,.05,.3,.2]); HALB=dict(taille=.5,platre=.62,pierre=.45,bois=.16,metal=.2,vitre=.05,marbre=.6,dore=.4,feuille=.12,ecorce=.15,tableau=.25,toit=.15,zinc=.2,neon=.8,livre=.2,plast=.25,terre=.2,beton=.35,enseigne=.3,tissu=.15,verriere=.4,vitrail=.25,planche=.25)
# ---- cartes : taille en texels, rangement
C=D.C; nC=len(C); W=np.array([max(2,math.ceil(c[3]/c[5])) for c in C]); Hh=np.array([max(2,math.ceil(c[4]/c[5])) for c in C])
util=np.zeros(nC,bool)
for f in D.F: util[f[0]]=1
LARG=4096
def range_():
    o=np.lexsort((-W,-Hh)); X=np.zeros(nC,int); Y=np.zeros(nC,int); x=y=h=0
    for i in o:
        if not util[i]: continue
        w,k=W[i]+2,Hh[i]+2
        if x+w>LARG: y+=h; x=0; h=0
        X[i]=x+1; Y[i]=y+1; x+=w; h=max(h,k)
    return X,Y,y+h
@nb.njit(cache=True)
def raster(u,v,p,n,ci,P,N,M,LG,k):
    # triangle en texels ; couverture élargie ; écrit la position interpolée
    x0=int(max(0,np.floor(min(u[0],u[1],u[2])-1))); x1=int(np.ceil(max(u[0],u[1],u[2])+1)); y0=int(max(0,np.floor(min(v[0],v[1],v[2])-1))); y1=int(np.ceil(max(v[0],v[1],v[2])+1))
    d=(u[1]-u[0])*(v[2]-v[0])-(u[2]-u[0])*(v[1]-v[0])
    if abs(d)<1e-9: return
    L=max(np.hypot(u[1]-u[0],v[1]-v[0]),np.hypot(u[2]-u[1],v[2]-v[1]),np.hypot(u[0]-u[2],v[0]-v[2])); 
    e0=np.hypot(u[2]-u[1],v[2]-v[1])/abs(d); e1=np.hypot(u[0]-u[2],v[0]-v[2])/abs(d); e2=np.hypot(u[1]-u[0],v[1]-v[0])/abs(d)
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            if x<k[2]-1 or x>k[2]+k[0] or y<k[3]-1 or y>k[3]+k[1] or x<0 or y<0 or x>=LG or y>=M.shape[0]: continue
            a=x+.5; b=y+.5
            w1=((a-u[0])*(v[2]-v[0])-(u[2]-u[0])*(b-v[0]))/d; w2=((u[1]-u[0])*(b-v[0])-(a-u[0])*(v[1]-v[0]))/d; w0=1-w1-w2
            m=.72
            if w0<-m*e0 or w1<-m*e1 or w2<-m*e2: continue
            s=min(w0,w1,w2); q=1 if s>=-1e-6 else 2
            if M[y,x]==1 and q==2: continue
            w0=max(w0,0.);w1=max(w1,0.);w2=max(w2,0.); t=w0+w1+w2; w0/=t;w1/=t;w2/=t
            for j in range(3): P[y,x,j]=w0*p[0,j]+w1*p[1,j]+w2*p[2,j]; N[y,x,j]=n[j]
            M[y,x]=q
def prepare():
    X,Y,HA=range_(); HA=int(math.ceil(HA/8)*8); print('planche',LARG,HA,'cartes',util.sum())
    P=np.zeros((HA,LARG,3),np.float32); N=np.zeros((HA,LARG,3),np.float32); M=np.zeros((HA,LARG),np.uint8); E=np.zeros((HA,LARG),np.uint8)
    V=[];T=[];TC=[];n=0; AL=[]; UV=[]
    for ci,v,t,m,te,q,z,l in D.F:
        O_,a,b,w,h,px=C[ci]; r=v-O_; u=(r@a)/w*W[ci]+X[ci]; k=(r@b)/h*Hh[ci]+Y[ci]; UV.append(np.c_[u,k].astype(np.float32))
        kk=np.array([W[ci],Hh[ci],X[ci],Y[ci]]); 
        for f in t:
            g=np.cross(v[f[1]]-v[f[0]],v[f[2]]-v[f[0]]).astype(float); L=np.linalg.norm(g)
            if L<1e-9: continue
            raster(u[f].astype(float),k[f].astype(float),v[f].astype(float),g/L,ci,P,N,M,LARG,kk)
        ext=m in(GRAVIER,HERBE,BITUME,TOIT) or z==-1 or (m==PIERRE and z>=0)
        E[Y[ci]-1:Y[ci]+Hh[ci]+1,X[ci]-1:X[ci]+W[ci]+1]=ext
        V.append(v);T.append(t+n);n+=len(v);TC.append(np.full(len(t),ci)); AL.append(np.full(len(t),ALB[m]*float(np.dot(te,(.21,.72,.07)))/255*1.1))
    return dict(X=X,Y=Y,HA=HA,P=P,N=N,M=M,E=E,UV=UV,V=np.vstack(V),T=np.vstack(T),TC=np.concatenate(TC),AL=np.concatenate(AL))
def boites():
    """mobilier simplifié, pour les ombres"""
    V=[];T=[];n=0
    F=np.array([[0,1,3],[0,3,2],[4,7,5],[4,6,7],[0,5,1],[0,4,5],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]])
    for t,x,y,z,rx,ry,rz,sx,sy,sz,l,p in MEUB:
        if t in('pc','extincteur','affichage','tableau','ecran','poubelle'): continue
        w,d,h=DIM[t]; w*=sx
        B=[(-w/2,w/2,0,h,-d/2,d/2)]
        if t in('table','bureau'): B=[(-w/2,w/2,h-.04,h,-d/2,d/2),(-w/2,-w/2+.04,0,h,-d/2,d/2),(w/2-.04,w/2,0,h,-d/2,d/2)]
        if t in('chaise','chaise_bois'): B=[(-w/2,w/2,.42,.46,-d/2,d/2),(-w/2,w/2,.46,h,-d/2,-d/2+.04)]
        if t in('tabouret',): B=[(-.16,.16,h-.05,h,-.16,.16)]
        if t=='banquette': B=[(-w/2,w/2,.38,.45,-d/2,d/2)]
        if t=='banc': B=[(-w/2,w/2,.70,.74,.02,.38),(-w/2,w/2,0,.72,.35,.38),(-w/2,w/2,.41,.45,-.36,-.06)]
        c,s=math.cos(ry),math.sin(ry); cx,sx_=math.cos(rx),math.sin(rx)
        for b in B:
            v=np.array([[b[i],b[2+j],b[4+k]] for i in(0,1) for j in(0,1) for k in(0,1)],float)
            if rx: v=np.c_[v[:,0],v[:,1]*cx-v[:,2]*sx_,v[:,1]*sx_+v[:,2]*cx]
            v=np.c_[v[:,0]*c+v[:,2]*s,v[:,1],-v[:,0]*s+v[:,2]*c]+[x,y,z]; V.append(v); T.append(F+n); n+=8
    return np.vstack(V),np.vstack(T)
