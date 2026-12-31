# Ambulance : carrosserie lissée par champ de distance, habillage par projection (flancs, avant, arrière, toit)
import numpy as np, math, json, pickle
from skimage import measure
import fast_simplification as fs
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from geo import *
# repère : x largeur, y hauteur, z longueur (avant = +z). Dimensions en mètres
def poly(p,x,y):                                                    # distance signée à un polygone
    p=np.array(p,float); d=np.full(x.shape,1e9); s=np.ones(x.shape)
    for i in range(len(p)):
        a,b=p[i],p[i-1]; ex,ey=b-a; wx,wy=x-a[0],y-a[1]; t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1); d=np.minimum(d,(wx-ex*t)**2+(wy-ey*t)**2)
        c1=y>=a[1];c2=y<b[1];c3=ex*wy>ey*wx; f=(c1&c2&c3)|(~c1&~c2&~c3); s=np.where(f,-s,s)
    return s*np.sqrt(d)
def smax(a,b,k): h=np.clip(.5-.5*(b-a)/k,0,1); return b*(1-h)+a*h+k*h*(1-h)
def smin(a,b,k): return -smax(-a,-b,k)
PROFIL=[(-1.92,.42),(-1.95,1.0),(-1.90,1.98),(-1.80,2.10),(.18,2.12),(.42,2.05),(1.12,1.36),(1.66,1.22),(1.90,1.02),(1.97,.72),(1.95,.42),(1.80,.34),(-1.80,.34)]
PLAN=[(-1.02,-1.93),(-1.05,-1.2),(-1.06,.4),(-1.06,1.3),(-.98,1.72),(-.70,1.97),(.70,1.97),(.98,1.72),(1.06,1.3),(1.06,.4),(1.05,-1.2),(1.02,-1.93)]
FACE=[(-1.03,.34),(-1.07,.75),(-1.06,1.15),(-.93,2.0),(-.80,2.13),(.80,2.13),(.93,2.0),(1.06,1.15),(1.07,.75),(1.03,.34)]
RZ,RR=(1.24,-1.22),.46
def sdf(x,y,z):
    a=poly(PROFIL,z,y)-.05; b=poly(PLAN,x,z)-.03; c=poly(FACE,x,y)-.03; d=smax(smax(a,b,.17),c,.15)
    d=smin(d,smax(np.maximum(np.abs(y-.86)-.05,np.maximum(np.abs(x)-1.075,np.abs(z)-1.2)),d-.05,.03),.05)      # baguette latérale
    for rz in RZ:                                                   # élargisseurs puis passages de roue
        r=np.hypot(y-.50,z-rz); d=smin(d,np.maximum(np.maximum(np.abs(r-.60)-.05,np.abs(np.abs(x)-.96)-.135),.33-y),.05); d=smax(d,-np.maximum(r-.555,.62-np.abs(x)),.03)
    return d
def coque(n=.032):
    X=np.arange(-1.3,1.3,n);Yv=np.arange(.15,2.4,n);Z=np.arange(-2.2,2.2,n); g=np.meshgrid(X,Yv,Z,indexing='ij'); v=sdf(*g); V,F,_,_=measure.marching_cubes(v,0,spacing=(n,)*3); V+=np.array([X[0],Yv[0],Z[0]]); return V,F
def grad(P,e=.004):
    G_=[]
    for k in range(3): d=np.zeros(3); d[k]=e; a=P+d;b=P-d; G_.append(sdf(a[:,0],a[:,1],a[:,2])-sdf(b[:,0],b[:,1],b[:,2]))
    G_=np.stack(G_,1); return G_/(np.linalg.norm(G_,axis=1,keepdims=True)+1e-9)
