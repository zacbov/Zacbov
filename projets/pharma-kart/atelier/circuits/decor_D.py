# Paquet D : la terrasse, le jardin bas et les serres du jardin botanique, dedans et dehors
from commun3 import *
VER=(.045,.075,.06); rg=np.random.default_rng(21)
# ---------------------------------------------------------------- plantes
def palme(o,az,L,w,mont,ret,col,n=5,pli=.25,mat='feuille'):
    """grande feuille en V qui monte puis retombe : az = direction, mont = montée initiale, ret = retombée"""
    d=A([math.cos(az),0,math.sin(az)]); s=A([-math.sin(az),0,math.cos(az)]); V=[];N=[];F=[];C=[]
    for i in range(n+1):
        t=i/n; c=o+d*L*(t*(1-.18*t*ret))+Y*L*(mont*t-ret*t*t); l=w*math.sin(math.pi*min(1,.12+.88*t)**.8)*.5+.004; up=nrm(Y-d*(mont-2*ret*t))
        for k,q in((-1,1),(0,0),(1,1)): V.append(c+s*k*l+up*q*l*pli); N.append(nrm(up-s*k*.4)); C.append(tuple(x*(.75+.5*t)*(1.18 if k==0 else 1.) for x in col))
    for i in range(n):
        for k in(0,1): a=i*3+k; F+=[(a,a+1,a+4),(a,a+4,a+3)]
    V=A(V);N=A(N); G.add(mat,V,N,np.zeros((len(V),2)),A(C),V+N*.03,F)
VT=[(.05,.13,.03),(.08,.17,.04),(.03,.10,.035),(.10,.15,.03)]
def bananier(o,h=2.6,n=8,s=1.):
    G.tube('terre',[o,o+Y*h*.5,o+Y*h],[.13*s,.10*s,.06*s],8,(.16,.13,.06)); a0=rg.uniform(0,6)
    for k in range(n): palme(o+Y*h*rg.uniform(.85,1.),a0+k*2.4,rg.uniform(1.3,1.9)*s,.52*s,rg.uniform(.45,.95),rg.uniform(.6,1.),VT[k%2],7,.16)
def dattier(o,h=3.,n=13,s=1.):
    G.tube('ecorce',[o,o+Y*h*.5+X_*.06,o+Y*h],[.20*s,.16*s,.15*s],9,(1.1,1.,.8),.6); a0=rg.uniform(0,6)
    for k in range(n):
        az=a0+k*2.4; mo=rg.uniform(.25,.95); re=rg.uniform(.75,1.05); L=rg.uniform(1.5,2.1)*s; d=A([math.cos(az),0,math.sin(az)]); c=[o+Y*h+d*L*t*(1-.15*t)+Y*L*(mo*t-re*t*t) for t in np.linspace(0,1,7)]; G.tube('feuille',c,[.018,.016,.014,.012,.01,.007,.004],4,(.10,.14,.04)); sd=A([-math.sin(az),0,math.cos(az)])
        for i in range(1,16):                                        # folioles
            t=i/16; q=o+Y*h+d*L*t*(1-.15*t)+Y*L*(mo*t-re*t*t); l=.42*s*math.sin(math.pi*(.1+.85*t))+.05
            for sg in(-1,1): e=nrm(sd*sg+d*.55-Y*.25)*l; w=nrm(d-Y*.1)*.022; V=A([q-w,q+w,q+e]); nn=nrm(np.cross(w,e)); nn=nn if nn[1]>0 else -nn; G.add('feuille',V,np.tile(nn,(3,1)),np.zeros((3,2)),VT[k%4],V+nn*.03,[(0,1,2)])
def fougere(o,r=.6,n=9,col=(.06,.15,.035)):
    a0=rg.uniform(0,6); [palme(o,a0+k*2.4,r*rg.uniform(.8,1.2),r*.26,rg.uniform(.8,1.3),rg.uniform(.9,1.3),col,4,.1) for k in range(n)]
def agave(o,r=.5,n=16,col=(.09,.16,.13)):
    for k in range(n): t=k/n; palme(o+Y*.03,k*2.4,r*(1-.35*t),r*.24,.35+1.7*t,.12,col,3,.5)
