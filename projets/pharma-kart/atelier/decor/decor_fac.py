# Faculté de Pharmacie, rez-de-chaussée : le circuit du hall d'honneur au jardin, de nuit après la pluie
from faclib import *
import plan_fac as PF
ZONES=['hall','gromaire','perron','jardin','terrO','terrE','hallN','galerie','entree','arcN','arcS','cour','loin','bussy','resto','esc','escH','biblio']
def zone(n,c=''):                                                 # c : lettres des circuits où l'objet existe (vide = partout)
    n=n+('@'+c if c else '')
    if n not in ZONES: ZONES.append(n)
    G.ch=ZONES.index(n)
CR=(.80,.73,.62); PI_=(1.,.95,.86); BL=(.90,.86,.78); SOU=(.80,.76,.70)
H1=PF.H1; HH=6.4; HG=5.2; HA=5.7
SOLS=[]                                                             # (type, x0,y0,x1,y1, altitude ou rampe)
def sol(t,x0,y0,x1,y1,h=0.,h2=None,axe='x',p=0): SOLS.append((t,x0,y0,x1,y1,h,h if h2 is None else h2,axe,p))      # p=1 : dalle superposée à une autre, lumière rangée à part
def L_(t,o,c,w,**k): G.lampe(t,o,c,w,**k)
def lustre(o,s=1.,w=330):
    w*=.42
    objet('lustre',o-Y*2.6*s,0,s,'dore',teinte=(1.05,.95,.80)); b=o-Y*2.6*s; n=10
    for k in range(n): a=2*math.pi*k/n+.2; r=.64*s if k%2 else .52*s; q=b+A([math.cos(a)*r,(1.05 if k%2 else 1.45)*s,math.sin(a)*r]); G.lathe('neon',q,[(0,0),(.034,.03),(.042,.08),(.026,.13),(0,.17)],8,E(CHAUD,46)); G.amp.append((q+Y*.08,CHAUD,2.2))
    L_('point',b+Y*1.2*s,CHAUD,w,r=.55*s)
def applique(r,u,v,w=46):
    w*=.55
    r.bx('dore',u,v-.08,.05,.09,.34,.05,(.75,.55,.25),'xXyYZ')
    for s in(-1,1): G.tube('dore',[r.p(u,v-.12,.06),r.p(u+s*.10,v-.18,.12),r.p(u+s*.15,v-.06,.14)],.010,5,(.75,.55,.25)); q=r.p(u+s*.15,v-.05,.14); G.lathe('neon',q,[(.03,0),(.055,.05),(.05,.12),(.03,.15),(0,.155)],8,E(CHAUD,30))
    L_('point',r.p(u,v+.05,.26),CHAUD,w,r=.10)
def lanterne(o,h=1.1,w=150):
    w*=.6
    G.tube('metal',[o,o-Y*h],.010,4,(.05,.045,.04)); b=o-Y*(h+.62); K=(.07,.055,.04)
    G.lathe('metal',b,[(0,-.10),(.03,-.06),(.16,-.02),(.17,.02)],8,K); G.lathe('metal',b+Y*.50,[(.24,0),(.24,.03),(.12,.12),(.05,.16),(.03,.22),(0,.24)],8,K); G.lathe('neon',b,[(.15,.02),(.215,.50)],8,E(CHAUD,17))
    for k in range(8): a=2*math.pi*k/8; G.tube('metal',[b+A([math.cos(a)*.155,.02,math.sin(a)*.155]),b+A([math.cos(a)*.222,.50,math.sin(a)*.222])],.008,4,K)
    L_('point',b+Y*.25,CHAUD,w,r=.16)
def plafond(x0,y0,x1,y1,h,px,py,mat='platre',col=BL,poutre=.34,larg=.30,seg=.55):
    """plafond à caissons"""
    G.grid(mat,P(x0,y0,h),P(x1,y0,h),P(x1,y1,h),P(x0,y1,h),max(1,int((x1-x0)*U_/seg)),max(1,int((y1-y0)*U_/seg)),(0,0,(x1-x0)*U_*.35,(y1-y0)*U_*.35),col)
    for x in px: G.box(mat,P(x,(y0+y1)/2,h-poutre/2),X_,Y,Z_,larg,poutre,(y1-y0)*U_,col,'xXy',.35,.6); G.box(mat,P(x,(y0+y1)/2,h-.05),X_,Y,Z_,larg+.14,.10,(y1-y0)*U_,col,'xXy',.35,.8)
    for y in py: G.box(mat,P((x0+x1)/2,y,h-poutre/2),X_,Y,Z_,(x1-x0)*U_,poutre,larg,col,'zZy',.35,.6); G.box(mat,P((x0+x1)/2,y,h-.05),X_,Y,Z_,(x1-x0)*U_,.10,larg+.14,col,'zZy',.35,.8)
def interieur(r,H,ouv=(),pil=(),col=None,sou=True,mat='taille',cor=True,seg=.42):
    """mur d'apparat : pierre de taille à joints fins, plinthe blanche, corniche, pilastres"""
    pi=mat=='taille'; col=col or (PT if pi else CR); cl=PTC if pi else BL; mur(r,0,H,mat,col,ouv,seg); tr=sorted([(o[0],o[1]) for o in ouv if o[2]<=.05]); a=0.; LI=[]
    for s,e in tr+[(r.L,r.L)]:
        if s-a>.1: LI.append((a,s))
        a=max(a,e)
    for a,b in LI:
        if pi: moulure(r,SOCLE,0,mat,PTB,a,b)
        else: moulure(r,PLIN,0,'marbre',(.30,.27,.22),a,b)
    if cor:                                                          # moulures interrompues au droit des baies plus hautes qu'elles
        for pr,v,e in((CORN,H-.62,1.15),(BAND,H-1.02,1.)):
            a=0.
            for s,t in sorted((o[0],o[1]) for o in ouv if o[2]<v and o[3]>v+.06)+[(r.L,r.L)]:
                if s-a>.05: moulure(r,pr,v,mat,cl,a,s,e=e)
                a=max(a,t)
    for u in pil: pile(r,u,H,.62,.14) if pi else pilastre(r,u,.0,H-1.0,.60,.13,mat,BL)
SOCLE=[(0,0),(.09,0),(.09,.46),(.05,.52),(.03,.56),(0,.58)]
def buste(nom,o,ry,sc=1.,**k): gaine(o,ry,col=(.52,.47,.38)); objet(nom,o+Y*1.12,ry,sc,'marbre',col=k.get('col',(.74,.71,.66)),ox=creux)
def vitrine(r,u,l,v0=.0,h=2.5,i=0):
    """armoire vitrée remplie de pots de pharmacie"""
    B=(.10,.055,.028); r.bx('bois',u,v0+.36,.17,l,.72,.34,B,'xXyYZ',.6); r.bx('bois',u,v0+h-.06,.18,l+.12,.14,.38,B,'xXyYZ',.6); r.bx('bois',u,v0+h+.07,.20,l+.22,.10,.44,B,'xXyYZ',.6)
    for s in(-1,1): r.bx('bois',u+s*(l/2-.05),v0+h/2,.17,.10,h,.34,B,'xXZ',.6)
    G.grid('vitre',r.p(u-l/2+.1,v0+.74,.31),r.p(u+l/2-.1,v0+.74,.31),r.p(u+l/2-.1,v0+h-.13,.31),r.p(u-l/2+.1,v0+h-.13,.31),3,3,UV('vit%d'%i),(1,1,1,.55))
    for q in range(3): r.bx('bois',u-l/2+l*(q+.5)/3,v0+.36,.345,l/3-.08,.56,.02,tuple(c*1.4 for c in B),'xXyYZ',.6)
    G.lampe('vitrine',r.p(u,v0+1.6,.5),(1.,.80,.56),16,n=[float(x) for x in r.W],sx=l-.2,sy=1.4)
def suspendu(o,w=60): pass