# ---- habillage 2048 : flanc G et D partagent un dessin, avant, arrière, toit
PX=440.                                                             # pixels par mètre
Z_={'flanc':(0,0,1840,1010),'avant':(0,1020,1010,1010),'arriere':(1020,1020,1010,1010),'toit':(1850,0,198,1010)}
def pf(z,y): return ((z+2.09)*PX,(2.30-y)*PX)
def pa(x,y): return ((x+1.148)*PX,1020+(2.30-y)*PX)
def pr(x,y): return (1020+(x+1.148)*PX,1020+(2.30-y)*PX)
def dessin(U=2):
    W=2048*U; L={k:Image.new('L',(W,W),v) for k,v in dict(h=128,verre=0,acc=0,noir=0,rouge=0,blanc=0,cat=0,feuR=0,feuO=0,phare=0,chrome=0).items()}; D={k:ImageDraw.Draw(v) for k,v in L.items()}
    S=lambda pts: [(a*U,b*U) for a,b in pts]
    def pg(k,P,pts,v=255): D[k].polygon(S([P(*q) for q in pts]),fill=v)
    def ln(k,P,pts,w,v=255,ferme=False): q=S([P(*q) for q in pts]); D[k].line(q+([q[0],q[1]] if ferme else []),fill=v,width=int(w*PX*U),joint='curve')
    def rr(k,P,a,b,r,v=255): (x0,y0),(x1,y1)=S([P(*a),P(*b)]); D[k].rounded_rectangle((min(x0,x1),min(y0,y1),max(x0,x1),max(y0,y1)),r*PX*U,fill=v)
    J=60                                                            # joints de carrosserie
    # flanc : vitre de porte, baie de custode, joints, bandes
    vit=[(.12,1.90),(.36,1.88),(1.02,1.30),(.98,1.24),(.12,1.24)]; pg('verre',pf,vit); ln('noir',pf,vit,.035,255,True); ln('h',pf,vit,.02,80,True)
    rr('verre',pf,(-1.42,1.88),(-.42,1.42),.07); (x0,y0),(x1,y1)=S([pf(-1.42,1.88),pf(-.42,1.42)]); D['noir'].rounded_rectangle((x0-14*U,y0-14*U,x1+14*U,y1+14*U),40*U,outline=255,width=14*U)
    ln('h',pf,[(.04,2.0),(.04,.62)],.014,J); ln('h',pf,[(.04,1.98),(.40,1.96),(1.10,1.31),(1.08,.95),(.80,.62),(.62,.55),(.04,.55)],.014,J); ln('h',pf,[(-.30,2.02),(-.30,.55)],.013,J); ln('h',pf,[(-1.52,2.02),(-1.52,1.12)],.013,J); ln('h',pf,[(-1.52,2.02),(.04,2.02)],.013,J); ln('h',pf,[(-.30,.52),(-.62,.52)],.013,J)
    for z in(.16,-.42): rr('noir',pf,(z,1.13),(z+.19,1.085),.02); rr('h',pf,(z,1.13),(z+.19,1.085),.02,190)
    ln('h',pf,[(-1.62,1.985),(-.32,1.985)],.02,70)
    pg('acc',pf,[(-2.1,1.12),(-.2,1.12),(.28,.98),(2.05,.98),(2.05,.90),(.24,.90),(-.24,1.04),(-2.1,1.04)]); pg('acc',pf,[(-2.1,.99),(-.28,.99),(.20,.86),(2.05,.86),(2.05,.835),(.18,.835),(-.30,.955),(-2.1,.955)])
    for k in range(24):                                             # damier haute visibilité au-dessus du bas de caisse
        z=-2.1+k*.17; pg('cat' if k%2 else 'acc',pf,[(z,.80),(z+.17,.80),(z+.17,.66),(z,.66)])
    rr('noir',pf,(-2.08,.50),(2.05,.30),.01)
    for rz in RZ: (a,b)=S([pf(rz,.50)])[0]; r=.665*PX*U; D['noir'].ellipse((a-r,b-r,a+r,b+r),fill=255); r=.66*PX*U; D['h'].ellipse((a-r-4*U,b-r-4*U,a+r+4*U,b+r+4*U),outline=J,width=6*U); ln('h',pf,[(-2.05,.51),(2.05,.51)],.012,J)
    F=lambda n,s: ImageFont.truetype(f'fonts/{n}.ttf',int(s*U)); f=F('oswald-600-normal',98)
    tx=Image.new('L',(1100*U,160*U),0); d=ImageDraw.Draw(tx); d.text((8*U,4*U),'AMBULANCE',font=f,fill=255); bb=tx.getbbox(); tx=tx.crop(bb); L['tx']=tx
    # avant : pare-brise, calandre, optiques, bouclier
    pb=[(-.86,1.94),(-.80,2.0),(.80,2.0),(.86,1.94),(.97,1.35),(.90,1.30),(-.90,1.30),(-.97,1.35)]; pg('verre',pa,pb); ln('noir',pa,pb,.05,255,True)
    for s in(-1,1): ln('noir',pa,[(s*.08,1.345),(s*.70,1.40)],.018); ln('h',pa,[(s*.08,1.345),(s*.70,1.40)],.02,210)
    ln('h',pa,[(-.92,1.24),(-.72,1.02),(.72,1.02),(.92,1.24)],.014,J)
    rr('noir',pa,(-.50,.98),(.50,.74),.05); 
    for k in range(5): ln('chrome',pa,[(-.46,.945-k*.044),(.46,.945-k*.044)],.012); ln('h',pa,[(-.46,.945-k*.044),(.46,.945-k*.044)],.018,215)
    D['chrome'].ellipse(S([pa(-.09,.95),pa(.09,.77)])[0]+S([pa(-.09,.95),pa(.09,.77)])[1],fill=255); 
    for w,h in((.10,.032),(.032,.10)): rr('acc',pa,(-w/2,.86+h/2),(w/2,.86-h/2),.004)
    for s in(-1,1): 
        q=[(s*.60,1.01),(s*.92,1.10),(s*.98,1.0),(s*.94,.80),(s*.62,.78)]; pg('noir',pa,q); ln('h',pa,q,.016,70,True); 
        for x,r in((.70,.075),(.86,.062)): (a,b)=S([pa(s*x,.93)])[0]; r*=PX*U; D['phare'].ellipse((a-r,b-r,a+r,b+r),fill=255)
        ln('phare',pa,[(s*.62,.805),(s*.93,.83)],.018); (a,b)=S([pa(s*.78,.52)])[0]; r=.05*PX*U; D['noir'].ellipse((a-r*1.6,b-r*1.6,a+r*1.6,b+r*1.6),fill=255); D['phare'].ellipse((a-r,b-r,a+r,b+r),fill=150)
    rr('noir',pa,(-.62,.63),(.62,.46),.04); rr('noir',pa,(-1.1,.42),(1.1,.28),.01); ln('h',pa,[(-1.0,.69),(1.0,.69)],.014,J); rr('blanc',pa,(-.26,.61),(.26,.49),.012)
    # arrière : portes battantes, vitres, feux verticaux, chevrons
    for s in(-1,1): rr('verre',pr,(s*.10,1.86),(s*.76,1.38),.06); ln('noir',pr,[(s*.10,1.86),(s*.76,1.86),(s*.76,1.38),(s*.10,1.38)],.03,255,True); rr('noir',pr,(s*.88,1.96),(s*1.0,1.02),.03); rr('feuR',pr,(s*.895,1.94),(s*.985,1.58),.02); rr('feuO',pr,(s*.895,1.55),(s*.985,1.36),.02); rr('feuR',pr,(s*.895,1.33),(s*.985,1.05),.02)
    ln('h',pr,[(0,2.02),(0,.62)],.018,J-20); ln('h',pr,[(-.84,2.04),(.84,2.04),(.84,.62),(-.84,.62)],.014,J,True); rr('noir',pr,(-.04,1.20),(.10,1.12),.02)
    for lay,o in(('rouge',0),('cat',.105)):                         # chevrons rétro-réfléchissants, rognés au panneau
        t=Image.new('L',(W,W),0); d=ImageDraw.Draw(t)
        for k in range(-3,12):
            for s in(-1,1): a=k*.21+o; d.polygon(S([pr(s*a,1.02),pr(s*(a+.105),1.02),pr(s*(a+.105-.36),.66),pr(s*(a-.36),.66)]),fill=255)
            m=Image.new('L',(W,W),0); q=ImageDraw.Draw(m)
        for s in(-1,1):
            t=Image.new('L',(W,W),0); d=ImageDraw.Draw(t)
            for k in range(-3,12): a=k*.21+o; d.polygon(S([pr(s*a,1.02),pr(s*(a+.105),1.02),pr(s*(a+.105-.36),.66),pr(s*(a-.36),.66)]),fill=255)
            (x0,y0),(x1,y1)=S([pr(0,1.02),pr(s*.82,.66)]); r=(int(min(x0,x1)),int(y0),int(max(x0,x1)),int(y1)); L[lay].paste(t.crop(r),r[:2])
    rr('noir',pr,(-1.1,.60),(1.1,.28),.02); rr('blanc',pr,(-.26,.58),(.26,.46),.012)
    return L,U