def cierge(o,h=1.6,r=.13,col=(.06,.14,.06)):
    n=9; P_=[];N_=[];F=[];C=[]; H=[0,.04,h*.5,h*.92,h*.98,h]; Rr=[.85,1.,1.,.95,.6,.02]
    for hh,rr in zip(H,Rr):
        for q in range(2*n+1): a=math.pi*q/n; ra=r*rr*(1. if q%2==0 else .74); P_.append(o+A([ra*math.cos(a),hh,ra*math.sin(a)])); N_.append(nrm(A([math.cos(a),.1 if hh<h*.95 else 1.2,math.sin(a)]))); C.append(tuple(x*(1.25 if q%2==0 else .6) for x in col))
    m=2*n+1
    for i in range(len(H)-1):
        for q in range(2*n): a=i*m+q; F+=[(a,a+m+1,a+1),(a,a+m,a+m+1)]
    P_=A(P_);N_=A(N_); G.add('plast',P_,N_,np.zeros((len(P_),2)),A(C),P_+N_*.03,F)
def candelabre(o,h=2.2,**k):
    cierge(o,h,.15,**k)
    for s,b in((1,.42),(-1,.62)): az=rg.uniform(0,3); d=A([math.cos(az),0,math.sin(az)])*s; G.tube('plast',[o+Y*h*b,o+d*.24+Y*(h*b+.02),o+d*.32+Y*(h*b+.18)],[.08,.085,.09],9,(.055,.12,.055)); cierge(o+d*.32+Y*(h*b+.14),h*.38,.095,**k)
def coussin(o,r=.22): G.lathe('plast',o,[(r*math.sin(t)*1.+.001,r*(1-math.cos(t))*.9) for t in np.linspace(.25,3.1,8)],14,[(.07,.15,.06) if i%2 else (.10,.20,.07) for i in range(8)]); [G.lathe('plast',o+A([math.cos(a)*r*.35,r*1.72,math.sin(a)*r*.35]),[(0,0),(.035,.03),(0,.05)],6,(.85,.12,.35)) for a in(0,2.1,4.2)]
def pot(o,r=.18,h=.30,col=(.42,.16,.07)): G.lathe('terre',o,[(r*.72,0),(r*.95,h*.8),(r*1.08,h*.82),(r*1.08,h),(r*.92,h),(r*.9,h*.86),(0,h*.86)],12,col); return o+Y*h*.88
FL=[(.95,.30,.62),(.98,.86,.92),(.92,.62,.12),(.70,.20,.85),(.98,.95,.80)]
def fleur(q,r,c,d):
    d=nrm(d); u=nrm(np.cross(d,Y+X_*.01)); v=np.cross(u,d)
    for k in range(5):
        a=2*math.pi*k/5+.3; e=u*math.cos(a)+v*math.sin(a); w=np.cross(d,e); V=A([q,q+e*r*.6+w*r*.36+d*r*.1,q+e*r+d*r*.05,q+e*r*.6-w*r*.36+d*r*.1]); G.add('feuille',V,np.tile(d,(4,1)),np.zeros((4,2)),A([tuple(x*.6 for x in c),c,c,c]),V+d*.03,[(0,1,2),(0,2,3)])
    G.lathe('plast',q+d*.01,[(0,-.012),(.014*r/.05,0),(0,.014)],5,(.9,.55,.1))
def orchidee(o,h=.55,c=None):
    c=c or FL[rg.integers(5)]; az=rg.uniform(0,6.3); d=A([math.cos(az),0,math.sin(az)]); [palme(o,az+k*2.1,.24,.075,.6,.7,(.06,.15,.04),3,.2) for k in range(4)]; p=[o+d*h*.55*t*t+Y*h*(1.5*t-.55*t*t) for t in np.linspace(0,1,7)]; G.tube('feuille',p,.005,3,(.10,.16,.05)); [fleur(p[k]+Y*.01,.050,c,A([d[2],.25,-d[0]])*(1 if k%2 else -1)+d*.5) for k in(3,4,5,6)]
def liane(a,b,n=26,fl=.9):
    c=[a+(b-a)*t-Y*fl*4*t*(1-t) for t in np.linspace(0,1,11)]; G.tube('ecorce',c,.016,4,(.7,.8,.5)); 
    for k in range(n): t=rg.random(); q=a+(b-a)*t-Y*fl*4*t*(1-t); palme(q,rg.uniform(0,6.3),rg.uniform(.10,.2),.09,.1,1.3,VT[k%4],2,.1)