# ================================================================ HALL D'HONNEUR
def hall():
    zone('hall'); sol('int',3336,1430,4094,1712)
    N=R(P(3532,1481),P(4092,1481)); S=R(P(4092,1664),P(3532,1664)); u=lambda r,x: abs((x-3532)*U_) if r is N else abs((4092-x)*U_)
    pil=(3546,3709,3887,4078)
    interieur(N,HH,[],[u(N,x) for x in pil]); 
    fen=[(u(S,x+22),u(S,x-22),1.35,5.0,.95,.40) for x in(3628,3795,3950)]; interieur(S,HH,[],[u(S,x) for x in pil]) if 0 else interieur(S,HH,fen,[u(S,x) for x in pil])
    for f in fen:
        c=(f[0]+f[1])/2; G.grid('vitre',S.p(f[0],f[2],-.38),S.p(f[1],f[2],-.38),S.p(f[1],f[3],-.38),S.p(f[0],f[3],-.38),2,4,UV('fen5'),(1.6,1.7,2.,0.)); archivolte(S,f[0],f[1],f[3]-f[4],f[4],.17,.06,'platre',BL); S.bx('bois',c,2.9,-.34,.06,3.1,.06,(.12,.07,.04),'xXZ')
        for v in(1.95,2.75,3.55,4.05): S.bx('bois',c,v,-.34,f[1]-f[0],.05,.05,(.12,.07,.04),'yYZ')
        L_('fen',S.p(c,3.1,-.1),(.42,.62,1.),34,n=[float(x) for x in S.W],sx=1.7,sy=3.0)
        for s in(-1,1): G.grid('tissu',S.p(c+s*1.30-.26,.9,.12),S.p(c+s*1.30+.26,.9,.12),S.p(c+s*1.30+.26,5.1,.12),S.p(c+s*1.30-.26,5.1,.12),3,10,(0,0,1,1),(.23,.012,.02))
    cadre(N,u(N,3628),3.35,5.2,2.74,UVT('hall_nord_1')); cadre(N,u(N,3798),3.35,6.1,1.64,UVT('hall_nord_2')); porte(N,u(N,3985),2.0,2.8,imposte=.85,plaque='pl0')
    for r,x in((N,3628),(N,3798)): 
        r.bx('dore',u(r,x),4.95 if x<3700 else 4.40,.34,1.3,.05,.06,(.75,.55,.25)); r.bx('neon',u(r,x),4.925 if x<3700 else 4.375,.34,1.2,.012,.04,E(CHAUD,60),'y'); G.lampe('vitrine',r.p(u(r,x),4.85 if x<3700 else 4.30,.42),CHAUD,52,n=[float(v) for v in nrm(-Y-r.W*.55)],sx=2.6,sy=.08)
    B=[('marcaurele',1.),('rheteur',1.12),('auguste',1.35),('rheteur',1.12),('marcaurele',1.),('auguste',1.35)]
    for i,x in enumerate((3568,3694,3732,3862,4030)): n,s=B[i%6]; buste(n,P(x,1493),0 if n!='auguste' else .5,s)
    for i,x in enumerate((3568,3688,3738,3866,4040)): n,s=B[(i+2)%6]; buste(n,P(x,1652),math.pi if n!='auguste' else math.pi+.5,s)
    for x in(3600,3714,3798,4020): table(P(x,1512))
    for x in(3714,3798,4038): table(P(x,1640))
    for k,(x,y) in enumerate(((3600,1512),(3798,1512),(3714,1640))):      # livres et flacons sur les tables
        q=random.Random(k); 
        for j in range(5): b=P(x,y,.80)+X_*(j*.42-.9)+Z_*q.uniform(-.2,.2); G.box('bois',b+Y*.03,X_,Y,Z_,.26,.05,.19,[(.25,.04,.03),(.05,.12,.07),(.05,.06,.14),(.30,.22,.10)][j%4],'xXYzZ'); G.lathe('marbre',b+Y*.055,[(0,0),(.05,0),(.055,.12),(.03,.15),(.032,.19),(0,.19)],10,[(.75,.72,.62),(.10,.22,.42),(.55,.25,.05)][j%3]) if j%2 else None
    for x,y in PF.COL: colonne(P(x,y),HH-.40,.37)
    plafond(3522,1475,4096,1670,HH,(3530,3619,3709,3798,3887,3990),(1533,1611))
    lustre(P(3709,1572,HH-.05),1.05); lustre(P(3990,1572,HH-.05),1.05)
    for r in(N,S):
        for x in(3546,3709,3887,4078): applique(r,u(r,x),2.35)
    # mur est, vers les arcades : grande baie vitrée, vantaux ouverts, tympan éclairé
    Ea=R(P(4092,1481),P(4092,1664)); y_=lambda y:(y-1481)*U_; interieur(Ea,HH,[(y_(1535),y_(1632),0,4.9,1.15,.62)],[],sou=False); archivolte(Ea,y_(1535),y_(1632),3.75,1.15,.22,.08,'platre',BL)
    for v in(3.72,): Ea.bx('bois',y_(1583.5),v,-.30,(1632-1535)*U_,.12,.12,(.16,.08,.035),'yYZz')
    c=y_(1583.5); 
    for k in range(-3,4): t=k*.62; h=1.15*math.sqrt(max(0,1-(t/2.15)**2)); Ea.bx('bois',c+t,3.75+h/2,-.30,.05,h,.05,(.16,.08,.035),'xXZz')
    for s in(-1,1):                                                 # vantaux rabattus contre le mur
        a=Ea.p(c+s*2.12,0,.03); d=nrm(Ea.W*.985+Ea.U*s*.17); q=R(a,a+d*1.45,inv=(s>0)); 
        for z in(1,-1): 
            q2=q if z>0 else R(a,a+d*1.45,inv=not(s>0)); mur(q2,0,3.6,'bois',(.23,.115,.05),[(.22,1.23,1.25,3.35,0,.0)],.6,.6,.025); q2.bx('bois',.72,.68,.035,.95,.75,.02,(.18,.09,.04),'xXyYZ')
            G.grid('verre',q2.p(.22,1.25,.01),q2.p(1.23,1.25,.01),q2.p(1.23,3.35,.01),q2.p(.22,3.35,.01),1,1,(0,0,1,1),(.8,.9,1.,.2))
    # cordons : la piste passe entre les colonnes
    yN,yS=1524.5,1627.5
    cordons([P(3345,yN),P(3515,yN)]); cordons([P(3545,yN),P(3872,yN)]); cordons([P(3902,yN),P(4076,yN)]); cordons([P(3345,yS),P(3515,yS)]); cordons([P(3545,yS),P(3872,yS)]); cordons([P(3902,yS),P(4076,yS)])
def portique():
    zone('hall','A'); x=3752; K=(.05,.05,.055)
    for y in(1519,1633):
        for a,b in((-.14,-.14),(.14,-.14),(.14,.14),(-.14,.14)): G.tube('metal',[P(x,y)+A([a,0,b]),P(x,y,3.05)+A([a,0,b])],.022,6,K)
        for k in range(9):
            h=k*.34; 
            for s in((-1,-1,1,-1),(1,-1,1,1),(1,1,-1,1),(-1,1,-1,-1)): G.tube('metal',[P(x,y,h)+A([s[0]*.14,0,s[1]*.14]),P(x,y,h+.34)+A([s[2]*.14,0,s[3]*.14])],.010,4,K)
        G.box('metal',P(x,y,.03),X_,Y,Z_,.62,.06,.62,K)
    for a,b in((-.14,0),(.14,0),(.14,.28),(-.14,.28)): G.tube('metal',[P(x,1512,2.78+b)+X_*a,P(x,1640,2.78+b)+X_*a],.022,6,K)
    for k in range(16):
        y0,y1=1514+k*7.8,1514+(k+1)*7.8
        for a in(-.14,.14): G.tube('metal',[P(x,y0,2.78 if k%2 else 3.06)+X_*a,P(x,y1,3.06 if k%2 else 2.78)+X_*a],.010,4,K)
    c=P(x,1576,2.44)
    for s in(-1,1):
        r=R(P(x,1576+s*46)+X_*s*.0,P(x,1576-s*46)+X_*0.); r=r if r.W[0]*s>0 else R(P(x,1576-s*46),P(x,1576+s*46)); G.grid('enseigne',r.p(0,2.18,.10),r.p(r.L,2.18,.10),r.p(r.L,2.72,.10),r.p(0,2.72,.10),6,2,UV('ecr0' if s>0 else 'ecr1'),(1,1,1,1.)); L_('ecran',r.p(r.L/2,2.45,.2),(.55,1.,.78),42,n=[float(v) for v in r.W],sx=3.6,sy=.5)
    G.box('metal',c+Y*.01,X_,Y,Z_,.18,.58,92*U_,(.02,.02,.025),'xXyYzZ',.5,2.)
