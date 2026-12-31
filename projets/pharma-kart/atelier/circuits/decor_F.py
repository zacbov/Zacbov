# Paquet F : rue d'Assas, rampe des pompiers, galerie du -2, parking du -3
from commun3 import *
HB,HC=C3.HB,C3.HC; HR=H1-.75; rq=random.Random(12); BET=(.50,.50,.49); JA=(.85,.52,.03); NO=(.03,.03,.032)
def hr(x): return HR+(HB-HR)*max(0,min(1,(x-1420)/1100))            # altitude de la rampe droite
def hc(y): return HR if y<1330 else H1+(HR-H1)*(1500-y)/170 if y<1500 else H1
def alt(x,y): return hc(y) if x<1420 else hr(x)
def polymur(pts,b,t,mat='beton',col=BET,ep=.30,chap=True,seg=1.2):
    """mur suivant une ligne brisée ; b, t = altitudes basse et haute (fonctions) ; vu des deux côtés"""
    for (xa,ya),(xb,yb) in zip(pts[:-1],pts[1:]):
        a,c=P(xa,ya),P(xb,yb); L=float(np.linalg.norm(c-a)); u=(c-a)/L; w=np.cross(u,Y); n=max(1,int(L/seg)); ba,bb,ta,tb=b(xa,ya),b(xb,yb),t(xa,ya),t(xb,yb); m=max(1,int(max(ta-ba,tb-bb)/.8))
        for s in(1,-1): o=w*ep/2*s; q=[a+o+Y*ba,c+o+Y*bb,c+o+Y*tb,a+o+Y*ta]; q=q if s>0 else [q[1],q[0],q[3],q[2]]; G.grid(mat,*q,n,m,(0,0,L*.35,(ta-ba)*.35),col)
        if chap: v=nrm(np.cross(w,u+Y*(tb-ta)/L)); v=v if v[1]>0 else -v; d=nrm(c-a+Y*(tb-ta)); G.box(mat,(a+c)/2+Y*((ta+tb)/2+.04),d,v,w,float(np.linalg.norm(c-a+Y*(tb-ta)))+ep*.5,.10,ep+.12,tuple(x*1.15 for x in col),'xXyYzZ',.35,1.6)
def neon_mur(p,d,c,l=1.2,i=26,w=30,n=None): d=nrm(d); G.box('metal',p,d,Y,np.cross(d,Y),l+.08,.14,.07,(.6,.6,.6),'xXyYzZ'); q=n if n is not None else np.cross(d,Y); G.box('neon',p+q*.05,d,Y,q,l,.05,.04,E(c,i),'xXyYZ',.5,1.); L_('neonp',p+q*.12,c,w,n=[float(v) for v in nrm(q-Y*.5)],sx=l,sy=.1,d=[float(v) for v in d])
def chevrons(r,u0,u1,v,h=.28,w=.02):                                  # bande jaune et noire
    n=max(2,int((u1-u0)/.30))
    r.bx('plast',(u0+u1)/2,v,w,u1-u0,h,.02,NO,'xXyYZ',.5,.8)
    for i in range(n): a=u0+(u1-u0)*i/n; e=(u1-u0)/n*.5; G.grid('plast',r.p(a,v-h/2,w+.014),r.p(a+e,v-h/2,w+.014),r.p(min(u1,a+e+h*.5),v+h/2,w+.014),r.p(min(u1,a+h*.5),v+h/2,w+.014),1,1,(0,0,1,1),JA)