def nenuphar(o,r=.4): 
    t=np.linspace(.25,2*math.pi-.25,15); V=np.vstack([[o],[o+A([math.cos(a)*r,0,math.sin(a)*r]) for a in t]]); G.add('feuille',V,np.tile(Y,(len(V),1)),np.zeros((len(V),2)),A([(.10,.16,.05)]+[(.05,.13,.045)]*15),V+Y*.04,[(0,i+2,i+1) for i in range(14)]); G.tube('feuille',list(V[1:]+Y*.012),.012,3,(.16,.10,.05))
# ---------------------------------------------------------------- serre à une nef, traversable
def nef(nom,axe,hm,hf,ouv,teinte,w,led=None,pas=2.4,sans=()):
    """ouv : {'x0'|'x1'|'y0'|'y1': [(a,b,h)…]} passages en pixels du plan ; axe : direction du faîtage"""
    x0,y0,x1,y1=C3.SERRES[nom]; K=VER; Lx,Ly=(x1-x0)*U_,(y1-y0)*U_
    La,Lb=(Ly,Lx) if axe=='x' else (Lx,Ly); T=(lambda a,b,h: P(x0,y0,H1+h)+Z_*a+X_*b) if axe=='x' else (lambda a,b,h: P(x0,y0,H1+h)+X_*a+Z_*b)      # a en travers, b le long du faîtage
    def vitre(*q,nu=1,nv=1): G.grid('verre',*q,nu,nv,(0,0,1,1),(.72,.95,.86,.2)); 
    cot=[('y0','y1'),('x0','x1')] if axe=='x' else [('x0','x1'),('y0','y1')]; ob={'x0':y0,'x1':y0,'y0':x0,'y1':x0}
    H=lambda a: hm+hf*(1-abs(a-La/2)/(La/2))
    # longs pans
    for s,c in((0,cot[0][0]),(La,cot[0][1])):
        O=[((p-ob[c])*U_,(q-ob[c])*U_,h) for p,q,h in ouv.get(c,())]; nb=max(1,round(Lb/.8)); G_=lambda b:any(o[0]<b<o[1] for o in O)
        for k in range(nb):
            b0,b1=Lb*k/nb,Lb*(k+1)/nb; o=G_((b0+b1)/2); h0=.55 if not o else 2.7
            vitre(T(s,b0,h0),T(s,b1,h0),T(s,b1,hm),T(s,b0,hm)); 
            if not o: G.box('pierre',T(s,(b0+b1)/2,.27),X_,Y,Z_,b1-b0 if axe=='x' else .22,.55,.22 if axe=='x' else b1-b0,PI_,'xXYzZ',.35,1.)
        for k in range(nb+1):
            b=Lb*k/nb
            if not G_(b): G.tube('metal',[T(s,b,.5),T(s,b,hm)],.018,4,K)
        for h in((.56,hm,1.7) if not O else (hm,)): G.tube('metal',[T(s,0,h),T(s,Lb,h)],.03,5,K)
        for o in O: [G.box('metal',T(s,b,1.35),X_,Y,Z_,.09,2.7,.09,K,'xXzZ') for b in o[:2]]; G.tube('metal',[T(s,o[0],2.7),T(s,o[1],2.7)],.045,6,K)
    # pignons
    for s,c in((0,cot[1][0]),(Lb,cot[1][1])):
        if c in sans: continue
        O=[((p-ob[c])*U_,(q-ob[c])*U_,h) for p,q,h in ouv.get(c,())]; na=max(2,2*round(La/1.7)); G_=lambda b:any(o[0]<b<o[1] for o in O)
        for k in range(na):
            a0,a1=La*k/na,La*(k+1)/na; o=G_((a0+a1)/2); h0=.55 if not o else 2.7; q=[T(a0,s,h0),T(a1,s,h0),T(a1,s,H(a1)),T(a0,s,H(a0))]; vitre(*q)
            if not o: G.box('pierre',T((a0+a1)/2,s,.27),X_,Y,Z_,.22 if axe=='x' else a1-a0,.55,a1-a0 if axe=='x' else .22,PI_,'xXYzZ',.35,1.)
        for k in range(na+1):
            a=La*k/na; G.tube('metal',[T(a,s,.5 if not G_(a) else 2.7),T(a,s,H(a))],.022,4,K)
        G.tube('metal',[T(0,s,hm),T(La/2,s,hm+hf),T(La,s,hm)],.045,6,K); G.tube('metal',[T(0,s,hm),T(La,s,hm)],.035,5,K)
        for o in O: [G.box('metal',T(b,s,1.35),X_,Y,Z_,.09,2.7,.09,K,'xXzZ') for b in o[:2]]; G.tube('metal',[T(o[0],s,2.7),T(o[1],s,2.7)],.045,6,K); [G.amp.append((T(o[0]+(o[1]-o[0])*(j+.5)/7,s,2.78),CHAUD,1.6)) for j in range(7)]
    # toiture, fermes, pannes
    nb=max(2,round(Lb/1.2)); na=3
    for k in range(nb):
        b0,b1=Lb*k/nb,Lb*(k+1)/nb
        for q0,q1 in((0,La/2),(La,La/2)):
            for j in range(na): u0,u1=q0+(q1-q0)*j/na,q0+(q1-q0)*(j+1)/na; vitre(T(u0,b0,H(u0)),T(u0,b1,H(u0)),T(u1,b1,H(u1)),T(u1,b0,H(u1)))
    for k in range(nb+1):
        b=Lb*k/nb; f=k%2==0; G.tube('metal',[T(0,b,hm),T(La/2,b,hm+hf),T(La,b,hm)],.032 if f else .014,5 if f else 4,K)
        if f: G.tube('metal',[T(.0,b,hm),T(La*.25,b,hm+hf*.16),T(La*.5,b,hm+hf*.22),T(La*.75,b,hm+hf*.16),T(La,b,hm)],.016,4,K); [G.tube('metal',[T(La*t,b,hm+hf*z),T(La*t,b,H(La*t))],.010,3,K) for t,z in((.25,.16),(.5,.22),(.75,.16))]
    for t in(1/6,1/3,.5,2/3,5/6): G.tube('metal',[T(La*t,0,H(La*t)),T(La*t,Lb,H(La*t))],.03 if t==.5 else .014,4,K)
    # tuyaux de chauffage et de brumisation, lampes
    for s,c in((.18,cot[0][0]),(La-.18,cot[0][1])):                    # interrompus au droit des passages
        O=sorted(((p-ob[c])*U_,(q-ob[c])*U_) for p,q,h in ouv.get(c,())); a_=.1; Z=[]
        for p,q in O: Z.append((a_,p-.12)); a_=q+.12
        for p,q in Z+[(a_,Lb-.1)]:
            if q-p>.3: [G.tube('metal',[T(s,p,h),T(s,q,h)],.03,6,(.45,.46,.45)) for h in(.70,.84)]
    n=max(1,round(Lb/pas))
    for k in range(n):
        b=(k+.5)*Lb/n
        for a in((La/2,) if La<6 else (La*.30,La*.70)):
            c=led if led and (k+(a>La/2))%2==0 else teinte; o=T(a,b,hm+.12); G.tube('metal',[o,o+Y*(H(a)-hm-.12)],.006,3,K); G.lathe('zinc',o-Y*.06,[(.24,0),(.10,.12),(.05,.16),(0,.17)],12,(.25,.36,.31)); G.lathe('neon',o-Y*.05,[(0,0),(.12,.01),(.10,.05)],10,E(c,34)); L_('point',o-Y*.22,c,w,r=.16)
