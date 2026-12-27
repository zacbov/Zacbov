# réunit tout dans un seul fichier binaire compact (monde.bin) et deux images de lumière
import pickle,json,gzip,struct,math,sys,io,re,numpy as np,numba as nb
from base import *
from zones import *
import heros as HE
from scipy.spatial import cKDTree
from shapely import contains_xy
from PIL import Image
OUT='../jeu/donnees/'; K=pickle.load(open('bat3.pkl','rb')); D=K['D']; PO=K['PO']; PD={p['i']:p for p in PO}; Q=pickle.load(open('her2.pkl','rb'))['M']; q=pickle.load(open('prep.pkl','rb')); MEUB=pickle.load(open('meubles.pkl','rb')); LAMP=pickle.load(open('lampes.pkl','rb'))
for d in Q:       # anciens arcs qui perçaient la voûte de la galerie nord, devant la cabine téléphonique
    if d['nom'] in('platre7','taille7'):
        c=d['p'][d['i']].mean(1); X_,Y_=c[:,0]/U+OX,c[:,2]/U+OZ; g_=~((X_>3990)&(X_<4095)&(Y_>812.5)&(Y_<892.5)&(c[:,1]>3.3)); d['i']=d['i'][g_]; d['fant']=d['fant'][g_]
Z=np.load('lum.npz'); SO=np.load('sondes.npz'); NV=np.load('nav.npz'); N3=np.load('nav3.npz'); MOR,ZN,FC=pickle.load(open('morceaux.pkl','rb')); PVS=np.load('pvs.npz')['B']
S_=Z['D_S']+Z['I_S']; L_=Z['D_L']+Z['I_L']; nT=int(Z['nT']); nPV=int(Z['nPV']); NLV=['ssol2','ssol1','rdc','e1','e2','e3','e4','e5','entresol']; HA,LA=q['HA'],4096
MS,ML,MH=1.2,3.,8.          # plafonds de codage : jour, lampes (murs), lampes (ancien décor et objets)
cod=lambda x,m: np.clip(np.round((np.clip(np.nan_to_num(x),0,m)/m)**(1/3)*255),0,255).astype(np.uint8)
# ------------------------------------------------------------------ lumière des murs : lissée à l'intérieur de chaque carte
Xc,Yc=q['X'],q['Y']; import scene as sc
LB=np.full((HA,LA),-1,np.int32)
for i in range(sc.nC):
    if sc.util[i]: LB[Yc[i]-1:Yc[i]+sc.Hh[i]+1,Xc[i]-1:Xc[i]+sc.W[i]+1]=i
M=q['M']; ys,xs=Z['ys'],Z['xs']
def im(a): A=np.zeros((HA,LA),np.float32); A[ys,xs]=a[:nT]; return A
@nb.njit(parallel=True,cache=True)
def lisse(A,LB,M,N,r,sg):
    O=np.zeros_like(A); H,W=A.shape
    for y in nb.prange(H):
        for x in range(W):
            i=LB[y,x]
            if i<0 or M[y,x]==0: continue
            s=0.;w=0.
            for v in range(max(0,y-r),min(H,y+r+1)):
                for u in range(max(0,x-r),min(W,x+r+1)):
                    if LB[v,u]!=i or M[v,u]==0: continue
                    if N[v,u,0]*N[y,x,0]+N[v,u,1]*N[y,x,1]+N[v,u,2]*N[y,x,2]<.8: continue
                    d=(u-x)**2+(v-y)**2; k=math.exp(-d/(2*sg*sg)); s+=A[v,u]*k; w+=k
            O[y,x]=s/w
    return O
@nb.njit(cache=True)
def etale(A,LB,M,n):
    H,W=A.shape; M=M.copy()
    for _ in range(n):
        M2=M.copy()
        for y in range(H):
            for x in range(W):
                if M[y,x] or LB[y,x]<0: continue
                s=0.;w=0
                for v in range(max(0,y-1),min(H,y+2)):
                    for u in range(max(0,x-1),min(W,x+2)):
                        if M[v,u] and LB[v,u]==LB[y,x]: s+=A[v,u];w+=1
                if w: A[y,x]=s/w; M2[y,x]=1
        M=M2
    return A