def cartes():
    L,U=dessin(); W=2048*U; A_=lambda k: np.asarray(L[k],np.float32)/255.
    tx=L.pop('tx'); 
    def pose(cx,cy,w,mir=False,lay='acc'): t=tx.transpose(Image.FLIP_LEFT_RIGHT) if mir else tx; s=w*U/t.width; t=t.resize((int(w*U),int(t.height*s))); L[lay].paste(255,(int(cx*U-t.width/2),int(cy*U-t.height/2)),t)
    pose(900,946,560); pose(*pa(0,1.155),390,True); pose(*pr(0,1.285),330,True)
    c=np.zeros((W,W,3),np.float32); c[:]=(.80,.81,.80)
    def met(k,col): 
        a=A_(k)[...,None]; c[:]=c*(1-a)+np.array(col,np.float32)*a
    met('cat',(.86,.93,.12)); met('rouge',(.62,.03,.03)); met('blanc',(.85,.85,.82)); met('noir',(.018,.019,.021)); met('chrome',(.75,.76,.78)); met('verre',(.012,.016,.02)); met('feuR',(.35,.01,.01)); met('feuO',(.45,.16,.01)); met('phare',(.8,.8,.78))
    acc=A_('acc')*(1-A_('noir'))*(1-A_('verre')); 
    ru=.32*np.ones((W,W),np.float32); 
    for k,v in(('noir',.55),('verre',.04),('cat',.38),('chrome',.12),('phare',.08),('feuR',.12)): ru=ru*(1-A_(k))+v*A_(k)
    me=A_('chrome')*.95; e=np.stack([np.maximum(A_('feuR'),0),A_('phare'),A_('feuO')],-1)
    H=np.asarray(L['h'].filter(ImageFilter.GaussianBlur(1.6*U)),np.float32)/255.; H=H+A_('verre')*-.10; H=np.asarray(Image.fromarray(H).resize((2048,2048),Image.BOX)); gx=np.gradient(H,axis=1)*7;gy=np.gradient(H,axis=0)*7; n=np.stack([-gx,gy,np.ones_like(gx)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    red=lambda a: np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).resize((2048,2048),Image.LANCZOS))
    srgb=np.where(c<=.0031308,c*12.92,1.055*np.power(np.maximum(c,1e-6),1/2.4)-.055)
    Image.fromarray(red(srgb)).save('amb_c.png'); Image.fromarray(np.dstack([red(acc),red(ru),red(me)])).save('amb_p.png'); Image.fromarray(red(e)).save('amb_e.png'); Image.fromarray(((n*.5+.5)*255).astype('uint8')).save('amb_n.png')