# ================================================================ ESPACE GROMAIRE ET GRAND ESCALIER
def gromaire():
    zone('gromaire'); sol('int',2584,1425,3336,1712); sol('int',2816,1376,2900,1425); sol('int',2816,1712,2900,1762)
    N=R(P(3030,1434),P(3342,1434)); S=R(P(3338,1706),P(3030,1706)); interieur(N,HH,pil=(.35,N.L-.35),seg=.5); interieur(S,HH,pil=(.35,S.L-.35),seg=.5)
    cadre(N,N.L/2,3.30,11.4,2.02,UVT('gromaire_nord'),.18); cadre(S,S.L*.30,3.25,5.6,2.16,UVT('gromaire_sud_1')); cadre(S,S.L*.73,3.25,4.6,1.80,UVT('gromaire_sud_2'))
    for r,uu,l in((N,N.L*.28,3.6),(N,N.L*.72,3.6),(S,S.L*.30,2.8),(S,S.L*.73,2.6)): r.bx('dore',uu,4.72,.36,l,.05,.06,(.75,.55,.25)); r.bx('neon',uu,4.695,.36,l-.1,.012,.04,E(CHAUD,60),'y'); G.lampe('vitrine',r.p(uu,4.62,.45),CHAUD,60,n=[float(v) for v in nrm(-Y-r.W*.55)],sx=l,sy=.08)
    # retours vers le hall
    a=R(P(3342,1434),P(3342,1481)); interieur(a,HH,sou=False,seg=.5); b=R(P(3342,1481),P(3532,1481)); interieur(b,HH,pil=(.4,b.L-.4),seg=.5); porte(b,b.L*.5,1.9,2.7,plaque='pl9'); applique(b,b.L*.5-2.2,2.35); applique(b,b.L*.5+2.2,2.35)
    a=R(P(3338,1664),P(3338,1706)); interieur(a,HH,sou=False,seg=.5); b=R(P(3532,1664),P(3338,1664)); interieur(b,HH,pil=(.4,b.L-.4),seg=.5); porte(b,b.L*.5,1.9,2.7,plaque='pl8'); applique(b,b.L*.5-2.2,2.35); applique(b,b.L*.5+2.2,2.35)
    objet('hygie',P(3064,1672)+Y*.55,2.6,1.,'marbre',col=(.70,.68,.63),ox=creux); G.box('marbre',P(3064,1672,.275),X_,Y,Z_,.95,.55,.80,(.20,.23,.19),'xXYzZ',.3,.5); G.lampe('spot',P(3085,1640,4.6),CHAUD,95,n=[float(v) for v in nrm(P(3064,1672,1.6)-P(3085,1640,4.6))],a=.75)
    objet('venus',P(3064,1466)+Y*.55,-.6,1.,'marbre',col=(.76,.74,.70),ox=creux); G.box('marbre',P(3064,1466,.275),X_,Y,Z_,.95,.55,.80,(.20,.23,.19),'xXYzZ',.3,.5); G.lampe('spot',P(3085,1500,4.6),CHAUD,95,n=[float(v) for v in nrm(P(3064,1466,1.6)-P(3085,1500,4.6))],a=.75)
    plafond(2870,1425,3534,1712,HH,(3030,3130,3235,3340,3436),(1481,1664)); lustre(P(3190,1572,HH-.05),1.25,430)
    # volées : 20 marches vers l'ouest, limon de pierre et rampe de fer
    HP=3.5; n=20; x0,x1=3030,2888
    for y0,y1,s in((1437,1514,1),(1610,1687,-1)):
        for k in range(n):
            xa,xb=x0+(x1-x0)*k/n,x0+(x1-x0)*(k+1)/n; h=HP*(k+1)/n; G.grid('marbre',P(xa,y1,h-HP/n),P(xa,y0,h-HP/n),P(xa,y0,h),P(xa,y1,h),4,1,(0,0,3,.2),(.62,.58,.51)); G.grid('marbre',P(xb,y1,h),P(xa,y1,h),P(xa,y0,h),P(xb,y0,h),1,4,(0,0,.3,3),(.66,.62,.55)); G.box('marbre',P(xa,(y0+y1)/2,h-.02)+X_*.02,X_,Y,Z_,.05,.04,(y1-y0)*U_,(.66,.62,.55),'Xy',.5,1.2)
        yy=y1 if s>0 else y0; m=14; Q=[];F=[]                         # limon côté passage
        r=R(P(x1,yy),P(x0,yy)) if s>0 else R(P(x0,yy),P(x1,yy)); g=lambda u: HP*(1-u/r.L if s>0 else u/r.L)+.12
        for i in range(m): ua,ub=r.L*i/m,r.L*(i+1)/m; G.grid('platre',r.p(ua,0,.0),r.p(ub,0,.0),r.p(ub,g(ub),.0),r.p(ua,g(ua),.0),1,max(1,int(g(ua)/.5)),(ua*.35,0,ub*.35,g(ua)*.35),CR); G.grid('marbre',r.p(ua,g(ua),.05),r.p(ub,g(ub),.05),r.p(ub,g(ub),-.25),r.p(ua,g(ua),-.25),1,1,(0,0,.3,.1),(.60,.56,.50)); G.grid('marbre',r.p(ua,g(ua)-.14,.05),r.p(ub,g(ub)-.14,.05),r.p(ub,g(ub),.05),r.p(ua,g(ua),.05),1,1,(0,0,.3,.1),(.60,.56,.50))
        moulure(r,PLIN,0,'marbre',(.20,.23,.19)); K=(.035,.034,.036)
        for i in range(26): uu=r.L*(i+.5)/26; G.tube('metal',[r.p(uu,g(uu),-.1),r.p(uu,g(uu)+.86,-.1)],.011,4,K); 
        for i in range(25): uu=r.L*(i+1)/26; G.lathe('dore',r.p(uu,g(uu)+.42,-.1),[(0,-.05),(.04,0),(0,.05)],6,(.75,.55,.25))
        G.tube('bois',[r.p(r.L*i/8,g(r.L*i/8)+.88,-.1) for i in range(9)],.034,7,(.17,.08,.035))
        o=P(3036,yy-4*s); G.box('marbre',o+Y*.60,X_,Y,Z_,.40,1.2,.40,(.58,.55,.49),'xXYzZ',.4,.5); G.box('marbre',o+Y*1.24,X_,Y,Z_,.50,.08,.50,(.58,.55,.49),'xXyYzZ'); G.lathe('dore',o+Y*1.28,[(.09,0),(.10,.03),(.03,.08),(.025,.55),(.05,.60),(.05,.64)],10,(.75,.55,.25)); G.lathe('neon',o+Y*1.92,[(.03,0),(.13,.07),(.165,.18),(.13,.29),(.03,.36),(0,.365)],14,E(CHAUD,16)); L_('point',o+Y*2.1,CHAUD,95,r=.16)
        rr=R(P(2868,1434),P(x0,1434)) if s>0 else R(P(x0,1706),P(2868,1706)); interieur(rr,HH,sou=False,seg=.6)
    # palier du premier étage : on passe dessous
    for (ya,yb) in((1434,1712),): G.box('platre',P(2736,1572,HP-.17),X_,Y,Z_,(2888-2584)*U_,.34,(1712-1425)*U_,CR,'Xy',.35,.55)
    r=R(P(2888,1610),P(2888,1514)); moulure(r,CORN,HP-.40,'platre',BL,e=.7); K=(.035,.034,.036)
    for i in range(22): uu=r.L*(i+.5)/22; G.tube('metal',[r.p(uu,HP,-.1),r.p(uu,HP+.92,-.1)],.011,4,K)
    G.tube('bois',[r.p(0,HP+.94,-.1),r.p(r.L,HP+.94,-.1)],.034,7,(.17,.08,.035)); r=R(P(2870,1706),P(2870,1434)); mur(r,HP,HH,'platre',CR,[(r.L*(i+.5)/4-.9,r.L*(i+.5)/4+.9,HP,5.8,.8,.3) for i in range(4)],.6); 
    for a,b in(((2590,1434),(2868,1434)),((2590,1706),(2590,1434)),((2868,1706),(2590,1706))): q=R(P(*a),P(*b)); mur(q,HP,HH,'platre',CR,(),.9); moulure(q,CORN,HH-.6,'platre',BL,seg=1.4); [porte(R(P(*a)+Y*HP,P(*b)+Y*HP),q.L*t,1.6,2.1,imposte=0) for t in(.3,.7)]
    G.grid('platre',P(2590,1434,HH),P(2870,1434,HH),P(2870,1706,HH),P(2590,1706,HH),9,9,(0,0,4,4),BL); lanterne(P(2730,1510,HH),.7,150); lanterne(P(2730,1630,HH),.7,150)
    G.grid('enseigne',R(P(2888,1610),P(2888,1514)).p(.9,HP-.34,.07),R(P(2888,1610),P(2888,1514)).p(3.35,HP-.34,.07),R(P(2888,1610),P(2888,1514)).p(3.35,HP-.02,.07),R(P(2888,1610),P(2888,1514)).p(.9,HP-.02,.07),3,1,UV('pl1'),(1,1,1,.35))
    # sous le palier
    N=R(P(2584,1486),P(2888,1486)); S=R(P(2888,1642),P(2584,1642)); v=lambda x:(x-2584)*U_; w=lambda x:(2888-x)*U_
    interieur(N,HP-.34,[(v(2636),v(2716),0,2.7,0,.12),(v(2818),v(2882),0,2.7,0,.4)],sou=False,cor=False,seg=.45); interieur(S,HP-.34,[(w(2882),w(2822),0,2.7,0,.4)],sou=False,cor=False,seg=.45)
    for r,q in((N,v),(S,w)): moulure(r,BAND,HP-.62,'platre',BL); 
    porte(S,w(2648),1.6,2.2,imposte=0,vitre=True); porte(S,w(2724),1.6,2.2,imposte=0,vitre=True); vitrine(N,v(2752),2.4,h=2.4,i=1)
    objet('extincteur',N.p(v(2800),1.0,.10),0,1.,'plast',col=(.55,.02,.02)); 
    for y,s in((1450,-1),(1690,1)):                                 # couloirs transversaux dans l'ombre
        a,b=(1486,1380) if s<0 else (1642,1760); W1=R(P(2818,a),P(2818,b)) if s<0 else R(P(2882,a),P(2882,b)); W2=R(P(2882,b),P(2882,a)) if s<0 else R(P(2818,b),P(2818,a)); mur(W1,0,2.9,'platre',SOU,(),.8); mur(W2,0,2.9,'platre',SOU,(),.8); e=R(P(2818,b),P(2882,b)) if s<0 else R(P(2882,b),P(2818,b)); mur(e,0,2.9,'platre',SOU,(),.8); porte(e,e.L/2,1.6,2.2,imposte=0,vitre=True); G.grid('platre',P(2818,min(a,b),2.9),P(2882,min(a,b),2.9),P(2882,max(a,b),2.9),P(2818,max(a,b),2.9),3,5,(0,0,1,1),SOU); q=P(2850,(a+b)/2,2.86); G.box('neon',q,X_,Y,Z_,1.2,.04,.14,E(FROID,24),'yxXzZ'); L_('point',q-Y*.15,FROID,34,r=.3)
        sol('int',2818,min(a,b),2882,max(a,b)) if 0 else None
    for x in(2640,2745,2850): 
        for y in(1538,1602): q=P(x,y,HP-.345); G.lathe('dore',q-Y*.03,[(.13,0),(.13,.03)],12,(.75,.55,.25)); G.lathe('neon',q-Y*.035,[(.10,.01),(0,.0)],12,E(CHAUD,60)); G.lampe('spot',q-Y*.06,CHAUD,46,n=[0,-1,0],a=2.0)
    # paroi vitrée vers le perron
    r=R(P(2584,1642),P(2584,1486)); q=lambda y:(1642-y)*U_; K=(.05,.045,.04); hv=HP-.34
    for sgn in(0,1):
        rr=r if sgn==0 else R(P(2584,1486),P(2584,1642)); qq=q if sgn==0 else (lambda y:(y-1486)*U_)
        for y in(1487,1501,1516,1626,1634,1641): rr.bx('metal',qq(y),hv/2,.0,.07,hv,.10,K,'xXZ')
        for y0,y1 in((1486,1516),(1626,1642)):
            for h in(.03,1.0,2.35,hv-.04): rr.bx('metal',(qq(y0)+qq(y1))/2,h,.0,abs(qq(y0)-qq(y1)),.06,.09,K,'yYZ')
            a,b=sorted((qq(y0),qq(y1))); G.grid('verre',rr.p(a,0,.0),rr.p(b,0,.0),rr.p(b,hv,.0),rr.p(a,hv,.0),1,1,(0,0,1,1),(.8,.9,1.,.2))
        rr.bx('metal',(qq(1516)+qq(1626))/2,2.62,.0,110*U_,.10,.10,K,'yYZ'); a,b=sorted((qq(1516),qq(1626))); G.grid('verre',rr.p(a,2.66,.0),rr.p(b,2.66,.0),rr.p(b,hv,.0),rr.p(a,hv,.0),1,1,(0,0,1,1),(.8,.9,1.,.2))
    cordons([P(3038,1512),P(3070,1486),P(3160,1474),P(3335,1474),P(3345,1524.5)]); cordons([P(3038,1612),P(3070,1650),P(3160,1670),P(3335,1670),P(3345,1627.5)])
# ================================================================ FAÇADES
PX=(1.,.93,.80)
def facade(a,b,y0,niv,n=None,num=0,lit=.38,col=PX,seg=1.8,ouv0=None,toit=True,cor=True,larg=2.75,prof=-.24):
    """façade de pierre. niv : [(hauteur, appui, haut. fenêtre, larg. fenêtre, fleche d'arc)]"""
    r=R(a,b); q=random.Random(num*7+3); n=n or max(1,round(r.L/larg)); w=r.L/n; v=y0
    for e,(h,sb,ho,wo,f) in enumerate(niv):
        O=[]; 
        for i in range(n):
            c=(i+.5)*w; 
            if ouv0 and e==ouv0[0] and ouv0[1]<=c<=ouv0[2]: continue
            O.append((c-wo/2,c+wo/2,v+sb,v+sb+ho,f,-prof))
        OO=O+([(ouv0[3],ouv0[4],v+ouv0[5],v+ouv0[6],0,.4)] if ouv0 and e==ouv0[0] and len(ouv0)>3 else []); mur(r,v,v+h,'taille',col,OO,seg)
        for o in O:
            k=q.random(); fk=q.choice((0,1,2)) if k<lit else 3 if k<lit+.07 else 4+q.randrange(4); it=0 if fk>3 else q.uniform(.35,.85); G.grid('vitre',r.p(o[0],o[2],prof),r.p(o[1],o[2],prof),r.p(o[1],o[3],prof),r.p(o[0],o[3],prof),1,1,UV('fen%d'%fk),(1,1,1,it)); c=(o[0]+o[1])/2
            r.bx('taille',c,o[2]-.06,.07,o[1]-o[0]+.24,.12,.16,col,'xXyYZ',.35,2.5)
            if f>0: archivolte(r,o[0],o[1],o[3]-f,f,.16,.06,'taille',col)
            else: r.bx('taille',c,o[3]+.12,.05,o[1]-o[0]+.36,.20,.12,col,'xXyYZ',.35,2.5)
        v+=h; moulure(r,BAND,v-.06,'taille',col,seg=2.6,e=1.4)
    if cor: moulure(r,CORN,v,'taille',col,seg=2.6); v+=.42
    if toit:
        zi=(.30,.33,.38); hm=2.9; rc=1.1; nn=max(1,int(r.L/2.6)); G.grid('toit',r.p(0,v,-.05),r.p(r.L,v,-.05),r.p(r.L,v+hm,-rc),r.p(0,v+hm,-rc),nn,2,(0,0,r.L*.4,1.3),zi); G.grid('toit',r.p(0,v+hm,-rc),r.p(r.L,v+hm,-rc),r.p(r.L,v+hm+.8,-5),r.p(0,v+hm+.8,-5),nn,1,(0,0,r.L*.4,1.8),zi)
        for i in range(0,n,2):
            c=(i+.5)*w; r.bx('zinc',c,v+1.3,-.34,1.25,1.95,.75,(.42,.46,.52),'xXZ',.5,3); r.bx('zinc',c,v+2.36,-.3,1.5,.14,.95,(.30,.46,.42),'xXyYZ',.5,3); k=q.random(); fk=q.choice((0,1,2)) if k<lit else 4+q.randrange(4); G.grid('vitre',r.p(c-.45,v+.5,.045),r.p(c+.45,v+.5,.045),r.p(c+.45,v+2.1,.045),r.p(c-.45,v+2.1,.045),1,1,UV('fen%d'%fk),(1,1,1,0 if fk>3 else .6))
        v+=hm
    return r,v