NN=q['N']; AS=lisse(im(Z['D_S']),LB,M,NN,2,1.0)+lisse(im(Z['I_S']),LB,M,NN,4,2.2); AL=lisse(im(Z['D_L']),LB,M,NN,2,.8)+lisse(im(Z['I_L']),LB,M,NN,4,2.2)
AS=etale(AS,LB,M,12); AL=etale(AL,LB,M,12)
for nom,A,m in(('lum_jour',AS,MS),('lum_lampes',AL,ML)): Image.fromarray(cod(A,m)).convert('RGB').save(OUT+nom+'.webp',quality=82,method=6)
# ------------------------------------------------------------------ écriture
class Ecrit:
    def __init__(s): s.b=bytearray()
    def a(s,a,f=0):
        """a : tableau n x k ; f=1 : écarts d'une ligne à l'autre, octets de même rang réunis (se compresse mieux)"""
        a=np.asarray(a); a=a.reshape(len(a),-1); n,k=a.shape; t={'uint8':'u1','int8':'i1','uint16':'u2','int16':'i2','uint32':'u4','float32':'f4'}[a.dtype.name]
        while len(s.b)%4: s.b.append(0)
        o=len(s.b)
        if f:
            w=a.dtype.itemsize; u=a.view({1:np.uint8,2:np.uint16,4:np.uint32}[w]).astype(np.int64); d=np.diff(u,axis=0,prepend=np.zeros((1,k),np.int64)); B=8*w; d=((d+(1<<(B-1)))%(1<<B))-(1<<(B-1)); z=((d<<1)^(d>>(B-1)))&((1<<B)-1)
            for c in range(k):
                for j in range(w): s.b+=((z[:,c]>>(8*j))&255).astype(np.uint8).tobytes()
        else: s.b+=a.astype(a.dtype.newbyteorder('<')).tobytes()
        return dict(o=o,n=n,k=k,t=t,f=f)
E=Ecrit(); H={}
def lieux_v(l,x,y):
    """l : indices de niveau ; x,y : plan"""
    r=np.full(len(x),NOMS.index('ailleurs'),np.uint8); fait=np.zeros(len(x),bool)
    for i,(k,R) in enumerate(ZL):
        for lv,x0,y0,x1,y1 in R:
            m=~fait&(x>=x0)&(x<=x1)&(y>=y0)&(y<=y1)
            if lv is not None: m&=np.isin(l,[NLV.index(a) for a in lv])
            r[m]=i; fait|=m
    return r
# ---- bâtiment neuf : sommets rangés par morceau
# les embrasures des fenêtres sont dessinées aussi avec la façade, pour ne jamais voir le ciel au travers d'une pièce non affichée
FAC_=[(i,m) for i,m in enumerate(MOR) if m[1]<0]; _fc=np.array([D.F[k][1].mean(0) for k in range(len(D.F)) if D.F[k][6]<0]); _fk=np.array([k for k in range(len(D.F)) if D.F[k][6]<0]); _ar=cKDTree(_fc); FC=list(FC); nv_=0
for k in range(len(D.F)):
    f=D.F[k]
    if f[6]>=0 and tuple(int(x) for x in f[4])==(206,202,188):
        _,j=_ar.query(f[1].mean(0)); D.F.append((f[0],f[1],f[2],f[3],f[4],f[5],f[6],f[7])); FC.append(FC[_fk[j]]); q['UV'].append(q['UV'][k]); nv_+=1