def plate_bande(nom,dens,plante,marge=.34,seed=0,bord=.45):
    """plante partout où la piste ne passe pas ; marge : dégagement en mètres"""
    x0,y0,x1,y1=C3.SERRES[nom]; q=np.random.default_rng(seed); m=bord/U_; n=int((x1-x0)*(y1-y0)*U_*U_*dens*2.2); Q=[]
    for _ in range(n):
        x,y=q.uniform(x0+m,x1-m),q.uniform(y0+m,y1-m); d=-dist(x,y)
        if d<marge or any((x-a)**2+(y-b)**2<(r_/U_)**2 for a,b,r_ in Q): continue
        r=plante(P(x,y,H1),d,q); Q.append((x,y,r or .3))
    print(nom,len(Q),'plantes')
def bordure(poly):
    """planche de rive le long de la piste"""
    c=np.array(poly); 
    for a,b in zip(c[:-1:3],c[3::3]): G.box('planche',P(*(a+b)/2,H1+.09),nrm(P(*b)-P(*a)),Y,np.cross(nrm(P(*b)-P(*a)),Y),float(np.linalg.norm(P(*b)-P(*a)))+.02,.20,.05,(.24,.14,.07),'xXYzZ',.6,1.)
def serres():
    zone('serres'); W=135
    nef('orchidees','x',2.9,1.9,{'x1':[(1277,1350,2.7)],'x0':[(1220,1300,2.7)]},(1.,.86,.66),W,(1.,.30,.72),sans=('x0',)); nef('palmiers','z',4.5,2.3,{'x1':[(1220,1300,2.7),(1424,1504,2.7)],'x0':[(1220,1300,2.7),(1424,1504,2.7)]},(1.,.90,.70),230,None,2.9)
    nef('cactus','x',2.9,1.9,{'x1':[(1218,1298,2.7)],'y1':[(1328,1413,2.7)]},(1.,.78,.50),W,None); nef('fougeres','x',2.8,1.7,{'y0':[(1328,1413,2.7)],'x1':[(1424,1504,2.7)]},(.72,.95,1.),W,(.62,1.,.74),sans=('x1',)); nef('nenuphars','x',2.8,1.7,{'x0':[(1424,1504,2.7)],'x1':[(1424,1504,2.7)]},(1.,.86,.66),W,(.42,.62,1.),sans=('x0',))
    # tunnels vitrés entre les serres
    for x0,y0,x1,y1,ax in((1525,1216,1563,1302,'x'),(1329,1359,1412,1392,'z')):
        q=(lambda a,b,h: P(x0+(x1-x0)*b,y0+(y1-y0)*a,H1+h)) if ax=='x' else (lambda a,b,h: P(x0+(x1-x0)*a,y0+(y1-y0)*b,H1+h)); f=[(math.cos(t)*.5,1.35+math.sin(t)*1.45) for t in np.linspace(math.pi,0,9)]; f=[(-.5,0)]+f+[(.5,0)]
        for (a0,h0),(a1,h1) in zip(f[:-1],f[1:]): G.grid('verre',q(.5+a0,0,h0),q(.5+a0,1,h0),q(.5+a1,1,h1),q(.5+a1,0,h1),2,1,(0,0,1,1),(.72,.95,.86,.2))
        for b in(0,.5,1): G.tube('metal',[q(.5+a,b,h) for a,h in f],.035,5,VER)
    zone('plantes'); g,a,b=C3.ruban(C3.SERRD); m=lambda c:[p for p in c if p[0]<1936 and p[1]>1100]
    for c in(a,b): bordure([p for p in c if p[0]<1936])
    def pal(o,d,q):
        if d>.5: (dattier(o,q.uniform(2.6,3.6)) if q.random()<.45 else bananier(o,q.uniform(1.8,3.))); return .78
        fougere(o,.5) if q.random()<.6 else palme(o,q.uniform(0,6),.6,.3,1.2,.8,VT[0]); return .42
    def cac(o,d,q):
        k=q.random()
        if d>.6 and k<.42: candelabre(o,q.uniform(1.5,2.5)); return .7
        if k<.65: cierge(o,q.uniform(.5,1.3),.10); return .34
        if k<.85: agave(o,q.uniform(.35,.6)); return .50
        coussin(o,q.uniform(.15,.26)); return .34
    def fou(o,d,q):
        if d>.8 and q.random()<.4: h=q.uniform(.9,1.7); G.tube('ecorce',[o,o+Y*h],[.10,.08],7,(.5,.45,.35)); fougere(o+Y*h,1.05,13); return .9
        fougere(o,q.uniform(.4,.7),9,VT[q.integers(4)]); return .42
    def orc(o,d,q):
        k=q.random()
        if d>.95 and k<.5: bananier(o,q.uniform(1.2,2.),8,.75); [fougere(o+A([q.uniform(-.3,.3),0,q.uniform(-.3,.3)]),.4) for _ in range(2)]; return .5
        if k<.30 and d>.6: bananier(o,q.uniform(.6,1.1),6,.55); return .55
        o2=pot(o,.13,.24); orchidee(o2,q.uniform(.45,.7)); return .27
    plate_bande('palmiers',7,pal,.36,1); plate_bande('cactus',6,cac,.34,2); plate_bande('fougeres',8,fou,.32,3); plate_bande('orchidees',9,orc,.32,4)
    def nen(o,d,q):
        k=q.random()
        if d>.6 and k<.6: bananier(o,q.uniform(1.,2.1),8,.8); return .5
        if k<.5: bananier(o,q.uniform(.5,1.),6,.5); return .4
        fougere(o,.42,8,VT[1]); return .4
    plate_bande('nenuphars',8,nen,.34,5)
    # tables de culture : orchidées suspendues au-dessus des plates-bandes, corbeilles, lianes
    for x in range(1700,1900,26):
        for y in(1186,1204,1338): o=P(x,y,H1+rg.uniform(1.7,2.3)); G.tube('metal',[o+Y*.1,o+Y*1.6],.004,3,VER); G.lathe('bois',o-Y*.12,[(.06,0),(.10,.12)],6,(.30,.18,.08)); orchidee(o,.38)
    for y in range(1150,1520,34): liane(P(1566,y,H1+4.4),P(1671,y+rg.uniform(-20,20),H1+4.5),22,rg.uniform(.5,1.1))
    for x in(1380,1450): liane(P(x,1396,H1+2.8),P(x+30,1530,H1+2.8),16,.5)
    # grande jarre au milieu de la nef des nénuphars
    x,y,r=C3.POT[0]; o=P(x,y,H1); G.lathe('marbre',o,[(.36,0),(.38,.05),(.30,.12),(.50,.42),(.54,.62),(.50,.68),(.44,.66),(.44,.60),(0,.60)],20,(.13,.30,.38)); bananier(o+Y*.55,1.2,7,.8)
    # bacs d'eau à nénuphars
    for x0,y0,x1,y1 in((1712,1400,1772,1414),(1850,1514,1915,1526)): pass