NIV=[(4.1,1.0,2.3,1.25,.35),(3.5,.8,2.1,1.2,0),(3.2,.8,1.9,1.15,0)]; SSOL=(-PF.H1,.9,1.7,1.25,0)
def reverbere(o,ry=0.,s=1.,w=360):
    objet('lampadaire',o,ry,s,'metal',col=(.035,.045,.042)); c,sn=math.cos(ry),math.sin(ry)
    for k in(-1,1): q=o+A([k*.385*s*c,3.16*s,-k*.385*s*sn]); G.lathe('neon',q-Y*.20*s,[(.03,0),(.16*s,.09*s),(.215*s,.21*s),(.17*s,.34*s),(.05,.415*s),(0,.42*s)],14,E((1.,.78,.50),15)); L_('point',q+Y*.02,(1.,.74,.44),w/2,r=.2)
def arbre(o,seed,H=4.2,s=1.,feu=0,loin=False):
    q=random.Random(seed); tr=[o+Y*H*k/4*s+A([q.uniform(-.06,.06),0,q.uniform(-.06,.06)])*k for k in range(5)]; G.tube('ecorce',tr,[.24*s,.19*s,.17*s,.165*s,.18*s],8,(1,1,1),.4); bout=tr[-1]
    for b in range(7):
        an=b*math.pi*2/7+q.uniform(-.3,.3); d=nrm(A([math.cos(an)*.8,1.,math.sin(an)*.8])); p=[bout]; z=bout.copy()
        for k in range(5): d=nrm(d+A([q.uniform(-.2,.2),q.uniform(0,.2),q.uniform(-.2,.2)])); z=z+d*.8*s; p.append(z)
        G.tube('ecorce',p,[x*s for x in(.12,.09,.07,.052,.035,.02)],5,(1,1,1),.4)
        for j in range(3 if loin else 5):
            z=p[1+j%5]; d2=nrm(d*.5+A([q.uniform(-1,1),q.uniform(.1,.9),q.uniform(-1,1)])); c=[z]
            for k in range(3): d2=nrm(d2+A([q.uniform(-.3,.3),q.uniform(-.02,.3),q.uniform(-.3,.3)])); z=z+d2*.55*s; c.append(z)
            G.tube('ecorce',c,[x*s for x in(.04,.028,.019,.010)],4,(1,1,1),.4)
            for l in range(0 if loin else 3): z=c[1+l]; d3=nrm(d2*.6+A([q.uniform(-1,1),q.uniform(0,1),q.uniform(-1,1)])); G.tube('ecorce',[z,z+d3*.45*s,z+d3*.8*s],[.013,.008,.004],3,(1,1,1),.4)
        if feu: 
            for k in range(1,5): feuillage(p[k],(.8*s,)*3,feu,.085,(.05,.075,.02),.1)
def garde(a,b,h=1.0,y=0.,K=(.03,.04,.036)):
    """garde-corps de fer"""
    a,b=np.asarray(a,float)+Y*y,np.asarray(b,float)+Y*y; L=np.linalg.norm(b-a); n=max(2,int(L/.16)); u=(b-a)/L
    for v in(.10,h-.12,h): G.tube('metal',[a+Y*v,b+Y*v],.014 if v<h else .022,5,K)
    for i in range(n+1): q=a+(b-a)*i/n; G.tube('metal',[q+Y*(0 if i%10==0 else .10),q+Y*(h if i%10==0 else h-.12)],.020 if i%10==0 else .008,4 if i%10==0 else 3,K)
def rampe_bois(x0,y0,x1,y1,f,axe,n,leds=VERT):
    """rampe de planches sur tubes : f(t) = altitude"""
    B=[(.30,.17,.08),(.26,.145,.07),(.33,.19,.10)]; O=(.42,.40,.36)
    for s in(0,1):                                                   # rives, bandes lumineuses, étais
        for i in range(n):
            ta,tb=i/n,(i+1)/n
            if axe=='x': p,q=P(x0+(x1-x0)*ta,y0 if s==0 else y1),P(x0+(x1-x0)*tb,y0 if s==0 else y1)
            else: p,q=P(x0 if s==0 else x1,y0+(y1-y0)*ta),P(x0 if s==0 else x1,y0+(y1-y0)*tb)
            p,q=p+Y*f(ta),q+Y*f(tb); d=q-p; L=np.linalg.norm(d); u=d/L; w=nrm(np.cross(u,Y)); v=np.cross(w,u); G.box('planche',(p+q)/2+v*.02,u,v,w,L+.01,.30,.07,B[i%3],'xXyYzZ',.6,.9)
            G.box('neon',(p+q)/2+v*.178,u,v,w,L-.03,.012,.03,E(leds,14),'xXYzZ',.5,2.)
            if i%2==0 and f(ta)-(H1 if True else 0)>.5: g=p.copy(); g[1]=H1; G.tube('metal',[g,p-Y*.12],.028,6,O)
            if i%4==0: G.lampe('filet',(p+q)/2+v*.22,leds,3.2,n=[0,1,0],sx=float(L*3),sy=.05,d=[float(z) for z in u])
def perron():
    zone('perron'); sol('ext',2425,1500,2584,1640,p=1)
    r,v=facade(P(2562,940),P(2562,1486),H1,[SSOL,*NIV],num=3,ouv0=None); G.ch=ZONES.index('perron')
    facade(P(2562,1642),P(2562,2230),H1,[SSOL,*NIV],num=4); c=R(P(2562,1486),P(2562,1642)); mur(c,3.16,4.1,'pierre',PI_,(),1.2); facade(P(2562,1486),P(2562,1642),4.1,NIV[1:],num=5,n=3)
    c.bx('zinc',c.L/2,3.10,1.0,c.L,.10,2.1,(.20,.22,.24),'xXyYZ',.5,1.); [G.lampe('spot',c.p(c.L*t,3.0,1.2),CHAUD,95,n=[0,-1,0],a=2.6) for t in(.25,.5,.75)] 
    for s in(-1,1): applique(R(P(2562,1486),P(2562,1642)),c.L/2+s*(c.L/2+.6) if 0 else c.L/2+s*(c.L/2-.35),2.2,80)
    G.box('pierre',P(2494,1570,H1/2),X_,Y,Z_,(2562-2427)*U_,-H1-.02,(1640-1500)*U_,PI_,'xzZ',.35,1.2)
    for y in(1503,1637): 
        rr=R(P(2430,y),P(2556,y)); 
        for i in range(17): G.lathe('pierre',rr.p(rr.L*(i+.5)/17,.12,0),[(.075,0),(.075,.05),(.045,.10),(.085,.26),(.04,.46),(.07,.56),(.07,.60)],8,PI_)
        rr.bx('pierre',rr.L/2,.06,0,rr.L,.12,.26,PI_,'xXyYZz',.35,1.4); rr.bx('pierre',rr.L/2,.80,0,rr.L,.16,.32,PI_,'xXyYZz',.35,1.4)
        o=P(2432,y); G.box('pierre',o+Y*.5,X_,Y,Z_,.5,1.,.5,PI_,'xXYzZ',.35,.6); reverbere(o+Y*1.0,math.pi/2,.62,560)
    for y0,y1 in((1503,1526),(1614,1637)):
        rr=R(P(2430,y1),P(2430,y0)); n=max(2,int(rr.L/.3)); 
        for i in range(n): G.lathe('pierre',rr.p(rr.L*(i+.5)/n,.12,0),[(.075,0),(.075,.05),(.045,.10),(.085,.26),(.04,.46),(.07,.56),(.07,.60)],8,PI_)
        rr.bx('pierre',rr.L/2,.80,0,rr.L,.16,.32,PI_,'xXyYZz',.35,1.4); rr.bx('pierre',rr.L/2,.06,0,rr.L,.12,.26,PI_,'xXyYZz',.35,1.4)
    for y0,y1 in((1500,1420),(1640,1720)):                           # escaliers de pierre le long de la façade
        n=20
        for k in range(n): ya=y0+(y1-y0)*k/n; yb=y0+(y1-y0)*(k+1)/n; h=H1*(k+1)/n; G.box('pierre',P(2492,(ya+yb)/2,(h+H1)/2),X_,Y,Z_,120*U_,h-H1+.001,abs(yb-ya)*U_,PI_,'xXYzZ',.35,1.6)
    X0,X1,X2=2445,2405,2112; f=lambda t:(PF.RAMPES[0]['hb']*t*8 if t<.125 else PF.RAMPES[1]['ha']+(H1-PF.RAMPES[1]['ha'])*(t-.125)/.875); rampe_bois(2445,1527.5,2112,1612.5,f,'x',24); sol('bois',2405,1527,2445,1613,PF.RAMPES[0]['hb'],0.,'x',p=1); sol('bois',2112,1527,2405,1613,H1,PF.RAMPES[1]['ha'],'x',p=1)