def habille(V,F):
    """découpe la coque par direction dominante et projette l'habillage"""
    P=V[F]; fn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12; n=np.abs(fn); ce=P.mean(1)
    sm=grad(ce); av=(sm[:,2]>.22)&(np.abs(sm[:,0])<.80)&(ce[:,2]>.2)&(np.abs(ce[:,0])<np.where(ce[:,1]>1.28,.985,1.03))&(sm[:,2]>np.abs(sm[:,0])*.62); ar=(fn[:,2]<-.55); z=np.where(av,1,np.where(ar,2,np.where((n[:,1]>n[:,0]),3,0))); OP=[];ON=[];OT=[];OF=[];k=0
    rr=np.min([np.hypot(ce[:,1]-.50,ce[:,2]-q) for q in RZ],0); z=np.where((rr<.668)&(np.abs(ce[:,0])>.6)&(z!=0)|((rr<.60)&(np.abs(ce[:,0])<1.06)),4,z)   # passages de roue : plastique noir
    for r in range(5):
        f=F[z==r]; u,inv=np.unique(f,return_inverse=True); p=V[u]; q=np.stack([pf(p[:,2],p[:,1]),pa(p[:,0],p[:,1]),pr(p[:,0],p[:,1])][r],1) if r<3 else np.stack([1870+(p[:,0]+1.1)*70,30+(p[:,2]+2.1)*200],1) if r==3 else np.tile([[pf(0,.4)[0],pf(0,.4)[1]]],(len(p),1)); OP.append(p);ON.append(grad(p));OT.append(np.stack([q[:,0]/2048,1-q[:,1]/2048],1));OF.append(inv.reshape(-1,3)+k);k+=len(u)
    for sx in(-1,1):                                                # inscription AMBULANCE lisible des deux côtés
        nu,nv=10,3; U,Q=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1)); U,Q=U.ravel(),Q.ravel(); z=(-1.03-.60+1.20*U) if sx<0 else (-1.03+.60-1.20*U); p=np.stack([np.full_like(z,sx*1.0),1.275-.115+.23*Q,z],1)
        for _ in range(8): p[:,0]-=sx*sdf(p[:,0],p[:,1],p[:,2])*1.0
        g=grad(p); p=p+g*.006; OP.append(p);ON.append(g);OT.append(np.stack([(900-1.2*560/2/1.13+U*1.2*560/1.13)/2048,1-(946+58-116*Q)/2048],1)); F2=[]
        for j in range(nv):
            for i in range(nu): q=j*(nu+1)+i; F2+=[(q,q+1,q+nu+2),(q,q+nu+2,q+nu+1)]
        OF.append(np.array(F2)+k); k+=len(p)
    return map(np.concatenate,(OP,ON,OT,OF))