def jardinD():
    zone('jardin'); sol('gazon',1230,1084,2562,1800,H1); sol('eau',2046,1262,2365,1360,H1+.02)
    for y in(1255.5,1366.5): G.box('pierre',P(2205.5,y,H1+.10),X_,Y,Z_,(2378-2033)*U_,.24,13*U_,PI_,'xXYzZ',.35,1.)
    for x in(2039.5,2371.5): G.box('pierre',P(x,1311,H1+.10),X_,Y,Z_,13*U_,.24,98*U_,PI_,'xXYzZ',.35,1.)
    for x in(2100,2205,2310): L_('point',P(x,1311,H1+.35),(.10,.85,.80),34,r=.25)
    for k in range(26): x,y=rg.uniform(2060,2350),rg.uniform(1272,1350); nenuphar(P(x,y,H1+.045),rg.uniform(.16,.34)); (k%4==0) and [fleur(P(x+3,y,H1+.11),.10,FL[k%5],Y),fleur(P(x+3,y,H1+.13),.07,FL[(k+1)%5],Y+X_*.3)]
    # fossé de la rampe des pompiers
    r,_=facade(P(1230,918),P(2552,918),H1-2.6,[(2.6,.7,1.5,1.5,0),(3.3,.9,1.6,1.5,0)],num=9,toit=False,cor=False,lit=.45,larg=3.4); G.box('pierre',r.p(r.L/2,.0,.02),r.U,Y,r.W,r.L,.22,.4,PI_,'xXyYZ',.35,2.)
    G.grid('beton',P(1230,1080,H1-2.6),P(2562,1080,H1-2.6),P(2562,918,H1-2.6),P(1230,918,H1-2.6),40,6,(0,0,20,3),(.5,.5,.5)); rr=R(P(2562,1082),P(1230,1082)); mur(rr,H1-2.6,H1,'pierre',SOU,(),2.4)
    X=(1968,2040),(2404,2476)
    for a,b in((1230,1968),(2040,2404),(2476,2556)): garde(P(a,1084),P(b,1084),1.,H1)
    for x in(1500,1800,2260,2530): L_('point',P(x,1000,H1-1.2),FROID,70,r=.3)
    # escalier du jardin (descente) et rampe de planches du retour (montée), avec leurs passerelles
    for (xa,xb),yb,led in((X[0],C3.EY,(1.,.62,.20)),(X[1],C3.DY1,VERT)):
        xm=(xa+xb)/2
        for k in range(18): y0=yb-60-(yb-60-1085)*k/18; y1=yb-60-(yb-60-1085)*(k+1)/18; h=H1*(1-(k+1)/18); G.box('pierre',P(xm,(y0+y1)/2,(h+H1)/2-.5),X_,Y,Z_,72*U_,max(.02,h-H1-.0),abs(y0-y1)*U_,PI_,'xXYzZ',.35,1.6)
        rampe_bois(xm-31,yb,xm+31,1085,lambda t:H1*(1-t),'z',18,led); sol('bois',xm-31,1085,xm+31,yb,H1,0.,'z',p=1); sol('ext',xm-38,918,xm+38,1086,0.); G.box('pierre',P(xm,1002,-.28),X_,Y,Z_,80*U_,.5,168*U_,PI_,'xXy',.35,1.2)
        for x in(xm-35,xm+35): garde(P(x,1086),P(x,925),1.05)
        for x in(xm-41,xm+41):
            for y in(1086,925): o=P(x,y); G.box('pierre',o+Y*.45,X_,Y,Z_,.46,1.1,.46,PI_,'xXYzZ',.35,.6); G.box('pierre',o+Y*1.04,X_,Y,Z_,.60,.10,.60,PI_,'xXyYzZ',.35,.6); G.lathe('neon',o+Y*1.09,[(.05,0),(.13,.05),(.17,.17),(.13,.29),(0,.34)],12,E((1.,.78,.5),17)); L_('point',o+Y*1.3,(1.,.74,.44),120,r=.17)
    # allée du bassin
    g,a,b=C3.ruban(C3.SERRD)
    for c in(a,b): L=[P(x,y,H1) for x,y in c if (x>1938 and y>1300) or (x<2075 and x>1938)]; L1=[p for p in L if p[0]>PF.mx(1938)]; k=[i for i in range(1,len(L1)) if np.linalg.norm(L1[i]-L1[i-1])>1.5]; [tuyau(q) for q in((L1[:k[0]],L1[k[0]:]) if k else (L1,)) if len(q)>2]
    for x,y in((2090,1398),(2240,1386),(1990,1395),(2350,1470),(2180,1496),(2020,1512),(2490,1300),(1930,1240),(2140,1200),(2330,1180),(1890,1600),(2250,1640),(1290,1250),(1640,1580)): 
        if dist(x,y)<-.3: reverbere(P(x,y,H1),0,1.,480)
    for i,(x,y) in enumerate(((2330,1210),(2220,1130),(2100,1150),(1760,1620),(1560,1640),(1400,1620),(1980,1640),(2200,1700),(2350,1680),(1860,1720),(1640,1740),(1290,1640))): arbre(P(x,y,H1),i,3.4+(i%3)*.5,1.05)
    for a,b in(((2060,1500),(2330,1484)),((1700,1560),(1900,1560))): haie(P(*a),P(*b),.5,.6,H1)
    for i,(x,y) in enumerate(((2110,1392),(2160,1390),(2280,1384),(1950,1385),(1945,1530),(1990,1525),(2380,1300),(2385,1240),(2070,1230),(2100,1225),(1560,1560),(1500,1560),(1320,1550))): 
        if dist(x,y)<-.35: feuillage(P(x,y,H1+.45),(.6,.5,.6),240,.075,[(.04,.09,.025),(.07,.10,.03),(.03,.07,.03)][i%3])
    DF.objet('banc',P(2160,1505,H1),0,1.,'bois',teinte=(.55,.45,.35)); DF.objet('banc',P(2270,1503,H1),0,1.,'bois',teinte=(.55,.45,.35))
    facade(P(1230,1790),P(1230,1100),H1,[SSOL,*NIV],num=21,lit=.30,seg=3.)