# ================================================================ JARDIN BAS
def serre(x0,y0,x1,y1,nef,axe,hm=2.6,hf=1.5,teinte=(1.,.86,.62),w=260,seed=0,rose=False):
    """serre horticole éclairée de l'intérieur"""
    K=(.55,.58,.57); y=H1; W=(x1-x0)*U_; D_=(y1-y0)*U_; o=P(x0,y0,y); rg=np.random.default_rng(seed); tr=lambda a,b,h: o+X_*(a if axe=='x' else b)+Z_*(b if axe=='x' else a)+Y*h; La,Lb=(W,D_) if axe=='x' else (D_,W); ln=La/nef
    G.box('pierre',o+X_*W/2+Z_*D_/2+Y*.25,X_,Y,Z_,W,.5,D_,PI_,'xXzZ',.35,1.4)
    pan=lambda a,b,c,d,na,nb: G.grid('verriere',a,b,c,d,na,nb,(0,0,1,1),(*teinte,.30))
    nb=max(2,int(Lb/1.1))
    for i in range(nef):
        a0,a1=i*ln,(i+1)*ln; am=(a0+a1)/2
        for b,s in((0,0),(Lb,1)):
            q=[tr(a0,b,.5),tr(a1,b,.5),tr(a1,b,hm),tr(a0,b,hm)]; pan(*(q if s==(1 if axe=='x' else 0) else [q[1],q[0],q[3],q[2]]),3,2); q=[tr(a0,b,hm),tr(a1,b,hm),tr(am,b,hm+hf)]
            for t0,t1 in((a0,am),(am,a1)): pan(tr(t0,b,hm),tr(t1,b,hm),tr(t1,b,hm+(hf if t1==am else 0)),tr(t0,b,hm+(hf if t0==am else 0)),2,1)
            for k in range(5): a=a0+ln*k/4; G.tube('metal',[tr(a,b,.5),tr(a,b,hm+hf*(1-abs(a-am)/(ln/2)))],.022,4,K)
            G.tube('metal',[tr(a0,b,hm),tr(am,b,hm+hf),tr(a1,b,hm)],.035,5,K); G.tube('metal',[tr(a0,b,hm),tr(a1,b,hm)],.03,5,K)
        for k in range(nb):
            b0,b1=Lb*k/nb,Lb*(k+1)/nb
            pan(tr(a0,b0,hm),tr(a0,b1,hm),tr(am,b1,hm+hf),tr(am,b0,hm+hf),1,2); pan(tr(a1,b1,hm),tr(a1,b0,hm),tr(am,b0,hm+hf),tr(am,b1,hm+hf),1,2)
        for k in range(nb+1): b=Lb*k/nb; G.tube('metal',[tr(a0,b,hm),tr(am,b,hm+hf),tr(a1,b,hm)],.018,4,K)
        G.tube('metal',[tr(am,0,hm+hf),tr(am,Lb,hm+hf)],.03,5,K); G.tube('metal',[tr(a0,0,hm),tr(a0,Lb,hm)],.03,5,K)
        for k in range(max(1,int(Lb/2.6))): b=(k+.5)*Lb/max(1,int(Lb/2.6)); L_('point',tr(am,b,hm+.2),(1.,.35,.75) if rose and i==0 else teinte,w,r=.35); G.box('neon',tr(am,b,hm+.45),X_,Y,Z_,.9 if axe=='z' else .12,.05,.12 if axe=='z' else .9,E((1.,.35,.75) if rose and i==0 else teinte,40),'y')
    for a in(0,La):
        for k in range(nb): q=[tr(a,Lb*k/nb,.5),tr(a,Lb*(k+1)/nb,.5),tr(a,Lb*(k+1)/nb,hm),tr(a,Lb*k/nb,hm)]; pan(*(q if (a>0)==(axe!='x') else [q[1],q[0],q[3],q[2]]),1,2); G.tube('metal',[tr(a,Lb*k/nb,.5),tr(a,Lb*k/nb,hm)],.022,4,K)
    for k in range(int(La*Lb/2.6)):
        a,b=rg.uniform(.5,La-.5),rg.uniform(.5,Lb-.5); h=rg.uniform(.3,1.5); c=[(.05,.16,.04),(.09,.20,.05),(.03,.11,.05),(.12,.16,.04)][k%4]; feuillage(tr(a,b,.6+h*.5),(.45,.35+h*.4,.45),70,.12+.08*rg.random(),c,.15,'feuille',rg)
        if k%4==0: G.lathe('terre',tr(a,b,.0),[(.22,0),(.28,.5),(.30,.52)],8,(.35,.14,.07))
def jardin():
    zone('jardin'); sol('gazon',1250,1084,2562,2300,H1); sol('eau',2046,1262,2365,1360,H1+.02)
    serre(1674,1392,1938,1530,3,'x',seed=1); serre(1674,1161,1911,1359,3,'x',seed=2,rose=True); serre(1563,1131,1672,1532,1,'x',3.6,2.0,(1.,.90,.70),360,3); serre(1302,1392,1561,1532,3,'x',seed=4)
    G.box('pierre',P(2205.5,1255.5,H1+.10),X_,Y,Z_,(2378-2033)*U_,.24,13*U_,PI_,'xXYzZ',.35,1.); G.box('pierre',P(2205.5,1366.5,H1+.10),X_,Y,Z_,(2378-2033)*U_,.24,13*U_,PI_,'xXYzZ',.35,1.)
    for x in(2039.5,2371.5): G.box('pierre',P(x,1311,H1+.10),X_,Y,Z_,13*U_,.24,98*U_,PI_,'xXYzZ',.35,1.)
    for x in(2100,2205,2310): L_('point',P(x,1311,H1+.35),(.10,.85,.80),30,r=.25)
    # fossé de la rampe des pompiers et mur des salles d'ED, sous la terrasse
    r,_=facade(P(1250,918),P(2552,918),H1-2.6,[(2.6,.7,1.5,1.5,0),(3.3,.9,1.6,1.5,0)],num=9,toit=False,cor=False,lit=.45,larg=3.4); G.box('pierre',r.p(r.L/2,.0,.02),r.U,Y,r.W,r.L,.22,.4,PI_,'xXyYZ',.35,2.)
    G.grid('beton',P(1250,1080,H1-2.6),P(2562,1080,H1-2.6),P(2562,918,H1-2.6),P(1250,918,H1-2.6),40,6,(0,0,20,3),(.5,.5,.5)); rr=R(P(2562,1082),P(1250,1082)); mur(rr,H1-2.6,H1,'pierre',SOU,(),2.4); garde(P(1250,1084),P(1968,1084),1.,H1); garde(P(2040,1084),P(2556,1084),1.,H1)
    for x in(1500,1800,2300,2500): L_('point',P(x,1000,H1-1.2),FROID,70,r=.3)
    # escalier de pierre sous la rampe de planches, passerelle
    for k in range(18): ya=1210-(1210-1085)*k/18; yb=1210-(1210-1085)*(k+1)/18; h=H1*(1-(k+1)/18); G.box('pierre',P(2004,(ya+yb)/2,(h+H1)/2-.12),X_,Y,Z_,74*U_,h-H1,abs(ya-yb)*U_,PI_,'xXYzZ',.35,1.6)
    rampe_bois(1973.5,1288,2034.5,1085,lambda t:H1*(1-t),'z',18); sol('bois',1973,1085,2035,1288,H1,0.,'z',p=1); sol('ext',1966,900,2042,1086,0.)
    G.box('pierre',P(2004,1002,-.28),X_,Y,Z_,80*U_,.5,168*U_,PI_,'xXy',.35,1.2)
    for x in(1969,2039): garde(P(x,1086),P(x,925),1.05); 
    for x in(1964,2044): 
        for y in(1086,925): o=P(x,y); G.box('pierre',o+Y*.45,X_,Y,Z_,.46,1.1,.46,PI_,'xXYzZ',.35,.6); G.box('pierre',o+Y*1.04,X_,Y,Z_,.60,.10,.60,PI_,'xXyYzZ',.35,.6); G.lathe('neon',o+Y*1.09,[(.05,0),(.13,.05),(.17,.17),(.13,.29),(0,.34)],12,E((1.,.78,.5),17)); L_('point',o+Y*1.3,(1.,.74,.44),120,r=.17)
    # allée, bordures, réverbères, arbres
    J=PF.LIEUX['jardin']; T=lambda p: P(p[0],p[1],H1); tuyau([T((2100,1614)),T((2138,1637)),T((1965,1638)),T((1947,1613)),T((1943.5,1540)),T((1943.5,1335)),T((1967,1291))]); tuyau([T((2031,1291)),T((2031.5,1378)),T((2041,1383)),T((2071,1447)),T((2140,1503)),T((2104,1526))])
    for x,y,a in((2270,1500,0),(2270,1640,0),(2085,1420,.6),(1925,1660,0),(2250,1470,0),(2350,1700,0),(1900,1100+20,0),(2150,1180,0),(1800,1700,0),(2140,1720,0)): reverbere(P(x,y,H1),a,1.,520)
    for i,(x,y) in enumerate(((2210,1420),(2330,1400),(2420,1190),(2250,1140),(2480,1330),(2280,1760),(2060,1780),(1860,1790),(1700,1720),(2440,1840),(1600,1850),(1950,1920),(2200,1960),(1450,1700))): arbre(P(x,y,H1),i,3.4+(i%3)*.5,1.05)
    for a,b in(((2081,1449),(2151,1506)),((2060,1390),(2075,1450)),((2145,1650),(2145,1700)),((1950,1650),(2140,1650))): haie(P(*a),P(*b),.55,.62,H1)
    for i,(x,y) in enumerate(((2120,1445),(2160,1480),(2190,1500),(2100,1405),(1990,1665),(2080,1670),(2160,1660),(2230,1510),(2300,1500))): feuillage(P(x,y,H1+.45),(.7,.55,.7),260,.075,[(.04,.09,.025),(.07,.10,.03),(.03,.07,.03)][i%3])
    for x,y,a in((2160,1395,0),(2280,1395,0),(2110,1690,math.pi),(2240,1230,math.pi)): objet('banc',P(x,y,H1),a,1.,'bois',teinte=(.55,.45,.35))
    # lointains : aile 900 et jardin ouest
    facade(P(1250,2290),P(1250,1100),H1,[SSOL,*NIV],num=21,lit=.30,seg=3.)
# ================================================================ TERRASSE
def pergola():
    B=(.22,.115,.05); x0,x1,y0,y1=3070,3220,825,893; h=2.75
    for i in range(6):
        x=x0+(x1-x0)*i/5
        for y in(y0,y1): G.box('bois',P(x,y,h/2),X_,Y,Z_,.13,h,.13,B,'xXzZ',.6,.45); G.box('bois',P(x,y,h-.32)+Z_*(.18 if y==y0 else -.18),X_,nrm(Y+Z_*(.8 if y==y0 else -.8)),nrm(Z_-Y*(.8 if y==y0 else -.8)),.08,.55,.08,B,'xXzZ')
    for y in(y0,y1): G.box('bois',P((x0+x1)/2,y,h+.08),X_,Y,Z_,(x1-x0+14)*U_,.18,.10,B,'xXyYzZ',.6,.7)
    for i in range(19): x=x0-5+(x1-x0+10)*i/18; G.box('bois',P(x,(y0+y1)/2,h+.24),X_,Y,Z_,.06,.15,(y1-y0+18)*U_,B,'xXyYzZ',.6,.7)
    for i in range(4): y=y0+(y1-y0)*(i+.5)/4; G.box('bois',P((x0+x1)/2,y,h+.34),X_,Y,Z_,(x1-x0+14)*U_,.04,.06,B,'xXyYzZ',.6,1.)
    rg=np.random.default_rng(5)
    for i in range(6):
        x=x0+(x1-x0)*i/5
        for y in(y0,y1):
            for k in range(5): feuillage(P(x,y,.4+k*.55)+rg.normal(size=3)*.05,(.17,.35,.17),42,.055,(.05,.10,.025),.3,'feuille',rg)
    for i in range(26): feuillage(P(rg.uniform(x0,x1),y0+(y1-y0)*rg.choice([0,0,1,1,.5]),h+.32),(.55,.14,.35),60,.055,(.05,.10,.025),.2,'feuille',rg)
    for j in range(7):                                               # guirlandes d'ampoules
        x=x0+(x1-x0)*j/6; a,b=P(x,y0,h-.02),P(x,y1,h-.02); G.tube('metal',[a+(b-a)*k/8-Y*.30*4*(k/8)*(1-k/8) for k in range(9)],.006,3,(.02,.02,.02))
        for k in range(8): t=(k+.5)/8; G.amp.append((a+(b-a)*t-Y*(.30*4*t*(1-t)+.05),CHAUD,2.0))
        L_('point',a+(b-a)*.5-Y*.42,CHAUD,34,r=.25)
