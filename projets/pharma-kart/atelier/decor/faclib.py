# Briques d'architecture : murs percés, arcs, moulures, colonnes, fenêtres, objets numérisés
import numpy as np, math, random, pickle, sys
sys.path.insert(0,'../fac'); from geo import *; import plan_fac as PF
G=Geo(); U_=PF.U
OB=pickle.load(open('../fac/objets.pkl','rb'))
def P(x,y,h=0.): return A([PF.mx(x),h,PF.mz(y)])
X_,Z_=A([1.,0,0]),A([0,0,1.])
def E(c,i): return (c[0],c[1],c[2],min(1,math.sqrt(i)/12.))
CHAUD=(1.,.72,.43); BOUGIE=(1.,.55,.22); FROID=(.74,.87,1.); VERT=(.05,1.,.35)
class R:                                                            # repère local d'un mur : u le long, v vers le haut, w vers l'observateur
    def __init__(s,a,b,inv=False):
        s.a=np.asarray(a,float); d=np.asarray(b,float)-s.a; d[1]=0; s.L=float(np.linalg.norm(d)); s.U=d/s.L; s.W=np.cross(s.U,Y)
        if inv: s.a=s.a+s.U*s.L; s.U=-s.U; s.W=np.cross(s.U,Y)
    def p(s,u,v,w=0.): return s.a+s.U*u+Y*v+s.W*w
    def bx(s,mat,u,v,w,su,sv,sw,col,faces='xXyYZ',seg=1.2,k=.5): G.box(mat,s.p(u,v,w),s.U,Y,s.W,su,sv,sw,col,faces,k,seg)
def coupe(vals,seg):                                                # subdivise des bornes triées
    o=[vals[0]]
    for a,b in zip(vals[:-1],vals[1:]): n=max(1,int(round((b-a)/seg))); o+=[a+(b-a)*k/n for k in range(1,n+1)]
    return A(o)
def arc(a,b,ys,f,n=18):
    """arc surbaissé : (u, v, angle de la normale) ; f = flèche, au plus la demi-largeur"""
    ra=(b-a)/2; f=min(f,ra); Ra=(ra*ra+f*f)/(2*f); th=math.asin(min(1,ra/Ra)); t=np.linspace(-th,th,n+1); return (a+b)/2+Ra*np.sin(t),ys+f-Ra+Ra*np.cos(t),t,Ra
SANS_BOUT=[False]                                                 # vrai : pas de tableau aux ouvertures coupées par le bout du mur
def mur(r,v0,v1,mat='platre',col=(1,1,1),ouv=(),seg=.5,k=.35,w=0.,u0=0.,u1=None,ep=.28,colr=None):
    """mur percé. ouv : (ua,ub,va,vb[,fleche]) ; fleche>0 : le haut est un arc de cette hauteur"""
    u1=r.L if u1 is None else u1; bu=sorted({u0,u1,*[x for o in ouv for x in o[:2] if u0<x<u1]}); bv=sorted({v0,v1,*[x for o in ouv for x in(o[2],o[3]) if v0<x<v1]}); Uu=coupe(bu,seg);Vv=coupe(bv,seg); nu,nv=len(Uu)-1,len(Vv)-1
    UU,VV=np.meshgrid(Uu,Vv); Q=r.a+UU.ravel()[:,None]*r.U+VV.ravel()[:,None]*Y+r.W*w; T=np.stack([UU.ravel()*k,VV.ravel()*k],1); F=[]
    I=Q+r.W*.02; used=np.zeros(len(Q),bool); cen=np.zeros_like(Q); cnt=np.zeros(len(Q))
    for j in range(nv):
        for i in range(nu):
            cu,cv=(Uu[i]+Uu[i+1])/2,(Vv[j]+Vv[j+1])/2
            if any(o[0]<cu<o[1] and o[2]<cv<o[3] for o in ouv): continue
            q=j*(nu+1)+i; F+=[(q,q+1,q+nu+2),(q,q+nu+2,q+nu+1)]
            for z in(q,q+1,q+nu+1,q+nu+2): cen[z]+=r.a+cu*r.U+cv*Y+r.W*w; cnt[z]+=1
    m=cnt>0; cen[m]/=cnt[m][:,None]; D=cen-Q; l=np.linalg.norm(D,axis=1,keepdims=True)+1e-9; I=Q+D/l*np.minimum(.12,l*.35)+r.W*.02
    if F: G.add(mat,Q,np.tile(r.W,(len(Q),1)),T,col,I,F)
    cr=colr or tuple(c*.93 for c in col[:3])
    for o in ouv:                                                    # tableaux et arcs
        a,b,c,d=o[:4]; f=o[4] if len(o)>4 else 0; ys=d-f; e=o[5] if len(o)>5 else ep; g=lambda p0,p1,p2,p3,n1,n2: G.grid(mat,p0,p1,p2,p3,n1,n2,(0,0,e*k,1),cr)
        if e>0 and ys>c:
            nn=max(1,int((ys-c)/seg)); sb=SANS_BOUT[0]; (sb and a<=u0+1e-3) or g(r.p(a,c,w),r.p(a,c,w-e),r.p(a,ys,w-e),r.p(a,ys,w),1,nn); (sb and b>=u1-1e-3) or g(r.p(b,c,w-e),r.p(b,c,w),r.p(b,ys,w),r.p(b,ys,w-e),1,nn)
            if f==0: g(r.p(a,d,w-e),r.p(b,d,w-e),r.p(b,d,w),r.p(a,d,w),max(1,int((b-a)/seg)),1)
        if f>0:
            n=18; ua,va,t,Ra=arc(a,b,ys,f,n); va=va+(d-ys-min(f,(b-a)/2)); Q=[];F=[];
            for u,v in zip(ua,va): Q+=[r.p(u,v,w),r.p(u,d,w)]
            for i in range(n): q=2*i; F+=[(q,q+2,q+3),(q,q+3,q+1)]
            Q=A(Q); T=np.stack([np.repeat(ua,2)*k,np.stack([va,np.full_like(va,d)],1).ravel()*k],1); G.add(mat,Q,np.tile(r.W,(len(Q),1)),T,col,Q+r.W*.02+Y*A([[0,.03,0] if i%2==0 else [0,-.03,0] for i in range(len(Q))])[:,1:2]*1.,F)
            Q=[];Nn=[];F=[]
            for u,v,tt in zip(ua,va,t):
                nn=nrm(-r.U*math.sin(tt)-Y*math.cos(tt))
                for z in(w,w-e): Q.append(r.p(u,v,z)); Nn.append(nn)
            for i in range(n): q=2*i; F+=[(q,q+1,q+3),(q,q+3,q+2)]
            Q=A(Q);Nn=A(Nn); G.add(mat,Q,Nn,np.stack([np.repeat(t,2),np.tile([0,e*k],n+1)],1),cr,Q+Nn*.04-r.W*A([[.05],[-.05]]*(n+1)),F)
