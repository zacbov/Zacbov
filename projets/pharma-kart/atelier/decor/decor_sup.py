# Nouveaux lieux : cour anglaise de Bussy, restaurant universitaire, grand escalier Vauquelin, bibliothèque ; objets propres à chaque circuit
from decor_fac import *
import circuits as CI
DH,HB,NV=CI.DH,CI.HB,CI.NV
TEAL=(.10,.42,.33)
def portail(cx,cy,h,axe,larg,txt0='ecr0',txt1='ecr1'):
    """portique de départ ; axe : 'x' ou 'z', sens de la course"""
    o=P(cx,cy,h); a,d=(Z_,X_) if axe=='x' else (X_,Z_); K=(.05,.05,.055); l=larg/2; q=lambda s,y,t=0.: o+a*s+Y*y+d*t
    for s in(-1,1):
        for u,v in((-.14,-.14),(.14,-.14),(.14,.14),(-.14,.14)): G.tube('metal',[q(s*l+u,0,v),q(s*l+u,3.05,v)],.022,6,K)
        for k in range(9):
            for u0,v0,u1,v1 in((-1,-1,1,-1),(1,-1,1,1),(1,1,-1,1),(-1,1,-1,-1)): G.tube('metal',[q(s*l+u0*.14,k*.34,v0*.14),q(s*l+u1*.14,k*.34+.34,v1*.14)],.010,4,K)
    for v,y in((-.14,0),(.14,0),(.14,.28),(-.14,.28)): G.tube('metal',[q(-l-.3,2.78+y,v),q(l+.3,2.78+y,v)],.022,6,K)
    n=int((larg+.6)/.34)
    for k in range(n):
        s0,s1=-l-.3+(larg+.6)*k/n,-l-.3+(larg+.6)*(k+1)/n
        for v in(-.14,.14): G.tube('metal',[q(s0,2.78 if k%2 else 3.06,v),q(s1,3.06 if k%2 else 2.78,v)],.010,4,K)
    w=min(3.9,larg-.35)
    for s,t in((-1,txt0),(1,txt1)):
        r=R(q(-w/2,0),q(w/2,0)); r=r if float(r.W@d)*s>0 else R(q(w/2,0),q(-w/2,0)); G.grid('enseigne',r.p(0,2.18,.10),r.p(r.L,2.18,.10),r.p(r.L,2.70,.10),r.p(0,2.70,.10),6,2,UV(t),(1,1,1,1.)); L_('ecran',r.p(r.L/2,2.45,.2),(.55,1.,.78),42,n=[float(v) for v in r.W],sx=w*.9,sy=.5)
    G.box('metal',q(0,2.44),a,Y,d,w+.06,.58,.18,(.02,.02,.025),'xXyYzZ',.5,2.)
def guirlande(a,b,fl=.35,n=9,i=2.0):
    p=[a+(b-a)*k/12-Y*fl*4*(k/12)*(1-k/12) for k in range(13)]; G.tube('metal',p,.006,3,(.02,.02,.02))
    for k in range(n): t=(k+.5)/n; G.amp.append((a+(b-a)*t-Y*(fl*4*t*(1-t)+.05),CHAUD,i))
    L_('point',(a+b)/2-Y*(fl+.1),CHAUD,34,r=.4)