def pergolaD():
    """grande pergola du jardin haut, au-dessus du virage du chalet"""
    B=(.22,.115,.05); h=2.95; xs=(2984,3042,3098,3206); ys=(604,622,744,752)
    PO=[(2990,604),(3060,604),(3130,612),(3192,640),(3200,710),(3200,772),(3048,742),(2992,742),(3010,720)]
    PO=[p for p in PO if dist(*p)<-.18]; print('poteaux',len(PO))
    for x,y in PO: G.box('bois',P(x,y,h/2),X_,Y,Z_,.15,h,.15,B,'xXzZ',.6,.45); [feuillage(P(x,y,.4+k*.55)+rg.normal(size=3)*.05,(.18,.35,.18),40,.055,(.05,.10,.025),.3,'feuille',rg) for k in range(5)]
    for y in(604,690,772): G.box('bois',P(3095,y,h+.08),X_,Y,Z_,230*U_,.20,.12,B,'xXyYzZ',.6,.7)
    for i in range(24): x=2982+226*i/23; G.box('bois',P(x,688,h+.25),X_,Y,Z_,.06,.16,190*U_,B,'xXyYzZ',.6,.7)
    for i in range(70): feuillage(P(rg.uniform(2985,3205),rg.choice([600,612,765,775,690,640,730]),h+.33),(.55,.14,.40),60,.06,(.05,.10,.025),.2,'feuille',rg)
    for j in range(9): x=2990+j*26; guirlande(P(x,602,h),P(x,774,h),.22,12,2.2)