def archivolte(r,a,b,ys,f,l=.16,s=.06,mat='pierre',col=(1,1,1),w=0.):
    """moulure saillante autour d'un arc"""
    n=18; ua,va,t,Ra=arc(a,b,ys,f,n)
    for r0,r1,z0,z1 in((0,0,0,s),(0,l,s,s),(l,l,s,0)):
        Q=[];Nn=[];F=[]
        for uu,vv,tt in zip(ua,va,t):
            si,co=math.sin(tt),math.cos(tt)
            for rr,z in((r0,z0),(r1,z1)): Q.append(r.p(uu+rr*si,vv+rr*co,w+z)); Nn.append(r.W if z0==z1 else (-r.U*si-Y*co if r0==0 else r.U*si+Y*co))
        for i in range(n): q=2*i; F+=[(q,q+2,q+3),(q,q+3,q+1)] if r0==0 and z0!=z1 else [(q,q+3,q+2),(q,q+1,q+3)] 
        Q=A(Q);Nn=A(Nn); L_=np.linspace(0,Ra*(t[-1]-t[0])*.35,n+1); G.add(mat,Q,Nn,np.stack([np.repeat(L_,2),np.tile([.05,.12],n+1)],1),col,Q+Nn*.03,F)
def orienter(mat,c):                                                 # contrôle : retourne les faces dont l'ordre contredit la normale
    for (m,q),b in G.m.items():
        for k in range(len(b['P'])):
            Pp,Nn,F=b['P'][k],b['N'][k],b['F'][k]-b['F'][k].min() if False else None
CORN=[(0,0),(.05,0),(.05,.06),(.12,.10),(.20,.20),(.22,.24),(.22,.30),(.30,.34),(.30,.42),(0,.42)]          # corniche : (saillie, hauteur)
PLIN=[(0,0),(.05,0),(.05,.20),(.03,.235),(.012,.25),(0,.26)]
BAND=[(0,0),(.03,0),(.05,.03),(.05,.09),(.03,.12),(0,.12)]
def moulure(r,prof,v,mat='platre',col=(1,1,1),u0=0.,u1=None,seg=.9,w=0.,e=1.,bouts=False):
    u1=r.L if u1 is None else u1; pr=[(a*e,b*e) for a,b in prof]; n=max(1,int(round((u1-u0)/seg)))
    for (s0,h0),(s1,h1) in zip(pr[:-1],pr[1:]):
        if abs(s0-s1)+abs(h0-h1)<1e-6: continue
        G.grid(mat,r.p(u0,v+h0,w+s0),r.p(u1,v+h0,w+s0),r.p(u1,v+h1,w+s1),r.p(u0,v+h1,w+s1),n,1,(0,.05,(u1-u0)*.35,.13),col)