def roue():
    g=Geo(); X=A([1.,0,0]); prof=[(.245,-.17),(.30,-.185),(.40,-.18),(.445,-.155),(.462,-.10),(.466,-.05),(.460,-.045),(.460,-.02),(.466,-.015),(.466,.015),(.460,.02),(.460,.045),(.466,.05),(.462,.10),(.445,.155),(.40,.18),(.30,.185),(.245,.17)]
    def lat(mat,pr,n,col):                                           # révolution autour de l'axe x
        q=Geo(); q.lathe(mat,(0,0,0),pr,n,col); b=q.fin().m[(mat,0)]; R=np.array([[0,1,0],[-1,0,0],[0,0,1.]]); g.add(mat,b['P']@R.T,b['N']@R.T,b['T'],b['C'],b['P']@R.T,b['F'])
    lat('d',prof,30,(.017,.017,.018,.86)); lat('d',[(.245,.165),(.262,.18),(.25,.12),(.235,.10),(.235,-.10),(.262,-.18)][::1],30,(.62,.63,.65,.22)); lat('d',[(0,.11),(.045,.11),(.055,.09),(.055,.03),(.19,.02),(.19,-.02)][::-1],20,(.30,.30,.31,.35))
    for k in range(5):
        a=2*math.pi*k/5; r=A([0,math.cos(a),math.sin(a)]); t=A([0,-math.sin(a),math.cos(a)])
        for s in(-.33,.33): e=nrm(r+t*s*.35); g.tube('d',[X*.10+r*.03+t*s*.05,X*.125+e*.12,X*.115+e*.19,X*.10+e*.25],[.030,.024,.024,.030],6,(.66,.67,.69,.2))
    for s in(-1,1): g.lathe('d',(0,0,0),[(0,0)]*2,3,(0,0,0)) if 0 else None
    return g
