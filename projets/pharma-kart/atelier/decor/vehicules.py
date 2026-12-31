# Scooter, chariot, camion, fauteuil et civière : volumes lissés par champ de distance (comme l'ambulance), habillage peint dans une planche commune
import numpy as np, math, pickle, sys
from skimage import measure
import fast_simplification as fs
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from geo import *
from voiture import poly,smax,smin
X_,Z_=A([1.,0,0]),A([0,0,1.]); hyp=np.hypot
# ================================================================ PLANCHE D'HABILLAGE (2048 x 2048)
W=2048; U=2
# matière : couleur linéaire, rugosité, métal, part de couleur du joueur, lumière (feu rouge, phare, orange)
MAT=dict(blanc=((.80,.81,.80),.30,0,0),acc=((.5,.5,.5),.28,0,1),noir=((.018,.019,.021),.50,0,0),gomme=((.017,.017,.018),.88,0,0),chrome=((.72,.73,.75),.14,1,0),alu=((.55,.56,.58),.34,.9,0),acier=((.16,.17,.18),.38,.7,0),
 blouse=((.74,.75,.76),.86,0,0),accT=((.4,.4,.4),.84,0,1),verre=((.010,.014,.018),.05,0,0),peau=((.50,.28,.18),.62,0,0),cuir=((.035,.024,.020),.46,0,0),toile=((.045,.055,.075),.86,0,0),rouge=((.62,.03,.03),.32,0,0),vert=((.0,.40,.19),.32,0,0),jaune=((.86,.93,.12),.38,0,0),
 feuR=((.35,.01,.01),.12,0,0,(1,0,0)),phare=((.8,.8,.78),.08,0,0,(0,1,0)),orange=((.45,.16,.01),.12,0,0,(0,0,1)),serum=((.55,.80,.72),.10,0,0,(0,.06,0)),bleu=((.03,.12,.42),.30,0,0),carton=((.42,.27,.14),.75,0,0),rose=((.75,.22,.30),.4,0,0),gris=((.30,.31,.32),.55,0,0),braise=((.9,.35,.08),.5,0,0,(0,0,1)))
srgb=lambda c: tuple(int(round(255*(v*12.92 if v<=.0031308 else 1.055*v**(1/2.4)-.055))) for v in c)
IM=dict(c=Image.new('RGB',(W*U,W*U),srgb((.5,.5,.5))),p=Image.new('RGB',(W*U,W*U),(0,128,0)),e=Image.new('RGB',(W*U,W*U)),h=Image.new('L',(W*U,W*U),128)); DR={k:ImageDraw.Draw(v) for k,v in IM.items()}
def codes(m): m=MAT[m]; return dict(c=srgb(m[0]),p=(int(255*m[3]),int(255*m[1]),int(255*m[2])),e=tuple(int(255*v) for v in(m[4] if len(m)>4 else(0,0,0))))
F_=lambda n,s: ImageFont.truetype(f'fonts/{n}.ttf',int(s))
class Region:
    """zone de la planche : a,b = coordonnées du modèle (en largeur, en hauteur) ; pj = quelles coordonnées du point projeter"""
    L=[]
    def __init__(s,nom,a0,a1,b0,b1,e,pj): s.nom,s.a0,s.a1,s.b0,s.b1,s.e,s.pj=nom,a0,a1,b0,b1,e,pj; s.w,s.h=int((a1-a0)*e)+1,int((b1-b0)*e)+1; Region.L.append(s)
    def px(s,a,b): return ((s.x+(a-s.a0)*s.e)*U,(s.y+(s.b1-b)*s.e)*U)
    def uv(s,P): q=s.pj(P); a=np.clip(q[0],s.a0+.01,s.a1-.01); b=np.clip(q[1],s.b0+.01,s.b1-.01); return np.stack([(s.x+(a-s.a0)*s.e)/W,1-(s.y+(s.b1-b)*s.e)/W],1)
    def _d(s,m,f,h=None):
        k=codes(m) if m else {}; [f(DR[q],v) for q,v in k.items()]
        if h is not None: f(DR['h'],h)
    def fond(s,m): (x0,y0),(x1,y1)=s.px(s.a0,s.b1),s.px(s.a1,s.b0); s._d(m,lambda d,v: d.rectangle((x0,y0,x1,y1),fill=v))
    def pol(s,m,pts,h=None): q=[s.px(*p) for p in pts]; s._d(m,lambda d,v: d.polygon(q,fill=v),h)
    def rec(s,m,a,b,c,d,r=.03,h=None): (x0,y0),(x1,y1)=s.px(min(a,c),max(b,d)),s.px(max(a,c),min(b,d)); s._d(m,lambda D,v: D.rounded_rectangle((x0,y0,x1,y1),r*s.e*U,fill=v),h)
    def lig(s,m,pts,w,h=None,ferme=False): q=[s.px(*p) for p in pts]; q=q+([q[0],q[1]] if ferme else []); s._d(m,lambda d,v: d.line(q,fill=v,width=max(1,int(w*s.e*U)),joint='curve'),h)
    def joint(s,pts,ferme=False): s.lig('gris',pts,.012,None,ferme); s.lig(None,pts,.022,60,ferme)
    def rond(s,m,a,b,r,h=None,r2=None): x,y=s.px(a,b); r*=s.e*U; t=(r2 or 0)*s.e*U; s._d(m,lambda d,v: d.ellipse((x-r,y-r,x+r,y+r),fill=v if not r2 else None,outline=v if r2 else None,width=int(t) if r2 else 1),h)
    def croix(s,m,a,b,t,k=.32,h=None): s.pol(m,[(a-t*k,b+t),(a+t*k,b+t),(a+t*k,b+t*k),(a+t,b+t*k),(a+t,b-t*k),(a+t*k,b-t*k),(a+t*k,b-t),(a-t*k,b-t),(a-t*k,b-t*k),(a-t,b-t*k),(a-t,b+t*k),(a-t*k,b+t*k)],h)
    def txt(s,m,t,a,b,larg,police='oswald-600-normal',haut=None):
        f=F_(police,200); bb=f.getbbox(t); k=larg*s.e*U/(bb[2]-bb[0]); 
        if haut: k=min(k,haut*s.e*U/(bb[3]-bb[1]))
        f=F_(police,200*k); bb=f.getbbox(t); x,y=s.px(a,b); s._d(m,lambda d,v: d.text((x-(bb[0]+bb[2])/2,y-(bb[1]+bb[3])/2),t,font=f,fill=v))
    def chevrons(s,a0,b0,a1,b1,p=.20,m1='rouge',m2='jaune'):
        s.rec(m2,a0,b0,a1,b1,0); am=(a0+a1)/2; (x0,y0),(x1,y1)=s.px(a0,b1),s.px(a1,b0); L=b1-b0; box=tuple(int(v) for v in(x0,y0,x1,y1)); ma=Image.new('L',(W*U,W*U)); D=ImageDraw.Draw(ma)
        for sg in(-1,1):
            t=Image.new('L',(W*U,W*U)); d=ImageDraw.Draw(t)
            for k in range(-6,30): u=k*p; d.polygon([s.px(am+sg*(u),b1),s.px(am+sg*(u+p/2),b1),s.px(am+sg*(u+p/2-L),b0),s.px(am+sg*(u-L),b0)],fill=255)
            xm=int(s.px(am,b0)[0]); r=(box[0],box[1],xm,box[3]) if sg<0 else (xm,box[1],box[2],box[3]); ma.paste(t.crop(r),r[:2])
        for q,v in codes(m1).items(): IM[q].paste(v,(0,0),ma); DR[q]=ImageDraw.Draw(IM[q])
def ranger():
    import rectpack
    p=rectpack.newPacker(rotation=False); [p.add_rect(r.w+6,r.h+6,i) for i,r in enumerate(Region.L)]; p.add_bin(W,W-40); p.pack(); q=p.rect_list(); assert len(q)==len(Region.L),('planche pleine',len(q),len(Region.L))
    for _,x,y,w,hh,i in q: Region.L[i].x,Region.L[i].y=x,y
    print('planche remplie à',round(100*sum(r.w*r.h for r in Region.L)/W/W),'%')