def chalet():
    x0,x1,y0,y1=3258,3324,897,936; B=(.34,.17,.075); h=2.3; c=P((x0+x1)/2,(y0+y1)/2); W,D_=(x1-x0)*U_,(y1-y0)*U_
    r=R(P(x1,y0),P(x0,y0)); mur(r,0,h,'planche',B,[(.45,W-.45,1.02,2.02,0,.12)],.5,.7); 
    for q in(R(P(x0,y0),P(x0,y1)),R(P(x1,y1),P(x1,y0))): mur(q,0,h,'planche',B,(),.6,.7)
    r.bx('planche',W/2,.99,.16,W-.6,.05,.42,(.42,.24,.12),'xXyYZ'); G.grid('vitre',r.p(.45,1.02,-.5),r.p(W-.45,1.02,-.5),r.p(W-.45,2.02,-.5),r.p(.45,2.02,-.5),3,2,UV('vit2'),(1,1,1,.8)); r.bx('neon',W/2,1.98,-.2,W-1.2,.03,.06,E(CHAUD,50),'yZ')
    for s in(-1,1): 
        a=nrm(Y*.55+Z_*s*.83); n=nrm(np.cross(X_,a)*(-s)); n=n if n[1]>0 else -n; G.box('planche',c+Y*(h+.42)+Z_*s*D_*.29+n*.02,X_,n,np.cross(X_,n),W+.7,.07,D_*.60+.5,(.20,.10,.05),'xXyYzZ',.7,.7)
    for q in(R(P(x0,y0),P(x0,y1)),R(P(x1,y1),P(x1,y0))): G.grid('planche',q.p(0,h),q.p(q.L,h),q.p(q.L/2+.01,h+.75),q.p(q.L/2-.01,h+.75),2,2,(0,0,1,.5),B)
    G.grid('enseigne',r.p(W/2-1.15,2.10,.06),r.p(W/2+1.15,2.10,.06),r.p(W/2+1.15,2.50,.06),r.p(W/2-1.15,2.50,.06),3,1,UV('pl2'),(1,1,1,.9))
    G.lampe('vitrine',r.p(W/2,1.6,.35),CHAUD,85,n=[float(v) for v in r.W],sx=W-1.,sy=.9); L_('ecran',r.p(W/2,2.3,.25),CHAUD,18,n=[float(v) for v in r.W],sx=2.2,sy=.3)
    for k in range(22): t=(k+.5)/22; G.amp.append((r.p(-.3+(W+.6)*t,h+.02-.10*abs(math.sin(t*math.pi*4)),.42),CHAUD,2.2))
    for k in range(6): G.lathe('marbre',r.p(.7+k*.33,1.015,.18),[(0,0),(.035,0),(.045,.09),(.04,.09),(.03,.01)],8,(.8,.78,.72))
def terrasse():
    zone('terrO'); sol('gazon',1700,586,2560,918); sol('gazon',2560,586,3216,940); sol('gazon',3216,586,3363,727); sol('gazon',3216,812,3345,940); sol('ext',3216,727,3363,812)
    g,d,_=PF.ruban_terrasse(); 
    for q,s in((g,1),(d,1)):
        i=[k for k,p in enumerate(q) if p[1]<921 and p[0]<3336]; q=q[i]; m=len(q)//2
        for part,z in((q[:m+1],'terrO'),(q[m:],'terrE')): zone(z,'A'); tuyau([P(x,y) for x,y in part])
    zone('terrO'); r,_=facade(P(1250,452),P(2300,452),H1,[SSOL,*NIV,NIV[2]],num=11,lit=.34); zone('terrE'); facade(P(2300,452),P(3363,452),H1,[SSOL,*NIV,NIV[2]],num=12,lit=.34)
    for z,a,b in(('terrO',1700,2560),('terrE',2560,3363)): zone(z); garde(P(a,583),P(b,583)); rr=R(P(b,581),P(a,581)); mur(rr,H1,0,'taille',PX,(),3.); [L_('point',P(x,516,H1+1.6),(1.,.75,.5),70,r=.3) for x in np.arange(a+90,b,240)]
    zone('terrO'); G.grid('beton',P(1700,581,H1),P(3363,581,H1),P(3363,452,H1),P(1700,452,H1),40,4,(0,0,20,2),(.5,.5,.5)); garde(P(1966,921),P(1700,921)); garde(P(2552,921),P(2042,921)); facade(P(1698,452),P(1698,1080),H1,[SSOL],num=13,toit=False,cor=False) if 0 else None
    # façade sud : restaurant, amphithéâtre Moissan
    zone('terrE'); facade(P(2815,942),P(2562,942),0,NIV,num=14,lit=.5,ouv0=(0,4.6,10.4,(2815-2692)*U_,(2815-2606)*U_,0,2.75)); rr=R(P(3258,942),P(2815,942)); mur(rr,0,4.6,'taille',PX,[(rr.L*(i+.5)/7-.6,rr.L*(i+.5)/7+.6,1.5,3.6,.45,.25) for i in range(7)],1.1); moulure(rr,CORN,4.6,'taille',PX,seg=2.)
    for i in range(7): c=rr.L*(i+.5)/7; k=(0,4,1,5,2,6,0)[i]; G.grid('vitre',rr.p(c-.6,1.5,-.24),rr.p(c+.6,1.5,-.24),rr.p(c+.6,3.6,-.24),rr.p(c-.6,3.6,-.24),1,1,UV('fen%d'%k),(1,1,1,.6 if k<4 else 0)); archivolte(rr,c-.6,c+.6,3.15,.45,.15,.05,'taille',PX)
    G.grid('toit',rr.p(0,5.02,.2),rr.p(rr.L,5.02,.2),rr.p(rr.L,7.4,-8),rr.p(0,7.4,-8),8,4,(0,0,8,3),(.30,.33,.38)); facade(P(3363,1230),P(2900,1230),5.,[NIV[1],NIV[2],NIV[2]],num=15,lit=.4,seg=3.)
    # façade est : hall des étudiants
    zone('terrE'); r=R(P(3363,452),P(3363,727)); mur(r,0,4.9,'taille',PX,[(r.L*(i+.5)/4-1.0,r.L*(i+.5)/4+1.0,.35,3.9,1.0,.3) for i in range(4)],.9); moulure(r,CORN,4.9,'taille',PX)
    for i in range(4): c=r.L*(i+.5)/4; G.grid('verre',r.p(c-1,.35,-.2),r.p(c+1,.35,-.2),r.p(c+1,3.9,-.2),r.p(c-1,3.9,-.2),1,1,(0,0,1,1),(.9,.8,.6,.25)); archivolte(r,c-1.,c+1.,2.9,1.,.18,.06,'taille',PX); [r.bx('metal',c+k*.5,2.1,-.18,.05,3.5,.05,(.05,.05,.05),'xXZz') for k in(-1,0,1)]; [r.bx('metal',c,v,-.18,2.,.05,.05,(.05,.05,.05),'yYZz') for v in(1.3,2.3,2.9)]
    facade(P(3363,452),P(3363,727),5.32,NIV[1:],num=16,lit=.5)
    for a,b in(((3363,727),(3216,727)),((3216,727),(3216,812)),((3216,812),(3343,812))):      # pavillon vitré
        q=R(P(*a),P(*b)); q=q if q.W@(P(*a)+P(*b)-2*P(3290,770))>0 else R(P(*b),P(*a)); mur(q,0,3.6,'taille',PX,[(q.L*(i+.5)/n-.75,q.L*(i+.5)/n+.75,.4,3.0,.75,.25) for n in(max(1,int(q.L/2.3)),) for i in range(n)],.8); moulure(q,CORN,3.6,'taille',PX,e=.8); n=max(1,int(q.L/2.3))
        for i in range(n): c=q.L*(i+.5)/n; G.grid('vitre',q.p(c-.75,.4,-.2),q.p(c+.75,.4,-.2),q.p(c+.75,3.,-.2),q.p(c-.75,3.,-.2),1,2,UV('fen%d'%(i%2)),(1,1,1,.7)); archivolte(q,c-.75,c+.75,2.25,.75,.14,.05,'taille',PX)
    G.grid('zinc',P(3216,812,3.95),P(3363,812,3.95),P(3363,727,3.95),P(3216,727,3.95),4,3,(0,0,3,2),(.4,.45,.45))
    q=R(P(3344,812),P(3344,942)); v=lambda y:(y-812)*U_; mur(q,0,5.3,'taille',PX,[(v(838),v(890),0,3.5,1.0,.13)],.6); archivolte(q,v(838),v(890),2.5,1.0,.22,.08,'taille',PX); moulure(q,CORN,4.9,'taille',PX); facade(P(3344,812),P(3344,942),5.32,NIV[1:],num=17,n=2,lit=.6); applique(q,v(829),2.3,110); applique(q,v(899),2.3,110)
    G.grid('enseigne',q.p(v(864)-1.2,3.75,.05),q.p(v(864)+1.2,3.75,.05),q.p(v(864)+1.2,4.16,.05),q.p(v(864)-1.2,4.16,.05),3,1,UV('pl3'),(1,1,1,.45)); L_('ecran',q.p(v(864),3.9,.3),CHAUD,14,n=[float(z) for z in q.W],sx=2.2,sy=.3)
    pergola(); chalet()
    for x,y,a,z in((2110,800,0,'terrO'),(1925,760,1.,'terrO'),(2420,594,0,'terrO'),(2330,760,0,'terrO'),(2600,690,0,'terrE'),(2566,905,0,'terrE'),(2830,770,0,'terrE'),(3010,790,0,'terrE'),(2990,905,0,'terrE'),(3300,700,0,'terrE'),(3110,650,0,'terrE')): zone(z); reverbere(P(x,y),a,1.,540)
    for i,(x,y) in enumerate(((1800,650),(1850,850),(2200,760),(2280,850),(2430,830),(2150,594),(2500,610),(2700,640),(2850,680),(2980,640),(3130,720),(3260,640),(2380,890))): zone('terrO' if x<2560 else 'terrE'); arbre(P(x,y),40+i,3.1+(i%3)*.5,.9,0)
    for i,(x,y) in enumerate(((2150,750),(2175,760),(2240,730),(2420,770),(2450,800),(2700,705),(2745,735),(2900,780),(3240,800),(3300,800),(3040,905),(2768,928),(2550,870),(2080,603),(3180,925),(3235,915))): zone('terrO' if x<2560 else 'terrE'); feuillage(P(x,y,.42),(.75,.5,.75),260,.075,[(.04,.09,.025),(.07,.10,.03),(.03,.07,.03)][i%3])
    zone('terrE'); haie(P(3225,826),P(3335,826),.5,.65); haie(P(2830,915),P(3060,915),.6,.6); 
    for x,y,a,z in((2350,735,0.,'terrO'),(2210,775,0.,'terrO'),(2900,765,0.,'terrE')): zone(z); objet('banc',P(x,y),a,1.,'bois',teinte=(.55,.45,.35))