def auto(o,ry,col,haut=0,feux=False):
    """voiture garée, grandeur nature : caisse profilée, vitrage, roues"""
    c,s=math.cos(ry),math.sin(ry); X=A([c,0,-s]); Z=A([s,0,c]); q=lambda x,y,z: o+X*x+Y*y+Z*z; br=[(-2.05,.34),(-2.08,.62),(-1.95,.84),(-1.30,.90),(1.02,.92),(1.75,.80),(2.02,.62),(2.05,.36)] if not haut else [(-2.2,.36),(-2.24,1.0),(-2.18,1.12),(-1.9,1.14),(1.30,1.10),(1.95,.96),(2.2,.72),(2.22,.38)]
    la=.86; lh=.76
    def bande(P0,P1,y0f,mat,cl,k=1.):                                 # nappe entre deux profils symétriques
        for (xa,ya),(xb,yb) in zip(P0[:-1],P0[1:]): G.grid(mat,q(xa,ya,-lh*k),q(xa,ya,lh*k),q(xb,yb,lh*k),q(xb,yb,-lh*k),2,1,(0,0,1,1),cl)
    bande(br,br,0,'plast',col,1.06)
    for sg in(-1,1):
        n=len(br); 
        for (xa,ya),(xb,yb) in zip(br[:-1],br[1:]):
            if abs(xb-xa)<.05: continue
            a,b,d,e=q(xa,.30,sg*la),q(xb,.30,sg*la),q(xb,yb-.03,sg*lh*1.06),q(xa,ya-.03,sg*lh*1.06); f=[a,b,d,e] if sg>0 else [b,a,e,d]; G.grid('plast',*f,max(1,int((xb-xa)/.5)),2,(0,0,1,1),col)
        for x in(-1.30,1.32):
            w=q(x,.32,sg*(la-.04)); r=R(w-X*.4*sg,w+X*.4*sg); DF_disque(r,.4,0,.33,.06,(.012,.012,.013)); DF_disque(r,.4,0,.20,.075,(.42,.43,.45)); DF_disque(r,.4,0,.06,.09,(.10,.10,.11))
        G.box('plast',q(.80,.98,sg*.95),X,Y,Z,.14,.13,.18,col,'xXyYzZ'); G.box('plast',q(-.15,.72,sg*(la-.015)),X,Y,Z,1.9,.02,.03,NO,'zZyY')
    ca=[(-1.55,.88),(-1.10,1.36),(-.60,1.44),(.25,1.42),(1.02,.91)] if not haut else [(-2.16,1.10),(-2.05,1.72),(-1.5,1.82),(.35,1.80),(1.30,1.10)]; VI=(.015,.02,.024)
    for i,((xa,ya),(xb,yb)) in enumerate(zip(ca[:-1],ca[1:])): t=i in(1,2); G.grid('plast',q(xa,ya,-.60 if t else -.66),q(xa,ya,.60 if t else .66),q(xb,yb,.60),q(xb,yb,-.60),2,1,(0,0,1,1),col if t else VI)
    for sg in(-1,1):
        for (xa,ya),(xb,yb) in zip(ca[:-1],ca[1:]): b=br[3][1]-.02; a_=[q(xa,b,sg*.74),q(xb,b,sg*.74),q(xb,yb,sg*.60),q(xa,ya,sg*.60)]; a_=a_ if sg>0 else [a_[1],a_[0],a_[3],a_[2]]; G.grid('plast',*a_,1,1,(0,0,1,1),VI)
        G.tube('plast',[q(x,y+.01,sg*.60) for x,y in ca],.025,5,col); G.tube('plast',[q(-.35,br[3][1],sg*.73),q(-.30,ca[2][1],sg*.61)],.03,5,col)
        G.box('metal',q(br[-1][0]-.12,br[-2][1]-.02,sg*.58),X,Y,Z,.20,.13,.34,(.75,.78,.80),'xXyYzZ'); G.box('plast',q(br[0][0]+.03,br[1][1]+.06,sg*.62),X,Y,Z,.08,.16,.26,(.45,.01,.01),'xXyYzZ')
        if feux: G.box('neon',q(br[-1][0]-.02,br[-2][1]-.02,sg*.58),X,Y,Z,.03,.08,.26,E((1.,.90,.70),40),'X'); 
    G.box('plast',q(2.05,.44,0),X,Y,Z,.08,.14,1.5,NO,'xXyYzZ'); G.box('plast',q(2.10,.46,0),X,Y,Z,.01,.10,.48,(.85,.85,.80),'X'); G.box('plast',q(-2.09 if not haut else -2.25,.50,0),X,Y,Z,.01,.10,.48,(.85,.70,.10),'x')
    if feux: L_('spot',q(2.3,.7,0),(1.,.90,.72),160,n=[float(v) for v in nrm(X-Y*.12)],a=1.1)