def pastilles():                                                    # nuancier : une case unie par matière, tout en bas de la planche
    for i,m in enumerate(MAT): x,y=i*36,W-34; [DR[q].rectangle((x*U,y*U,(x+34)*U,(y+33)*U),fill=v) for q,v in codes(m).items()]
def uvm(m,n): i=list(MAT).index(m); return np.tile([(i*36+17)/W,1-(W-17)/W],(n,1))
# ================================================================ VOLUMES
def boite(P,c,h,r=.05,rx=0.,ry=0.,rz=0.):
    q=P-np.asarray(c)
    for a,(i,j) in((rx,(1,2)),(ry,(2,0)),(rz,(0,1))):
        if a: cs,sn=math.cos(a),math.sin(a); u=q[...,i]*cs+q[...,j]*sn; v=-q[...,i]*sn+q[...,j]*cs; q=q.copy(); q[...,i]=u;q[...,j]=v
    d=np.abs(q)-(np.asarray(h)-r); return np.linalg.norm(np.maximum(d,0),axis=-1)+np.minimum(d.max(-1),0)-r
def ell(P,c,r): r=np.asarray(r); q=(P-np.asarray(c)); a=np.linalg.norm(q/r,axis=-1); b=np.linalg.norm(q/(r*r),axis=-1)+1e-9; return a*(a-1)/b
def cap(P,a,b,r0,r1=None): a,b=np.asarray(a,float),np.asarray(b,float); r1=r0 if r1 is None else r1; d=b-a; t=np.clip(((P-a)@d)/(d@d+1e-9),0,1); return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
def cylx(P,y,z,r,x0): return np.maximum(hyp(P[...,1]-y,P[...,2]-z)-r,np.abs(P[...,0])-x0)
ALLEGE=.62                                                          # 1 = maillage fin, 0.4 = léger (les arrondis restent lisses, les arêtes s'empâtent)
class Modele:
    def __init__(s,nom): s.nom=nom; s.P=[];s.N=[];s.T=[];s.F=[];s.n=0; s.extra={}
    def pose(s,P,N,T,F): s.P.append(P);s.N.append(N);s.T.append(T);s.F.append(np.asarray(F)+s.n);s.n+=len(P)
    def volume(s,f,lo,hi,n,tri,lab):
        """f : champ de distance ; lab(centres, normales) -> nom de matière ou de région par triangle"""
        ax=[np.arange(a-2*n,b+3*n,n) for a,b in zip(lo,hi)]; g=np.stack(np.meshgrid(*ax,indexing='ij'),-1); v=np.concatenate([f(g[i:i+24]) for i in range(0,len(g),24)]); V,F,_,_=measure.marching_cubes(v,0,spacing=(n,)*3); V+=[a[0] for a in ax]
        tri=int(tri*ALLEGE)
        if len(F)>tri: V,F=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=tri); V=V.astype(float)
        def gr(P,e=.003): G_=np.stack([f(P+d)-f(P-d) for d in np.eye(3)*e],1); return G_/(np.linalg.norm(G_,axis=1,keepdims=True)+1e-9)
        for _ in range(3): V=V-gr(V)*np.clip(f(V),-n,n)[:,None]
        fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); ce=V[F].mean(1); g=gr(ce)
        if (fn*g).sum()<0: F=F[:,::-1]
        L=lab(ce,g); L=np.full(len(F),L) if isinstance(L,str) else L; R={r.nom:r for r in Region.L}
        for m in np.unique(L):
            f_=F[L==m]; u,i=np.unique(f_,return_inverse=True); p=V[u]; s.pose(p,gr(p),R[m].uv(p) if m in R else uvm(m,len(p)),i.reshape(-1,3))
    def geo(s,g):
        for (m,_),b in g.fin().m.items():
            if m in('lueur','flamme'): s.extra.setdefault(m,[]).append(b); continue
            n=len(b['P']); s.pose(b['P'].astype(float),b['N'].astype(float),b['T'] if m.startswith('@') else uvm(m,n),b['F'])
    def decal(s,f,o,u,v,l,h,reg,nu=8,nv=2,e=.006):
        """étiquette souple plaquée sur un volume, toujours lisible de l'extérieur"""
        R={r.nom:r for r in Region.L}[reg]; a,b=np.meshgrid(np.linspace(-.5,.5,nu+1),np.linspace(-.5,.5,nv+1)); a,b=a.ravel(),b.ravel(); P=np.asarray(o)+np.outer(a*l,u)+np.outer(b*h,v); w=np.cross(u,v); gr=lambda P,e=.003: np.stack([f(P+d)-f(P-d) for d in np.eye(3)*e],1)
        P=P+w*.25
        for _ in range(12): P=P-w*np.clip(f(P),-.3,.3)[:,None]*.9
        N=gr(P); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; T=np.stack([(R.x+(a+.5)*R.w)/W,1-(R.y+(.5-b)*R.h)/W],1); F=[]
        for j in range(nv):
            for i in range(nu): q=j*(nu+1)+i; F+=[(q,q+1,q+nu+2),(q,q+nu+2,q+nu+1)]
        s.pose(P+N*e,N,T,np.array(F))
    def fin(s): P,N,T,F=map(np.concatenate,(s.P,s.N,s.T,s.F)); print(s.nom,'sommets',len(P),'triangles',len(F)); return P,N,T,F