# ================================================================ HALL DES ÉTUDIANTS ET GALERIE NORD
def hallnord():
    zone('hallN'); sol('int',3345,560,3540,915)
    W=R(P(3347,912),P(3347,812)); q=lambda y:(912-y)*U_; interieur(W,HG,[(q(890),q(838),0,3.5,1.0,.35)],seg=.45); S=R(P(3538,912),P(3347,912)); interieur(S,HG,pil=(.35,S.L-.35),seg=.45); porte(S,S.L*.40,1.9,2.6,plaque='pl4'); applique(S,S.L*.40-1.7,2.2); applique(S,S.L*.40+1.7,2.2); objet('relief',S.p(S.L*.80,1.55,.06),math.pi,.95,'marbre',col=(.76,.74,.70),ox=creux); G.lampe('spot',S.p(S.L*.80,4.4,1.3),CHAUD,55,n=[float(v) for v in nrm(-Y*2-S.W*1.1)],a=.8)
    N=R(P(3347,814),P(3538,814)); v=lambda x:(x-3347)*U_; interieur(N,HG,[(v(3412),v(3472),0,4.2,1.3,1.0)],pil=(.35,N.L-.35),seg=.45); archivolte(N,v(3412),v(3472),2.9,1.3,.2,.07,'platre',BL)
    Ee=R(P(3536,814),P(3536,912)); w=lambda y:(y-814)*U_; interieur(Ee,HG,[(w(828),w(886),0,3.7,1.1,.55)],seg=.45); archivolte(Ee,w(828),w(886),2.6,1.1,.2,.07,'platre',BL)
    plafond(3345,810,3540,914,HG,(3392,3441,3490),(862,)); lanterne(P(3441,862,HG-.34),.7,210)
    # hall des étudiants, aperçu au passage
    for a,b in(((3370,792),(3370,560)),((3370,560),(3533,560)),((3533,560),(3533,792))): r=R(P(*a),P(*b)); interieur(r,HG,pil=(.4,r.L/2,r.L-.4),seg=.6)
    r=R(P(3537,792),P(3363,792)); u=lambda x:(3537-x)*U_; interieur(r,HG,[(u(3472),u(3412),0,4.2,1.3,.0)],seg=.6)
    for x in(3400,3478): [colonne(P(x,y),HG-.34,.30,False,(.78,.74,.66)) for y in(603,735)]
    plafond(3361,558,3539,794,HG,(3400,3478),(603,669,735)); lanterne(P(3439,735,HG-.1),.8,150); lanterne(P(3439,620,HG-.1),.8,150)
    objet('jeune',P(3440,600)+Y*.75,0.2,1.15,'marbre',col=(.76,.73,.68),ox=creux); G.box('marbre',P(3440,600,.375),X_,Y,Z_,1.5,.75,1.,(.20,.23,.19),'xXYzZ',.3,.5); G.lampe('spot',P(3440,650,4.7),CHAUD,150,n=[float(z) for z in nrm(P(3440,600,1.3)-P(3440,650,4.7))],a=.8); r=R(P(3370,560),P(3533,560)); cadre(r,r.L/2,3.2,4.6,1.8,UVT('hall_etudiants'))
    cordons([P(3410,821),P(3474,821)],1.4)
def galerie():
    zone('galerie'); sol('int',3536,790,4094,915); sol('int',3990,590,4200,806)
    N=R(P(3538,808),P(4094,808)); v=lambda x:(x-3538)*U_; ob=[(v(3802),v(3848),0,3.4,.9,.35),(v(3996),v(4094),0,4.5,1.3,.45)]; interieur(N,HG,ob,pil=[v(x) for x in(3548,3660,3790,3862,3984)],seg=.42)
    for o in ob: archivolte(N,o[0],o[1],o[3]-o[4],o[4],.2,.07,'taille',PTC)
    vitrine(N,v(3600),2.6,h=2.6,i=0); vitrine(N,v(3702),2.6,h=2.6,i=3); vitrine(N,v(3752),1.7,h=2.6,i=1); porte(N,v(3924),1.8,2.6,plaque='pl7'); applique(N,v(3902),2.2); applique(N,v(3946),2.2)
    S=R(P(4094,895),P(3538,895)); w=lambda x:(4094-x)*U_; interieur(S,HG,[],pil=[w(x) for x in(3548,3660,3790,3862,3984,4084)],seg=.42)
    for x in(3604,3726,4034): porte(S,w(x),1.7,2.6,plaque={3604:'pl6',3726:'pl5',4034:'pl11'}[x]); applique(S,w(x-26),2.2); applique(S,w(x+26),2.2)
    vitrine(S,w(3826),2.4,h=2.6,i=2); vitrine(S,w(3924),4.0,h=2.6,i=0); buste('rheteur',P(3676,887),math.pi,1.1); buste('marcaurele',P(3776,887),math.pi,.95); buste('auguste',P(3876,887),math.pi+.5,1.3); buste('marcaurele',P(3676,816),0,.95); buste('rheteur',P(3872,816),0,1.1)
    plafond(3536,804,4096,899,HG,[3600+i*62 for i in range(8)],(852,)); [lanterne(P(x,852,HG-.34),.75,170) for x in(3631,3755,3879,4003)]
    r=R(P(3848,700),P(3848,806)); mur(r,0,3.6,'platre',SOU,(),1.); mur(R(P(3802,806),P(3802,700)),0,3.6,'platre',SOU,(),1.); e=R(P(3802,700),P(3848,700)); mur(e,0,3.6,'platre',SOU,(),1.); porte(e,e.L/2,1.5,2.3,imposte=0,vitre=True); G.grid('platre',P(3802,700,3.6),P(3848,700,3.6),P(3848,806,3.6),P(3802,806,3.6),2,4,(0,0,1,1),SOU); sol('int',3802,700,3848,806); L_('point',P(3825,750,3.),FROID,40,r=.3)
    # grand escalier nord-est : voir decor_sup.py
    cordons([P(3992,811),P(4094,811)],1.5) 
    for x in(3556,): cordons([P(3543,811),P(3990,811)],1.6)
    cordons([P(3543,892),P(4082,892)],1.6)
def pilier(x,y,h,l=.72,mat='taille',col=PT,k=1.):
    o=P(x,y); G.box(mat,o+Y*h/2,X_,Y,Z_,l,h,l*k,col,'xXzZ',.35,.4)
    for a,b,e in((.28,.56,.10),(h-.95,.10,.08),(h-.30,.34,.16),(h-.62,.10,.08)): G.box(mat,o+Y*a,X_,Y,Z_,l+e,b,l*k+e,PTC if a>1 else PTB,'xXyYzZ',.35,.5)
def entree():
    pilier(4094,801,HG,.62); pilier(4196,801,HG,.62); pilier(3996-4,801,HG,.5); pilier(4097,896.5,HG,.66); pilier(4204.8,896,HG,.66)
    zone('entree'); sol('int',4094,790,4830,897)
    N=R(P(4192,808),P(4826,808)); interieur(N,HG,pil=[N.L*(i+.5)/5-2.2 for i in range(5)],seg=.6); [porte(N,N.L*(i+.5)/5,1.8,2.6) for i in range(5)]
    N2=R(P(4094,808),P(4192,808)); interieur(N2,HG,[(0.,N2.L,0,4.5,.6,.45)],seg=.45,cor=True)
    S=R(P(4826,895),P(4206,895)); ob=[((4826-4819)*U_,(4826-4738)*U_,0.,4.2,1.0,.4) if i==0 else (S.L*(i+.5)/7-1.,S.L*(i+.5)/7+1.,.0 if i==3 else .9,3.9,1.0,.4) for i in range(7)]; sol('int',4724,890,4826,904); sol('bois',4738,866,4819,904,.32,0.,'z',p=1); interieur(S,HG,ob,seg=.6); [archivolte(S,o[0],o[1],o[3]-o[4],o[4],.18,.06,'taille',PTC) for o in ob]
    e=R(P(4826,808),P(4826,895)); interieur(e,HG,[(e.L/2-1.2,e.L/2+1.2,0,4.0,1.2,.4)],seg=.5); G.grid('vitre',e.p(e.L/2-1.2,0,-.3),e.p(e.L/2+1.2,0,-.3),e.p(e.L/2+1.2,4.,-.3),e.p(e.L/2-1.2,4.,-.3),2,3,UV('fen3'),(1,1,1,.7)); L_('fen',e.p(e.L/2,2.,.1),(.8,.75,.65),50,n=[float(z) for z in e.W],sx=2.2,sy=3.2)
    plafond(4094,804,4830,899,HG,[4150+i*75 for i in range(9)],(852,)); [lanterne(P(x,852,HG-.34),.75,170) for x in(4148,4300,4450,4600,4750)]; [L_('point',P(x,852,HG-1.6),CHAUD,60,r=.35) for x in(4225,4375,4525,4675)]
    zone('entree','AC'); cordons([P(4204,812),P(4204,895)],1.3); zone('entree','AB'); cordons([P(4098,811),P(4200,811)],1.5); zone('entree')
# ================================================================ ARCADES ET COUR D'HONNEUR
PILE=[893.7,919.8,996.6,1012.8,1075.2,1091.7,1154.4,1170.9,1233.3,1249.2,1311.6,1328.1,1390.8,1406.7,1469.7,1535.7,1608,1674.3,1737.3,1753.2,1815.9,1832.1,1894.8,1910.7,1973.7,1989.6,2052.3,2068.8,2131.5,2147.4,2224.2,2250]
def arcades():
    SANS_BOUT[0]=True; arcades_(); SANS_BOUT[0]=False
