"""Fabrique le footballeur à partir du corps MakeHuman (CC0) : morphologie,
vêtements taillés sur le corps, réduction du nombre de triangles, poids d'os.
   python3 corps.py <dossier des données MakeHuman> <sortie.npz>"""
import json,sys,numpy as np
import fast_simplification as fs
from scipy.spatial import cKDTree
SRC,OUT=sys.argv[1]+'/',sys.argv[2]
V=[];F=[];G={};g=None
for l in open(SRC+'base.obj'):
    t=l.split()
    if not t: continue
    if t[0]=='v': V.append([float(x) for x in t[1:4]])
    elif t[0]=='g': g=t[1]
    elif t[0]=='f': G.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in t[1:]])
V=np.array(V)
def target(n,k):
    for l in open(SRC+n+'.target'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split();V[int(a[0])]+=k*np.array([float(x) for x in a[1:4]])
for n,k in(('caucasian-male-young',.34),('african-male-young',.33),('asian-male-young',.33),('universal-male-young-averagemuscle-averageweight',.55),
           ('universal-male-young-maxmuscle-averageweight',.45),('male-young-averagemuscle-averageweight-idealproportions',.7)): target(n,k)
# --- squelette : 21 os
sk=json.load(open(SRC+'default.mhskel'));jt={k:V[v].mean(0) for k,v in sk['joints'].items()}
B=['hips','spine','chest','neck','head']+[p+s for s in 'LR' for p in('clav','arm','fore','hand')]+[p+s for s in 'LR' for p in('thigh','shin','foot','toe')]
PAR=[-1,0,1,2,3, 2,5,6,7, 2,9,10,11, 0,13,14,15, 0,17,18,19]
own={'root':'hips','spine05':'hips','spine04':'spine','spine03':'spine','spine02':'chest','spine01':'chest','neck01':'neck','head':'head'}
for s in 'LR':
    own.update({f'pelvis.{s}':'hips',f'clavicle.{s}':'clav'+s,f'upperarm01.{s}':'arm'+s,f'lowerarm01.{s}':'fore'+s,f'wrist.{s}':'hand'+s,
      f'upperleg01.{s}':'thigh'+s,f'lowerleg01.{s}':'shin'+s,f'foot.{s}':'foot'+s,f'toe1-1.{s}':'toe'+s,f'breast.{s}':'chest'})
    for i in range(1,6): own[f'toe{i}-1.{s}']='toe'+s
def cls(b):
    while b not in own: b=sk['bones'][b]['parent']
    return B.index(own[b])
W=np.zeros((len(V),21))
for b,l in json.load(open(SRC+'default_weights.mhw'))['weights'].items():
    a=np.array(l);W[a[:,0].astype(int),cls(b)]+=a[:,1]
W/=np.maximum(W.sum(1,keepdims=True),1e-6)
head=lambda b:jt[b+'____head'];tail=lambda b:jt[b+'____tail']
J=np.array([head('spine05'),head('spine04'),head('spine02'),head('neck01'),head('head')]+
 sum([[head(f'clavicle.{s}'),head(f'upperarm01.{s}'),head(f'lowerarm01.{s}'),head(f'wrist.{s}')] for s in 'LR'],[])+
 sum([[head(f'upperleg01.{s}'),head(f'lowerleg01.{s}'),head(f'foot.{s}'),head(f'toe2-1.{s}')] for s in 'LR'],[]))
J[0]=(J[13]+J[17])/2*[0,1,1]                       # bassin au milieu des hanches
tri=lambda q:np.array([[a[0],a[1],a[2]] for a in q]+[[a[0],a[2],a[3]] for a in q if len(a)>3 and a[2]!=a[3]])
body=tri(G['body'])
used=np.unique(body);ymin=V[used,1].min();V[:,1]-=ymin;J[:,1]-=ymin
K=1/ V[used,1].max();V*=K;J*=K                      # hauteur 1
print('hauteur 1, hanche',J[13,1].round(3),'genou',J[14,1].round(3),'cheville',J[15,1].round(3))
def normals(v,f):
    n=np.zeros_like(v);c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for i in range(3): np.add.at(n,f[:,i],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
Nb=normals(V,body)
# paramètre le long d'un os (0 = départ, 1 = arrivée)
def along(p,a,b): d=b-a;return ((p-a)@d)/(d@d)
arm=np.zeros(len(V))-9;leg=np.zeros(len(V))-9;shin=np.zeros(len(V))-9
for s,o in((1,0),(-1,1)):
    m=(V[:,0]*s>0);A=5+4*o;L=13+4*o
    wa=W[:,A+1:A+4].sum(1)>.45;wl=W[:,L:L+4].sum(1)>.3
    arm=np.where(m&wa,along(V,J[A+1],J[A+2]),arm)
    leg=np.where(m,(J[L,1]-V[:,1])/(J[L,1]-J[L+1,1]),leg)
    shin=np.where(m,(J[L+1,1]-V[:,1])/(J[L+1,1]-J[L+2,1]),shin)
isarm=W[:,6:9].sum(1)+W[:,10:13].sum(1)>.45
Y=V[:,1];hipY=J[13,1];neckY=J[3,1]
R=dict(peau=0,maillot=1,short=2,chaussette=3,chaussure=4,cheveux=5,oeil=6,gant=7)
def faces(mask,mode='all'):
    k=mask[body];return body[k.all(1) if mode=='all' else k.any(1)]
def compact(v,f):
    u,i=np.unique(f,return_inverse=True);return v[u].copy(),i.reshape(-1,3),u
def smooth(v,f,it,lam=.5,keep=None):
    n=len(v);E=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0)
    e,c=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0,return_counts=True);bd=e[c==1]
    B1=np.zeros(n,bool);B1[bd.ravel()]=True
    for _ in range(it):
        s=np.zeros_like(v);d=np.zeros(n)
        for a,b in((0,1),(1,0)):
            I=B1[E[:,a]]&~B1[E[:,b]]
            ee=E[~I];np.add.at(s,ee[:,a],v[ee[:,b]]);np.add.at(d,ee[:,a],1)
        nv=v+(s/np.maximum(d,1)[:,None]-v)*lam
        nv[B1]=v[B1]+(nv[B1]-v[B1])*np.array([1,0.2,1])
        v=nv
    return v