def DF_disque(r,u,v,ra,ep,col): disque('plast',r,u,v,ra,ep,col,0.,18)
VO=[(.50,.02,.02),(.03,.10,.30),(.62,.63,.65),(.03,.03,.035),(.80,.80,.78),(.04,.22,.14),(.75,.42,.02),(.25,.27,.30)]
def rue():
    zone('rue'); sol('beton',880,1330,1080,2140,H1); sol('beton',1080,1500,1420,2140,H1); 
    for x0,y0,x1,y1 in((1240,1720,1420,2140),(1300,1560,1420,1720)): pass
    # façades de l'autre côté de la rue et bâtiment de l'aile 900
    d=nrm(A([.52,0,.86])); a=P(690,1330); 
    for k in range(3): f0=a+d*k*13.4; facade(f0+d*13.4,f0,H1,[(4.2,.5,2.9,1.7,0),(3.3,.5,2.3,1.2,0),(3.2,.5,2.2,1.2,0),(3.,.5,2.,1.2,0)],num=70+k,lit=.42,seg=2.4,col=(1.,.94,.82) if k%2 else PI_)
    r=facade(P(1290,1740),P(1500,2110),H1,[SSOL,*NIV[1:]],num=80,lit=.35); facade(P(1420,1650),P(1290,1740),H1,[SSOL,*NIV[1:]],num=81,lit=.5)
    # trottoirs, réverbères
    g,A1,B1=C3.ruban(C3.RUE)
    ext=[p for p in A1]; int_=[p for p in B1]
    for c in(A1,B1):
        L=[P(x,y,H1) for x,y in c if y>1520]; 
        for i in range(0,len(L)-2,3): d_=L[min(i+3,len(L)-1)]-L[i]; l=float(np.linalg.norm(d_)); (l<2 and l>.02) and G.box('pierre',(L[i]+L[min(i+3,len(L)-1)])/2+Y*.07,d_/l,Y,np.cross(d_/l,Y),l+.02,.16,.22,PI_,'xXYzZ',.35,1.)
    for x,y in((985,1700),(1045,1868),(1010,1580),(1128,1690),(1215,1822),(1290,1640),(1070,1500),(1150,1890)): 
        if dist(x,y)<-.3: reverbere(P(x,y,H1),.5,1.2,900)
    for x,y,c in((960,1590,0),(1000,1850,3),(1180,1905,2)): 
        if dist(x,y)<-1.2: auto(P(x,y,H1),-1.03,VO[c],c==3)
    for i,(x,y) in enumerate(((930,1480),(1100,1960),(1000,1960))): arbre(P(x,y,H1),70+i,4.2,1.2,0,True)
    # le portail de la rue d'Assas : grille, piliers, deux passages
    L_G=[(990,1330),(1060,1425),(1098,1477)],[(1172,1570),(1186,1590)],[(1262,1688),(1300,1735)]; K=(.03,.045,.04)
    for pl in L_G:
        for (xa,ya),(xb,yb) in zip(pl[:-1],pl[1:]):
            a_,b_=P(xa,ya,H1),P(xb,yb,H1); l=float(np.linalg.norm(b_-a_)); u=(b_-a_)/l; G.box('pierre',(a_+b_)/2+Y*.35,u,Y,np.cross(u,Y),l,.7,.4,PI_,'xXYzZ',.35,1.4); n=int(l/.16); [G.tube('metal',[a_+u*l*i/n+Y*.7,a_+u*l*i/n+Y*3.0],.013,4,K) for i in range(n+1)]; [G.tube('metal',[a_+Y*h,b_+Y*h],.025,5,K) for h in(.85,2.7)]; [G.lathe('dore',a_+u*l*i/n+Y*3.0,[(.02,0),(.03,.04),(0,.14)],5,(.75,.55,.25)) for i in range(0,n+1,2)]
    for x,y in((1098,1477),(1172,1570),(1186,1590),(1262,1688)): o=P(x,y,H1); u=nrm(A([.62,0,.79])); w=np.cross(u,Y); G.box('pierre',o+Y*1.8,u,Y,w,.62,3.6,.62,PI_,'xXzZ',.35,.6); G.box('pierre',o+Y*3.66,u,Y,w,.80,.16,.80,PI_,'xXyYzZ',.35,.6); G.lathe('neon',o+Y*3.74,[(.05,0),(.16,.07),(.21,.22),(.16,.36),(0,.42)],12,E((1.,.78,.5),18)); L_('point',o+Y*4.,(1.,.74,.44),190,r=.2)
    a_,b_=P(1262,1688,H1),P(1172,1570,H1)
    for (p,q) in((P(1172,1570,H1),P(1098,1477,H1)),(P(1262,1688,H1),P(1186,1590,H1))):       # vantaux ouverts et arc portant le nom
        u=nrm(q-p); l=float(np.linalg.norm(q-p)); pts=[p+u*l*t+Y*(3.5+.75*math.sin(math.pi*t)) for t in np.linspace(0,1,13)]; [G.tube('metal',[z+Y*h for z in pts],.03,5,K) for h in(0,.42)]; [G.tube('metal',[z,z+Y*.42],.014,4,K) for z in pts]
        for s in(1,-1): r_=R(p,q) if s>0 else R(q,p); lettres(r_,r_.L/2,3.95,.24,'FACULTÉ DE PHARMACIE' if s*np.cross(u,Y)@A([-1,0,.5])>0 else "RUE D'ASSAS",'dore',(.95,.72,.30),.05,.02)
        G.box('metal',(p+q)/2+Y*4.07,u,Y,np.cross(u,Y),l*.86,.40,.06,(.02,.05,.045),'xXyYzZ',.5,1.)
        w=np.cross(u,Y); w=w if w@A([1,0,-.6])>0 else -w
        for e,s in((p,1),(q,-1)):
            v=nrm(w*.96+u*s*.20); 
            for i in range(9): z=e+v*(.12+i*.15); G.tube('metal',[z+Y*.1,z+Y*2.7],.014,4,K)
            for h in(.12,1.2,2.68): G.tube('metal',[e+Y*h,e+v*1.35+Y*h],.024,5,K)