def arcades_():
    y0,y1=893.7,2250.; ARC=[(PILE[2*i+1],PILE[2*i+2]) for i in range(len(PILE)//2-1)]
    for z,a,b in(('arcN',897.,1580.),('arcS',1580.,2246.)):
        zone(z); sol('ext',4086.5,a,4206,b)
        # mur côté bâtiment : portes et fenêtres en arcade
        W=R(P(4094,b),P(4094,a)); u=lambda y:(b-y)*U_; o=[];K=[]
        for ya,yb in ARC:
            c=(ya+yb)/2
            if not(a<c<b): continue
            if 1530<c<1640: continue
            K.append((c,u(c)))
        ob=[(uc-.95,uc+.95,.0 if i%3==1 else 1.0,3.7,.95,.32) for i,(c,uc) in enumerate(K)]; ho=[(u(1583.5),u(1535),0,4.9,1.15,.0)] if z=='arcN' else []
        if z=='arcS': ho=[(u(1632),u(1583.5)-.0,0,4.9,1.15,.0)]
        full=[(u(1632),u(1535),0,4.9)]; oo=ob+[(max(0,q[0]),min(W.L,q[1]),0,3.75) for q in full if q[0]<W.L and q[1]>0]; interieur(W,HA,oo,seg=.45,col=PI_,mat='pierre',sou=False)
        for i,q in enumerate(ob):
            archivolte(W,q[0],q[1],q[3]-q[4],q[4],.2,.07,'pierre',PI_); c=(q[0]+q[1])/2; k=(0,5,1,4,2,6,0,7)[i%8]
            G.grid('vitre',W.p(q[0],q[2],-.3),W.p(q[1],q[2],-.3),W.p(q[1],q[3],-.3),W.p(q[0],q[3],-.3),2,3,UV('fen%d'%k),(1,1,1,.62 if k<4 else 0.))
            if k<4: L_('fen',W.p(c,2.4,.1),CHAUD,16,n=[float(v) for v in W.W],sx=1.6,sy=2.)
        # piles et arcs côté cour
        for sgn in(0,1):
            Eg=R(P(4197,a),P(4197,b)) if sgn==0 else R(P(4215,b),P(4215,a)); g=(lambda y:(y-a)*U_) if sgn==0 else (lambda y:(b-y)*U_); oa=[]
            for ya,yb in ARC:
                p,q=sorted((g(ya),g(yb))); 
                if q<0 or p>Eg.L: continue
                gr=1530<(ya+yb)/2<1640; oa.append((max(p,0),min(q,Eg.L),0,5.1 if gr else 4.35,min(1.6,(q-p)/2) if not(p<0 or q>Eg.L) else 0,.40))
            mur(Eg,0,HA if sgn==0 else 6.2,'pierre',PI_,oa,.5); [archivolte(Eg,q[0],q[1],q[3]-q[4],q[4],.2,.07,'pierre',PI_) for q in oa if q[4]>0]
            ed=sorted([0.,Eg.L]+[x for q in oa for x in q[:2]]); [(moulure(Eg,PLIN,0,'pierre',PI_,p,q,e=1.3),moulure(Eg,BAND,2.85,'pierre',PI_,p,q)) for p,q in zip(ed[::2],ed[1::2]) if q-p>.05]
            if sgn==0: moulure(Eg,CORN,HA-.62,'pierre',PI_)
        n=[y for y in PILE[1::2] if a-20<y<b+20]; G.grid('platre',P(4094,a,HA),P(4197,a,HA),P(4197,b,HA),P(4094,b,HA),9,int((b-a)*U_/.6),(0,0,1.6,(b-a)*U_*.35),CR)
        for ya,yb in zip(PILE[::2],PILE[1::2]):
            y=(ya+yb)/2 
            if not(a<=y<=b) or yb-ya>40: 
                if not(a<=y<=b): continue
            G.box('pierre',P(4145.5,y,HA-.17),X_,Y,Z_,103*U_,.34,.46,PI_,'zZy',.35,.5); G.box('pierre',P(4100,y,HA/2-.2),X_,Y,Z_,.24,HA-.4,.56,PI_,'XzZ',.35,.5)
        for i,(c,uc) in enumerate(K): lanterne(P(4145.5,c,HA-.05),1.15,190)
    zone('arcN'); lanterne(P(4145.5,1583,HA-.05),.8,220); W=R(P(4094,1660),P(4094,1505)); G.grid('enseigne',W.p(76.5*U_-1.7,5.02,.10) if 0 else W.p((1660-1583.5)*U_-1.5,4.98+.17,.08),W.p((1660-1583.5)*U_+1.5,5.15,.08),W.p((1660-1583.5)*U_+1.5,5.67-.0,.08),W.p((1660-1583.5)*U_-1.5,5.67,.08),4,1,UV('pl0'),(1,1,1,.45)); archivolte(W,(1660-1632)*U_,(1660-1535)*U_,3.75,1.15,.22,.08,'pierre',PI_)
    zone('arcS'); e=R(P(4197,2246),P(4094,2246)); interieur(e,HA,mat='pierre',col=PI_,seg=.6); porte(e,e.L/2,2.,2.9,imposte=.9)
    zone('arcN'); 
    for i in range(7): ya,yb=ARC[i]; tuyau([P(4200,ya-1),P(4200,yb+1)],.055)
    zone('arcN','AC'); tuyau([P(4200,1536),P(4200,1608)],.055); zone('arcS'); tuyau([P(4200,1674),P(4200,1674+4),P(4200,1690)],.055); zone('arcS','AB'); cordons([P(4100,1672),P(4197,1672)],1.4)
    cordons([P(4099,905),P(4099,1530)],1.7) if 0 else None
def cour():
    zone('cour'); sol('ext',4206,897,4724,2256); sol('ext',4724,1420,4850,2256); sol('ext',4822,897,4850,1420); sol('matelas',4561,1186,4663,1480)
    for y0,y1 in((993,1445),(1665,2118)):
        sol('gazon',4294,y0,4552,y1,.06); sol('gazon',4672,y0,4706,y1,.06)
        for x0,x1 in((4294,4552),(4672,4706)):
            for a,b in(((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))): haie(P(*a),P(*b),.42,.42,.05,90); 
    objet('hygie',P(4430,1243)+Y*1.25,-math.pi/2,1.15,'metal',col=(.045,.075,.062)); objet('venus',P(4430,1870)+Y*1.25,-math.pi/2,1.15,'marbre',col=(.76,.74,.70))
    for y in(1243,1870):
        G.box('pierre',P(4430,y,.62),X_,Y,Z_,1.15,1.25,1.15,PI_,'xXYzZ',.35,.6); G.box('pierre',P(4430,y,.10),X_,Y,Z_,1.6,.30,1.6,PI_,'xXYzZ',.35,.8)
        for dx,dy in((-42,-30),(-42,30),(40,0)): o=P(4430+dx,y+dy,.18); G.box('metal',o,X_,Y,Z_,.18,.12,.18,(.03,.03,.03),'xXYzZ'); G.lampe('spot',o+Y*.1,CHAUD,120,n=[float(v) for v in nrm(P(4430,y,2.4)-o)],a=.7)
    ARC_=[(3.2+.0,0,0,0,0)]; NN=[(4.9,.0,4.1,2.6,1.3),(3.6,.8,2.4,1.4,.5),(3.4,.8,2.2,1.4,.45),(2.9,.8,1.6,1.2,0)]
    facade(P(4215,899),P(4826,899),0,NN,n=7,num=31,lit=.45,larg=3.6,seg=1.5,toit=False,ouv0=(0,22.9,27.1,(4738-4215)*U_,(4819-4215)*U_,0,4.2)); facade(P(4826,2242),P(4215,2242),0,NN,n=7,num=32,lit=.45,larg=3.6,seg=1.5)
    for x in np.arange(4260,4820,84.): 
        for y,s in((915,-1),(2226,1)):
            if y==915 and x>4705: continue
            G.lampe('spot',P(x,y,.3),CHAUD,85,n=[float(v) for v in nrm(Y+Z_*s*.18)],a=1.1)
    for x0,x1 in((4216,4238),): pass
    for y in(1043,1122,1201,1280,1359,1705,1784,1863,1941): objet('banc',P(4232,y),-math.pi/2,1.,'bois',teinte=(.55,.45,.35)) 
    for x,y in((4250,960),(4250,1460),(4250,1650),(4689,1010),(4689,1428),(4689,1690),(4255,2110),(4689,2060),(4540,1030)): reverbere(P(x,y),math.pi/2,1.05,430)
    # grille de l'avenue et immeubles d'en face
    for a,b in((906,1510),(1634,2240)):
        n=int((b-a)*U_/.17); 
        for i in range(n+1): q=P(4834,a+(b-a)*i/n,.4); G.tube('metal',[q,q+Y*2.5],.013,3,(.03,.04,.036))
        for h in(.55,2.6): G.tube('metal',[P(4834,a,h),P(4834,b,h)],.025,4,(.03,.04,.036))
        G.box('pierre',P(4834,(a+b)/2,.2),X_,Y,Z_,.45,.4,(b-a)*U_,PI_,'xXYzZ',.35,2.)
    for y in(906,1210,1510,1634,1940,2240): G.box('pierre',P(4834,y,1.6),X_,Y,Z_,.8,3.2,.8,PI_,'xXYzZ',.35,1.); G.box('pierre',P(4834,y,3.25),X_,Y,Z_,1.05,.2,1.05,PI_,'xXyYzZ',.35,1.)
    zone('loin'); G.grid('beton',P(4830,2700,-.1),P(5500,2700,-.1),P(5500,400,-.1),P(4830,400,-.1),8,24,(0,0,8,30),(.12,.12,.13))
    for k in range(6): facade(P(5330,520+k*330),P(5330,520+(k+1)*330),0,[(4.2,.6,2.8,1.7,0),*[(3.1,.6,2.1,1.2,0)]*4],num=60+k,lit=.42,seg=3.,col=(1.,.93,.80) if k%2 else PI_)
    for i,y in enumerate(range(700,2500,190)): arbre(P(5010,y),80+i,4.4,1.25,0,True); arbre(P(5200,y+90),110+i,4.4,1.25,0,True)
    for y in range(760,2500,260): reverbere(P(4960,y),math.pi/2,1.5,900)
if __name__=='__main__':
    hall(); portique(); gromaire(); perron(); jardin(); terrasse(); hallnord(); galerie(); entree(); arcades(); cour()
    G.fin(); tot=tr=0; par={}
    for (mt,c),b in G.m.items():
        F=b['F']; Q=b['P'][F]; fn=np.cross(Q[:,1]-Q[:,0],Q[:,2]-Q[:,0]); mn=b['N'][F].sum(1); s=(fn*mn).sum(1)<0; F[s]=F[s][:,::-1]; ar=np.linalg.norm(fn,axis=1); b['F']=F[ar>1e-9]
        tot+=len(b['P']); tr+=len(b['F']); q=par.setdefault(mt,[0,0,0]); q[0]+=len(b['P']);q[1]+=len(b['F']);q[2]+=int(s.sum())
    print('sommets',tot,'triangles',tr,'ampoules',len(G.amp),'lampes',len(G.lum),'lots',len(G.m)); print({k:tuple(v) for k,v in par.items()}); z={}
    for (mt,c),b in G.m.items(): z[ZONES[c]]=z.get(ZONES[c],0)+len(b['F'])
    print(z); pickle.dump(dict(m=G.m,lum=G.lum,amp=G.amp,sols=SOLS,zones=ZONES,AT=AT,TB=TB),open('decor_fac.pkl','wb'))