def pilastre(r,u,v0,v1,l=.62,s=.12,mat='platre',col=(1,1,1),chap=True):
    r.bx(mat,u,(v0+v1)/2,s/2,l,v1-v0,s,col,'xXZ',.5,.35); r.bx(mat,u,v0+.16,s/2+.03,l+.10,.32,s+.06,col,'xXYZ',.5,.35)
    if chap:
        for q,(dl,ds,hh,dy) in enumerate(((.05,.03,.05,-.62),(.03,.02,.42,-.38),(.12,.07,.07,-.13),(.18,.10,.10,-.05))): r.bx(mat,u,v1+dy,(s+ds)/2,l+dl,hh,s+ds,col,'xXyYZ',.6,.35)
def objet(nom,o,ry=0.,s=1.,mat='marbre',col=None,teinte=None,alb=1.,E_=None,ox=None):
    b=OB[nom]; c,sn=math.cos(ry),math.sin(ry); M=A([[c,0,sn],[0,1,0],[-sn,0,c]]); V=b['V']*s@M.T+np.asarray(o); N=b['N']@M.T; C=np.tile(np.asarray(col,float)[:3],(len(V),1)) if col is not None else b['C']*alb*(np.asarray(teinte) if teinte is not None else 1.)
    if ox is not None: C=C*ox(b['V'],b['N'])[:,None]
    C=np.hstack([np.clip(C,0,1),np.full((len(V),1),1. if E_ is None else E_)]); G.add(mat,V,N,np.zeros((len(V),2)),C,V+N*.018,b['F'])
def creux(V,N): return np.clip(.82+.18*N[:,1],.6,1.)
def chapiteau(o,r,h,col):
    """chapiteau du hall : corbeille évasée, volutes d'angle, fleur au milieu de chaque face, tailloir"""
    k=h-.15; G.lathe('marbre',o,[(r*1.0,0),(r*1.13,.03),(r*1.13,.07),(r*1.0,.10),(r*1.0,k*.42),(r*1.10,k*.66),(r*1.32,k*.88),(r*1.42,k)],24,col); L=r*1.24
    for f in range(4):
        a=f*math.pi/2; w=A([math.sin(a),0,math.cos(a)]); u=A([math.cos(a),0,-math.sin(a)]); q=o+w*L; rr=R(q-u*L*1.05,q+u*L*1.05); m=rr.L/2; rr.bx('marbre',m,k-.05,.02,rr.L*.86,.10,.10,col,'xXyYZ',.3,.4); rr.bx('marbre',m,k-.015,.04,rr.L*.96,.035,.12,tuple(c*1.05 for c in col),'xXyYZ',.3,.4)
        for s in(-1,1):                                               # volute : trois disques en gradins, tige qui remonte de la corbeille
            uu,vv=m+s*(L*.88),k-.155
            for j,(ra,ep) in enumerate(((.135,.055),(.092,.082),(.045,.105))): disque('marbre',rr,uu,vv,ra*r/.33,ep,tuple(c*(1-.05*j) for c in col),-.02,14,.3)
            G.tube('marbre',[rr.p(m+s*.05,.12,-.10),rr.p(m+s*.10,k*.45,-.02),rr.p(uu-s*.09,k*.78,.03)],[.030,.036,.030],6,col)
        c=rr.p(m,k-.12,.09); [G.lathe('marbre',c+rr.U*math.cos(t)*.055+Y*math.sin(t)*.055,[(0,-.032),(.036,0),(0,.032)],6,col) for t in[z*2*math.pi/5+.3 for z in range(5)]]; G.lathe('marbre',c+rr.W*.03,[(0,-.028),(.028,0),(0,.028)],6,tuple(x*.9 for x in col)); [G.lathe('marbre',rr.p(m,k*.50-z*.07,.0),[(0,-.03),(.030-.006*z,0),(0,.03)],6,col) for z in range(3)]
def colonne(o,h,rad=.37,cor=True,col=(.84,.75,.60)):
    prof=[(rad*1.42,0),(rad*1.42,.14),(rad*1.30,.17),(rad*1.32,.24),(rad*1.12,.29),(rad*1.16,.34),(rad*1.02,.40)]; hc=.86 if cor else .42
    n=8; prof+=[(rad*(1-.10*(k/n)**1.8),.42+(h-hc-.5)*k/n) for k in range(n+1)]; t=h-hc; prof+=[(rad*.94,t-.06),(rad*.98,t-.03),(rad*.90,t)]
    G.lathe('marbre',o,prof,32,col)
    if cor: chapiteau(o+Y*t,rad*.92,hc,col); G.box('taille',o+Y*(h-.07),X_,Y,Z_,rad*2.75,.16,rad*2.75,(1.,.93,.80),'xXyzZ')
    else: G.lathe('marbre',o+Y*t,[(rad*.88,0),(rad*.95,.10),(rad*1.22,.20),(rad*1.25,.24)],24,col); G.box('marbre',o+Y*(h-.09),X_,Y,Z_,rad*2.7,.18,rad*2.7,col,'xXyzZ')