parts=[]
def add(v,f,region,ratio,wsrc=None):
    if ratio<1:
        v2,f2=fs.simplify(v.astype(np.float32),f.astype(np.int64),1-ratio,agg=4)
        v,f=v2.astype(float),f2
    ok=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1)>1e-9;f=f[ok]
    u,i=np.unique(f,return_inverse=True);v=v[u];f=i.reshape(-1,3)
    d,k=cKDTree(V[used]).query(v,k=4);w=1/(d+1e-4);w/=w.sum(1,keepdims=True)
    ww=(W[used][k]*w[:,:,None]).sum(1)
    if wsrc is not None: ww=wsrc(v,ww)
    parts.append((v,f,np.full(len(v),region),ww,normals(v,f)));print(f'{[a for a in R if R[a]==region][0]:10} {len(v):5} sommets {len(f):5} triangles')
collar=neckY+.012+np.maximum(0,-V[:,2]+J[3,2])*.25
SLEEVE,SHORT,SOCK=.62,.74,.16
# --- tête et cou, avec plus de détail au visage
hd=(Y>neckY-.035)&~isarm&(np.abs(V[:,0])<.075)
v,f,_=compact(V,faces(hd));add(v,f,0,.34)
# --- avant-bras et mains
v,f,_=compact(V,faces(isarm&(arm>SLEEVE-.12)));add(v,f,0,.2)
# --- cuisses basses et genoux
lg=~isarm&(leg>SHORT-.14)&(shin<SOCK+.1)&(Y<hipY)
v,f,_=compact(V,faces(lg));add(v,f,0,.4)
# --- maillot : col, manches, bas qui flotte sur le short
trunk=~isarm&(Y>hipY-.012)&(Y<collar)|isarm&(arm<SLEEVE)
f0=faces(trunk);v,f,u=compact(V,f0);n=Nb[u]
t=np.clip((J[3,1]-v[:,1])/(J[3,1]-hipY),0,1)
v=smooth(v,f,7)
a=arm[u];sl=np.where(isarm[u],np.clip(a/SLEEVE,0,1),0)
off=.0085+.012*t**2+.012*sl
v+=n*off[:,None];v[:,2]+=np.where((n[:,2]<0)&(v[:,1]<J[2,1]),-.004,0)
v=smooth(v,f,3);add(v,f,1,.42)
# --- short : une jambe large de chaque côté
sh=~isarm&(Y<hipY+.06)&(leg<SHORT)
v,f,u=compact(V,faces(sh));n=Nb[u]*[1,.15,1];n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
v=smooth(v,f,7);h=np.clip((hipY-v[:,1])/(hipY-J[14,1])/SHORT,0,1)
inner=np.clip(1-np.abs(v[:,0])/.03,0,1)*(h>0)
v+=n*(.007+.026*h*(1-inner*.75))[:,None];v=smooth(v,f,2);add(v,f,2,.55)
# --- chaussettes
v,f,u=compact(V,faces(~isarm&(shin>SOCK)&(Y>J[15,1]-.012)));n=Nb[u];v=smooth(v,f,2);v+=n*np.where(shin[u]<SOCK+.09,.0065,.0042)[:,None];add(v,f,3,.5)
# --- chaussures : coques tendues tranche par tranche autour du pied (plus d'orteils)
from scipy.spatial import ConvexHull
foot=V[used][(Y[used]<J[15,1]+.008)&~isarm[used]];NS,NA=22,18
for s in(1,-1):
    q=foot[foot[:,0]*s>0];z0,z1=q[:,2].min(),q[:,2].max();ring=[]
    for i in range(NS):
        t=.5-.5*np.cos(np.pi*i/(NS-1));z=z0+(z1-z0)*t;zz=np.clip(z,z0+.006,z1-.008);w=q[np.abs(q[:,2]-zz)<.008][:,:2]
        H=ConvexHull(w);c=np.array([w[:,0].mean(),(w[:,1].min()+w[:,1].max())/2]);e=np.sin(np.pi*np.clip(t,0.02,.98))**.42
        for k in range(NA):
            d=np.array([np.cos(k*2*np.pi/NA),np.sin(k*2*np.pi/NA)]);den=H.equations[:,:2]@d;num=-(H.equations[:,:2]@c+H.equations[:,2])
            r=min(n/m for n,m in zip(num,den) if m>1e-6)+.0045;p=c+d*r*e;ring.append([p[0],max(p[1],-.003),z+(-.004 if i<2 else .005 if i>NS-3 else 0)])
    ring=np.array(ring);ring=(lambda R3:np.stack([np.convolve(np.pad(R3[:,k,c],1,'edge'),[.25,.5,.25],'valid') for k in range(NA) for c in range(3)],1).reshape(NS,NA,3))(ring.reshape(NS,NA,3)).reshape(-1,3)
    f=[];
    for i in range(NS-1):
        for k in range(NA):
            a,b,c2,d2=i*NA+k,i*NA+(k+1)%NA,(i+1)*NA+k,(i+1)*NA+(k+1)%NA;f+=[[a,b,d2],[a,d2,c2]]
    n=len(ring);ring=np.concatenate([ring,[ring[:NA].mean(0)],[ring[-NA:].mean(0)]])
    f+=[[n,(k+1)%NA,k] for k in range(NA)]+[[n+1,(NS-1)*NA+k,(NS-1)*NA+(k+1)%NA] for k in range(NA)]
    add(ring,np.array(f),4,1)