# ================================================================ COUR ANGLAISE DE L'AMPHITHÉÂTRE BUSSY
def bussy():
    zone('bussy'); x0,x1,y0,y1,ym=4724,4822,904,1420,1180; F_=(.035,.05,.045)
    sol('ext',x0,y0,x1,ym,H1); sol('acier',x0,ym,x1,y1,0.,H1,'z')
    W=R(P(x0,y1,H1),P(x0,y0,H1)); u=lambda y:(y1-y)*U_; ho=-H1; D=[(1120,'pl10'),(1000,'pl10')]
    f=[(u(y)-.62,u(y)+.62,.95,2.55,.3,.22) for y in(1172,1060,945)]; mur(W,0,ho,'pierre',PI_,f,.45); moulure(W,PLIN,0,'pierre',PI_,e=1.5); moulure(W,BAND,ho-.22,'pierre',PI_,e=1.3)
    for i,o in enumerate(f): G.grid('vitre',W.p(o[0],o[2],-.2),W.p(o[1],o[2],-.2),W.p(o[1],o[3],-.2),W.p(o[0],o[3],-.2),1,2,UV('fen%d'%(i%3)),(1,1,1,.75)); archivolte(W,o[0],o[1],o[3]-o[4],o[4],.15,.05,'pierre',PI_)
    for y,p in D: porte(W,u(y),1.9,2.2,imposte=.35,plaque=p,vitre=True); applique(W,u(y)-1.5,2.1,90); applique(W,u(y)+1.5,2.1,90)
    E_=R(P(x1,y0,H1),P(x1,y1,H1)); mur(E_,0,ho+.12,'pierre',PI_,(),.5); moulure(E_,PLIN,0,'pierre',PI_,e=1.5); moulure(E_,BAND,ho-.05,'pierre',PI_,e=1.6)
    N=R(P(x0,y0,H1),P(x1,y0,H1)); mur(N,0,ho-.05,'pierre',PI_,(),.45); G.box('pierre',P((x0+x1)/2,y0+3,-.06),X_,Y,Z_,(x1-x0)*U_,.16,.34,PI_,'yZ',.35,.6); G.box('neon',P((x0+x1)/2,y0+7.2,-.05),X_,Y,Z_,3.5,.035,.03,E((1.,.25,.05),16),'yYZ',.5,2.); G.lampe('filet',P((x0+x1)/2,y0+9,-.08),(1.,.3,.08),10,n=[0,-.5,1],sx=3.4,sy=.05,d=[1.,0,0])
    # escalier métallique : limons, mains courantes, contremarches
    sl=-H1/((y1-ym)*U_); h=lambda y:H1+(y-ym)*U_*sl; dd=nrm(P(x0,y1,0.)-P(x0,ym,H1)); vv=np.cross(dd,X_); vv=vv if vv[1]>0 else -vv; Lg=np.linalg.norm(P(x0,y1,0.)-P(x0,ym,H1)); mid=(P(0,ym,H1)+P(0,y1,0.))/2
    for x,s in((x0+3,1),(x1-3,-1)):
        c=mid.copy(); c[0]=PF.mx(x); G.box('metal',c+vv*.06,dd,vv,np.cross(dd,vv),Lg,.34,.05,F_,'xXyYzZ',.5,.5); G.box('neon',c+vv*.245,dd,vv,np.cross(dd,vv),Lg-.1,.012,.03,E((.15,.65,1.),13),'xXYzZ',.5,2.)
        a,b=P(x,ym-4,H1),P(x,y1,0.); n=16
        for v in(.55,1.0): G.tube('metal',[a+Y*v,b+Y*v],.024,6,F_)
        for k in range(n+1): q=a+(b-a)*k/n; G.tube('metal',[q,q+Y*1.0],.016,4,F_)
        for k in range(4): G.lampe('filet',a+(b-a)*(k+.5)/4+vv*.3+X_*s*.06,(.15,.65,1.),6,n=[0,1,0],sx=2.4,sy=.05,d=[float(z) for z in dd])
    garde(P(x0-3,y0+4),P(x0-3,y1+2)); G.box('pierre',P(x0-3,(y0+y1)/2,-.05),X_,Y,Z_,.36,.22,(y1-y0)*U_,PI_,'xXYzZ',.35,1.5)
    for y in(960,1090,1235,1330): guirlande(P(x0-2,y,1.0),P(x1+8,y+14,1.6))
    for y in(1062,945): L_('fen',W.p(u(y),1.8,.15),CHAUD,24,n=[float(v) for v in W.W],sx=1.2,sy=1.4)
    for k,y in enumerate(range(930,1410,60)):                        # lierre et pots le long de la rue
        if k%2: feuillage(P(x1-2,y,-.35 if y<1200 else .25),(.10,.38,.9),110,.06,(.035,.085,.025),.2,'feuille',np.random.default_rng(k))
    zone('bussy','B'); portail(4773,1150,H1,'z',4.0)
# ================================================================ RESTAURANT UNIVERSITAIRE
def tablee(o,ry,l=1.7,n=2,col=(.70,.12,.06),sx=1):
    c,s=math.cos(ry),math.sin(ry); u,w=A([c,0,-s]),A([s,0,c]); B=(.62,.44,.26); K=(.35,.36,.38)
    G.box('bois',o+Y*.75,u,Y,w,l,.045,.80,B,'xXyYzZ',.5,.6)
    for a in(-1,1): G.box('metal',o+u*a*(l/2-.2)+Y*.37,u,Y,w,.05,.73,.55,K,'xXzZ')
    for a in range(n):
        for b in(-1,1):
            q=o+u*((a+.5)/n-.5)*l*.9+w*b*.62; G.box('plast',q+Y*.45,u,Y,w,.40,.035,.40,col,'xXyYzZ'); G.box('plast',q+w*b*.19+Y*.68,u,Y,w,.40,.42,.03,col,'xXyYzZ')
            for e in(-1,1):
                for f in(-1,1): G.tube('metal',[q+u*e*.17+w*f*.17,q+u*e*.16+w*f*.16+Y*.44],.011,4,K)
    for a in range(n):                                              # plateaux
        q=o+u*((a+.5)/n-.5)*l*.9+w*(.16 if a%2 else -.16)+Y*.785; G.box('plast',q,u,Y,w,.40,.015,.29,(.12,.30,.22),'xXYzZ'); G.lathe('marbre',q+Y*.008,[(0,0),(.07,.004),(.105,.022),(.10,.024),(0,.012)],10,(.85,.84,.80)); G.lathe('verre',q+u*.15+w*.09,[(.025,0),(.032,.10)],8,(.9,.9,.9))