def rampe():
    zone('rampe'); sol('beton',1080,900,1420,1330,HR); sol('beton',1080,1330,1420,1500,H1,HR,'z'); sol('beton',1080,1500,1420,1560,H1) if 0 else None; sol('beton',1420,900,2520,1100,HR,HB,'x')
    ou=[(1420,921),(1326,928),(1230,964),(1160,1022),(1131,1130),(1134,1232),(1153,1328),(1168,1402),(1152,1476)]; inn=[(1300,1560),(1332,1468),(1326,1385),(1302,1302),(1282,1222),(1282,1155),(1306,1112),(1348,1092),(1420,1084)]
    bas=lambda x,y: alt(x,y)-.1
    polymur(ou,bas,lambda x,y: max(H1+.25,alt(x,y)+1.0),'pierre',SOU); polymur(inn,bas,lambda x,y: max(H1+.25,alt(x,y)+1.0),'pierre',SOU)
    for p in(ou[1:-1],inn[1:-1]): [garde(P(*a,H1+.3),P(*b,H1+.3),.8) for a,b in zip(p[:-1],p[1:])]
    # côté sud : mur du jardin ; côté nord : salles d'enseignement éclairées
    n=16
    for i in range(n):
        xa,xb=1420+(2540-1420)*i/n,1420+(2540-1420)*(i+1)/n; r=R(P(xb,1084),P(xa,1084)); G.grid('pierre',r.p(0,hr(xb)-.1),r.p(r.L,hr(xa)-.1),r.p(r.L,H1+.1),r.p(0,H1+.1),4,6,(i*1.1,0,i*1.1+1.1,1.6),SOU); r.bx('pierre',r.L/2,H1+.14,.05,r.L,.16,.42,PI_,'xXyYZ',.35,1.4)
    garde(P(1420,1088,H1+.2),P(2540,1088,H1+.2),1.)
    r,_=facade(P(1420,920),P(2540,920),HB-.3,[(3.6,1.35,1.6,1.7,0),(3.7,1.0,1.8,1.7,0)],num=9,toit=False,cor=False,lit=.62,larg=3.4); G.box('pierre',r.p(r.L/2,.2,.02),r.U,Y,r.W,r.L,.22,.4,PI_,'xXyYZ',.35,2.); garde(P(1420,915,.15),P(2540,915,.15),1.)
    facade(P(1300,452),P(2540,452),H1,[SSOL,*NIV,NIV[2]],num=11,lit=.34,seg=3.); G.grid('terre',P(1230,918,.10),P(2560,918,.10),P(2560,500,.10),P(1230,500,.10),30,8,(0,0,8,4),(.035,.055,.02))
    for x in range(1500,2500,250): reverbere(P(x,860,.1),0,1.,520)
    G.grid('terre',P(1285,1800,H1+.04),P(2562,1800,H1+.04),P(2562,1086,H1+.04),P(1285,1086,H1+.04),24,14,(0,0,8,4),(.035,.055,.02)) if 0 else None
    G.grid('terre',P(1420,1420,H1+.04),P(2562,1420,H1+.04),P(2562,1090,H1+.04),P(1420,1090,H1+.04),30,8,(0,0,8,4),(.035,.055,.02)); G.grid('terre',P(1335,1420,H1+.04),P(1420,1420,H1+.04),P(1420,1092,H1+.04),P(1335,1110,H1+.04),4,8,(0,0,1,1),(.035,.055,.02))
    G.grid('terre',P(900,1420,H1+.02),P(1140,1420,H1+.02),P(1140,905,H1+.02),P(900,905,H1+.02),6,10,(0,0,2,2),(.035,.055,.02)); G.grid('terre',P(900,915,H1+.02),P(1420,915,H1+.02),P(1420,700,H1+.02),P(900,700,H1+.02),10,4,(0,0,2,2),(.035,.055,.02))
    for x0,y0,x1,y1,nf,ax in((1332,1176,1525,1359,2,'x'),(1674,1161,1911,1359,2,'x'),(1563,1131,1672,1359,1,'z')): DF.serre(x0,y0,x1,y1,nf,'x',seed=x0)
    for i,(x,y) in enumerate(((1700,1400),(2100,1180),(2300,1250),(2480,1180),(1040,1100),(1060,1250),(1010,960))): arbre(P(x,y,H1),20+i,3.6,1.1)
    for x,y in((1410,1130),(1980,1150),(2240,1140),(2500,1120),(1090,1010),(1080,1210),(1100,1390)): 
        reverbere(P(x,y,H1),.4,1.,520)
    # séparateur central : muret de béton, bandes et feux
    g,a1,b1=C3.ruban(C3.SOR); g2,a2,b2=C3.ruban(C3.ENT); dr=[(2598,1003),(2400,1002),(1420,1002)]; cour=[]
    sa=np.array(b1) if abs(b1[50][1]-1002)<abs(a1[50][1]-1002) else np.array(a1); sb=np.array(a2) if abs(a2[-50][1]-1002)<abs(b2[-50][1]-1002) else np.array(b2)
    for p in sa[::6]:
        if p[0]<1420: j=np.argmin(((sb-p)**2).sum(1)); cour.append(tuple((p+sb[j])/2))
    med=dr+[c for c in cour if c[1]<1490]; L=[P(x,y,alt(x,y)) for x,y in med]; s=np.r_[0,np.cumsum([np.linalg.norm(b-a) for a,b in zip(L[:-1],L[1:])])]; f=lambda t: A([np.interp(t,s,[p[k] for p in L]) for k in range(3)]); m=int(s[-1]/1.5)
    for i in range(m):
        a,b=f(s[-1]*i/m),f(s[-1]*(i+1)/m-.06); d=nrm(b-a); w=nrm(np.cross(d,Y)); v=np.cross(w,d); l=float(np.linalg.norm(b-a)); c=(a+b)/2
        for h0,h1,e in((0,.12,.28),(.12,.38,.14)): G.box('beton',c+v*(h0+h1)/2,d,v,w,l,h1-h0,e,(.62,.62,.60) if i%2 else (.72,.16,.10),'xXyYzZ',.5,.8)
        if i%2==0: G.box('neon',c+v*.395,d,v,w,.18,.03,.06,E((1.,.45,.05),20),'xXYzZ')
        if i%4==0: L_('point',c+v*.55,(1.,.50,.12),13,r=.08)
    # bandeau lumineux et tubes le long des murs
    for i in range(14): x=1470+i*80; neon_mur(P(x,1081,hr(x)+1.9),X_,(.62,.85,1.),1.5,24,40,n=-Z_)
    for x,y in((1140,1180),(1175,1010),(1290,942),(1158,1330)): pass
    r=R(P(2520,917),P(2520,1087)); mur(r,HB-.1,H1+.2,'beton',BET,[(.10,r.L-.10,HB-.1,HB+3.1)],.6,ep=.8); q=R(P(2520,917)+X_*0,P(2520,1087)); chevrons(q,.2,q.L-.2,HB+3.30,.30); lettres(q,q.L/2,HB+3.62,.34,'PARKING  -  2','plast',(.92,.90,.82),.02,.02); G.box('metal',P(2520,1002,H1+.25),X_,Y,Z_,.6,.2,170*U_,(.2,.2,.2),'xXyY')
    L_('point',P(2500,1002,HB+2.9),(1.,.82,.55),90,r=.3)