# ================================================================ PILOTE en blouse, casqué
def pilote(M,J,couche=False,tri=5200):
    """J : articulations (bassin b, poitrine p, tête t, épaules e, coudes c, mains m, genoux g, pieds f ; côté droit, x>0)"""
    mi=lambda q: A([-q[0],q[1],q[2]]); b,p,t=A(J['b']),A(J['p']),A(J['t']); ax=nrm(p-b); dos=np.cross(ax,X_); dos=dos if (dos[2]<0 if not couche else dos[1]>0) else -dos
    def corps(P):
        q=P.copy(); q[...,0]=np.abs(q[...,0]); d=cap(q*A([.80,1,1]),b,p,.225,.235); d=smin(d,cap(q,p+A([.10,.02,0]),A(J['e']),.17,.135),.10); d=smin(d,cap(q,p,p+(t-p)*.55,.13,.10),.10)
        d=smin(d,cap(q,J['e'],J['c'],.128,.100),.05); d=smin(d,cap(q,J['c'],J['m'],.098,.075),.04); fl=np.sin(P[...,0]*21+P[...,1]*17+np.sin(P[...,2]*13)*1.3)*np.sin(P[...,1]*23-P[...,2]*9)*.0055
        return d+fl
    def jambes(P): q=P.copy(); q[...,0]=np.abs(q[...,0]); f=A(J['f']); g=A(J['g']); h=b+A([.12,-.02,0]); d=smin(cap(q,h,g,.155,.115),cap(q,g,f,.112,.080),.05); return smin(d,smin(cap(q,f,f+A(J.get('pd',(0,-.03,.17))),.088,.072),1e3*np.ones(d.shape),.01),.03)
    def l1(c,n):
        q=c.copy(); q[:,0]=np.abs(q[:,0]); tr=cap(q*A([.80,1,1]),b,p,.225,.235); br=np.minimum(cap(q,J['e'],J['c'],.128,.1),cap(q,J['c'],J['m'],.098,.075)); L=np.full(len(c),'blouse',object); L[(n@dos>.50)&(tr<br+.02)]='dos'; L[np.linalg.norm(q-A(J['m']),axis=1)<.135]='noir'; k=np.linalg.norm(c-(p+(t-p)*.5),axis=1)<.155; L[k]='accT'; return L
    lo=np.minimum.reduce([b,p,A(J['c']),A(J['m']),A(J['e'])])-.4; hi=np.maximum.reduce([b,p,A(J['c']),A(J['m']),A(J['e'])])+.4; hi[0]=max(abs(lo[0]),hi[0]); lo[0]=-hi[0]; M.pilote=dict(p=p,dos=dos,ax=ax,t=t); Region_dos.pj=lambda P: (-P[:,0],(P-p)@ax)
    M.volume(corps,lo,hi,.028,tri,l1)
    pts=[A(J['g']),A(J['f']),b]; lo=np.minimum.reduce(pts)-.35; hi=np.maximum.reduce(pts)+.35; hi[0]=max(hi[0],abs(lo[0]));lo[0]=-hi[0]; f=A(J['f']); M.volume(jambes,lo,hi,.03,tri*2//5,lambda c,n: np.where(np.minimum(np.linalg.norm(np.abs(c*[1,0,0])+c*[0,1,1]-f,axis=1),np.linalg.norm(np.abs(c*[1,0,0])+c*[0,1,1]-f-A(J.get('pd',(0,-.03,.17))),axis=1))<.13,'noir','toile'))
    # casque : calotte, mentonnière, visière en creux
    def casque(P): q=P-t; d=ell(q,(0,.02,-.01),(.262,.270,.300)); d=smin(d,boite(q,(0,-.15,.11),(.165,.075,.17),.07),.07); d=smax(d,-(q[...,1]+.235),.04); v=ell(q,(0,.015,.04),(.262,.128,.285)); return np.minimum(smax(d,-np.maximum(v-.012,.02-q[...,2]),.012),np.maximum(ell(q,(0,.02,-.01),(.250,.258,.288)),-1))
    Region_casque.pj=lambda P: (P[:,2]-t[2],P[:,1]-t[1]); M.volume(casque,t-.36,t+.36,.022,2600,lambda c,n:'casque')
Region_dos=Region('dos',-.42,.42,-.52,.36,330,None); Region_casque=Region('casque',-.36,.36,-.30,.34,330,None)
def peindre_pilote():
    r=Region_dos; r.fond('blouse'); r.croix('acc',0,.02,.135); r.txt('toile','PHARMA KART',0,-.215,.46); r.lig('gris',[(0,-.30),(0,-.52)],.008,40); r.lig('gris',[(-.26,-.33),(.26,-.33)],.010,60); r.lig(None,[(-.30,.20),(-.10,.25),(.10,.25),(.30,.20)],.02,90)
    r=Region_casque; r.fond('acc'); r.pol('verre',[(.02,.125),(.36,.15),(.36,-.105),(.06,-.095),(-.01,-.02)]); r.lig('noir',[(.36,.15),(.02,.125),(-.01,-.02),(.06,-.095),(.36,-.105)],.020,70); r.pol('blanc',[(-.36,.165),(-.05,.215),(-.05,.175),(-.36,.115)]); r.pol('noir',[(-.36,-.30),(.36,-.30),(.36,-.215),(-.36,-.18)]); r.croix('blanc',-.135,-.015,.060); [r.rec('noir',.20+k*.035,-.15,.217+k*.035,-.185,.004) for k in range(3)]
# ================================================================ PETITES PIÈCES
def tubes(g,m,L,r,n=8): [g.tube(m,[A(p) for p in q],r,n) for q in L]
def sym(q): return [q,[A([-p[0],p[1],p[2]]) for p in q]]
def lath(g,m,o,prof,axe,n=16):
    """révolution autour d'un axe quelconque"""
    q=Geo(); q.lathe(m,(0,0,0),prof,n); b=q.fin().m[(m,0)]; a=nrm(A(axe,float)); e=nrm(np.cross(a,X_ if abs(a[0])<.9 else Z_)); f=np.cross(e,a); R=np.stack([e,a,f],1); 
    if np.linalg.det(R)<0: R=np.stack([-e,a,f],1)
    g.add(m,b['P']@R.T+A(o),b['N']@R.T,b['T'],b['C'],b['P'],b['F'])
def courbe(P,n=6):
    P=[A(p,float) for p in P]; Q=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; O=[]
    for i in range(1,len(Q)-2):
        for k in range(n): t=k/n; a,b,c,d=Q[i-1:i+3]; O.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return O+[P[-1]]
def plaque_croix(g,o,u,v,t,m='vert',e=.02,k=.32): w=np.cross(u,v); g.box(m,A(o),u,v,w,2*t,2*t*k,e); g.box(m,A(o),u,v,w,2*t*k,2*t,e)

# ================================================================ RÉGIONS : une par face de carrosserie
flanc=lambda P:(P[:,2],P[:,1]); face=lambda P:(P[:,0],P[:,1]); arr=lambda P:(-P[:,0],P[:,1]); dess=lambda P:(-P[:,0],P[:,2])
RS=Region('sc_flanc',-2.05,1.40,.20,1.85,215,flanc); RSf=Region('sc_face',-.55,.55,.30,1.95,215,face); RSb=Region('sc_boite',-.62,.62,-.52,.52,270,None); RSc=Region('sc_cote',-.52,.52,-.52,.52,250,None)
RCf=Region('ch_flanc',-2.0,2.35,.15,1.25,200,flanc); RCd=Region('ch_dessus',-1.15,1.15,-2.0,2.35,190,dess)
RTf=Region('ca_flanc',-2.42,2.42,.20,2.95,225,flanc); RTa=Region('ca_face',-1.24,1.24,.20,2.95,225,face); RTb=Region('ca_arr',-1.24,1.24,.20,2.95,225,arr)
RFd=Region('fa_dos',-.60,.60,.60,2.0,240,arr); RFr=Region('fa_roue',-1.25,.70,.10,1.25,210,flanc)
RVf=Region('ci_flanc',-2.1,2.35,.30,1.15,210,flanc); RVd=Region('ci_dessus',-.75,.75,-2.1,2.35,170,dess)
ET={k:Region('t_'+k,0,l,0,.26,w/l,None) for k,l,w in(('livr',1.9,520),('medoc',2.6,640),('urg',1.7,470),('soins',1.0,300),('expr',1.75,470))}
def etiquettes():
    for k,t,fond,coul in(('livr','LIVRAISON','blanc','vert'),('medoc','MÉDICAMENTS 24 H/24','blanc','toile'),('urg','URGENCES','acc','blanc'),('soins','SOINS','acc','blanc'),('expr','PHARMA EXPRESS','acc','blanc')):
        r=ET[k]; r.fond(fond); r.txt(coul,t,r.a1/2,.13,r.a1*.94,haut=.20)
# ================================================================ SCOOTER DE LIVRAISON
def scooter():
    M=Modele('scooter'); ZR=-1.24
    def f(P):
        q=P.copy(); q[...,0]=np.abs(q[...,0]); x,y,z=P[...,0],P[...,1],P[...,2]
        d=ell(P,(0,.90,-.98),(.37,.33,.86)); d=smin(d,ell(q,(.27,.74,-1.10),(.20,.27,.56)),.07); d=smax(d,.42-y,.05)
        d=smin(d,boite(P,(0,.47,.10),(.36,.075,.78),.07),.10)
        zz=z+.42*x*x-.95+(y-1.0)*.20; t=np.stack([x,y,zz],-1); la=.47-.10*np.clip((y-1.05)/.5,0,1)**2-.08*np.clip((.75-y)/.4,0,1); s=smax(np.abs(zz)-.055,smax(np.abs(x)-la,np.abs(y-.98)-.56,.14),.05); d=smin(d,s,.09)
        d=smin(d,cap(P,(0,.55,1.02),(0,1.50,.80),.125,.105),.08); d=smin(d,ell(P,(0,1.60,.80),(.30,.125,.19)),.07); d=smin(d,cap(P,(0,1.60,.86),(0,1.60,1.03),.155,.145),.04)
        d=smax(d,-cylx(P,.45,ZR,.545,.16),.03); return d
    def lab(c,n):
        L=np.full(len(c),'acc',object); fl=np.abs(n[:,0])>.45; L[fl]='sc_flanc'; L[(c[:,2]>.80)&(n[:,2]>.35)&(c[:,1]>.42)]='sc_face'; L[(np.abs(c[:,0])<.175)&(hyp(c[:,1]-.45,c[:,2]-ZR)<.565)]='noir'; L[(n[:,1]>.6)&(c[:,1]<.60)&(c[:,2]>-.55)&(c[:,2]<.80)]='gomme'; L[(n[:,1]<-.5)&(c[:,1]<.5)]='noir'; return L
    r=RS; r.fond('acc'); r.pol('blanc',[(-1.95,.86),(-.40,.98),(-.18,.80),(-.40,.72),(-1.95,.66)]); r.lig('chrome',[(-1.95,.88),(-.40,1.0),(-.15,.80)],.022,200); r.joint([(-.32,1.15),(-.24,.80),(-.34,.46)]); r.joint([(-1.75,1.02),(-1.0,1.12),(-.35,1.10)]); [r.rec('noir',-1.62+k*.10,.62,-1.57+k*.10,.50,.02,60) for k in range(6)]; r.rond('orange',.93,1.16,.055); r.lig('chrome',[(-.42,.415),(.86,.415)],.035,190)
    r=RSf; r.fond('acc'); r.pol('blanc',[(-.10,1.46),(.10,1.46),(.055,.45),(-.055,.45)]); r.rond('chrome',0,1.60,.165); r.rond('phare',0,1.60,.130); r.croix('blanc',0,1.14,.135); r.croix('vert',0,1.14,.105); [ (r.rond('chrome',s*.31,1.36,.062),r.rond('orange',s*.31,1.36,.046)) for s in(-1,1)]; r.lig('chrome',[(-.44,.62),(-.47,1.05),(-.40,1.45)],.022,190); r.lig('chrome',[(.44,.62),(.47,1.05),(.40,1.45)],.022,190); [r.rec('noir',-.17,.78-k*.05,.17,.755-k*.05,.01,60) for k in range(4)]
    M.volume(f,(-.62,.35,-1.95),(.62,1.80,1.15),.034,8200,lab)
    M.volume(lambda P: smin(boite(P,(0,1.20,-.66),(.245,.075,.60),.07),smax(ell(P,(0,1.20,-1.12),(.235,.17,.22)),1.12-P[...,1],.03),.06),(-.3,1.05,-1.4),(.3,1.45,0),.035,700,lambda c,n: np.where((n[:,1]<.1)&(c[:,1]<1.16),'chrome','cuir'))
    # caisse isotherme
    bc=A([0,1.86,-1.62]); b=lambda P: boite(P,bc,(.50,.43,.42),.085)
    r=RSb; r.fond('blanc'); r.rec('gris',-.50,.435,.50,.415,0,60); r.lig('acc',[(-.62,.30),(.62,.30)],.05); r.croix('vert',0,.045,.205); r.croix('blanc',0,.045,.080,.30); r.txt('vert','LIVRAISON',0,-.265,.62); r.joint([(-.62,.355),(.62,.355)]); r.rec('chrome',-.07,.39,.07,.30,.02,200); [r.rec('feuR',s*.47-.035,-.12,s*.47+.035,-.36,.015) for s in(-1,1)]; r.rec('jaune',-.62,-.34,.62,-.40,0); r.txt('vert','LIVRAISON',0,-.265,.62)
    r=RSc; r.fond('blanc'); r.lig('acc',[(-.52,.30),(.52,.30)],.05); r.croix('vert',0,-.02,.20); r.croix('blanc',0,-.02,.08,.30); r.joint([(-.52,.355),(.52,.355)]); r.rec('jaune',-.52,-.34,.52,-.40,0)
    RSb.pj=lambda P:(-P[:,0]*np.sign(1),P[:,1]-bc[1]); RSc.pj=lambda P:(P[:,2]-bc[2],P[:,1]-bc[1]); M.volume(b,bc-[.5,.43,.42],bc+[.5,.43,.42],.045,1100,lambda c,n: np.select([np.abs(n[:,0])>.6,np.abs(n[:,2])>.6],['sc_cote','sc_boite'],'blanc'))
    g=Geo(); tubes(g,'chrome',sym([(.30,1.02,-1.15),(.34,1.38,-1.40),(.34,1.40,-1.98)])+sym([(.34,1.40,-1.24),(.34,1.40,-2.0)])+[[(-.34,1.40,-1.98),(.34,1.40,-1.98)],[(-.34,1.40,-1.5),(.34,1.40,-1.5)]],.026)
    tubes(g,'noir',sym(courbe([(.22,1.60,.80),(.42,1.66,.72),(.60,1.67,.60)],3)),.030); tubes(g,'gomme',sym([(.48,1.67,.67),(.65,1.67,.56)]),.052,10); tubes(g,'chrome',sym(courbe([(.38,1.70,.76),(.50,1.72,.76),(.62,1.71,.68)],3)),.014,6)
    for s in(-1,1): g.tube('chrome',courbe([(s*.36,1.68,.78),(s*.44,1.92,.80),(s*.54,2.02,.78)],3),.012,6); lath(g,'noir',(s*.56,2.05,.79),[(0,.045),(.10,.035),(.115,0),(.105,-.02)],(0,.1,1.),16); lath(g,'chrome',(s*.56,2.05,.765),[(.098,0),(0,.004)][::-1],(0,.1,-1.),16)
    g.tube('chrome',courbe([(.24,.50,-.55),(.30,.40,-.95),(.33,.42,-1.30)],4),.040,9); lath(g,'chrome',(.34,.43,-1.24),[(0,-.02),(.09,0),(.10,.08),(.10,.56),(.075,.62),(.055,.60),(0,.58)],(0,.10,-1.),16); g.box('noir',(0,.62,-1.86),X_,nrm(Y+Z_*.4),nrm(Z_-Y*.4),.24,.34,.03); g.box('blanc',(0,.62,-1.885),X_,nrm(Y+Z_*.4),nrm(Z_-Y*.4),.20,.16,.02); lath(g,'feuR',(0,.94,-1.80),[(.12,0),(.10,.05),(0,.065)],(0,.12,-1.),18); [lath(g,'orange',(s*.24,.90,-1.70),[(.055,0),(.045,.05),(0,.06)],(s*.3,0,-1.),12) for s in(-1,1)]; tubes(g,'acier',[[(-.14,.45,ZR),(-.14,.62,-.72)],[(.14,.45,ZR),(.14,.62,-.72)]],.045); M.geo(g)
    pilote(M,dict(b=(0,1.40,-.50),p=(0,1.93,-.34),t=(0,2.34,-.20),e=(.27,2.02,-.30),c=(.45,1.74,.10),m=(.555,1.70,.56),g=(.24,1.27,.22),f=(.21,.66,.34)))
    # fourche et garde-boue avant : tournent avec la roue
    F=Modele('scooter_fourche'); 
    def gb(P): r=hyp(P[...,1],P[...,2]); return smax(smax(np.abs(r-.565)-.028,np.abs(P[...,0])-.17+.35*np.clip(r-.55,0,1),.03),-(P[...,1]*.8+P[...,2]*.25-.02),.03)
    F.volume(gb,(-.2,-.1,-.62),(.2,.62,.62),.026,1300,lambda c,n: np.where(hyp(c[:,1],c[:,2])<.555,'noir','acc')); g=Geo(); tubes(g,'chrome',[[(s*.20,-.02,0),(s*.20,.36,-.12),(s*.13,.66,-.22)] for s in(-1,1)],.034); [lath(g,'acier',(s*.17,0,0),[(0,.0),(.055,0),(.055,.07),(0,.07)],(s,0,0),12) for s in(-1,1)]; F.geo(g)
    return M,F,dict(roues=[(0,.45,1.26,.965,.66,1),(0,.45,ZR,.965,.72,0)],penche=1)
# ================================================================ CHARIOT DE SOINS (KART)
def chariot():
    M=Modele('chariot'); 
    def f(P):
        q=P.copy(); q[...,0]=np.abs(q[...,0]); x,y,z=P[...,0],P[...,1],P[...,2]; l=.74-.24*np.clip((z-.35)/1.4,0,1)**1.5
        d=smax(boite(P,(0,.56,.05),(.95,.20,1.62),.10),np.abs(x)-l,.10); d=smin(d,smax(ell(P,(0,.62,1.35),(.56,.27,.82)),y-1.0,.05),.10); d=smin(d,ell(P,(0,.80,-1.22),(.60,.34,.52)),.12)
        po=smax(boite(q,(.86,.52,-.02),(.23,.19,.60),.10),np.abs(z+.02)-.60+.30*np.clip(q[...,0]-.8,0,1),.06); d=smin(d,po,.06); d=smax(d,-ell(P,(0,1.02,-.02),(.47,.50,.86)),.05); d=smin(d,boite(P,(0,1.02,-.80),(.36,.34,.085),.08,rx=-.22),.05)
        d=smin(d,boite(q,(.40,.31,1.94),(.62,.035,.20),.03),.03); d=smin(d,boite(q,(1.0,.42,1.92),(.030,.14,.24),.028),.02); return smax(d,.26-y,.03)
    def lab(c,n):
        L=np.full(len(c),'ch_flanc',object); L[np.abs(n[:,1])>.52]='ch_dessus'; cu=(ell(c,(0,1.02,-.02),(.47,.50,.86))<.035)&(c[:,1]<1.02); L[cu]='noir'; L[(np.abs(c[:,0])<.36)&(c[:,1]>.80)&(c[:,2]<-.45)&(c[:,2]>-1.0)&(n[:,2]>.2)]='cuir'; L[n[:,1]<-.6]='noir'; return L
    r=RCf; r.fond('acc'); r.pol('blanc',[(-1.7,.50),(.45,.50),(.95,.66),(2.2,.60),(2.2,.40),(-1.7,.40)]); r.lig('noir',[(-1.7,.53),(.43,.53),(.95,.69),(2.2,.63)],.020); r.rec('noir',-.30,.64,.30,.52,.03,60); [r.lig('gris',[(-.26+k*.09,.63),(-.22+k*.09,.53)],.012,90) for k in range(6)]; r.joint([(.98,.95),(1.02,.30)]); r.joint([(-1.02,1.1),(-1.0,.3)]); r.rec('noir',-2.0,.33,2.35,.15,0)
    r=RCd; r.fond('acc'); r.pol('blanc',[(-.17,2.35),(.17,2.35),(.13,.70),(-.13,.70)]); r.pol('blanc',[(-.17,-.95),(.17,-.95),(.17,-2.0),(-.17,-2.0)]); r.rond('blanc',0,1.42,.33); r.croix('vert',0,1.42,.235); r.lig('noir',[(-.33,2.3),(-.27,.75)],.022); r.lig('noir',[(.33,2.3),(.27,.75)],.022); r.pol('noir',[(-1.15,2.13),(1.15,2.13),(1.15,1.76),(-1.15,1.76)]); r.pol('acc',[(-1.15,2.13),(1.15,2.13),(1.15,2.06),(-1.15,2.06)]); [r.rec('noir',s*.48-.10,-1.02,s*.48+.10,-1.08,.02,60) for s in(-1,1)]; [r.rec('noir',s*.48-.10,-1.16,s*.48+.10,-1.22,.02,60) for s in(-1,1)]; r.joint([(-.6,.98),(.6,.98)])
    M.volume(f,(-1.12,.2,-1.75),(1.12,1.42,2.2),.040,9500,lab); g=Geo()
    [ (lath(g,'noir',(s*.40,.66,2.0),[(.115,-.10),(.115,.0),(.10,.03)],(s*.25,.12,1.),16),lath(g,'phare',(s*.405,.663,2.015),[(.10,0),(.085,.035),(0,.05)],(s*.25,.12,1.),16)) for s in(-1,1)]
    tubes(g,'chrome',[courbe([(-.60,.78,-.92),(-.56,1.60,-1.02),(-.36,1.98,-1.06),(0,2.05,-1.07),(.36,1.98,-1.06),(.56,1.60,-1.02),(.60,.78,-.92)],4)],.050,10); tubes(g,'chrome',sym([(.42,1.93,-1.06),(.55,.86,-1.60)]),.034)
    # panier grillagé rempli de médicaments
    y0,y1,z0,z1,x0,x1=1.12,1.72,-1.98,-1.18,.52,.66
    tubes(g,'chrome',[[(-x1,y1,z1),(x1,y1,z1),(x1,y1,z0),(-x1,y1,z0),(-x1,y1,z1)],[(-x0,y0,z1),(x0,y0,z1),(x0,y0,z0+.08),(-x0,y0,z0+.08),(-x0,y0,z1)]],.026,7)
    for k in range(9): t=k/8*2-1; g.tube('chrome',[(t*x0,y0,z0+.08),(t*x1,y1,z0)],.010,4); g.tube('chrome',[(t*x0,y0,z0+.08),(t*x0,y0,z1)],.010,4)
    for k in range(6):
        z=z1+(z0-z1)*k/6; [g.tube('chrome',[(s*x0,y0,min(z1,z+.03)),(s*x1,y1,z)],.010,4) for s in(-1,1)]
    for h_ in(.33,.66): y=y0+(y1-y0)*h_; x=x0+(x1-x0)*h_; z=z0+.08*(1-h_); g.tube('chrome',[(-x,y,z1),(-x,y,z),(x,y,z),(x,y,z1)],.010,4)
    rg=np.random.default_rng(5); C=['carton','blanc','vert','bleu','rouge','blanc','rose','carton','jaune','bleu','blanc','vert']
    for k in range(12): i,j=k%4,k//4; w,hh,d=rg.uniform(.20,.27),rg.uniform(.42,.62),rg.uniform(.18,.23); a=rg.uniform(-.15,.15); u=A([math.cos(a),0,math.sin(a)]); v=A([-math.sin(a),0,math.cos(a)]); o=A([-.36+i*.24,y0+.02+hh/2,-1.32-j*.225]); g.box(C[k],o,u,Y,v,w,hh,d); g.box('blanc' if C[k]!='blanc' else 'vert',o+Y*hh*.12,u,Y,v,w+.006,hh*.18,d+.006); 
    # aileron, échappements, feux, volant
    g.box('acc',(0,1.92,-2.0),X_,nrm(Y-Z_*.18),nrm(Z_+Y*.18),1.78,.045,.40); g.box('noir',(0,1.955,-2.185),X_,nrm(Y-Z_*.18),nrm(Z_+Y*.18),1.78,.05,.03); [g.box('noir',(s*.90,1.90,-2.0),X_,Y,Z_,.03,.30,.52) for s in(-1,1)]; [g.box('acier',(s*.60,1.50,-1.92),X_,nrm(Y+Z_*-.1),Z_,.035,.80,.12) for s in(-1,1)]
    g.box('noir',(0,.86,-1.74),X_,Y,Z_,1.10,.16,.06); g.box('feuR',(0,.87,-1.775),X_,Y,Z_,.98,.07,.02); [ (g.tube('chrome',courbe([(s*.34,.52,-1.35),(s*.40,.50,-1.65),(s*.42,.56,-1.92)],3),.060,10),lath(g,'noir',(s*.42,.56,-1.925),[(.045,0),(0,.0)][::-1],(0,.2,-1.),12)) for s in(-1,1)]
    lath(g,'noir',(0,1.18,.50),[(.205,-.022),(.230,-.022),(.236,0),(.230,.022),(.205,.022),(.199,0),(.205,-.022)],(0,.55,-1.),22); g.box('acier',(0,1.18,.50),X_,nrm(Y+Z_*.55),nrm(Z_-Y*.55),.40,.05,.02); g.tube('acier',[(0,1.18,.50),(0,.92,.95)],.028)
    for s in(-1,1):
        for z in(1.16,-1.14): g.tube('acier',[(s*.45,.50,z-.12),(s*.95,.466,z)],.030); g.tube('acier',[(s*.45,.58,z+.14),(s*.95,.50,z)],.026)
    M.geo(g); M.decal(f,(1.0,.62,-.03),-Z_,Y,.80,.17,'t_soins'); M.decal(f,(-1.0,.62,-.03),Z_,Y,.80,.17,'t_soins')
    pilote(M,dict(b=(0,.86,-.42),p=(0,1.42,-.56),t=(0,1.86,-.52),e=(.27,1.50,-.54),c=(.42,1.20,-.18),m=(.215,1.25,.40),g=(.24,1.02,.40),f=(.20,.66,.86)))
    return M,None,dict(roues=[(s*1.01,.466,z,1.,1.,z>0) for z in(1.16,-1.14) for s in(-1,1)])
# ================================================================ CAMION DE LIVRAISON
def camion():
    M=Modele('camion'); R_=.53; ZA,ZB=1.48,-1.36
    PC=[(.72,.45),(.72,2.30),(.86,2.42),(1.30,2.42),(1.62,2.20),(2.10,1.42),(2.26,1.22),(2.34,.95),(2.34,.50),(2.22,.40),(.80,.40)]; PL=[(-1.06,.70),(-1.08,1.5),(-1.02,2.02),(-.76,2.33),(.76,2.33),(1.02,2.02),(1.08,1.5),(1.06,.70)]; FC=[(-1.04,.38),(-1.09,.80),(-1.08,1.30),(-.95,2.28),(-.80,2.43),(.80,2.43),(.95,2.28),(1.08,1.30),(1.09,.80),(1.04,.38)]
    def cab(P):
        x,y,z=P[...,0],P[...,1],P[...,2]; d=smax(smax(poly(PC,z,y)-.05,poly(PL,x,z)-.02,.15),poly(FC,x,y)-.02,.13); r=hyp(y-R_,z-ZA); d=smin(d,np.maximum(np.maximum(np.abs(r-.68)-.05,np.abs(np.abs(x)-1.0)-.125),.40-y),.05); return smax(d,-np.maximum(r-.635,.62-np.abs(x)),.03)
    def caisse(P): return boite(P,(0,1.80,-.88),(1.13,1.03,1.46),.085)
    def lc(c,n):
        L=np.full(len(c),'acc',object); L[np.abs(n[:,0])>.5]='ca_flanc'; L[(n[:,2]>.22)&(np.abs(n[:,0])<.80)&(np.abs(c[:,0])<np.where(c[:,1]>1.35,1.0,1.05))]='ca_face'; r=hyp(c[:,1]-R_,c[:,2]-ZA); L[(r<.70)&(np.abs(c[:,0])<1.07)&(np.abs(c[:,0])>.55)]='noir'; L[n[:,1]<-.7]='noir'; L[n[:,2]<-.6]='noir'; return L
    r=RTf; r.fond('blanc'); r.pol('acc',[(.62,2.95),(2.42,2.95),(2.42,.2),(.62,.2)]); v=[(.96,2.18),(1.42,2.16),(1.94,1.44),(1.90,1.38),(.96,1.38)]; r.pol('verre',v,100); r.lig('noir',v,.035,None,True); r.joint([(.88,2.28),(.88,.95)]); r.joint([(.88,2.28),(1.46,2.26),(2.06,1.42),(2.04,1.20)]); r.rec('noir',.98,1.24,1.18,1.19,.02,190); r.rec('orange',2.10,1.16,2.20,1.08,.01); r.pol('blanc',[(.62,1.08),(2.42,1.08),(2.42,1.00),(.62,1.00)]); r.pol('blanc',[(.62,.95),(2.42,.95),(2.42,.92),(.62,.92)]); r.rec('noir',.60,.52,2.42,.2,0)
    r.rond(None,ZA,R_,.755,60,.02)      # joint de passage de roue
    r.lig('acc',[(-2.42,.98),(.60,.98)],.16); r.lig('acc',[(-2.42,1.13),(.60,1.13)],.035); [r.rec('jaune' if k%2 else 'rouge',-2.36+k*.245,.885,-2.36+(k+1)*.245,.83,0) for k in range(12)]; r.joint([(-2.36,2.72),(.58,2.72)]); r.joint([(-2.36,.80),(.58,.80)]); [r.lig(None,[(z,2.72),(z,1.18)],.010,95) for z in(-1.75,-1.15,-.55,.05)]
    r=RTa; r.fond('acc'); pb=[(-.88,2.24),(-.82,2.30),(.82,2.30),(.88,2.24),(.99,1.48),(.92,1.42),(-.92,1.42),(-.99,1.48)]; r.pol('verre',pb,100); r.lig('noir',pb,.05,None,True); [r.lig('noir',[(s*.10,1.46),(s*.74,1.52)],.020,200) for s in(-1,1)]; r.joint([(-1.0,1.34),(-.80,1.20),(.80,1.20),(1.0,1.34)]); r.rec('noir',-.62,1.14,.62,.80,.06,70); [r.lig('chrome',[(-.57,1.09-k*.055),(.57,1.09-k*.055)],.016,215) for k in range(5)]; r.rond('blanc',0,.97,.135); r.croix('vert',0,.97,.095)
    for s in(-1,1): q=[(s*.70,1.14),(s*1.0,1.20),(s*1.06,1.06),(s*1.02,.84),(s*.72,.82)]; r.pol('noir',q,80); r.rond('phare',s*.80,1.0,.085); r.rond('phare',s*.955,1.0,.062); r.lig('phare',[(s*.72,.85),(s*1.0,.87)],.018); r.rond('noir',s*.84,.58,.085); r.rond('phare',s*.84,.58,.052)
    r.rec('noir',-1.24,.72,1.24,.2,.02); r.rec('acc',-.66,.70,.66,.66,.01); r.rec('blanc',-.28,.60,.28,.47,.012); r.joint([(-1.1,.76),(1.1,.76)])
    r=RTb; r.fond('blanc'); r.joint([(0,2.74),(0,.86)]); r.joint([(-1.02,2.72),(1.02,2.72),(1.02,.86),(-1.02,.86)],True); [ (r.lig('chrome',[(s*.13,2.66),(s*.13,.90)],.026,200),r.rec('noir',s*.06,1.52,s*.20,1.44,.01,200)) for s in(-1,1)]; [r.rec('noir',s*1.01-.05,2.40-k*.62,s*1.01+.05,2.30-k*.62,.01,190) for s in(-1,1) for k in range(3)]; r.croix('vert',0,2.10,.36); r.croix('blanc',0,2.10,.15,.30); r.lig('blanc',[(0,2.74),(0,.86)],.004,60); r.txt('vert','LIVRAISON',0,1.62,1.02); r.chevrons(-1.0,.88,1.0,1.30,.30)
    M.volume(cab,(-1.18,.32,.62),(1.18,2.5,2.45),.036,7600,lc); M.volume(caisse,(-1.2,.7,-2.42),(1.2,2.9,.65),.040,3600,lambda c,n: np.select([np.abs(n[:,0])>.6,n[:,2]<-.6],['ca_flanc','ca_arr'],'blanc'))
    dfl=lambda P: smax(boite(P,(0,2.58,1.02),(.90,.26,.36),.09),(P[...,1]-2.40)*.75+(P[...,2]-1.02)*.66-.22,.08); M.volume(dfl,(-.95,2.3,.6),(.95,2.9,1.45),.045,700,lambda c,n:'acc')
    g=Geo(); g.box('acier',(0,.62,-.75),X_,Y,Z_,.80,.18,3.0); g.box('noir',(0,.52,-2.36),X_,Y,Z_,2.1,.22,.10); [ (g.box('noir',(s*.86,.52,-2.415),X_,Y,Z_,.42,.17,.03),g.box('feuR',(s*.95,.52,-2.435),X_,Y,Z_,.18,.12,.02),g.box('orange',(s*.79,.52,-2.435),X_,Y,Z_,.10,.12,.02)) for s in(-1,1)]; g.box('blanc',(0,.52,-2.415),X_,Y,Z_,.52,.12,.02); [g.box('feuR',(s*1.0,2.76,-2.355),X_,Y,Z_,.10,.05,.02) for s in(-1,1)]; [g.box('orange',(x,2.86,1.20),X_,Y,Z_,.12,.05,.08) for x in(-.6,0,.6)]
    lath(g,'chrome',(-1.0,.95,.64),[(.075,0),(.085,.02),(.085,1.10),(.060,1.16),(.058,2.02),(.045,2.02),(.045,1.9)],(0,1.,0),14); lath(g,'chrome',(.98,.60,-.35),[(0,-.42),(.17,-.40),(.185,-.36),(.185,.36),(.17,.40),(0,.42)],(0,0,1.),20); [g.box('acier',(s*1.02,.60,-2.0+.0),X_,Y,Z_,.05,.36,.30) for s in(-1,1)]; g.box('noir',(-.98,.60,-.35),X_,Y,Z_,.34,.34,.70)
    for s in(-1,1): g.tube('noir',[(s*1.03,1.95,1.66),(s*1.20,1.98,1.74),(s*1.20,1.40,1.80),(s*1.05,1.36,1.78)],.022,6); g.box('noir',(s*1.22,1.68,1.78),X_,Y,Z_,.17,.46,.07); g.box('verre',(s*1.22,1.68,1.743),X_,Y,Z_,.14,.42,.005); g.box('acier',(s*.98,.42,.90),X_,Y,Z_,.22,.06,.42); g.box('gomme',(s*.98,.30,ZB-.66),X_,Y,Z_,.34,.40,.02)
    M.geo(g); M.decal(caisse,(1.2,2.22,-.90),-Z_,Y,2.35,.44,'t_livr',12); M.decal(caisse,(-1.2,2.22,-.90),Z_,Y,2.35,.44,'t_livr',12); M.decal(caisse,(1.2,1.42,-.90),-Z_,Y,2.35,.235,'t_medoc',12); M.decal(caisse,(-1.2,1.42,-.90),Z_,Y,2.35,.235,'t_medoc',12)
    g=Geo(); [plaque_croix(g,(s*1.137,1.80,-2.02),Z_*-s,Y,.20) for s in(-1,1)]; [plaque_croix(g,(s*1.137,1.80,.24),Z_*-s,Y,.20) for s in(-1,1)]; M.geo(g)
    return M,None,dict(roues=[(s*.95,R_,ZA,1.14,1.,1) for s in(-1,1)]+[(s*.93,R_,ZB,1.14,1.25,0) for s in(-1,1)])
# ================================================================ FAUTEUIL MOTORISÉ
def fauteuil():
    M=Modele('fauteuil'); ZR,RR=-.44,.60
    def base(P):
        q=P.copy(); q[...,0]=np.abs(q[...,0]); x,y,z=q[...,0],P[...,1],P[...,2]; d=smin(boite(P,(0,.50,-.12),(.46,.19,.66),.12),ell(P,(0,.50,.52),(.42,.20,.34)),.10); r=hyp(y-RR,z-ZR); a=np.maximum(np.maximum(np.abs(r-.70)-.045,np.abs(x-.78)-.17),-(y-RR)*.9-(z-ZR)*.25-.12); d=smin(d,smax(a,-1e3*np.ones(a.shape),.01),.03); d=smin(d,boite(q,(.60,.92,-.40),(.05,.26,.34),.05),.06); return d
    def lb(c,n): L=np.full(len(c),'acc',object); L[np.abs(n[:,0])>.6]='fa_roue'; r=hyp(c[:,1]-RR,c[:,2]-ZR); L[(r<.70)&(np.abs(c[:,0])>.60)&(np.abs(n[:,0])<.6)]='noir'; L[n[:,1]<-.6]='noir'; return L
    r=RFr; r.fond('acc'); r.rond(None,ZR,RR,.735,60,.02); r.pol('blanc',[(-.55,.58),(.70,.58),(.70,.50),(-.55,.50)]); r.lig('noir',[(-.55,.62),(.70,.62)],.015); r.croix('blanc',-.38,.98,.11); r.rec('noir',.0,.44,.34,.34,.02,70)
    M.volume(base,(-1.0,.28,-1.2),(1.0,1.4,.9),.034,6200,lb)
    dos=lambda P: smin(boite(P,(0,1.36,-.60),(.42,.52,.075),.07,rx=-.16),boite(P,(0,2.00,-.70),(.20,.12,.06),.055,rx=-.10),.03); r=RFd; r.fond('acc'); r.rec('noir',-.36,1.80,.36,.90,.06,110); r.croix('blanc',0,1.44,.23); r.croix('vert',0,1.44,.185); r.txt('blanc','PRIORITAIRE',0,1.08,.56); r.joint([(-.38,1.84),(.38,1.84),(.38,.86),(-.38,.86)],True)
    M.volume(dos,(-.5,.8,-.9),(.5,2.2,-.3),.036,1500,lambda c,n: np.where(n[:,2]<-.45,'fa_dos',np.where(n[:,2]>.3,'cuir','acc'))); M.volume(lambda P: smin(boite(P,(0,.86,-.10),(.42,.085,.46),.075),boite(P*[1,1,1],(0,1.36,-.49),(.33,.40,.05),.05,rx=-.16),.02),(-.5,.7,-.7),(.5,1.9,.5),.036,1100,lambda c,n:'cuir')
    g=Geo()
    for s in(-1,1): g.tube('chrome',courbe([(s*.55,.95,-.62),(s*.57,1.17,-.52),(s*.57,1.18,.20)],3),.026); g.box('cuir',(s*.57,1.21,-.10),X_,Y,Z_,.13,.07,.66); g.tube('acier',[(s*.57,1.18,.10),(s*.50,.70,.18)],.024); g.tube('chrome',courbe([(s*.28,.62,.60),(s*.27,.50,.92),(s*.24,.30,1.02)],3),.030); g.box('acier',(s*.24,.29,1.12),X_,nrm(Y+Z_*-.15),nrm(Z_+Y*.15),.30,.035,.34); g.box('jaune',(s*.24,.30,1.295),X_,nrm(Y+Z_*-.15),nrm(Z_+Y*.15),.30,.05,.02); g.tube('gomme',[(s*.34,1.86,-.74),(s*.34,1.88,-.95)],.036,9); g.tube('chrome',[(s*.34,1.10,-.60),(s*.34,1.86,-.74)],.022); g.box('noir',(s*.36,.62,-.86),X_,Y,Z_,.17,.13,.05); g.box('feuR',(s*.36,.62,-.89),X_,Y,Z_,.14,.09,.02); lath(g,'phare',(s*.26,.60,.84),[(.075,0),(.062,.03),(0,.045)],(0,.05,1.),14); lath(g,'chrome',(s*.26,.60,.82),[(.09,-.06),(.09,.0),(.075,.025)],(0,.05,1.),14); g.tube('acier',[(s*.42,.45,.62),(s*.60,.40,.72),(s*.60,.28,.74)],.028)
    lath(g,'noir',(.57,1.24,.28),[(.06,0),(.055,.05),(.022,.07),(.018,.16),(.034,.19),(0,.215)],(0,1.,0),12); g.box('noir',(.57,1.24,.20),X_,Y,Z_,.12,.05,.20); g.tube('acier',[(-.46,.85,-.72),(-.46,2.30,-.80)],.018); g.box('noir',(0,.62,-.83),X_,Y,Z_,.44,.26,.10); [g.lathe('gris',(x,.66,-.885),[(0,0),(.02,.0),(.02,.0)],6) for x in ()]; g.box('blanc',(0,.62,-.885),X_,Y,Z_,.30,.12,.01); lath(g,'noir',(-.46,2.28,-.80),[(0,0),(.095,0),(.095,.05)],(0,1.,0),14)
    M.geo(g); g=Geo()
    for k,(a,b) in enumerate(((.2,0),(.8,0))): g.box('d',(-.46+(-.043 if k==0 else .043),2.385,-.80),X_,Y,Z_,.082,.12,.15,(.02,.14,1.,a))
    M.gyro=g.fin().m[('d',0)]
    pilote(M,dict(b=(0,1.09,-.30),p=(0,1.60,-.38),t=(0,2.04,-.32),e=(.27,1.70,-.36),c=(.50,1.40,-.12),m=(.56,1.33,.24),g=(.22,1.05,.44),f=(.24,.42,1.02)))
    return M,None,dict(roues=[(s*.62,.27,.74,.58,.62,1) for s in(-1,1)]+[(s*.80,RR,ZR,1.285,.72,0) for s in(-1,1)])
# ================================================================ CIVIÈRE À RÉACTION
def civiere():
    M=Modele('civiere'); ZA,ZB=1.42,-1.30
    def f(P): x,y,z=P[...,0],P[...,1],P[...,2]; l=.64-.30*np.clip((z-1.35)/.95,0,1)**1.6; d=smax(boite(P,(0,.74,.10),(.80,.105,2.10),.09),np.abs(x)-l,.07); d=smin(d,smax(ell(P,(0,.82,1.62),(.55,.27,.68)),.70-y,.05),.08); q=P.copy(); q[...,0]=np.abs(x); d=smin(d,boite(q,(.60,.80,-.20),(.045,.10,1.25),.045),.04); d=smin(d,ell(P,(0,.80,-1.62),(.48,.30,.42)),.10); return smax(d,-boite(P,(0,1.06,-.12),(.50,.20,1.52),.08),.03)
    def lab(c,n): L=np.full(len(c),'ci_flanc',object); L[np.abs(n[:,1])>.55]='ci_dessus'; L[n[:,1]<-.6]='noir'; L[n[:,2]<-.75]='noir'; return L
    r=RVf; r.fond('blanc'); r.pol('acc',[(-2.1,.79),(1.0,.79),(1.5,.90),(2.35,.80),(2.35,.68),(1.5,.76),(1.02,.68),(-2.1,.68)]); [r.rec('jaune' if k%2 else 'rouge',-1.9+k*.2,.665,-1.7+k*.2,.63,0) for k in range(14)]; r.joint([(1.12,1.05),(1.16,.60)]); r.joint([(-1.32,1.1),(-1.30,.6)]); r.lig('noir',[(1.62,.86),(1.98,.80)],.05,70); r.lig('phare',[(1.66,.855),(1.94,.81)],.028)
    r=RVd; r.fond('blanc'); r.pol('acc',[(-.20,2.35),(.20,2.35),(.16,1.10),(-.16,1.10)]); r.croix('vert',0,1.62,.17); r.joint([(-.6,1.13),(.6,1.13)]); r.joint([(-.6,-1.31),(.6,-1.31)]); [r.rec('noir',s*.24-.10,-1.55-k*.09,s*.24+.10,-1.58-k*.09,.01,60) for s in(-1,1) for k in range(3)]
    M.volume(f,(-.72,.55,-2.05),(.72,1.2,2.35),.034,7200,lab)
    mat=lambda P: smin(boite(P,(0,.98,-.12),(.47,.125,1.48),.10)+.006*np.abs(np.sin(P[...,2]*6.5))**.5,boite(P,(0,1.10,.98),(.36,.075,.24),.07,rx=.12),.03); M.volume(mat,(-.55,.8,-1.7),(.55,1.25,1.45),.038,2200,lambda c,n: np.where((c[:,2]>.72)&(c[:,1]>1.04)|(np.abs(np.abs(c[:,2]+.25)-.62)<.055),'blouse','accT'))
    g=Geo()
    for s in(-1,1):
        g.tube('chrome',courbe([(s*.68,.86,-1.30),(s*.71,1.20,-1.12),(s*.71,1.24,-.30),(s*.71,1.20,.42),(s*.68,.86,.60)],4),.028); [g.tube('chrome',[(s*.70,.84,z),(s*.71,1.22,z)],.018,6) for z in(-.80,-.35,.10)]
        g.tube('acier',[(s*.52,.70,-1.0),(s*.62,.36,ZA-.10)],.038); g.tube('acier',[(s*.52,.70,1.05),(s*.62,.36,ZB+.10)],.038); lath(g,'chrome',(s*.575,.52,.08),[(0,0),(.06,0),(.06,.05),(0,.05)],(s,0,0),12); g.tube('acier',[(s*.62,.40,ZA),(s*.60,.70,ZA-.05)],.045); g.tube('acier',[(s*.62,.40,ZB),(s*.60,.70,ZB+.05)],.045)
        lath(g,'blanc',(s*.40,.47,-.95),[(0,-.03),(.055,0),(.10,.06),(.105,.12),(.105,.80),(.09,.87),(.045,.91),(.03,.97),(0,.98)],(0,0,1.),16); lath(g,'vert',(s*.40,.47,-.72),[(.108,0),(.108,.20)],(0,0,1.),16); g.tube('noir',courbe([(s*.50,1.02,1.12),(s*.52,1.20,1.22),(s*.42,1.24,1.30)],3),.026); g.tube('gomme',[(s*.52,1.22,1.24),(s*.36,1.25,1.31)],.042,9)
    g.tube('acier',[(-.62,.40,ZA),(.62,.40,ZA)],.034); g.tube('acier',[(-.62,.40,ZB),(.62,.40,ZB)],.034)
    # perfusion
    g.tube('chrome',[(.58,.82,-1.38),(.58,2.38,-1.46)],.020); g.tube('chrome',courbe([(.40,2.32,-1.46),(.42,2.44,-1.46),(.58,2.38,-1.46),(.74,2.44,-1.46),(.76,2.32,-1.46)],3),.014,6); g.tube('verre',courbe([(.40,1.92,-1.46),(.36,1.50,-1.30),(.30,1.30,-.90)],4),.010,5)
    M.geo(g)
    for x,m in((.40,'serum'),(.76,'rose')): M.volume(lambda P,x=x: smin(boite(P,(x,2.12,-1.46),(.105,.165,.045),.042),cap(P,(x,1.95,-1.46),(x,1.88,-1.46),.030,.020),.03),(x-.13,1.8,-1.55),(x+.13,2.32,-1.35),.024,420,lambda c,n,m=m: np.where(np.abs(c[:,1]-2.16)<.05,'blanc',m))
    # réacteur
    g=Geo(); R=(0,.92,-1.72); lath(g,'chrome',R,[(.235,-.10),(.30,-.06),(.325,.05),(.325,.30),(.30,.45),(.255,.72),(.235,.74),(.215,.72)],(0,.03,-1.),28); lath(g,'acier',R,[(.215,.72),(.25,.45),(.24,.30),(0,.28)],(0,.03,-1.),24); [lath(g,'noir',R,[(.330,a),(.334,a+.02),(.330,a+.04)],(0,.03,-1.),28) for a in(.08,.26)]; [g.box('chrome',A(R)+A([math.cos(t)*.315,math.sin(t)*.315,-.55]),A([math.cos(t),math.sin(t),0]),A([-math.sin(t),math.cos(t),0]),Z_,.05,.015,.34) for t in np.arange(6)*math.pi/3]; lath(g,'braise',A(R)+A([0,0,-.33]),[(0,.0),(.18,.0)],(0,.03,1.),20); g.box('acier',(0,.70,-1.80),X_,Y,Z_,.30,.10,.34); [g.box('feuR',(s*.46,.78,-1.99),X_,Y,Z_,.13,.07,.03) for s in(-1,1)]; [g.box('noir',(s*.46,.78,-1.965),X_,Y,Z_,.17,.11,.04) for s in(-1,1)]; M.geo(g)
    g=Geo(); lath(g,'d',(0,0,0),[(.205,0),(.21,.10),(.17,.35),(.10,.70),(.03,1.0),(0,1.08)],(0,.03,-1.),20); M.flamme=g.fin().m[('d',0)]; M.tuyere=(A(R)+A([0,0,-.62])).tolist()
    M.decal(f,(.75,.90,-.35),-Z_,Y,.95,.145,'t_urg'); M.decal(f,(-.75,.90,-.35),Z_,Y,.95,.145,'t_urg')
    pilote(M,dict(b=(0,1.26,-.50),p=(0,1.36,.08),t=(0,1.60,.52),e=(.27,1.38,.16),c=(.50,1.22,.62),m=(.44,1.27,1.22),g=(.15,1.22,-1.02),f=(.16,1.24,-1.52),pd=(0,-.04,-.16)),couche=True)
    return M,None,dict(roues=[(s*.76,.40,z,.86,.62,z>0) for z in(ZA,ZB) for s in(-1,1)])
def cartes():
    c=lambda k: IM[k].resize((W,W),Image.BOX); c('c').save('veh_c.png'); c('p').save('veh_p.png'); c('e').save('veh_e.png')
    H=np.asarray(IM['h'].filter(ImageFilter.GaussianBlur(1.6*U)),np.float32)/255.; H=np.asarray(Image.fromarray(H).resize((W,W),Image.BOX)); gx,gy=np.gradient(H,axis=1)*7,np.gradient(H,axis=0)*7; n=np.stack([-gx,gy,np.ones_like(gx)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); Image.fromarray(((n*.5+.5)*255).round().astype('uint8')).save('veh_n.png')
if __name__=='__main__':
    ranger(); pastilles(); etiquettes(); peindre_pilote(); O={}; q=sys.argv[1:] or ['scooter','chariot','camion','fauteuil','civiere']
    for n in q: M,F,i=globals()[n](); O[n]=dict(corps=M.fin(),fourche=F.fin() if F else None,gyro=getattr(M,'gyro',None),flamme=getattr(M,'flamme',None),tuyere=getattr(M,'tuyere',None),**i)
    cartes(); 
    if len(q)<5:
        try: V=pickle.load(open('vehicules.pkl','rb')); V.update(O); O=V
        except Exception: pass
    pickle.dump(O,open('vehicules.pkl','wb'))