def resto():
    zone('resto'); X0,X1,Y0,Y1=2564,2815,944,1482; HR=3.35; M=(.86,.84,.78); sol('carrel',X0,942,X1,1486)
    N=R(P(X0,Y0),P(X1,Y0)); Es=R(P(2810,Y0),P(2810,Y1)); S=R(P(X1,Y1),P(X0,Y1)); W=R(P(X0,Y1),P(X0,Y0)); a=lambda x:(x-X0)*U_; b=lambda x:(X1-x)*U_
    oN=[(a(2606),a(2692),0,2.75,0,.12)]; oS=[(b(2718),b(2634),0,2.7,0,.05)]; oW=[(W.L*(i+.5)/7-.75,W.L*(i+.5)/7+.75,.85,2.75,0,.22) for i in range(7)]
    for r,o in((N,oN),(Es,[]),(S,oS),(W,oW)):
        mur(r,0,HR,'platre',M,o,.45); moulure(r,PLIN,0,'marbre',(.05,.05,.055),*( (0,None) if not o or o[0][2]>0 else (0,o[0][0])))
        for p,q in ([(0,r.L)] if not o or o[0][2]>0 else [(0,o[0][0]),(o[0][1],r.L)]):
            if q-p>.1 and (not o or o[0][2]>.8 or True): G.grid('platre',r.p(p,.26,.012),r.p(q,.26,.012),r.p(q,.80,.012),r.p(p,.80,.012),max(1,int((q-p)/.45)),1,(0,0,(q-p)*.35,.2),TEAL); r.bx('bois',(p+q)/2,.83,.02,q-p,.05,.05,(.55,.36,.20),'xXyYZ',.5,.6)
    for i,o in enumerate(oW): G.grid('vitre',W.p(o[0],o[2],-.2),W.p(o[1],o[2],-.2),W.p(o[1],o[3],-.2),W.p(o[0],o[3],-.2),1,1,UV('fen%d'%(4+i%4)),(1,1,1,0)); W.bx('bois',(o[0]+o[1])/2,o[2]-.03,.06,1.7,.05,.22,(.55,.36,.20),'xXyYZ')
    G.grid('platre',P(X0,Y0,HR),P(X1,Y0,HR),P(X1,Y1,HR),P(X0,Y1,HR),12,24,(0,0,4,8),(.82,.82,.80))
    for x in(2606,2676,2760):                                       # pavés lumineux et rails de bois au plafond
        for y in range(975,1480,72):
            if x==2760 and 1225<y<1280: continue
            G.box('metal',P(x,y,HR-.03),X_,Y,Z_,.42,.05,1.30,(.7,.7,.7),'xXzZ'); G.grid('neon',P(x-4,y-13,HR-.058),P(x+4,y-13,HR-.058),P(x+4,y+13,HR-.058),P(x-4,y+13,HR-.058),1,1,(0,0,1,1),E((1.,.88,.70),17)); L_('neonp',P(x,y,HR-.09),(1.,.86,.66),17,n=[0,-1,0],sx=.36,sy=1.2,d=[1.,0,0])
    # self : comptoir inox, étagère chauffante, vitrine, enseignes
    IN=(.55,.56,.57); c=P(2752,1092); ly=(1222-962)*U_; G.box('metal',c+Y*.44,X_,Y,Z_,.80,.88,ly,(.30,.31,.32),'xXzZ',.5,.6); G.box('metal',c+Y*.90,X_,Y,Z_,.92,.05,ly+.1,IN,'xXyYzZ',.5,.6); G.box('bois',c+Y*.45-X_*.405,X_,Y,Z_,.02,.70,ly-.3,(.55,.36,.20),'xzZyY',.5,.7)
    for e in(-.50,-.56,-.62): G.tube('metal',[c+X_*e+Y*.84-Z_*ly/2,c+X_*e+Y*.84+Z_*ly/2],.014,6,IN)
    G.box('metal',c+Y*1.62+X_*.05,X_,Y,Z_,.55,.05,ly-.4,IN,'xXyYzZ',.5,.6); G.box('neon',c+Y*1.585+X_*.05,X_,Y,Z_,.10,.015,ly-.7,E((1.,.60,.28),20),'y',.5,2.); L_('neonp',c+Y*1.56+X_*.05,(1.,.62,.30),60,n=[0,-1,0],sx=.2,sy=ly-.7,d=[1.,0,0])
    for k in range(7): z=(k/6-.5)*(ly-.5); G.tube('metal',[c+X_*.28+Y*.92+Z_*z,c+X_*.28+Y*1.62+Z_*z],.014,5,IN)
    G.grid('verre',c+A([-.24,1.0,-ly/2+.25]),c+A([-.24,1.0,ly/2-.25]),c+A([-.20,1.55,ly/2-.25]),c+A([-.20,1.55,-ly/2+.25]),1,1,(0,0,1,1),(.9,.95,1.,.2)); rg=np.random.default_rng(4)
    for k in range(18):                                             # plats
        o=c+A([.02+.12*(k%2),.93,(k/17-.5)*(ly-.9)]); cc=[(.75,.30,.05),(.20,.40,.08),(.80,.62,.25),(.55,.10,.05),(.85,.80,.65)][k%5]; G.box('metal',o,X_,Y,Z_,.34,.05,.24,IN,'xXzZ'); G.lathe('plast',o+Y*.02,[(.11,0),(.09,.04),(.04,.065),(0,.07)],8,cc)
    for k,m in enumerate(('menu0','menu1','menu2')): 
        y=1010+k*82; q=P(2806,y,2.2); G.box('bois',q,X_,Y,Z_,.05,1.0,.92,(.10,.06,.03),'xyYzZ'); G.grid('enseigne',q+A([-.03,-.46,-.42]),q+A([-.03,-.46,.42]),q+A([-.03,.46,.42]),q+A([-.03,.46,-.42]),2,2,UV(m),(1,1,1,.55)); L_('ecran',q-X_*.12,(1.,.85,.6),7,n=[-1,0,0],sx=.7,sy=.7)
    # bloc technique et panneau « restaurant universitaire »
    for r in(R(P(2716,1270),P(2716,1236)),R(P(2810,1236),P(2716,1236)),R(P(2716,1270),P(2810,1270))): mur(r,0,HR,'platre',TEAL,(),.5)
    for r in(R(P(2716,1486),P(2716,1432)),R(P(2810,1432),P(2716,1432))): mur(r,0,HR,'platre',M,(),.5)
    r=R(P(2716,1270),P(2716,1236)); G.grid('enseigne',r.p(.2,1.2,.03),r.p(1.3,1.2,.03),r.p(1.3,2.43,.03),r.p(.2,2.43,.03),2,2,UV('menu3'),(1,1,1,.5)); objet('extincteur',R(P(2716,1486),P(2716,1432)).p(1.2,1.0,.10),0,1.,'plast',col=(.55,.02,.02))
    r=S; G.grid('enseigne',r.p(b(2726),2.78,.05),r.p(b(2626),2.78,.05),r.p(b(2626),3.17,.05),r.p(b(2726),3.17,.05),6,1,UV('self'),(1,1,1,.8)); r=N; G.grid('enseigne',r.p(a(2600),2.86,.05),r.p(a(2698),2.86,.05),r.p(a(2698),3.24,.05),r.p(a(2600),3.24,.05),6,1,UV('self'),(1,1,1,.8))
    CC=[(.72,.10,.04),(.90,.48,.05),(.08,.36,.28),(.10,.22,.50)]; k=0
    for x,y,ry in((2598,1308,0),(2598,1340,0),(2598,1372,0),(2684,1096,0),(2684,1132,0),(2684,1168,0),(2745,1310,0),(2745,1352,0),(2745,1394,0),(2590,966,0),(2590,1440,0)):
        tablee(P(x,y),ry,1.25 if x in(2598,2684) else 1.5 if x==2745 else .95,1 if x==2590 else 2,CC[k%4]); k+=1
    for x,y in((2632,1277),(2632,1403),(2654,1067),(2654,1197)): G.lathe('plast',P(x,y),[(.13,0),(.16,.02),(.18,.30),(.19,.32)],12,(.80,.78,.72)); feuillage(P(x,y,.72),(.24,.38,.24),90,.08,(.05,.14,.03),.2,'feuille',rg)
    # façade et porte vers le jardin haut
    zone('terrE'); q=R(P(2815,942),P(2562,942)); c=(2815-2649)*U_; q.bx('bois',c,3.0,.35,4.4,.10,.9,(.45,.05,.03),'xXyYZ'); G.grid('enseigne',q.p(c-1.9,3.10,.30),q.p(c+1.9,3.10,.30),q.p(c+1.9,3.45,.30),q.p(c-1.9,3.45,.30),6,1,UV('self'),(1,1,1,.8)); L_('ecran',q.p(c,2.8,.5),CHAUD,60,n=[0,-1,0],sx=3.6,sy=.5)
    zone('perron','A'); cordons([P(2628,1495),P(2726,1495)],1.4); zone('perron','B'); cordons([P(2594,1518),P(2594,1624)],1.5)
