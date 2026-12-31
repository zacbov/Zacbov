# Statues et sculptures modelées par volumes (champs de distance) d'après les photos : hall des étudiants, cour d'honneur, hall Gromaire -> ajoutées à fac/objets.pkl
import numpy as np, math, pickle, sys, os
from skimage import measure
from scipy import ndimage as nd
from scipy.spatial import cKDTree
import fast_simplification as fs
A=np.array
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def caps(p,pts,rad,k=.03):                                          # chaîne de tronçons arrondis, rayon variable
    d=None
    for a,b,ra,rb in zip(pts[:-1],pts[1:],rad[:-1],rad[1:]):
        a,b=A(a,float),A(b,float); ab=b-a; t=np.clip(((p-a)@ab)/(ab@ab),0,1); e=np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t); d=e if d is None else smin(d,e,k)
    return d
def ell(p,c,r):
    q=(p-A(c,float))/A(r,float); l=np.linalg.norm(q,axis=-1); return (l-1)*min(r)
def boite(p,c,b,r=.01,ry=0.,rx=0.):
    q=p-A(c,float)
    if ry: co,s=math.cos(ry),math.sin(ry); q=np.stack([q[...,0]*co-q[...,2]*s,q[...,1],q[...,0]*s+q[...,2]*co],-1)
    if rx: co,s=math.cos(rx),math.sin(rx); q=np.stack([q[...,0],q[...,1]*co-q[...,2]*s,q[...,1]*s+q[...,2]*co],-1)
    q=np.abs(q)-(A(b,float)-r); return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def tete(nom,cut):                                                  # tête d'un buste numérisé (haute définition), coupée au cou, en mètres, posée à l'origine
    f=f'../fac/obj/tete_{nom}.npz'
    if not os.path.exists(f):
        import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath('../fac/obj/'+nom+'.glb')); bpy.context.view_layer.update(); V=[];N=[]
        for o in bpy.data.objects:
            if o.type!='MESH': continue
            me=o.data; v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); n=np.empty(len(me.vertices)*3); me.vertices.foreach_get('normal',n); M=np.array(o.matrix_world); V.append(v.reshape(-1,3)@M[:3,:3].T+M[:3,3]); N.append(n.reshape(-1,3)@M[:3,:3].T)
        V=np.concatenate(V);N=np.concatenate(N); V=np.stack([V[:,0],V[:,2],-V[:,1]],1);N=np.stack([N[:,0],N[:,2],-N[:,1]],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; np.savez(f,V=V,N=N)
    d=np.load(f); V,N=d['V'],d['N']; y=V[:,1]; h=y.max()-y.min(); m=y>y.min()+h*cut; V=V[m];N=N[m]; H=V[:,1].max()-V[:,1].min(); c=(V[V[:,1]>V[:,1].max()-H*.6]); c=(c.max(0)+c.min(0))/2; V=(V-A([c[0],V[:,1].min(),c[2]]))/H; return cKDTree(V),V,N
def sd_tete(p,T,pos,ht,ry=0.,rx=0.):                                # champ de distance d'une tête (nuage orienté)
    K,V,N=T; q=(p-A(pos,float))/ht
    if ry: co,s=math.cos(ry),math.sin(ry); q=np.stack([q[...,0]*co-q[...,2]*s,q[...,1],q[...,0]*s+q[...,2]*co],-1)
    if rx: co,s=math.cos(rx),math.sin(rx); q=np.stack([q[...,0],q[...,1]*co+q[...,2]*s,-q[...,1]*s+q[...,2]*co],-1)
    o=np.full(q.shape[:-1],.6); m=(np.abs(q[...,0])<.75)&(q[...,1]>-.25)&(q[...,1]<1.2)&(np.abs(q[...,2])<.75); Q=q[m]; d,i=K.query(Q,k=6,workers=2); s=(np.einsum('ijk,ijk->ij',Q[:,None]-V[i],N[i])).mean(1); r=np.where(s>0,1,-1)*d[:,0]; ra=np.hypot(Q[:,0],Q[:,2]+.03); r=np.maximum(r,np.where(Q[:,1]<.34,ra-np.interp(Q[:,1],[0,.10,.22,.34],[.20,.215,.26,.42]),-1)); r=np.maximum(r,.03-Q[:,1]); o[m]=r; return o*ht
def robe(p,Y,RX,RZ,CZ=None,CX=None,A_=None,ph=0.,nk=(9,14,23),tw=.6,ouv=0.):
    """robe à plis : rayons et centre selon la hauteur, plis plus profonds vers le bas"""
    y=p[...,1]; rx=np.interp(y,Y,RX); rz=np.interp(y,Y,RZ); cz=np.interp(y,Y,CZ) if CZ else 0; cx=np.interp(y,Y,CX) if CX else 0; x=p[...,0]-cx; z=p[...,2]-cz; th=np.arctan2(x/rx,z/rz)
    a=np.interp(y,Y,A_) if A_ else .03; f=lambda n,q: 1-2*np.abs(np.sin(n*th/2+q))**1.5
    pl=.55*f(nk[0],ph+tw*y)+.30*f(nk[1],ph*2.3-tw*1.5*y)+.15*f(nk[2],ph*4.1+tw*.7*y); l=np.hypot(x/rx,z/rz); d=(l-1-a*pl)*np.minimum(rx,rz)
    return np.maximum(np.maximum(d*.8,Y[0]-y),y-Y[-1])
def main_(p,o,d,up,s=1.,plie=.4):                                    # main simple : paume et quatre doigts
    o,d,up=A(o,float),A(d,float),A(up,float); d/=np.linalg.norm(d); w=np.cross(d,up); w/=np.linalg.norm(w); n=np.cross(w,d); r=caps(p,[o,o+d*.085*s],[.036*s,.040*s])
    for k in range(4): b=o+d*.085*s+w*(k-1.5)*.021*s; e=b+d*.045*s-n*plie*.02*s; r=smin(r,caps(p,[b,e,e+d*.035*s*(1-plie)-n*plie*.04*s],[.0125*s,.0115*s,.009*s],.008),.010)
    return smin(r,caps(p,[o+d*.02*s-w*.03*s,o+d*.075*s-w*.062*s,o+d*.11*s-w*.06*s],[.015*s,.0135*s,.010*s],.008),.012)
def mailler(f,box,n,nt,sm=.5):
    (x0,y0,z0),(x1,y1,z1)=box; X,Yv,Z=[np.arange(a,b,n) for a,b in((x0,x1),(y0,y1),(z0,z1))]; g=np.stack(np.meshgrid(X,Yv,Z,indexing='ij'),-1); v=f(g).astype(np.float32); v=nd.gaussian_filter(v,sm); V,F,_,_=measure.marching_cubes(v,0,spacing=(n,)*3); V=V+A([x0,y0,z0]); lab=None
    v2,f2=V.astype(np.float32),F.astype(np.int32)[:,::-1]
    for ag in(3,5,7,8,9): 
        if len(f2)>nt*1.05: v2,f2=fs.simplify(np.ascontiguousarray(v2),np.ascontiguousarray(f2,np.int32),target_count=nt,agg=ag)
    v2=np.asarray(v2,float); fn=np.cross(v2[f2[:,1]]-v2[f2[:,0]],v2[f2[:,2]]-v2[f2[:,0]]); vol=(v2[f2[:,0]]*fn).sum()/6
    if vol<0: f2=f2[:,::-1]; fn=-fn
    N=np.zeros_like(v2); [np.add.at(N,f2[:,i],fn) for i in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; print(len(V),'->',len(v2),len(f2),v2.min(0).round(2),v2.max(0).round(2),flush=True); return dict(V=v2,N=N,F=np.asarray(f2),C=np.full((len(v2),3),.75))
RH=lambda: tete('6a08e517',.50); MA=lambda: tete('a7e0a77f',.66)
def socle(p,h=.14,b=.36): return boite(p,(0,h/2,0),(b,h/2,b*.92),.012)
def pli(a): return 1-2*np.abs(np.sin(a/2))**1.4
def toge_a(p):                                                      # professeur en robe, une main ramenée sur la poitrine, l'autre bras le long du corps
    p=p-A([0,.14,0]); y=p[...,1]
    d=robe(p,[0,.25,.7,1.05,1.35,1.52,1.60],[.31,.285,.245,.235,.255,.20,.10],[.27,.25,.215,.20,.19,.155,.09],[0,0,0,.0,-.01,-.02,-.01],None,[.115,.10,.07,.045,.02,.0,0],.4)
    s1=caps(p,[(-.21,1.43,-.02),(-.30,1.14,.0),(-.27,.86,.10)],[.105,.125,.175],.05); s1=smax(s1,-(p-A([-.27,.80,.12]))@A([.05,.93,-.36]),.02); pl=.020*pli(38*p[...,0]+22*p[...,2]+6*y); d=smin(d,s1+pl,.05); d=smin(d,main_(p,(-.26,.80,.14),(.05,-.85,.35),(0,.3,1)),.02)
    s2=caps(p,[(.21,1.43,-.02),(.33,1.18,.06),(.20,1.24,.20)],[.105,.115,.13],.05); s2=smin(s2,caps(p,[(.32,1.12,.08),(.29,.92,.10)],[.11,.055],.06),.08); d=smin(d,s2+pl,.05); d=smin(d,main_(p,(.13,1.27,.24),(-.75,.45,.12),(0,.2,1),1.,.9),.02)
    d=smin(d,caps(p,[(-.13,1.56,.02),(0,1.50,.13),(.13,1.56,.02)],[.05,.045,.05],.03),.03); d=smin(d,ell(p,(-.1,.03,.24),(.07,.05,.11)),.03); d=smin(d,ell(p,(.09,.03,.22),(.07,.05,.11)),.03)
    d=smin(d,caps(p,[(0,1.50,-.01),(0,1.64,.02)],[.085,.075]),.03); return np.minimum(d,socle(p+A([0,.14,0])))
def toge_b(p):                                                      # orateur drapé à l'antique, bras croisés sous le manteau
    p=p-A([0,.14,0]); y=p[...,1]
    d=robe(p,[0,.25,.7,1.05,1.35,1.52,1.60],[.29,.27,.25,.25,.265,.20,.10],[.25,.235,.21,.21,.20,.155,.09],[0,0,0,.01,.0,-.02,-.01],None,[.10,.10,.075,.05,.02,.0,0],1.7,(8,13,21),-.8)
    pl=.022*pli(34*(p[...,1]*.8+p[...,0]*.6)+9*p[...,2])
    m=caps(p,[(.20,1.45,-.02),(.32,1.14,.06),(.02,1.02,.25),(-.12,1.05,.24)],[.115,.125,.10,.085],.06); d=smin(d,m+pl,.05)
    m=caps(p,[(-.21,1.43,-.02),(-.31,1.12,.05),(-.05,1.10,.24),(.10,1.09,.25)],[.105,.10,.07,.06],.05); d=smin(d,m+pl*.6,.04); d=smin(d,main_(p,(.09,1.10,.28),(.9,.15,.05),(0,.2,1),1.,.6),.02)
    t=boite(p,(-.02,.76,.25),(.10,.28,.03),.03,.1,.05)+.014*np.sin(46*p[...,0]+3*y); d=smin(d,t,.05); e=np.abs((p-A([0,1.2,0]))@A([.62,.78,0]))-.05; e=np.maximum(e,robe(p,[.6,1.0,1.35,1.6],[.28,.275,.285,.16],[.24,.24,.225,.14],None,None,[.03]*4,.9)); d=smin(d,e,.04)
    d=smin(d,ell(p,(-.1,.03,.22),(.065,.045,.12)),.02); d=smin(d,ell(p,(.09,.03,.24),(.065,.045,.12)),.02); d=smin(d,caps(p,[(0,1.50,-.01),(0,1.64,.02)],[.088,.078]),.03); return np.minimum(d,socle(p+A([0,.14,0])))
def cheveux(p,o,ry):                                                # coiffure du XVIIIe siècle : rouleaux sur les oreilles et catogan
    q=p-A(o,float); co,sn=math.cos(ry),math.sin(ry); q=np.stack([q[...,0]*co-q[...,2]*sn,q[...,1],q[...,0]*sn+q[...,2]*co],-1); d=None
    for s in(-1,1):
        for k in(0,1): e=caps(q,[(s*.088,.215-.042*k,-.09),(s*.094,.21-.042*k,-.005)],[.026,.023]); d=e if d is None else smin(d,e,.008)
    m=ell(q,(0,.245,-.050),(.092,.104,.110))+.004*np.sin(60*q[...,1]+40*q[...,2]); m=smax(m,q[...,2]-.045-(q[...,1]-.25)*.5,.02); d=smin(d,m,.025); return smin(d,caps(q,[(0,.17,-.13),(0,.02,-.135)],[.036,.024]),.02)
def vauquelin(p):                                                   # robe professorale, main droite ouverte, main gauche sur un vase ; cornue et livre au pied
    y=p[...,1]; d=robe(p,[.10,.30,.75,1.12,1.42,1.60,1.68],[.30,.28,.235,.225,.25,.20,.10],[.27,.25,.215,.195,.19,.155,.09],[0,0,0,.0,-.01,-.02,-.01],None,[.10,.09,.06,.04,.02,.0,0],.9)
    f=boite(p,(.02,.62,.215),(.055,.50,.03),.02,0,.05)+.006*np.sin(70*y); d=smin(d,f,.02)                                                                             # bande boutonnée
    pl=.020*pli(36*p[...,0]+20*p[...,2]+7*y)
    s1=caps(p,[(-.21,1.50,-.02),(-.31,1.25,.02),(-.24,1.22,.24)],[.105,.115,.125],.05); s1=smin(s1,caps(p,[(-.30,1.18,.02),(-.27,.88,.06)],[.12,.05],.05),.08); d=smin(d,s1+pl,.05); d=smin(d,main_(p,(-.22,1.25,.31),(.10,.55,.62),(0,.7,-.5),1.1,.5),.02)
    s2=caps(p,[(.21,1.50,-.02),(.33,1.24,.0),(.37,.98,.06)],[.105,.115,.135],.05); s2=smin(s2,caps(p,[(.34,1.1,.0),(.36,.74,.0)],[.10,.05],.05),.07); d=smin(d,s2+pl,.05); d=smin(d,main_(p,(.38,.92,.10),(.10,-.9,.2),(0,.2,1),1.05,.6),.02)
    va=caps(p,[(.40,.95,.12),(.40,.80,.13),(.40,.68,.13),(.40,.60,.13)],[.055,.075,.03,.055],.02); d=smin(d,va,.01); so=smin(boite(p,(.38,.44,.08),(.10,.15,.10),.02),boite(p,(.38,.22,.04),(.14,.13,.12),.02,.2),.04); d=smin(d,so,.02)
    co=smin(ell(p,(.27,.22,.24),(.115,.115,.115)),caps(p,[(.30,.30,.24),(.40,.40,.22),(.52,.30,.20)],[.045,.03,.018],.03),.03); d=smin(d,co,.01); li=boite(p,(.46,.20,.16),(.10,.13,.03),.008,-.35,-.25); d=smin(d,li,.01)
    ra=boite(p,(0,1.47,.165),(.05,.10,.018),.012,0,-.12)+.006*np.sin(150*p[...,0]); d=smin(d,ra,.015); d=smin(d,caps(p,[(-.08,1.62,.02),(0,1.60,.09),(.08,1.62,.02)],[.05,.045,.05],.03),.03); d=smin(d,ell(p,(-.09,.13,.24),(.06,.05,.13)),.02); d=smin(d,ell(p,(.10,.13,.26),(.06,.05,.13)),.02)
    d=smin(d,caps(p,[(0,1.58,-.01),(0,1.74,.02)],[.085,.075]),.03); return np.minimum(d,boite(p,(.08,.05,.03),(.44,.05,.36),.012))
def parmentier(p):                                                  # habit et manteau roulé à la taille, une main au menton, un pied avancé
    y=p[...,1]; b=caps(p,[(0,1.0,0),(0,1.30,.01),(0,1.52,-.01)],[.185,.20,.15],.06); b=smin(b,ell(p,(0,1.42,-.01),(.26,.16,.155)),.05)
    j=caps(p,[(-.10,1.0,0),(-.14,.58,.20),(-.17,.14,.16)],[.125,.085,.055],.05); j=smin(j,caps(p,[(.10,1.0,0),(.12,.55,.02),(.12,.14,-.02)],[.12,.085,.055],.05),.03); b=smin(b,j,.05)
    for o in((-.17,.13,.24),(.12,.13,.06)): b=smin(b,ell(p,o,(.055,.045,.13)),.02)
    ma=robe(p,[.28,.55,.85,1.05,1.18],[.36,.31,.25,.235,.20],[.31,.27,.225,.21,.18],[.03,.03,.02,.0,0],[.03,.02,0,0,0],[.14,.13,.09,.05,.02],.3,(7,11,19),1.6); co=(p[...,0]*.55+(y-.34)); ma=smax(ma,-co*.7,.02); d=smin(b,ma,.03)
    pl=.018*pli(40*(y*.8+p[...,0]*.6)+8*p[...,2]); d=smin(d,caps(p,[(-.24,1.10,.08),(0,1.02,.24),(.25,1.08,.10),(.27,1.15,-.10),(0,1.10,-.21),(-.25,1.10,-.08)],[.055,.065,.07,.07,.06,.055],.05)+pl,.04)
    dos=caps(p,[(.22,1.50,-.08),(.32,1.10,-.12),(.32,.45,-.12)],[.09,.13,.15],.05); d=smin(d,dos+.022*pli(42*p[...,0]+30*p[...,2]+3*y),.05)
    d=smin(d,caps(p,[(-.22,1.46,0),(-.30,1.18,.10),(-.13,1.42,.22)],[.085,.075,.055],.03)+pl*.4,.03); d=smin(d,main_(p,(-.11,1.46,.23),(.45,.85,-.1),(0,.2,1),1.,.8),.02)
    d=smin(d,caps(p,[(.22,1.46,0),(.34,1.18,.03),(.14,1.10,.26)],[.085,.08,.055],.03)+pl*.4,.03); d=smin(d,main_(p,(.11,1.10,.28),(-.85,.05,.2),(0,.4,1),1.,.4),.02)
    d=smin(d,boite(p,(0,1.42,.165),(.035,.10,.02),.012)+.005*np.sin(140*p[...,0]),.015); d=smin(d,caps(p,[(-.08,1.57,.02),(0,1.55,.09),(.08,1.57,.02)],[.048,.04,.048],.03),.03); d=smin(d,caps(p,[(0,1.54,-.01),(0,1.70,.02)],[.082,.072]),.03)
    ro=ell(p,(-.17,.10,.18),(.20,.11,.22)); d=smin(d,ro,.03); return np.minimum(d,boite(p,(0,.05,.03),(.40,.05,.38),.012))
def t_a(p): return sd_tete(p,T1,(0,1.72,.035),.36,.25,.22)
def t_b(p): return sd_tete(p,T2,(0,1.74,.02),.36,-.3,.18)
def t_v(p): return smin(sd_tete(p,T1,(0,1.68,.03),.35,-.25,.05),cheveux(p,(0,1.68,.03),-.25),.012)
def t_p(p): return smin(sd_tete(p,T1,(0,1.64,.03),.35,.18,.12),cheveux(p,(0,1.64,.03),.18),.012)
def racine(p):                                                      # bronze du hall Gromaire : souche retournée, bras noueux
    q=np.random.default_rng(12); d=ell(p,(0,.50,0),(.32,.20,.28)); 
    for k in range(21):
        a=k*2.399+q.uniform(-.25,.25); e=q.uniform(-.30,.85); u=A([math.cos(a)*math.cos(e),math.sin(e),math.sin(a)*math.cos(e)]); L=q.uniform(.45,.78)*(1.05-.35*max(0,math.sin(e))); c=A([0,.55,0])+u*.12; m=c+u*L*.55+q.normal(size=3)*.06; b=c+u*L+A([0,q.uniform(-.02,.16),0])+q.normal(size=3)*.07; b[1]=max(b[1],.10)
        d=smin(d,caps(p,[c,m,b],[q.uniform(.11,.15),q.uniform(.055,.085),q.uniform(.012,.024)],.05),.075)
        if k%2==0: w=m+q.normal(size=3)*.05+u*.05; z=w+(u*.6+q.normal(size=3)*.6)*q.uniform(.14,.24); z[1]=max(z[1],.1); d=smin(d,caps(p,[m,w,z],[.07,.05,.018],.04),.05)
    for k in range(9): c=q.normal(size=3)*A([.20,.13,.18])+A([0,.55,0]); d=smax(d,-(np.linalg.norm(p-c-A([0,.10,0])*(k%3),axis=-1)-q.uniform(.05,.09)),.05)
    return d+.010*np.sin(17*p[...,0]+5*p[...,1])*np.sin(15*p[...,2]-6*p[...,1])
if __name__=='__main__':
    T1=tete('6a08e517',.50); T2=tete('a7e0a77f',.66); F='../fac/objets.pkl'; O=pickle.load(open(F,'rb')); bt=((-.24,1.64,-.24),(.24,2.16,.26))
    L=dict(toge_a=[(toge_a,((-.55,0,-.45),(.55,1.95,.55)),.0105,7000),(t_a,bt,.0055,2600)],toge_b=[(toge_b,((-.55,0,-.45),(.55,1.95,.55)),.0105,7000),(t_b,bt,.0055,2600)],vauquelin=[(vauquelin,((-.6,-.02,-.45),(.75,1.95,.6)),.0105,8500),(t_v,bt,.0055,2600)],parmentier=[(parmentier,((-.6,-.02,-.5),(.7,1.95,.6)),.0105,8500),(t_p,bt,.0055,2600)],racine=[(racine,((-1.05,.0,-1.05),(1.05,1.6,1.05)),.018,8000)])
    for n in(sys.argv[1:] or L):
        M=[mailler(f,b,h,t) for f,b,h,t in L[n]]; k=np.cumsum([0]+[len(m['V']) for m in M]); O[n]=dict(V=np.concatenate([m['V'] for m in M]),N=np.concatenate([m['N'] for m in M]),C=np.concatenate([m['C'] for m in M]),F=np.concatenate([m['F']+a for m,a in zip(M,k)])); print(n,len(O[n]['F']),flush=True)
    pickle.dump(O,open(F,'wb'))