def vers_piste(a,b,n=0):
    """mur orienté vers la piste"""
    a_,b_=A(a,float),A(b,float); m=(a_+b_)/2; d=(b_-a_)/np.linalg.norm(b_-a_); w=A([-d[1],d[0]]); s=max(dist(*(m+w*k),n) for k in(10,25,45,70)); t=max(dist(*(m-w*k),n) for k in(10,25,45,70)); r=R(P(*a),P(*b)); g=w if s>t else -w
    return r if r.W@A([g[0],0,g[1]])>0 else R(P(*b),P(*a))
def galerie2():
    zone('gal'); HP2=3.0; T=HB+HP2; C=(.62,.62,.60)
    # sol : la trémie de la remontée et la rampe des voitures restent ouvertes
    sol('beton',2520,900,2700,1440,HB); sol('beton',2766,900,2800,1440,HB); sol('beton',2700,900,2766,1040,HB); sol('beton',2700,1310,2766,1440,HB); sol('beton',2800,1318,3000,C3.VY0,HB)
    M=[(2520,928),(2796,928),(2796,1318),(3000,1318),(3000,1420)]; M2=[(2590,1086),(2520,1086)]; W=[(2590,1086),(2590,1320),(2640,1412),(2760,1412),(2796,1402),(2888,1402),(2890,1440)]
    def paroi(L,h0,h1,inv,mat='platre',col=C):
        for a,b in zip(L[:-1],L[1:]): r=vers_piste(a,b); mur(r,h0,h1,mat,col,(),.6); moulure(r,[(0,0),(.02,0),(.02,.9),(0,.92)],h0,'plast',(.10,.17,.20)) ; moulure(r,[(0,0),(.022,0),(.022,.10),(0,.10)],h0+.92,'plast',JA)
    paroi(M,HB,T,True); paroi(W[::-1],HB,T,True); paroi(M2[::-1],HB,T,True)
    q=R(P(3000,1421),P(2978,1421)); q=q if q.W[2]<0 else R(P(2978,1421),P(3000,1421)); mur(q,HB,T,'platre',C,(),.6); q=R(P(2888,1441),P(2896,1441)); q=q if q.W[2]<0 else R(P(2896,1441),P(2888,1441)); mur(q,HB-.6,T,'platre',C,(),.6)
    G.grid('beton',P(2520,900,T),P(3000,900,T),P(3000,1440,T),P(2520,1440,T),16,18,(0,0,6,7),(.42,.42,.41))
    for y in(1000,1090,1180,1270,1360): G.box('beton',P(2690,y,T-.16),X_,Y,Z_,270*U_,.32,.30,(.48,.48,.47),'zZy',.35,.8)
    for i,(y,c) in enumerate(((940,(.70,.05,.03)),(948,(.55,.56,.56)),(955,(.05,.18,.42)))): G.tube('plast',[P(2525,y,T-.45-.02*i),P(2790,y,T-.45-.02*i)],.06,8,c)
    for i,c in enumerate(((.70,.05,.03),(.55,.56,.56),(.72,.45,.05),(.05,.18,.42))): G.tube('plast',[P(2600+i*7,1090,T-.42),P(2600+i*7,1318,T-.42),P(2645+i*6,1404-i*5,T-.42),P(2790,1396-i*7,T-.42),P(2990,1396-i*7,T-.42)],.05,8,c)
    G.box('metal',P(2782,1130,T-.40),X_,Y,Z_,.35,.12,390*U_,(.45,.46,.47),'xXyzZ',.5,1.)
    # garde-corps de la trémie
    for x in(2698,2768): r=R(P(x,1036),P(x,1308)); G.box('beton',P(x,1172,HB+.30),X_,Y,Z_,.12,.7,272*U_,(.60,.60,.58),'xXYzZ',.5,.8); G.tube('metal',[P(x,1036,HB+1.0),P(x,1308,HB+1.0)],.03,6,JA); [G.tube('metal',[P(x,1036+i*27.2,HB+.6),P(x,1036+i*27.2,HB+1.0)],.02,5,JA) for i in range(11)]
    G.grid('beton',P(2700,1310,HB-.12),P(2766,1310,HB-.12),P(2766,1348,HB-.12),P(2700,1348,HB-.12),3,2,(0,0,1,1),(.42,.42,.41)); G.box('beton',P(2733,1311,HB+.30),X_,Y,Z_,70*U_,.7,.12,(.60,.60,.58),'xXYzZ',.5,.8); G.box('beton',P(2733,1311,HB-.25),X_,Y,Z_,66*U_,.5,.2,BET,'yzZ'); chevrons(R(P(2698,1313),P(2768,1313)),0,3.1,HB+.42,.34); chevrons(R(P(2698,1313),P(2768,1313),True),0,3.1,HB+.42,.34)
    polymur([(2598,1003),(2696,1036)],lambda x,y:HB-.1,lambda x,y:HB+.75,ep=.16)
    # éclairage : tubes froids, un sur trois fatigué
    for i,(x,y,ax) in enumerate(((2570,1000,'x'),(2570,1080,'x'),(2650,1130,'z'),(2650,1240,'z'),(2670,1370,'z'),(2790,1360,'x'),(2900,1360,'x'),(2733,985,'x'),(2782,1200,'z'),(2640,960,'x'))): tube_fluo(P(x,y,T-.12),1.5,ax,(.72,.92,1.) if i%3 else (1.,.86,.60),20,52)
    r=R(P(2796,1318),P(2796,928)); 
    for a,b,t in((R(P(2590,1320),P(2590,1086)),2.6,'pl6'),(R(P(2796,928),P(2520,928)),5.,'pl4'),(R(P(3000,1318),P(2796,1318)),4.6,None)): 
        r=R(a.p(a.L,0),a.p(0,0)) if 0 else a; rr=r if (r.W@(P(2690,1180)-r.p(r.L/2,0)))>0 else R(r.p(r.L,0),r.p(0,0)); rr.a=rr.a+Y*HB; porte(rr,b,1.3,2.1,(.32,.36,.38),imposte=0); sortie(rr,b,2.45); objet('extincteur',rr.p(b+1.3,.9,.12),0,1.,'plast',col=(.55,.02,.02))
    # rampe des voitures
    for x,s in((C3.VX0-3,1),(C3.VX1+3,-1)):
        n=10
        for i in range(n):
            ya,yb=C3.VY0+(1760-C3.VY0)*i/n,C3.VY0+(1760-C3.VY0)*(i+1)/n; h=lambda y: HC+(HB-HC)*max(0,(C3.VY1-y))/(C3.VY1-C3.VY0); a,b=P(x,ya),P(x,yb); q=[a+Y*(h(ya)-.1),b+Y*(h(yb)-.1),b+Y*(h(yb)+2.9),a+Y*(h(ya)+2.9)]; q=[q[1],q[0],q[3],q[2]] if s>0 else q; G.grid('beton',*q,3,5,(i*.6,0,i*.6+.6,1.),BET)
            d=nrm(b-a+Y*(h(yb)-h(ya))); v=np.cross(X_,d); v=v if v[1]>0 else -v; G.box('plast',(a+b)/2+Y*((h(ya)+h(yb))/2+.75)+X_*s*.03,d,v,X_,float(np.linalg.norm(b-a+Y*(h(yb)-h(ya))))*.5,.26,.03,JA if i%2 else NO,'xXyYzZ')
            if i%3==1: neon_mur((a+b)/2+Y*((h(ya)+h(yb))/2+2.2),Z_,(.70,.92,1.) if s>0 else (1.,.80,.50),1.3,22,34,n=X_*s)
    n=10
    for i in range(n): ya,yb=C3.VY0+(1760-C3.VY0)*i/n,C3.VY0+(1760-C3.VY0)*(i+1)/n; h=lambda y: HC+(HB-HC)*max(0,(C3.VY1-y))/(C3.VY1-C3.VY0)+2.9; G.grid('beton',P(C3.VX0-3,ya,h(ya)),P(C3.VX1+3,ya,h(ya)),P(C3.VX1+3,yb,h(yb)),P(C3.VX0-3,yb,h(yb)),4,2,(0,0,1,1),(.42,.42,.41))
    sol('beton',C3.VX0-4,C3.VY0,C3.VX1+4,C3.VY1,HC,HB,'z',p=1)