# ================================================================ GRAND ESCALIER VAUQUELIN
ETC=[(.05,1.,.35),(.10,.60,1.),(.55,.18,1.),(1.,.35,.06),(1.,.72,.25)]
def escalier():
    x0,x1,y0,y1=3996,4192,582,806; top=HB+3.5; coupe_=3.3
    murs=[R(P(x0,y1),P(x0,y0)),R(P(x0,y0),P(x1,y0)),R(P(x1,y0),P(x1,y1))]
    for z,v0,v1 in(('esc',0,coupe_),('escH',coupe_,top)):
        zone(z)
        for i,r in enumerate(murs):
            O=[]
            if i==1:
                for j in range(5):
                    hh=DH*(2*j+1)
                    for c in(r.L*.25,r.L*.75):
                        if v0<=hh+.75 and hh+2.45<=v1: O.append((c-.62,c+.62,hh+.75,hh+2.45,.35,.22))
            mur(r,v0,v1,'platre',CR if z=='esc' else (.84,.78,.68),O,.55)
            for o in O: k=int(o[2])%3; G.grid('vitre',r.p(o[0],o[2],-.18),r.p(o[1],o[2],-.18),r.p(o[1],o[3],-.18),r.p(o[0],o[3],-.18),1,2,UV('fen%d'%(5+k)),(1,1,1,0)); archivolte(r,o[0],o[1],o[3]-.35,.35,.14,.05,'platre',BL); r.bx('pierre',(o[0]+o[1])/2,o[2]-.05,.07,1.5,.10,.18,PI_,'xXyYZ')
    zone('escH'); r=R(P(x1,y1),P(x0,y1)); mur(r,4.5,HB-.02,'platre',(.84,.78,.68),(),.55); r=R(P(x1,792),P(x0,792)); mur(r,3.05,5.87,'platre',(.84,.78,.68),(),.55); moulure(r,PLIN,3.05,'marbre',(.20,.23,.19))      # premier palier : cloison devant l'arc de la galerie
    G.grid('platre',P(x0,y0,top),P(x1,y0,top),P(x1,y1,top),P(x0,y1,top),7,8,(0,0,3,3),BL)
    for i,m in enumerate(murs): moulure(m,CORN,top-.62,'platre',BL)
    K=(.035,.034,.036)
    for k in range(NV):
        E_=k%2==0; a=CI.volee(k); zone('esc' if k<2 else 'escH'); sol('tapis',*a[:4],a[4],a[5],'z',p=1)
        xa,xb=a[0],a[2]; A0,A1=P(0,a[3],a[4]),P(0,a[1],a[5]); dd=nrm(A1-A0); Lg=np.linalg.norm(A1-A0); vv=np.cross(X_,dd); vv=vv if vv[1]>0 else -vv; mid=(A0+A1)/2; at=lambda x,t,v=0.: A([PF.mx(x),0,0])+A0*A([0,1,1])+(A1-A0)*t+vv*v; ww=np.cross(dd,vv)
        G.grid('platre',at(xa,1,-.22),at(xb,1,-.22),at(xb,0,-.22),at(xa,0,-.22),6,7,(0,0,1.4,1.7),BL)      # dessous de la volée
        ci=(xb+1.5) if not E_ else (xa-1.5); cm=(xa+1.2) if not E_ else (xb-1.2); c=ETC[(k//2)%5]
        q=mid*A([0,1,1])+A([PF.mx(ci),0,0]); G.box('marbre',q-vv*.02,dd,vv,ww,Lg,.42,.14,(.70,.66,.58),'xXyYzZ',.4,.5)      # limon
        q=mid*A([0,1,1])+A([PF.mx(cm),0,0]); G.box('marbre',q+vv*.10,dd,vv,ww,Lg,.22,.05,(.20,.23,.19),'xXyYzZ',.4,.5); G.box('neon',q+vv*.222,dd,vv,ww,Lg-.1,.016,.035,E(c,14),'xXyYzZ',.5,2.); [G.lampe('filet',at(cm+(2 if not E_ else -2),t,.26),c,4.5,n=[0,1,0],sx=2.2,sy=.05,d=[float(z) for z in dd]) for t in(.25,.75)]
        for j in range(13): t=(j+.5)/13; G.tube('dore',[at(xa+3.5,t,.012),at(xb-3.5,t,.012)],.011,4,(.80,.60,.28))      # barres de tapis
        n=22
        for j in range(n+1): t=j/n; p=at(ci,t,.18); G.tube('metal',[p,p*A([1,0,1])+Y*(p[1]+.72)],.010,3,K)
        G.tube('bois',[at(ci,0,.18)+Y*.74,at(ci,1,.18)+Y*.74],.034,7,(.17,.08,.035))
        # palier d'arrivée
        l=CI.palier(k); h=l[4]; zone('esc' if k<2 else 'escH')
        if k<NV-1: sol('int',l[0]-1,l[1]-1,l[2]+1,l[3]+1,h,p=1)
        yb=l[3] if E_ else l[1]; G.grid('platre',P(x0,l[1]-2,h-.24),P(x1,l[1]-2,h-.24),P(x1,l[3]+2,h-.24),P(x0,l[3]+2,h-.24),7,3,(0,0,3,1),BL); G.box('platre',P((x0+x1)/2,yb+(-.5 if E_ else .5),h-.13),X_,Y,Z_,(x1-x0)*U_,.24,.06,BL,'Z' if E_ else 'z',.35,.6)
        ly=(l[1]+l[3])/2; q=P(4095,ly,h+DH*2-.26 if k<NV-2 else top-.05)
        if k<NV-2: lanterne(q,.18,150)
        elif E_: lustre(P(4095,ly+4,top-.05),.8,330)
        L_('point',P(4095,ly,h+1.9),ETC[(k//2)%5] if not E_ else CHAUD,16,r=.3)
        if not E_:                                                  # numéro d'étage sur le mur du palier sud
            j=(k+1)//2
            if j<=4: ym=792 if j==1 else y1; r=R(P(x1,ym),P(x0,ym)); G.grid('enseigne',r.p(r.L/2-.62,h+.95,.04),r.p(r.L/2+.62,h+.95,.04),r.p(r.L/2+.62,h+2.27,.04),r.p(r.L/2-.62,h+2.27,.04),2,2,UV('et%d'%j),(1,1,1,1.)); L_('ecran',r.p(r.L/2,h+1.6,.2),ETC[(k//2)%5],22,n=[float(v) for v in r.W],sx=1.1,sy=1.1); [applique(r,r.L/2+s*2.2,h+1.75,60) for s in(-1,1)]
    zone('escH'); garde(P(4098,743),P(4190,743),1.0,HB)
    # palier du quatrième étage
    zone('escH'); sol('int',3997,744,4198,905,HB,p=1); h4=3.5; C4=(.84,.78,.68)
    for r,o in((R(P(3996,905,HB),P(3996,806,HB)),()),(R(P(4196,905,HB),P(3996,905,HB)),()),(R(P(4196,806,HB),P(4196,905,HB)),[((832-806)*U_,(896.2-806)*U_,0,2.95,.7,.15)])): interieur(r,h4,o,seg=.45,col=C4)
    r=R(P(4196,806,HB),P(4196,905,HB)); archivolte(r,(832-806)*U_,(896.2-806)*U_,2.25,.7,.18,.06,'platre',BL); G.grid('enseigne',r.p((864.1-806)*U_-1.45,3.0,.05),r.p((864.1-806)*U_+1.45,3.0,.05),r.p((864.1-806)*U_+1.45,3.26,.05),r.p((864.1-806)*U_-1.45,3.26,.05),5,1,UV('bibl'),(1,1,1,.9))
    plafond(3996,806,4196,905,HB+h4,(4062,4130),(),); lanterne(P(4096,858,HB+h4),.6,230); r=R(P(4196,905,HB),P(3996,905,HB)); cadre(r,r.L*.5,1.85,2.65,1.4,UVT('escalier_nord_est')); applique(r,r.L*.5-2.2,1.9); applique(r,r.L*.5+2.2,1.9)
# ================================================================ BIBLIOTHÈQUE
def rayon(r,u,l,h=2.75,p=.32,dos=True,i=0):
    """rayonnage plein de livres contre un mur"""
    B=(.20,.095,.04); n=max(1,round(l/1.25)); 
    r.bx('bois',u,h+.06,p/2+.02,l+.10,.12,p+.08,B,'xXyYZ',.6,.6); r.bx('bois',u,.05,p/2,l,.10,p,B,'xXYZ',.6,.6)
    for k in range(n):
        c=u-l/2+(k+.5)*l/n; w=l/n-.05; a=UV('livres' if (i+k)%2 else 'livres2'); f=((i*3+k*7)%5)*.12; q0=a[0]+(a[2]-a[0])*f; q1=q0+(a[2]-a[0])*min(1-f,.50); G.grid('livre',r.p(c-w/2,.10,p-.06),r.p(c+w/2,.10,p-.06),r.p(c+w/2,h,p-.06),r.p(c-w/2,h,p-.06),3,5,(q0,a[1],q1,a[3]),(1,1,1))
    for k in range(n+1): r.bx('bois',u-l/2+k*l/n,h/2,p/2+.01,.06,h,p+.02,B,'xXZ',.6,.7)
def lampe_verte(o):
    G.lathe('dore',o,[(.07,0),(.075,.015),(.012,.03),(.010,.30)],8,(.75,.55,.22)); G.box('neon',o+Y*.33,X_,Y,Z_,.24,.07,.12,E((.10,.95,.30),7),'xXYzZ',.5,2.); G.box('neon',o+Y*.292,X_,Y,Z_,.22,.01,.10,E(CHAUD,26),'y',.5,2.); L_('spot',o+Y*.28,CHAUD,13,n=[0,-1,0],a=2.2)
def biblio():
    zone('biblio'); X0,X1,Y0,Y1=4201,4741,612,897; h=4.4; C4=(.80,.72,.60); fa,fb=CI.FEN; sol('parquet',4198,Y0,X1,904,HB,p=1); sol('bois',fa,862,fb,904,HB+.42,HB,'z',p=1)
    N=R(P(X0,Y0,HB),P(X1,Y0,HB)); E_=R(P(X1,Y0,HB),P(X1,Y1,HB)); S=R(P(X1,Y1,HB),P(X0,Y1,HB)); W=R(P(X0,Y1,HB),P(X0,Y0,HB)); s=lambda x:(X1-x)*U_
    fen=[(s(c)-.70,s(c)+.70,1.0,2.95,.6,.24) for c in(4245,4310,4375,4440,4505)]; ob=[(s(fb),s(fa),0,3.45,1.1,.30)]; interieur(S,h,ob+fen,pil=(),seg=.45,col=C4,sou=False); interieur(N,h,seg=.45,col=C4,sou=False); interieur(E_,h,seg=.45,col=C4,sou=False); interieur(W,h,[(0.02,(Y1-832)*U_,0,2.95,.7,.15)],seg=.45,col=C4,sou=False)
    for i,o in enumerate(fen): G.grid('vitre',S.p(o[0],o[2],-.2),S.p(o[1],o[2],-.2),S.p(o[1],o[3],-.2),S.p(o[0],o[3],-.2),1,2,UV('fen%d'%(4+i%4)),(1,1,1,0)); archivolte(S,o[0],o[1],o[3]-.6,.6,.16,.05,'platre',BL)
    plafond(X0,Y0,X1,Y1,HB+h,[X0+73*(i+1) for i in range(7)],(710,808),col=(.55,.40,.26),mat='bois')
    # la grande fenêtre : cadre, éclats, enseigne, tremplin
    ua,ub=s(fb),s(fa); B=(.30,.15,.06)
    for u in(ua-.05,ub+.05): S.bx('bois',u,1.72,.03,.16,3.44,.16,B,'xXZ',.6,.6)
    archivolte(S,ua,ub,2.35,1.1,.20,.09,'bois',B); G.grid('enseigne',S.p((ua+ub)/2-1.9,3.62,.07),S.p((ua+ub)/2+1.9,3.62,.07),S.p((ua+ub)/2+1.9,4.05,.07),S.p((ua+ub)/2-1.9,4.05,.07),6,1,UV('saut'),(1,1,1,1.)); L_('ecran',S.p((ua+ub)/2,3.4,.3),(1.,.4,.12),40,n=[float(v) for v in S.W],sx=3.6,sy=.4)
    for x in(fa+1.5,fb-1.5): G.box('neon',P(x,883,HB+.27),X_,nrm(Y+Z_*-.226) if 0 else Y,nrm(Z_+Y*.226),.03,.03,1.85,E((1.,.30,.05),15),'xXyYzZ',.5,2.); G.lampe('filet',P(x,883,HB+.36),(1.,.35,.08),8,n=[0,1,0],sx=1.8,sy=.05,d=[0,0,1.])
    # rayonnages contre les murs
    rayon(N,(4272-X0)*U_,(4334-4210)*U_,3.0,i=0); rayon(N,(4440-X0)*U_,(4540-4345)*U_,3.0,i=2); rayon(N,(4640-X0)*U_,(4736-4550)*U_,3.0,i=5); rayon(E_,E_.L/2,E_.L-.5,3.0,i=1); rayon(W,(Y1-720)*U_,(822-622)*U_-.2,3.0,i=3)
    for x in(4236,4288):                                       # épis
        a,b=P(x-5,738,HB),P(x-5,632,HB); r=R(a,b) if R(a,b).W[0]<0 else R(b,a); rayon(r,r.L/2,r.L,2.3,.24,i=x); a,b=P(x+5,738,HB),P(x+5,632,HB); r=R(a,b) if R(a,b).W[0]>0 else R(b,a); rayon(r,r.L/2,r.L,2.3,.24,i=x+1); G.box('bois',P(x,738.5,HB+1.17),X_,Y,Z_,.98,2.34,.06,(.20,.095,.04),'xXYZ',.6,.6); G.box('dore',P(x,740.6,HB+1.7),X_,Y,Z_,.34,.20,.02,(.75,.55,.25),'xXyYZ')
    for x in(4712,):
        for y in(670,752,834): a,b=P(x-7,y-28,HB),P(x-7,y+28,HB); r=R(a,b) if R(a,b).W[0]<0 else R(b,a); rayon(r,r.L/2,r.L,2.0,.26,i=y)
    rg=np.random.default_rng(9)
    for x in(4412,4500):                                            # tables de lecture
        for y in(812,868):
            o=P(x,y,HB); table(o,0,3.6,1.25)
            for a in(-1.1,0,1.1): lampe_verte(o+X_*a+Y*.80)
            for a in range(6): u=-1.5+a*.6; G.box('tissu',o+A([u,.81,(.32 if a%2 else -.32)]),X_,Y,Z_,.30,.03,.22,[(.35,.05,.04),(.05,.12,.25),(.08,.20,.10),(.60,.50,.35)][rg.integers(4)],'xXYzZ')
            for a in range(4):
                for b in(-1,1): q=o+A([-1.2+a*.8,0,b*.86]); G.box('bois',q+Y*.46,X_,Y,Z_,.42,.05,.42,(.17,.08,.035),'xXyYzZ'); G.box('bois',q+Y*.78+Z_*b*.19,X_,Y,Z_,.42,.55,.04,(.17,.08,.035),'xXyYzZ'); [G.box('bois',q+Y*.22+X_*e*.18+Z_*f*.18,X_,Y,Z_,.045,.44,.045,(.17,.08,.035),'xXzZ') for e in(-1,1) for f in(-1,1)]
    buste('auguste',P(4364,770,HB),0.,1.3); buste('marcaurele',P(4546,772,HB),0.,.95); buste('rheteur',P(4688,888,HB),math.pi,1.1)
    for x in(4240,4376,4522,4668):
        for y in(660,760): lanterne(P(x,y,HB+h-.05),.75,190)
    lanterne(P(4270,862,HB+h-.05),.75,190); lustre(P(4600,800,HB+h-.05),.9,360)
    # vu de la cour : la lucarne éclairée et son enseigne
    zone('cour'); q=R(P(4215,899),P(4826,899)); c=(4612-4215)*U_; l=(fb-fa)*U_; Zc=(.40,.44,.50)
    v0=HB-.03; L=q.L                                                # toit d'ardoise relevé au droit de la bibliothèque
    for a_,b_ in((0,c-l/2-.2),(c+l/2+.2,L)): n=max(1,int((b_-a_)/2.6)); G.grid('toit',q.p(a_,v0,-.02),q.p(b_,v0,-.02),q.p(b_,v0+4.6,-.02),q.p(a_,v0+4.6,-.02),n,3,(0,0,(b_-a_)*.4,1.9),(.30,.33,.38))
    G.grid('toit',q.p(0,v0+4.6,.12),q.p(L,v0+4.6,.12),q.p(L,v0+5.9,-5),q.p(0,v0+5.9,-5),10,1,(0,0,L*.4,2.),(.30,.33,.38)); q.bx('zinc',L/2,v0+4.6,.06,L,.12,.22,(.30,.46,.42),'xXyYZ',.5,2.5)
    for i in(0,1,2,3): u=(i+.5)*L/7; q.bx('zinc',u,v0+1.75,.12,1.35,2.5,.28,(.42,.46,.52),'xXZ',.5,3); q.bx('zinc',u,v0+3.08,.16,1.6,.16,.42,(.30,.46,.42),'xXyYZ',.5,3); G.grid('vitre',q.p(u-.5,v0+.75,.27),q.p(u+.5,v0+.75,.27),q.p(u+.5,v0+2.8,.27),q.p(u-.5,v0+2.8,.27),1,1,UV('fen%d'%(i%3)),(1,1,1,.7))
    for sg in(-1,1): q.bx('zinc',c+sg*(l/2+.16),HB+1.75,.10,.32,3.7,.34,Zc,'xXZ',.5,.8)
    q.bx('zinc',c,HB+3.70,.20,l+1.0,.34,.60,(.30,.46,.42),'xXyYZ',.5,.9); q.bx('pierre',c,HB-.16,.10,l+.7,.28,.50,PI_,'xXyYZ',.35,.8); a=UV('livres'); G.grid('vitre',q.p(c-l/2,HB,.02),q.p(c+l/2,HB,.02),q.p(c+l/2,HB+3.55,.02),q.p(c-l/2,HB+3.55,.02),4,3,a,(1,1,1,.55))
    G.grid('enseigne',q.p(c-2.1,HB-1.05,.30),q.p(c+2.1,HB-1.05,.30),q.p(c+2.1,HB-.60,.30),q.p(c-2.1,HB-.60,.30),6,1,UV('bibl'),(1,1,1,1.)); L_('ecran',q.p(c,HB+1.6,.35),CHAUD,190,n=[0,-.35,1.],sx=3.8,sy=3.0)
# ================================================================ OBJETS PROPRES À CHAQUE CIRCUIT
def propres():
    H0=0.
    zone('galerie','C'); cordons([P(4080,814),P(4080,888)],1.4)
    zone('arcN','B'); cordons([P(4107,905),P(4194,905)],1.3); cordons([P(4104,1526),P(4194,1526)],1.3)
    zone('arcN','C'); cordons([P(4100,1538),P(4100,1630)],1.4); portail(4149,1446,0,'z',3.75)
    zone('arcS','C'); PL=PILE
    for ya,yb in[(PL[2*i+1],PL[2*i+2]) for i in range(len(PL)//2-1)]:
        pass
    _,g,d=CI.ruban(CI.TERRB); f=lambda q: [P(x,y) for x,y in q if y<934 and x<3338]
    for z in('terrE',): zone(z,'B'); tuyau(f(g)); tuyau(f(d))
    _,g,d=CI.ruban(CI.COURB); zone('cour','B')
    for q in(g,d): tuyau([P(x,y) for x,y in q if y>1430 and x>4222 and x<4818])
    _,g,d=CI.ruban(CI.COURC); zone('cour','C')
    # toiture des arcades et du hall, vue pendant le saut
    for xa,ya,xb,yb in((4215,6.22,3990,7.3),(3990,7.3,3330,7.3)): G.grid('toit',P(xb,2246,yb),P(xa,2246,ya),P(xa,905,ya),P(xb,905,yb),6,24,(0,0,(xa-xb)*U_*.4,24),(.30,.33,.38))
    for y in range(1010,2246,150): G.box('zinc',P(4102,y,6.80),nrm(P(3990,y,7.3)-P(4215,y,6.22)),nrm(np.cross(Z_,nrm(P(3990,y,7.3)-P(4215,y,6.22)))),Z_,225*U_,.06,.10,(.30,.46,.42),'YzZ',.5,2.)
    for q in(g,d): tuyau([P(x,y) for x,y in q if y>1500 and x>4222])
    for x in(4560,4664): G.tube('plast',[P(x,1186+i*21,.17) for i in range(15)],.17,10,(.80,.05,.03)); tuyau([P(x,960),P(x,1180)])
    for x in(4545,4680): reverbere(P(x,1330 if x<4600 else 1160),math.pi/2,1.0,300) if 0 else None
def nouveaux(): bussy(); resto(); escalier(); biblio(); propres()