def gaine(o,ry=0.,h=1.12,l=.42,col=(.16,.19,.15)):                   # socle de buste
    c,s=math.cos(ry),math.sin(ry); u,w=A([c,0,-s]),A([s,0,c]); 
    G.box('marbre',o+Y*.07,u,Y,w,l+.12,.14,l+.12,col,'xXYzZ'); G.box('marbre',o+Y*(h/2+.05),u,Y,w,l,h-.2,l,col,'xXzZ',.3,.5); G.box('marbre',o+Y*(h-.05),u,Y,w,l+.10,.10,l+.10,col,'xXyYzZ')
def cadre(r,u,v,l,h,uv,b=.16,e=.05,mat='tableau'):                   # tableau encadré, bois doré
    G.grid(mat,r.p(u-l/2,v-h/2,.05),r.p(u+l/2,v-h/2,.05),r.p(u+l/2,v+h/2,.05),r.p(u-l/2,v+h/2,.05),max(1,int(l/.45)),max(1,int(h/.45)),uv,(1,1,1,0.))
    OR=(.72,.50,.20)
    for su,sv,cu,cv in((l+2*b,b,0,(h+b)/2),(l+2*b,b,0,-(h+b)/2),(b,h,-(l+b)/2,0),(b,h,(l+b)/2,0)):
        r.bx('dore',u+cu,v+cv,.05,su,sv,.12,OR,'xXyYZ',.6); r.bx('dore',u+cu,v+cv,.10,su*(.985 if su>sv else .4),sv*(.4 if su>sv else .985),.08,tuple(c*1.15 for c in OR),'xXyYZ',.6)
def porte(r,u,l=1.7,h=2.7,col=(.23,.115,.05),w=.0,imposte=.7,vitre=False,plaque=None):
    """double porte fermée, chambranle mouluré, imposte"""
    w+=.05; c2=tuple(c*.72 for c in col); r.bx('bois',u,h/2,w-.03,l,h,.05,col,'Z',.6)
    for s in(-1,1):
        for v,hh in((h*.20,h*.28),(h*.66,h*.52)):
            if vitre and v>h*.4: G.grid('vitre',r.p(u+s*l/4-l*.17,v-hh/2,w+.0),r.p(u+s*l/4+l*.17,v-hh/2,w+.0),r.p(u+s*l/4+l*.17,v+hh/2,w+.0),r.p(u+s*l/4-l*.17,v+hh/2,w+.0),1,2,UV('fen1'),(.5,.5,.5,.35))
            for su,sv,cu,cv in((l*.38,.05,0,hh/2),(l*.38,.05,0,-hh/2),(.05,hh,-l*.19,0),(.05,hh,l*.19,0)): r.bx('bois',u+s*l/4+cu,v+cv,w+.01,su,sv,.045,c2,'xXyYZ',.8)
        r.bx('dore',u+s*.07,h*.42,w+.04,.03,.22,.06,(.75,.55,.25),'xXyYZ')
    r.bx('bois',u,h/2,w+.0,.035,h,.05,c2,'xXZ',.8)
    H=h+imposte
    if imposte>0: G.grid('vitre',r.p(u-l/2,h+.09,w-.02),r.p(u+l/2,h+.09,w-.02),r.p(u+l/2,H,w-.02),r.p(u-l/2,H,w-.02),2,1,(*UV('fen0')[:2],UV('fen0')[2],UV('fen0')[1]+.05),(.6,.6,.6,.5)); r.bx('bois',u,h+.045,w+.0,l,.09,.09,col,'yYZ',.6)
    for s in(-1,1): r.bx('bois',u+s*(l/2+.09),H/2,w+.03,.18,H,.12,col,'xXZ',.6)
    r.bx('bois',u,H+.09,w+.04,l+.42,.18,.15,col,'xXyYZ',.6); r.bx('bois',u,H+.21,w+.07,l+.52,.07,.22,col,'xXyYZ',.6)
    if plaque: G.grid('enseigne',r.p(u-.78,H+.32,w+.03),r.p(u+.78,H+.32,w+.03),r.p(u+.78,H+.59,w+.03),r.p(u-.78,H+.59,w+.03),2,1,UV(plaque),(1,1,1,.28))
def fenetre(r,u,v,l,h,w=-.18,k=None,it=.6,mat='vitre',cad=(.55,.52,.46),f=0.,mur_=True):
    G.grid(mat,r.p(u-l/2,v,w),r.p(u+l/2,v,w),r.p(u+l/2,v+h,w),r.p(u-l/2,v+h,w),1,1 if h<2 else 2,UV('fen%d'%k),(1,1,1,it))