# --- cheveux : calotte sur le crâne, épaissie dans le shader
Hd=J[4];top=1.;face_z=V[used][:,2][V[used][:,1]>.9].max()
hz=(V[:,2]-Hd[2]);line=.957-np.clip((.045-hz)/.05,0,1)*.028-np.clip((-.012-hz)/.04,0,1)*.036
ear=(np.abs(V[:,0])>.043)&(Y<.945)&(hz>-.02)
hr=(Y>line)&(np.abs(V[:,0])<.06)&~ear&(Y>.86)
v,f,u=compact(V,faces(hr));n=Nb[u];v=smooth(v,f,5)+n*.0045;add(v,f,5,.45)
# --- yeux
for s in 'lr':
    v,f,_=compact(V,tri(G[f'helper-{s}-eye']));add(v,f,6,.5,lambda v,w:np.eye(21)[np.full(len(v),4)])
o=0;P=[];Fa=[];Rg=[];Ww=[];Nn=[]
for v,f,r,w,n in parts: P.append(v);Fa.append(f+o);Rg.append(r);Ww.append(w);Nn.append(n);o+=len(v)
P=np.concatenate(P);Fa=np.concatenate(Fa);Ww=np.concatenate(Ww)
ix=np.argsort(-Ww,1)[:,:4];wt=np.take_along_axis(Ww,ix,1);wt/=wt.sum(1,keepdims=True)
eye=[V[np.unique(tri(G[f'helper-{s}-eye']))].mean(0) for s in 'lr']
hv=V[used][(V[used][:,1]>.86)&(np.abs(V[used][:,0])<.05)]
print('yeux',np.round(eye,4),'visage zmax',hv[:,2].max().round(4),'menton ~',jt['jaw____tail']*K-np.array([0,ymin*K,0]),'bouche',jt['oris05____head']*K-np.array([0,ymin*K,0]),'largeur',np.abs(hv[:,0]).max())
N_=np.concatenate(Nn);z=np.linalg.norm(N_,axis=1)<.5;N_[z]=[0,1,0]
np.savez(OUT,P=P,F=Fa,R=np.concatenate(Rg),N=N_,I=ix,W=wt,J=J,PAR=np.array(PAR),B=np.array(B))
print(len(P),'sommets',len(Fa),'triangles')