def details():
    """pièces rapportées : rampe lumineuse, rétroviseurs, optiques, marchepied, antenne"""
    g=Geo(); X,Yv,Z=A([1.,0,0]),Y,A([0,0,1.]); N=(.018,.019,.021,.45); CH=(.7,.71,.73,.15)
    g.box('d',(0,2.185,-.10),X,Yv,Z,1.42,.05,.30,N); g.box('d',(0,2.245,-.10),X,Yv,Z,.24,.10,.27,(.75,.76,.76,.3))
    for s in(-1,1):
        for k in range(3): x=s*(.23+k*.185); g.box('bleu',(x,2.25,-.10),X,Yv,Z,.165,.095,.27,(.02,.14,1.,.2 if (k%2)==0 else .8)); 
        g.box('d',(s*.60,2.17,-.1),X,Yv,Z,.05,.06,.34,N)
        # rétroviseurs
        g.tube('d',[A([s*1.0,1.30,.86]),A([s*1.16,1.33,.90])],.028,6,N); o=A([s*1.23,1.44,.92]); R=[(0,-.17),(.07,-.165),(.095,-.12),(.10,0),(.095,.12),(.07,.165),(0,.17)]; q=Geo(); q.lathe('d',(0,0,0),R,12,N); b=q.fin().m[('d',0)]; g.add('d',b['P']*A([1.,1.,.62])+o,b['N'],b['T'],b['C'],b['P'],b['F']); g.grid('d',o+A([s*.075,-.13,-.066])*1.,o+A([-s*.075,-.13,-.066]),o+A([-s*.075,.13,-.066]),o+A([s*.075,.13,-.066]),1,1,(0,0,1,1),(.6,.62,.65,.03)) if s<0 else g.grid('d',o+A([s*.075,-.13,-.066]),o+A([-s*.075,-.13,-.066]),o+A([-s*.075,.13,-.066]),o+A([s*.075,.13,-.066]),1,1,(0,0,1,1),(.6,.62,.65,.03))
        g.box('d',(s*.98,.36,0),X,Yv,Z,.18,.06,1.25,(.10,.10,.105,.5)); g.box('bleu',(s*.33,1.09,1.875),X,Yv,Z,.12,.045,.05,(.02,.14,1.,.8 if s>0 else .2))
        g.tube('d',[A([s*.62,.36,-1.80]),A([s*.62,.34,-2.03])],.045,10,CH)
    g.box('d',(0,.43,-2.0),X,Yv,Z,1.7,.10,.14,(.08,.08,.085,.5)); g.tube('d',[A([.55,2.12,-1.5]),A([.55,2.62,-1.72])],[.008,.004],4,N)
    g.box('d',(0,.40,0),X,Yv,Z,1.5,.16,3.3,N,'xXzZy')
    return g
if __name__=='__main__':
    V,F=coque(); print('brut',len(V),len(F)); v2,f2=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=15000); V=v2.astype(float)
    for _ in range(3): d=sdf(V[:,0],V[:,1],V[:,2]); V=V-grad(V)*d[:,None]
    fn=np.cross(V[f2[:,1]]-V[f2[:,0]],V[f2[:,2]]-V[f2[:,0]]); g=grad(V[f2].mean(1)); 
    if (fn*g).sum()<0: f2=f2[:,::-1]
    P,N,T,F=habille(V,f2); cartes(); r=roue().fin(); d=details().fin(); print('coque',len(P),len(F),'roue',len(r.m[('d',0)]['P']),'details',{k:len(b['P']) for k,b in d.m.items()})
    pickle.dump(dict(coque=(P,N,T,F),roue=r.m,details=d.m,RZ=RZ,voie=.90,ry=.466),open('voiture.pkl','wb'))