def parking():
    zone('park'); T=HC+2.75; C=(.55,.55,.53)
    for a,b in((1304,1500),(1500,1700),(1700,1900),(1900,2116)): sol('beton',2510,a,2932,b,HC,p=1)
    sol('beton',2932,C3.VY1,2982,1866,HC,p=1); sol('beton',2700,1040,2766,C3.SY1,HC,HB,'z',p=1); sol('beton',2700,C3.SY1,2766,1290,HC,p=1) if C3.SY1<1290 else None
    def paroi(L,h1=T,num=0):
        for a,b in zip(L[:-1],L[1:]): r=R(P(*a),P(*b)); mur(r,HC,h1,'beton',C,(),.7); moulure(r,[(0,0),(.015,0),(.015,.55),(0,.56)],HC+.25,'plast',(.50,.05,.03)); moulure(r,[(0,0),(.016,0),(.016,.08),(0,.08)],HC+.81,'plast',(.8,.8,.78))
    # contour, sens direct : l'observateur est à l'intérieur
    LW_=[(2701,1345),(2552,1345),(2552,1640),(2514,1640),(2514,2112),(2928,2112),(2928,1866),(2980,1866),(2980,1745)]; paroi(LW_ if R(P(2552,1345),P(2552,1640)).W[0]>0 else LW_[::-1])
    paroi([(2765,1345),(2826,1345),(2826,1470),(2798,1480),(2798,1575),(2826,1590),(2826,1770),(2892,1770),(2892,1745)] if R(P(2826,1345),P(2826,1470)).W[0]<0 else [(2892,1745),(2892,1770),(2826,1770),(2826,1590),(2798,1575),(2798,1480),(2826,1470),(2826,1345),(2765,1345)])
    G.grid('beton',P(2510,1330,T),P(2990,1330,T),P(2990,2116,T),P(2510,2116,T),18,30,(0,0,4,8),(.36,.36,.35))
    for y in range(1400,2110,88): G.box('beton',P(2720,y,T-.17),X_,Y,Z_,416*U_,.34,.32,(.42,.42,.41),'zZy',.35,.8)
    for x in(2664,2800): G.tube('plast',[P(x,1350,T-.42),P(x,2105,T-.42)],.06,8,(.62,.04,.03) if x<2700 else (.5,.51,.52)); [G.lathe('metal',P(x,y,T-.55),[(0,0),(.03,.01),(.03,.08)],6,(.7,.55,.2)) for y in range(1380,2100,66)] if x<2700 else None
    # parois de la remontée
    for x,s in((2698,1),(2768,-1)):
        n=8
        for i in range(n): ya,yb=1040+308*i/n,1040+308*(i+1)/n; h=lambda y: HC+(HB-HC)*max(0,C3.SY1-y)/(C3.SY1-1040); a,b=P(x,ya),P(x,yb); q=[a+Y*(h(ya)-.1),b+Y*(h(yb)-.1),b+Y*(HB+.02),a+Y*(HB+.02)]; q=[q[1],q[0],q[3],q[2]] if s>0 else q; G.grid('beton',*q,2,4,(i*.5,0,i*.5+.5,1.),C); d=nrm(b-a+Y*(h(yb)-h(ya))); v=np.cross(X_,d); v=v if v[1]>0 else -v; (h(yb)+.6<HB) and G.box('plast',(a+b)/2+Y*((h(ya)+h(yb))/2+.45)+X_*s*.03,d,v,X_,.9,.22,.03,JA if i%2 else NO,'xXyYzZ')
    for k in range(7): G.box('plast',P(2600,1348+48*k,HC+.015),X_,Y,Z_,92*U_,.01,.10,(.85,.85,.80),'Y')
    for k in range(10): G.box('plast',P(2562,1642+48*k,HC+.015),X_,Y,Z_,92*U_,.01,.10,(.85,.85,.80),'Y')
    for k in range(5): G.box('plast',P(2880,1881+48*k,HC+.015),X_,Y,Z_,92*U_,.01,.10,(.85,.85,.80),'Y')
    # piliers rayés, numéros, voitures en stationnement
    PI2=[(2650,1396),(2650,1492),(2650,1588),(2718,1862),(2718,2016),(2606,1690),(2606,1786),(2606,1882),(2606,1978),(2606,2074),(2834,1930),(2834,2026)]
    for k,(x,y) in enumerate(PI2):
        o=P(x,y,HC); G.box('beton',o+Y*1.37,X_,Y,Z_,.46,2.75,.46,(.60,.60,.58),'xXzZ',.35,.6); G.box('plast',o+Y*.55,X_,Y,Z_,.475,1.1,.475,JA,'xXzZ'); [G.box('plast',o+Y*(.12+j*.44),X_,Y,Z_,.48,.20,.48,NO,'xXzZ') for j in range(3)]
        for r in(R(o+A([.24,0,.3]),o+A([.24,0,-.3])),R(o+A([-.24,0,-.3]),o+A([-.24,0,.3]))): lettres(r,.3,1.45,.30,'ABCDEFGHJK'[k%10]+str(1+k%3),'plast',(.92,.92,.88),.01,.012)
    CARS=[(2600,1372+48*k,[0,math.pi][k%2],[4,0,1,None,2,7][k],0) for k in range(6)]+[(2562,1666+48*k,[math.pi,0,0,math.pi,0,math.pi,0,math.pi,0][k],[6,3,None,4,1,2,None,5,0][k],int(k==4)) for k in range(9)]+[(2880,1905+48*k,[math.pi,0,math.pi,0][k],[1,None,7,2][k],0) for k in range(4)]+[(2717,1940,math.pi/2,0,1),(2804,1652,math.pi/2,6,0)]; CARS=[c for c in CARS if c[3] is not None]
    n=0
    for x,y,ry,c,hh in CARS:
        d=min(dist(x+dx,y+dy,1) for dx in(-19,0,19) for dy in(-44,0,44)) if abs(math.sin(ry))>.5 else min(dist(x+dx,y+dy,1) for dx in(-44,0,44) for dy in(-19,0,19)); dm=max(dist(x+dx,y+dy,1) for dx in((-19,0,19) if abs(math.sin(ry))>.5 else (-44,0,44)) for dy in((-44,0,44) if abs(math.sin(ry))>.5 else (-19,0,19)))
        if dm>.02: print('voiture sur la piste',x,y,round(dm,2)); continue
        auto(P(x,y,HC),ry,VO[c],hh); n+=1
    print('voitures',n)
    # presque pas de lumière : blocs de secours, deux tubes mourants, veilleuses rouges
    sortie(R(P(2798,1575)+Y*HC,P(2798,1480)+Y*HC) if R(P(2798,1575),P(2798,1480)).W[0]<0 else R(P(2798,1480)+Y*HC,P(2798,1575)+Y*HC),2.1,2.2); L_('point',P(2788,1528,HC+2.2),(.1,1.,.4),9,r=.1); r=R(P(2798,1480),P(2798,1575)); r=r if r.W[0]<0 else R(P(2798,1575),P(2798,1480)); r.a=r.a+Y*HC; porte(r,2.1,1.1,2.05,(.30,.06,.05),imposte=0)
    tube_fluo(P(2900,1815,T-.12),1.3,'x',(.72,.92,1.),12,20); tube_fluo(P(2700,2075,T-.12),1.3,'x',(1.,.70,.35),7,11); tube_fluo(P(2738,1500,T-.12),1.3,'z',(.60,.85,1.),5,8)
    for x,y in((2600,1980),(2838,2026),(2826,1720),(2644,1492)): G.box('neon',P(x+(12 if x<2700 else -12),y,HC+2.1),X_,Y,Z_,.06,.08,.14,E((1.,.05,.02),14)); L_('point',P(x+(9 if x<2700 else -9),y,HC+2.1),(1.,.06,.03),3.5,r=.06)
    r=R(P(2612,2110),P(2830,2110)); r=r if r.W[2]<0 else R(P(2830,2110),P(2612,2110)); r.a=r.a+Y*HC; lettres(r,r.L/2,1.35,.42,'22 PLACES','plast',(.85,.84,.78),.02,.015)
if __name__=='__main__':
    rue(); rampe(); galerie2(); parking(); zone('rampe')
    a=P(1500,1044,hr(1500)); K_=G; portail(1500,1044,hr(1500),'x',3.4); zone('rampe'); ecrire()