print('embrasures doublées',nv_); FC=np.array(FC)
ordre=sorted(range(len(D.F)),key=lambda k:(FC[k],D.F[k][3])); lo=np.min([f[1].min(0) for f in D.F],0)-.02; hi=np.max([f[1].max(0) for f in D.F],0)+.02; ET=hi-lo
P=[];N=[];UV=[];C1=[];C2=[];IX=[];n=0; ch=[[0,0] for _ in MOR]; ni=0; ZF={}
for k in ordre:
    c,v,t,m,te,qq,z,l=D.F[k]; g=v.mean(0); gx,gy=g[0]/U+OX,g[2]/U+OZ; a=v[t]; cr=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); nn=cr.sum(0); nn=nn/max(np.linalg.norm(nn),1e-9)
    if z>=0: p=PD[z]; zo=lieu(l,gx,gy,p['cage']); bas=p['st']['bas'] if m in(MUR,CARMUR,BOIS) and 'st' in p and m==p['st']['mur'] else te
    else: zo=lieu(l,gx+nn[0]*45,gy+nn[2]*45) if z==-1 else lieu(l,gx,gy); bas=te
    if abs(nn[1])<.1:                       # un mur dépasse d'un centimètre dans le sol et le plafond : aucun jour dans les angles
        v=v.copy(); hy,by=v[:,1].max(),v[:,1].min(); v[:,1]+=np.where(v[:,1]>hy-1e-3,.012,0)-np.where(v[:,1]<by+1e-3,.012,0)
    if m==VITRE and z==-1 and abs(nn[1])<.3:      # une fenêtre sur trois est restée allumée derrière la façade
        ha_=int(abs(hash((round(float(g[0])*3),round(float(g[1])*2),round(float(g[2])*3)))))%1000
        te=((255,186,96),(255,150,70),(255,214,150),(236,88,52))[ha_%4] if ha_%10<4 else (60,60,72); bas=te
    P.append((v-lo)/ET); N.append(np.tile(np.r_[np.round(nn*127),m],(len(v),1))); UV.append(q['UV'][k]/[LA,HA]); C1.append(np.tile([*te,zo],(len(v),1))); C2.append(np.tile([*bas,qq],(len(v),1))); IX.append((t+n).ravel()); n+=len(v)
    r=ch[FC[k]]; r[0]=ni if r[1]==0 else r[0]; r[1]+=t.size; ni+=t.size