AT={**{f'vit{i}':(i*512,0,512,376) for i in range(4)},**{f'fen{i}':(i*256,380,240,440) for i in range(8)},'sorbonne':(0,830,2048,361),'cidre':(0,1195,1000,527),'ludus':(1004,1195,1040,279),'colonnade':(1004,1478,632,244),'arches':(1640,1478,404,244),'livres':(0,830,1024,424),'livres2':(1024,830,1024,424),**{f'pl{8+i}':((i%4)*512,1258+(i//4)*91,508,88) for i in range(8)},**{f'menu{i}':(i*252,1442,248,278) for i in range(4)},'self':(1024,1442,760,90),'bibl':(1024,1536,760,90),'saut':(1024,1630,760,90),**{f'et{i+1}':(1792+(i%2)*126,1442+(i//2)*140,122,134) for i in range(4)},'ecr0':(0,1726,1020,136),'ecr1':(1024,1726,1020,136),**{f'pl{i}':((i%4)*512,1866+(i//4)*91,508,88) for i in range(8)}}
# tableaux : planche à part (2048x1024) composée au chargement à partir des fichiers du dossier « tableaux »
TB={'gromaire_zoologie':(0,0,510,860),'gromaire_chimiste':(512,0,510,860),'gromaire_plantes':(1024,0,510,860),'etudiants_dissection':(1538,0,508,508),'etudiants_officine':(1538,510,508,350),'actes_convalescence':(0,864,460,890),'actes_malade':(464,864,460,890),'affiche_quinine':(928,864,370,624),'affiche_codeine':(1302,864,370,624),'affiche_fluor':(1676,864,370,624),'hall_nord_1':(928,1492,720,379),'hall_nord_2':(0,1758,926,250),'escalier_nord_est':(1652,1492,394,208)}
def UVT(n,m=2.,z=(0,0,1,1)): x,y,w,h=TB[n]; a,b,c,d=(x+m)/2048,1-(y+h-m)/2048,(x+w-m)/2048,1-(y+m)/2048; return (a+(c-a)*z[0],b+(d-b)*z[1],a+(c-a)*z[2],b+(d-b)*z[3])
def UV(n,m=2.): x,y,w,h=AT[n]; return ((x+m)/2048,1-(y+h-m)/2048,(x+w-m)/2048,1-(y+m)/2048)
RN=random.Random(11)
def feuillage(o,ray,n,t=.09,col=(.05,.10,.03),plein=.25,mat='feuille',rg=None):
    """masse de feuilles : losanges orientés vers l'extérieur"""
    q=rg or np.random.default_rng(RN.randrange(1<<30)); d=q.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); k=(plein+(1-plein)*q.random(n)**.4)[:,None]; c=np.asarray(o)+d*k*np.asarray(ray); nn=d+q.normal(size=(n,3))*.55; nn/=np.linalg.norm(nn,axis=1,keepdims=True); a=np.cross(nn,q.normal(size=(n,3))); a/=np.linalg.norm(a,axis=1,keepdims=True); b=np.cross(nn,a); s=t*(.6+.8*q.random((n,1)))
    V=np.stack([c-a*s,c-b*s*.45,c+a*s,c+b*s*.45],1).reshape(-1,3); dn=nrm_(d*.8+nn*.4); C=np.asarray(col)*(.55+.9*q.random((n,1)))*(.45+.55*k); i=np.arange(n)*4; F=np.stack([i,i+1,i+2,i,i+2,i+3],1).reshape(-1,3); r4=lambda v: np.repeat(v,4,0); G.add(mat,V,r4(dn),np.zeros((4*n,2)),np.hstack([r4(C),np.ones((4*n,1))]),r4(c+d*.05),F)
def nrm_(v): return v/(np.linalg.norm(v,axis=1,keepdims=True)+1e-9)
def haie(a,b,l=.5,h=.6,y=0.,n=720,col=(.035,.075,.022)):
    a,b=np.asarray(a,float),np.asarray(b,float); L=np.linalg.norm(b-a); u=(b-a)/L; w=np.cross(u,Y); q=np.random.default_rng(RN.randrange(1<<30)); m=int(L*n); 
    G.box('terre',(a+b)/2+Y*(y+h*.45),u,Y,w,L,h*.9,l*.8,tuple(c*.45 for c in col),'xXYzZ',.5,.5)
    f=q.random(m); s=q.random(m)*L; d=np.where((f<.4)[:,None],Y,np.where((f<.7)[:,None],w,-w)); t=q.random((m,1))-.5; c=a+u*s[:,None]+np.where((f<.4)[:,None],Y*h+w*t*l,w*np.sign((d@w))[:,None]*l/2+Y*(t+.5)*h)+Y*y; nn=nrm_(d+q.normal(size=(m,3))*.45); aa=nrm_(np.cross(nn,q.normal(size=(m,3)))); bb=np.cross(nn,aa); sz=.019*(.6+.8*q.random((m,1)))
    V=np.stack([c-aa*sz,c-bb*sz*.6,c+aa*sz,c+bb*sz*.6],1).reshape(-1,3); C=np.asarray(col)*(.6+.9*q.random((m,1))); i=np.arange(m)*4; r4=lambda v: np.repeat(v,4,0); G.add('feuille',V,r4(nn),np.zeros((4*m,2)),np.hstack([r4(C),np.ones((4*m,1))]),r4(c+d*.05),np.stack([i,i+1,i+2,i,i+2,i+3],1).reshape(-1,3))
def corde(a,b,fl=.18,y=.82,col=(.32,.012,.02),rad=.022):
    n=8; G.tube('tissu',[a+(b-a)*k/n+Y*(y-fl*4*(k/n)*(1-k/n)) for k in range(n+1)],rad,6,col)
def potelet(o):
    G.lathe('dore',o,[(.16,0),(.165,.015),(.15,.035),(.05,.055),(.024,.09),(.022,.80),(.036,.815),(.036,.87),(.022,.885),(.034,.92),(.026,.955),(0,.965)],12,(.80,.60,.28))
def cordons(pts,pas=1.55):                                            # rangée de potelets à cordon rouge
    pts=[np.asarray(p,float) for p in pts]; prev=None
    for a,b in zip(pts[:-1],pts[1:]):
        n=max(1,round(np.linalg.norm(b-a)/pas)); L=[a+(b-a)*k/n for k in range(n+1)]
        for i,q in enumerate(L):
            if not(i==0 and prev is not None): potelet(q)
            if i: corde(L[i-1],q)
        prev=b
def tuyau(pts,rad=.055,y=None,pas=.8,coul=((.55,.02,.02),(.82,.82,.80))):   # bordure : tuyau annelé rouge et blanc des pistes de modélisme
    pts=A(pts); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; L=s[-1]; n=int(L/pas); f=lambda t: A([np.interp(t,s,pts[:,k]) for k in range(3)])
    for i in range(n): a,b=L*i/n,L*(i+1)/n; G.tube('plast',[f(a)+Y*rad*.85,f((a+b)/2)+Y*rad*.85,f(b)+Y*rad*.85],rad,8,coul[i%2])
def table(o,ry=0.,l=2.6,p=.85):
    c,s=math.cos(ry),math.sin(ry); u,w=A([c,0,-s]),A([s,0,c]); B=(.26,.12,.05); G.box('bois',o+Y*.77,u,Y,w,l,.06,p,B,'xXyYzZ',.5,.6); G.box('bois',o+Y*.69,u,Y,w,l-.2,.10,p-.2,B,'xXyzZ')
    G.box('bois',o+Y*.16,u,Y,w,l-.34,.06,.07,B,'xXyYzZ',.5,.8)
    for a in(-1,1):
        G.box('bois',o+u*a*(l/2-.16)+Y*.16,u,Y,w,.07,.06,p-.28,B,'xXyYzZ',.5,.8)
        for b in(-1,1): G.lathe('bois',o+u*a*(l/2-.16)+w*b*(p/2-.14),[(.035,0),(.05,.05),(.03,.12),(.045,.40),(.055,.55),(.04,.60),(.05,.66)],8,B)

# ---------------------------------------------------------------- pierre de taille, sculpture et inscriptions (d'après les photos)
PT=(1.,.905,.745); PTC=(1.,.93,.80); PTB=(1.08,1.02,.92)              # pierre blonde des murs, pierre claire des moulures, socles blancs
CHENE=(.19,.082,.030)
def coin(mat,r,u,v0,v1,l0,l1,s0,s1,col,w=0.):                        # pyramide tronquée adossée au mur : console, imposte, chapiteau simple
    a,b,c,d=r.p(u-l0/2,v0,w+s0),r.p(u+l0/2,v0,w+s0),r.p(u+l1/2,v1,w+s1),r.p(u-l1/2,v1,w+s1); e,f,g,h=r.p(u-l0/2,v0,w),r.p(u+l0/2,v0,w),r.p(u+l1/2,v1,w),r.p(u-l1/2,v1,w); q=(.02,.05,.02+max(l0,l1)*.35,.14)
    G.grid(mat,a,b,c,d,1,1,q,col); G.grid(mat,b,f,g,c,1,1,q,col); G.grid(mat,e,a,d,h,1,1,q,col); G.grid(mat,e,f,b,a,1,1,q,col)
def console(r,u,v,l=.50,h=.62,s=.42,mat='taille',col=PTC): r.bx(mat,u,v-.05,s/2,l+.08,.10,s+.05,col,'xXyYZ',.35,.6); coin(mat,r,u,v-.36,v-.10,l*.86,l,s*.72,s*.95,col); coin(mat,r,u,v-h,v-.36,l*.66,l*.86,s*.30,s*.72,col)
def disque(mat,r,u,v,rad,ep=.05,col=PTC,w=0.,n=24,k=.35):
    t=np.linspace(0,2*math.pi,n+1); Q=[r.p(u,v,w+ep)]+[r.p(u+rad*math.cos(x),v+rad*math.sin(x),w+ep) for x in t]; Q=A(Q); T=np.vstack([[.1,.09],np.stack([.1+np.cos(t)*rad*k*.2,.09+np.sin(t)*rad*k*.2],1)]); F=[(0,i+1,i+2) for i in range(n)]; G.add(mat,Q,np.tile(r.W,(len(Q),1)),T,col,Q+r.W*.02,F)
    Q=[];N=[];F=[]
    for x in t:
        d=r.U*math.cos(x)+Y*math.sin(x)
        for z in(0,ep): Q.append(r.p(u+rad*math.cos(x),v+rad*math.sin(x),w+z)); N.append(d)
    for i in range(n): q=2*i; F+=[(q,q+2,q+3),(q,q+3,q+1)]
    Q=A(Q);N=A(N); G.add(mat,Q,N,np.stack([np.repeat(t*.1,2),np.tile([.05,.09],n+1)],1),col,Q+N*.02,F)
def anneau(mat,r,u,v,r0,r1,ep=.05,col=PTC,w=0.,n=24):
    t=np.linspace(0,2*math.pi,n+1); pts=lambda R_,z: A([r.p(u+R_*math.cos(x),v+R_*math.sin(x),w+z) for x in t])
    for R0,R1,z0,z1,nn in((r1,r1,0,ep,1),(r0,r1,ep,ep,0),(r0,r0,ep,0,-1)):
        P0,P1=pts(R0,z0),pts(R1,z1); Q=np.empty((2*(n+1),3)); Q[::2]=P0;Q[1::2]=P1; N=np.tile(r.W,(2*(n+1),1)) if nn==0 else np.repeat(A([(r.U*math.cos(x)+Y*math.sin(x))*nn for x in t]),2,0); F=[]
        for i in range(n): q=2*i; F+=[(q,q+2,q+3),(q,q+3,q+1)]
        G.add(mat,Q,N,np.stack([np.repeat(t*.1,2),np.tile([.05,.09],n+1)],1),col,Q+N*.02+r.W*.01,F)
def pile(r,u,H,l=.75,s=.18,ch=.74,mat='taille',col=PT,imp=True):
    """pilastre de pierre : socle blanc mouluré, fût appareillé, imposte, ressaut de corniche"""
    r.bx(mat,u,H/2-.3,s/2,l,H-.6,s,col,'xXZ',.35,.45); r.bx(mat,u,.30,s/2+.05,l+.14,.60,s+.10,PTB,'xXYZ',.35,.5); coin(mat,r,u,.60,.74,l+.14,l+.01,s+.10,s+.005,PTB)
    if imp: v=H*ch; coin(mat,r,u,v-.30,v-.16,l+.01,l+.10,s+.01,s+.07,PTC); r.bx(mat,u,v-.08,(s+.10)/2,l+.16,.16,s+.10,PTC,'xXyYZ',.35,.6)
    for q,(dl,ds,hh,dy) in enumerate(((.10,.05,.07,-.62),(.16,.10,.18,-.49),(.30,.20,.20,-.30),(.42,.28,.20,-.10))): r.bx(mat,u,H+dy,(s+ds)/2,l+dl,hh,s+ds,PTC,'xXyYZ',.35,.6)
def lambris(r,a,b,h=1.55,banc=True,col=CHENE,w=0.,n=None):
    """lambris de chêne à panneaux, avec son banc"""
    l=b-a; c=(a+b)/2; f=tuple(x*.86 for x in col); n=n or max(2,round(l/.42)); G.grid('bois',r.p(a,0 if not banc else .42,w+.03),r.p(b,0 if not banc else .42,w+.03),r.p(b,h,w+.03),r.p(a,h,w+.03),max(1,int(l/.5)),3,(0,0,l*.6,h*.6),f); r.bx('bois',c,h-.03,w+.09,l,.07,.18,col,'xXyYZ',.6,.5); r.bx('bois',c,h-.12,w+.06,l,.12,.10,col,'xXyZ',.6,.5); y0=.50 if banc else .12
    r.bx('bois',c,y0+.05,w+.05,l,.12,.07,col,'xXyYZ',.6,.5)
    for k in range(n+1): r.bx('bois',a+l*k/n,(y0+h)/2,w+.04,.09,h-y0,.045,col,'xXZ',.6,.6)
    if banc: r.bx('bois',c,.47,w+.23,l,.055,.44,tuple(x*1.15 for x in col),'xXyYZ',.6,.5); [r.bx('bois',a+l*t,.23,w+.17,.06,.46,.26,f,'xXZ',.6,.6) for t in(.12,.5,.88)]
def toile_arc(r,a,b,v0,ys,f,uv,w=.0,mat='tableau',col=(1,1,1,0.)):
    """toile cintrée : l'image est cadrée sur tout le rectangle, l'arc coupe les coins"""
    H=ys+f-v0; UU=lambda u,v:(uv[0]+(uv[2]-uv[0])*(u-a)/(b-a),uv[1]+(uv[3]-uv[1])*(v-v0)/H); G.grid(mat,r.p(a,v0,w),r.p(b,v0,w),r.p(b,ys,w),r.p(a,ys,w),max(1,int((b-a)/.45)),max(1,int((ys-v0)/.45)),(*UU(a,v0),*UU(b,ys)),col)
    ua,va,t,_=arc(a,b,ys,f,16); Q=[];T=[];F=[]
    for u,v in zip(ua,va): Q+=[r.p(u,ys,w),r.p(u,v,w)]; T+=[UU(u,ys),UU(u,v)]
    for i in range(16): q=2*i; F+=[(q,q+2,q+3),(q,q+3,q+1)]
    Q=A(Q); G.add(mat,Q,np.tile(r.W,(len(Q),1)),A(T),col,Q+r.W*.02,F)
_LT={}
def lettres(r,uc,v,h,txt,mat='dore',col=(.80,.58,.24),w=.0,ep=.02,font='oswald-600-normal',esp=.12):
    """inscription en relief, centrée en uc, capitales de hauteur h"""
    from matplotlib.textpath import TextPath; from matplotlib.font_manager import FontProperties; import mapbox_earcut as ec; from shapely.geometry import Polygon
    fp=FontProperties(fname=f'./fonts/{font}.ttf'); hc=TextPath((0,0),'H',size=100,prop=fp).get_extents().height; k=h/hc; pos=0; L=[]
    for c in txt:
        if c==' ': pos+=h*.42+esp*h; continue
        tp=TextPath((0,0),c,size=100,prop=fp); L.append((pos,tp)); pos+=tp.get_extents().x1*k+esp*h
    x0=uc-(pos-esp*h)/2
    for p0,tp in L:
        PL=[np.asarray(q)[:-1]*k for q in tp.to_polygons(closed_only=True) if len(q)>3]; PL=[q for q in PL if len(q)>2]; po=[Polygon(q) for q in PL]; ext=[i for i in range(len(PL)) if sum(po[j].area>po[i].area and po[j].contains(po[i].representative_point()) for j in range(len(PL)) if j!=i)%2==0]
        for i in ext:
            tr=[j for j in range(len(PL)) if j!=i and j not in ext and po[i].contains(po[j].representative_point())]; RG=[PL[i]]+[PL[j] for j in tr]; V2=np.vstack(RG); I=ec.triangulate_float64(V2,np.cumsum([len(q) for q in RG]).astype(np.uint32)).reshape(-1,3); Q=A([r.p(x0+p0+a,v+b,w+ep) for a,b in V2]); F=[]
            for t in I: a,b,c=Q[t]; F.append(tuple(t) if np.cross(b-a,c-a)@r.W>0 else (t[0],t[2],t[1]))
            G.add(mat,Q,np.tile(r.W,(len(Q),1)),V2*.35+[.1,.05],col,Q+r.W*.02,F)
            for q in RG:                                             # tranches
                ar=sum(q[z][0]*q[(z+1)%len(q)][1]-q[(z+1)%len(q)][0]*q[z][1] for z in range(len(q))); q=q if (ar>0)==(q is PL[i]) else q[::-1]
                for z in range(len(q)): a,b=q[z],q[(z+1)%len(q)]; G.grid(mat,r.p(x0+p0+a[0],v+a[1],w),r.p(x0+p0+b[0],v+b[1],w),r.p(x0+p0+b[0],v+b[1],w+ep),r.p(x0+p0+a[0],v+a[1],w+ep),1,1,(.1,.05,.12,.07),tuple(x*.8 for x in col[:3]))
def cables(pts,pas=1.7):                                             # potelets d'inox et câble fin du hall Gromaire
    IN=(.62,.63,.64); prev=None
    for a,b in zip(pts[:-1],pts[1:]):
        a,b=np.asarray(a,float),np.asarray(b,float); n=max(1,round(np.linalg.norm(b-a)/pas)); L=[a+(b-a)*k/n for k in range(n+1)]
        for i,q in enumerate(L):
            if not(i==0 and prev is not None): G.lathe('metal',q,[(.11,0),(.11,.012),(.022,.02),(.022,.90),(.028,.91),(.028,.97),(0,.975)],10,IN)
            if i:
                for h in(.93,): G.tube('metal',[L[i-1]+Y*h,(L[i-1]+q)/2+Y*(h-.03),q+Y*h],.006,4,IN)
        prev=b