def terrasseD():
    zone('terrO'); sol('gazon',1700,586,2560,918); zone('terrE'); sol('gazon',2560,586,3216,940); sol('gazon',3216,586,3363,727); sol('gazon',3216,812,3345,940); sol('ext',3216,727,3363,812)
    g,a,b=C3.ruban(C3.TERRD)
    for c in(a,b):
        for z,t in(('terrE',lambda x:x>=2560),('terrO',lambda x:x<2560)): 
            zone(z); L=[P(x,y) for x,y in c if t(x) and y<918 and (x<2560 or x<3215)]; cut=[0]+[i for i in range(1,len(L)) if np.linalg.norm(L[i]-L[i-1])>1.5]+[len(L)]
            for i,j in zip(cut[:-1],cut[1:]): 
                if j-i>2: tuyau(L[i:j])
    for z,a,b in(('terrO',1700,2560),('terrE',2560,3363)): 
        zone(z); garde(P(a,583),P(b,583)); rr=R(P(b,581),P(a,581)); mur(rr,H1,0,'taille',PX,(),3.); [L_('point',P(x,516,H1+1.6),(1.,.75,.5),70,r=.3) for x in np.arange(a+90,b,240)]
    zone('terrO'); facade(P(1250,452),P(2300,452),H1,[SSOL,*NIV,NIV[2]],num=11,lit=.34); zone('terrE'); facade(P(2300,452),P(3363,452),H1,[SSOL,*NIV,NIV[2]],num=12,lit=.34)
    zone('terrO'); G.grid('beton',P(1700,581,H1),P(3363,581,H1),P(3363,452,H1),P(1700,452,H1),40,4,(0,0,20,2),(.5,.5,.5)); [garde(P(a,921),P(b,921)) for a,b in((1700,1966),(2042,2402),(2478,2552))]
    s=open('decor_fac.py',encoding='utf8').read(); i=s.index("    # façade sud : restaurant, amphithéâtre Moissan"); j=s.index("    pergola(); chalet()\n",i); exec('if 1:\n'+s[i:j],{**globals(),**vars(DF)})
    zone('terrE'); DF.chalet(); pergolaD()
    # rampe entre le jardin haut et le chalet : guirlandes et enseigne
    for a,b in((P(2700,905,3.0),P(2830,905,3.0)),(P(2830,905,3.0),P(2960,905,3.0)),(P(2960,905,3.0),P(3090,905,3.0)),(P(3090,905,3.0),P(3250,905,2.6))): guirlande(a,b,.4,12)
    for x in(2700,2830,2960,3090): G.tube('bois',[P(x,905),P(x,905,3.05)],.05,7,(.22,.115,.05))
    for x,y,z in((2110,800,'terrO'),(1925,760,'terrO'),(2400,770,'terrO'),(2260,745,'terrO'),(2520,600,'terrO'),(2640,795,'terrE'),(2880,775,'terrE'),(2700,625,'terrE'),(2900,600,'terrE'),(3240,850,'terrE'),(2560,908,'terrE')):
        if dist(x,y)<-.25: zone(z); reverbere(P(x,y),0,1.,560)
    for i,(x,y) in enumerate(((1800,650),(1850,850),(2160,800),(2260,860),(2350,820),(2150,594),(2620,610),(2780,610),(2780,790),(2950,745),(3300,650),(2380,890),(1900,880))): 
        if dist(x,y)<-.5: zone('terrO' if x<2560 else 'terrE'); arbre(P(x,y),40+i,3.1+(i%3)*.5,.9,0)
    for i,(x,y) in enumerate(((2150,750),(2175,760),(2240,730),(2400,790),(2440,800),(2600,794),(2700,792),(2830,788),(2920,770),(3240,800),(3300,800),(2990,905),(2768,928),(2080,603),(3180,925),(3235,915),(2480,770))): 
        if dist(x,y)<-.4: zone('terrO' if x<2560 else 'terrE'); feuillage(P(x,y,.42),(.75,.5,.75),260,.075,[(.04,.09,.025),(.07,.10,.03),(.03,.07,.03)][i%3])
    zone('terrE'); haie(P(3225,826),P(3335,826),.5,.65); haie(P(2720,793),P(2860,783),.5,.5)
    zone('terrE'); portail(2700,855,0.,'x',4.9)
if __name__=='__main__':
    terrasseD(); jardinD(); serres(); DF.perron(); ecrire()