P=np.vstack(P);P16=np.round(P*65535).astype(np.uint16); print('neuf : sommets',n,'triangles',ni//3)
H['neuf']=dict(lo=lo.tolist(),et=ET.tolist(),p=E.a(P16,1),n=E.a(np.vstack(N).astype(np.int8),1),uv=E.a(np.round(np.clip(np.vstack(UV),0,1)*65535).astype(np.uint16),1),c1=E.a(np.vstack(C1).astype(np.uint8),1),c2=E.a(np.vstack(C2).astype(np.uint8),1),i=E.a(np.concatenate(IX).astype(np.uint32),1),ch=ch,niv=[m[0] for m in MOR])
# boîte de chaque morceau
bo=[]
IXa=np.concatenate(IX); Pm=P*ET+lo
for a,b in ch: v=Pm[IXa[a:a+b]]; bo.append([round(float(x),2) for x in(*v.min(0),*v.max(0))])
H['neuf']['bo']=bo
# ---- ancien décor
off=nT; hm=[]; tv=0; arbre=None; PH=[];LH=[]
for d in Q:
    if d['mat']=='verre': d['off']=None; continue
    d['off']=off; off+=len(d['p']); PH.append(d['p'][::7]); LH.append(np.c_[S_[d['off']:off:1][::7],L_[d['off']:off][::7]])
assert off==nPV,(off,nPV); arbre=cKDTree(np.vstack(PH)); LH=np.vstack(LH)
for d in Q:
    p=d['p']; m=len(p); 
    if not m: continue
    if d['off'] is None: _,j=arbre.query(p,k=4); s,l=LH[j].mean(1).T
    else: s,l=S_[d['off']:d['off']+m],L_[d['off']:d['off']+m]
    zo=ZN.index(d['zone']); lv=np.where(p[:,1]<-1.2,1,np.where((p[:,1]>14.5),6,2)) if d['zone'] in('biblio',) else np.where(p[:,1]<-1.2,1,2); lx=lieux_v(lv,p[:,0]/U+OX,p[:,2]/U+OZ)
    # sommets rangés dans l'ordre où les triangles s'en servent
    f=d['i']; f=np.vstack([f[~d['fant']],f[d['fant']]]); u,ix=np.unique(f.ravel(),return_index=True); od=u[np.argsort(ix)]; inv=np.zeros(m,int); inv[od]=np.arange(len(od)); f=inv[f]; p=p[od]
    o=p.min(0); sc_=float((p.max(0)-o).max())+1e-6; nr=d['nr'][od]; ln=np.linalg.norm(nr,axis=1,keepdims=True); nr=np.where(ln>.2,nr/np.maximum(ln,1e-6),[0,1,0])
    e=dict(nom=d['nom'],mat=d['mat'],z=zo,o=[round(float(x),4) for x in o],s=round(sc_,5),tf=int((~d['fant']).sum()),p=E.a(np.c_[np.round((p-o)/sc_*65535),np.zeros(len(p))].astype(np.uint16),1),n=E.a(np.c_[np.round(nr*127),np.zeros(len(p))].astype(np.int8),1),c=E.a(np.round(np.clip(d['c'][od],0,1)*255).astype(np.uint8),1),l=E.a(np.c_[cod(s[od],MS),cod(l[od],MH),lx[od],np.zeros(len(p))].astype(np.uint8),1),i=E.a(f.ravel().astype(np.uint16 if len(p)<65536 else np.uint32),1))
    if 'uv' in d:
        w=d['uv'][od]; uo=w.min(0); us=float((w-uo).max())+1e-6; e.update(uv=E.a(np.round((w-uo)/us*65535).astype(np.uint16),1),uvo=[float(x) for x in uo],uvs=us)
    hm.append(e); tv+=len(p)
H['heros']=dict(m=hm,zones=ZN); print('ancien décor : sommets',tv,'octets',len(E.b)/1e6)
# ---- repérage des morceaux d'une pièce
PM={}
for i,(lv,z,a,b) in enumerate(MOR): PM.setdefault((lv,z),[]).append((a,b,i))
def morceau(z,x,y_):
    if z is None or z<0 or z not in PD: return 65535
    c=PM.get((NLV.index(PD[z]['l']),z)); 
    return min(c,key=lambda q:(q[0]-x/20+.5)**2+(q[1]-y_/20+.5)**2)[2] if c else 65535
ls=S_[nPV:];ll=L_[nPV:]; nM,nVA,nF=int(SO['nM']),int(SO['nV']),int(SO['nF'])
# ---- extincteurs relevés devant une porte : décalés juste à côté
def decale(m):
    t,x,y,z,rx,ry,rz,sx,sy,sz,l,i=m
    if t!='extincteur': return m
    for k in range(3):
        g=None
        for v in K['VANT']:
            if v['l']!=l: continue
            ux,uz=v['u']; n=(x-v['m'][0])*-uz+(z-v['m'][2])*ux; a=(x-v['m'][0])*ux+(z-v['m'][2])*uz
            if abs(n)<max(v['ea'],v['eb'])+.35 and abs(a)<v['L']/2+.24: g=(v,a); break
        if not g: break
        v,a=g; s=1 if a>=0 else -1; pol=PD[i]['g'].buffer(3) if i in PD else None
        for s in (s,-s):
            d=s*(v['L']/2+.30)-a; X,Z=x+v['u'][0]*d,z+v['u'][1]*d
            if pol is None or pol.contains(Point(X/U+OX,Z/U+OZ)): x,z=X,Z; break
        else: return None
    else: return None
    return (t,x,y,z,rx,ry,rz,sx,sy,sz,l,i)
from shapely.geometry import Point
_n=len(MEUB); _r=[decale(m) for m in MEUB]; print('extincteurs décalés',sum(1 for a,b in zip(_r,MEUB) if a is not None and a!=b),'retirés',sum(a is None for a in _r)); MEUB=[a if a is not None else (*b[:7],.0001,*b[8:]) for a,b in zip(_r,MEUB)]
# ---- meubles
TM=sorted({m[0] for m in MEUB}); F=[];A=[];G=[]
a=ls[:nM].reshape(-1,5);b=ll[:nM].reshape(-1,5); mi=lambda v: v[:,1:].max(1)*.55+v[:,1:].mean(1)*.45
Lm=np.c_[cod(a[:,0],MS),cod(b[:,0],MH),cod(mi(a),MS),cod(mi(b),MH)]
for t,x,y,z,rx,ry,rz,sx,sy,sz,l,i in MEUB: F.append((x,y,z,rx,ry,rz,sx)); G.append(morceau(i,x,z)); A.append((TM.index(t),lieu(l,x/U+OX,z/U+OZ,PD[i]['cage'] if i in PD else None)))
H['meubles']=dict(types=TM,f=E.a(np.array(F,np.float32)),c=E.a(np.array(G,np.uint16)),a=E.a(np.array(A,np.uint8)),l=E.a(Lm))
# ---- portes
# locaux techniques et sensibles : le jeu affiche seulement « Local »
SENS=re.compile(r"TGBT|TRANSFO|onduleur|[ée]lectrique|serv(er|eur)|compteur|\bgaz\b|solvant|produits chimi|r[ée]serve produits|animerie|animal|comportement|grenouille|biberon|cages|autoclave|azote|alcool|haute tension|sous-station|chaufferie|CTA|à risques|livraison|machinerie|technique|déchets|batterie|financier|local informatique|service informatique|local projection|mise au frais|atelier|surveillance|s[ée]curit[ée]",re.I)
propre=lambda n: (lambda q: 'Local' if SENS.search(q) else q)(re.sub(r'\s*\((?!ancien).*?\)\s*$','',n).strip())
F=[];A=[];G=[];T=[]; NOM=['']; a=ls[nM:nM+nVA].reshape(-1,2);b=ll[nM:nM+nVA].reshape(-1,2)
def nomi(n): 
    if n not in NOM: NOM.append(n)
    return NOM.index(n)
for v in K['VANT']:
    x,y,z=v['m'];u=v['u'];n=v['n']; pa,pb=v['p']; X,Y=x/U+OX,z/U+OZ; r=[]
    for s,k in((1,pa),(-1,pb)): r.append(lieu(v['l'],X+n[0]*s*14,Y+n[1]*s*14,PD[k]['cage'] if k in PD else None))
    tp=lambda k: PD[k]['t'] if k in PD else 'ferme'; vitree=v['dbl'] or v['nom']=='Passage' or (tp(pa)=='corridor' and tp(pb)=='corridor'); grille=v['grille']; tech=bool(re.search('technique|électrique|Local|Réserve|Monte|Laverie',v['nom'])); noble=v['l'] in('rdc',) and X>3330 and (pa in PD and PD[pa]['n'] in('Salle des actes','Salle Parmentier') or pb in PD and PD[pb]['n'] in('Salle des actes','Salle Parmentier'))
    genre=4 if grille else 3 if noble else 1 if vitree else 2 if tech else 0
    # plaque : nom de la pièce où l'on entre, lisible depuis l'autre côté
    pl=[0,0]
    for s,(k,k2) in enumerate(((pb,pa),(pa,pb))):       # côté s : on lit le nom de la pièce d'en face
        nm=PD[k]['n'] if k in PD and PD[k]['t'] in('room','stair','stairwell') else v['nom'] if k not in PD else ''
        if k2 in PD and nm and nm!='Passage' and not(k in PD and PD[k]['n']==PD[k2]['n']): pl[s]=nomi(propre(nm))
    F.append((x,y,z,u[0],u[1],n[0],n[1],v['L'],v['h'],v['ea'],v['eb'])); A.append((genre,int(v['dbl']),2 if v.get('cle') else int(v['ouvrable']),1 if v['cote']>0 else 0,1 if v['sens']>0 else 0,r[0],r[1],NLV.index(v['l']))); G.append((morceau(pa,x,z),morceau(pb,x,z),pl[0],pl[1]))
H['portes']=dict(f=E.a(np.array(F,np.float32)),a=E.a(np.array(A,np.uint8)),c=E.a(np.array(G,np.uint16)),l=E.a(np.c_[cod(a[:,0],MS),cod(b[:,0],MH),cod(a[:,1],MS),cod(b[:,1],MH)]))
# ---- fenêtres
F=[];G=[];A=[]
for f,z,O_,u,w,h in K['FENP']: F.append((O_[0],O_[1],O_[2],u[0],u[2],w,h)); G.append(morceau(z,O_[0],O_[2])); A.append(lieu(f['l'],O_[0]/U+OX,O_[2]/U+OZ,PD[z]['cage'] if z in PD else None))
i0=nM+nVA; H['fenetres']=dict(f=E.a(np.array(F,np.float32)),c=E.a(np.array(G,np.uint16)),z=E.a(np.array(A,np.uint8)),l=E.a(np.c_[cod(ls[i0:i0+nF],MS),cod(ll[i0:i0+nF],MH)]))
# ---- plafonniers
F=[];G=[];A=[]
AY=np.array([ALT[l] for l in NLV[:8]])
import audlampes as _AU
_sc=_AU.Sc(); _L2=[]
for t in LAMP:          # applique sur un mur sans épaisseur : une de chaque côté, et 12 mm d'écart avec le mur
    if t[8]!='applique': _L2.append(t); continue
    m_=np.array(t[:3]); d_=np.array([math.sin(t[3]),0,math.cos(t[3])]); _L2.append((*[float(v) for v in m_+d_*.012],*t[3:]))
    if _sc.r(m_-d_*.02,-d_)[0]>.5: _L2.append((*[float(v) for v in m_-d_*.012],t[3]+math.pi,*t[4:]))
for t in _L2:
    if t[8]=='heros': continue
    x,y,z,ax,lo_,la=t[:6]; x0_,z0_=x,z
    if la<0: x,z=x+math.sin(ax)*.3,z+math.cos(ax)*.3      # applique : on cherche la pièce devant le mur
    lv=max(0,int(np.searchsorted(AY,y-1.2,side='right')-1)); c=65535
    for l in(lv,max(0,lv-1)):
        for p in PO:
            if p['l']==NLV[l] and p['g'].contains(Point(x/U+OX,z/U+OZ)): c=morceau(p['i'],x,z); break
        if c<65535: break
    F.append((x0_,y,z0_,ax,lo_,la)); G.append(c); A.append(t[7])
H['lampes']=dict(f=E.a(np.array(F,np.float32)),c=E.a(np.array(G,np.uint16)),z=E.a(np.array(A,np.uint8))); print('lampes sans morceau',G.count(65535),'/',len(G))
# ---- sondes et visibilité
i0+=nF; a=ls[i0:].reshape(-1,5);b=ll[i0:].reshape(-1,5); nS=len(a); lvS=SO['gl']; zS=lieux_v(lvS,SO['gx']/U+OX,SO['gz']/U+OZ)
for p in PO:
    if p['cage']:
        m=contains_xy(p['g'],SO['gx']/U+OX,SO['gz']/U+OZ)&(abs(SO['gh']-ALT[p['l']]-1)<2.4); zS[m]=lieu(p['l'],p['g'].centroid.x,p['g'].centroid.y,p['cage'])
PT=[(p['i'],p['g'],p['l']) for p in PO]; mS=np.full(nS,65535,np.uint16); xS,yS=SO['gx']/U+OX,SO['gz']/U+OZ
for i_,g_,l_ in PT:
    if (NLV.index(l_),i_) not in PM: continue
    s_=np.nonzero((abs(SO['gh']-ALT[l_]-1)<(3.4 if PD[i_]['cage'] or 'mphi' in PD[i_]['n'] else 1.7))&contains_xy(g_,xS,yS))[0]
    if l_ in K['HM']: s_=s_[~contains_xy(K['HM'][l_].buffer(4),xS[s_],yS[s_])]      # ancien décor : toujours considéré comme visible
    if PD[i_]['ext']: continue
    for j_ in s_: mS[j_]=morceau(i_,SO['gx'][j_],SO['gz'][j_])
print('sondes dans une pièce',(mS<65535).sum(),'/',nS)
H['sondes']=dict(n=nS,m=E.a(mS),p=E.a(np.c_[SO['gx'],SO['gh'],SO['gz']].astype(np.float32),1),l=E.a(np.c_[cod(a[:,0]*.3+a[:,1:].mean(1)*.7,MS),cod(b[:,0]*.3+b[:,1:].mean(1)*.7,MH)],1),z=E.a(zS),ext=E.a(SO['ex'].astype(np.uint8)),v=E.a(PVS),nc=len(MOR))
# ---- où l'on marche : bandes horizontales de cases
h,c,vu,lay,ci,cj=[NV[k] for k in('h','c','vu','lay','ci','cj')]; Dd=N3['D']; s=np.nonzero((vu>0)&(Dd>0))[0]; o=np.lexsort((h[s],ci[c[s]],cj[c[s]],lay[s])); s=s[o]; cle=lay[s].astype(np.int64)*10**8+cj[c[s]].astype(np.int64)*10**4+ci[c[s]]; r=np.zeros(len(s),int); 
for k in range(1,6): m=np.r_[np.zeros(k,bool),cle[k:]==cle[:-k]]; r[m]=np.maximum(r[m],k)
o=np.lexsort((ci[c[s]],cj[c[s]],r,lay[s])); s=s[o];r=r[o]; x=ci[c[s]].astype(int);y=cj[c[s]].astype(int);b=lay[s]*8+r; rup=np.r_[True,(b[1:]!=b[:-1])|(y[1:]!=y[:-1])|(x[1:]!=x[:-1]+1)]; d0=np.nonzero(rup)[0]; lg=np.diff(np.r_[d0,len(s)])
H['marche']=dict(n=len(s),w=2430,h=1330,b=E.a(b[d0].astype(np.uint8),1),x=E.a(x[d0].astype(np.uint16),1),y=E.a(y[d0].astype(np.uint16),1),l=E.a(lg.astype(np.uint16),1),alt=E.a(np.round(h[s]*1000).astype(np.int16),1),d=E.a(np.clip(np.round(Dd[s]*4),1,160).astype(np.uint8),1)); print('cases',len(s),'suites',len(d0),'octets',len(E.b)/1e6)
# ---- pièces (plan, noms, sols)
SOLN={LINO:'lino',CARSOL:'carrel',TERR:'dalle',PARQ:'bois',BETON:'beton',MARCHE:'dalle',GRAVIER:'gravier',HERBE:'gazon',BITUME:'beton'}; an=lambda r:[round(v) for v in np.array(r.coords)[:-1].ravel()]
PL=[]
for p in PO:
    g=p['g'].simplify(1.2); PL.append(dict(i=p['i'],n=propre(p['n']),l=NLV.index(p['l']),t={'corridor':1,'room':0,'outdoor':3}.get(p['t'],2) if not p['ext'] else 3,z=lieu(p['l'],p['g'].representative_point().x,p['g'].representative_point().y,p['cage']),s='gazon' if p['ext'] and p['l'] in('ssol1','rdc') and p['g'].centroid.x<3400 else SOLN.get(p['st']['sol'],'dalle'),a=round(p['a']),c=[round(p['g'].representative_point().x),round(p['g'].representative_point().y)],g=[[an(e.exterior)]+[an(i) for i in e.interiors if Polygon(i).area>60] for e in polys(g)]))
CQ=[]
for l in NLV[:8]: CQ.append([[an(e.exterior)] for e in polys(K['SHELL'][l].simplify(6)) if e.area>2000])
H['pieces']=PL; H['coques']=CQ; H['noms']=NOM; H['lieux']=NOMS
# ---- herbe, ampoules et halos de l'ancien décor
hb=HE.H['herbe']; a=np.frombuffer(HE.B,np.float32,hb['n']*4,hb['o']).reshape(-1,4).copy(); a[:,1]=np.where(a[:,1]<0,a[:,1]*H0/3.3,a[:,1]); VO=[(p['g'].buffer(7),ALT[p['l']]) for p in PO if not p['ext'] and p['l'] in('ssol1','rdc')]+[(box(c['x']-3,c['y']-3,c['x']+c['w']+3,c['y']+c['h']+3),-H0) for k_,c in G_.items() if k_ in('stJN','stJS','stJP')] if (G_:=__import__('lieux').G['STAIR_CAGES']) else []
gd=np.ones(len(a),bool)
for g,y0 in VO: gd&=~(contains_xy(g,a[:,0]/U+OX,a[:,2]/U+OZ)&(abs(a[:,1]-y0)<1.5))
lt=[];nh=0;R=[]
for d_,n_ in hb['lots']: k=a[d_:d_+n_][gd[d_:d_+n_]]; lt.append([nh,len(k)]); nh+=len(k); R.append(k)
R=np.vstack(R); _,j=cKDTree(np.c_[SO['gx'],SO['gh'],SO['gz']]).query(R[:,:3]+[0,.1,0]); 
i5=np.arange(nS); vS=ls[i0:].reshape(-1,5)[:,0];vL=ll[i0:].reshape(-1,5)[:,0]
H['herbe']=dict(p=E.a(R.astype(np.float32),1),l=E.a(np.c_[cod(vS[j],MS),cod(vL[j],MH)],1),lots=lt); print('herbe',nh,'/',hb['n'])
def descend(p):
    p=p.copy(); y=p[:,1]; y[:]=np.where(y<0,y*H0/3.3,y); X,Y=p[:,0]/U+OX,p[:,2]/U+OZ; b=((X>3538)&(X<4212)&(Y>700)&(Y<912))&(y>2.5)&(y<6.5); y[:]=np.where(b,2.5+(y-2.5)*(1.02/2.7),y); return p
am=np.frombuffer(HE.B,np.float32,HE.H['amp']['n']*4,HE.H['amp']['o']).reshape(-1,4); pa=descend(am[:,:3]); X,Y=pa[:,0]/U+OX,pa[:,2]/U+OZ; k=~((Y<806)&(X>3985)&(X<4204)&(pa[:,1]>-1)); lz=lieux_v(np.where(pa[:,1]<-1.2,1,np.where(pa[:,1]>14,6,2)),X,Y)
ha=[l for l in HE.I['lum'] if l['t']=='point' and .14<=l['r']<=.22]; hp=descend(np.array([l['p'] for l in ha],float)); X2,Y2=hp[:,0]/U+OX,hp[:,2]/U+OZ; k2=~((Y2<806)&(X2>3985)&(X2<4204)&(hp[:,1]>-1)); lz2=lieux_v(np.where(hp[:,1]<-1.2,1,np.where(hp[:,1]>14,6,2)),X2,Y2)
H['ampoules']=dict(p=E.a(np.c_[pa,am[:,3]][k].astype(np.float32)),z=E.a(lz[k])); H['halos']=dict(p=E.a(np.c_[hp,np.array([l['c'] for l in ha])][k2].astype(np.float32)),z=E.a(lz2[k2]))
al=HE.H['allees']; H['allees']=dict(o=al['o'],w=al['w'],h=al['h'],p=E.a(np.frombuffer(HE.B,np.uint8,al['w']*al['h'],al['p']),1)); _im=json.load(open('images.json')); H['tableaux']={**{k:v for k,v in HE.I['tableaux'].items() if k in('gromaire_zoologie','gromaire_chimiste','gromaire_plantes','actes_convalescence','actes_malade','affiche_fluor')},**_im}
H.update(U=U,OX=OX,OZ=OZ,MS=MS,ML=ML,MH=MH,H0=H0,atlas=[LA,HA])
j=json.dumps(H,separators=(',',':'),ensure_ascii=False).encode(); j+=b' '*(-len(j)%4); br=struct.pack('<I',len(j))+j+bytes(E.b); gz=gzip.compress(br,9); open(OUT+'monde.bin','wb').write(gz); import os
print('monde.bin',round(len(gz)/1e6,2),'Mo (brut',round(len(br)/1e6,1),') ; json',len(j),'; lumière',[round(os.path.getsize(OUT+n+'.webp')/1e6,2) for n in('lum_jour','lum_lampes')])
