# Lieux refaits d'après les photos : hall d'honneur et Salle des Actes, espace Gromaire (galerie Janot), hall des étudiants, arcades voûtées, façade de la cour d'honneur
from decor_fac import *
import decor_fac as DF
BLANC=(.80,.785,.74); CHAINE=(.03,.03,.032)
def petits_carreaux(r,a,b,v0,v1,nx,ny,w=-.12,col=(.70,.68,.62),e=.04,f=0.):          # menuiserie : montants et traverses, suivant l'arc
    ua,va,_,_=arc(a,b,v1-f,f,24) if f>0 else (None,)*4; h=lambda u: float(np.interp(u,ua,va)) if f>0 else v1
    for i in range(nx+1): u=a+(b-a)*i/nx; g=.07 if i in(0,nx) or (nx%2==0 and i==nx//2) else e; hh=h(min(max(u,a+.04),b-.04)); r.bx('bois',min(max(u,a+g/2),b-g/2),(v0+hh)/2,w,g,hh-v0,.05,col,'xXZ',.6,.9)
    for j in range(ny+1):
        v=v0+(v1-v0)*j/ny
        if f>0 and v>v1-f*.92: continue
        r.bx('bois',(a+b)/2,v+(.03 if j==0 else 0),w,b-a,.07 if j==0 else e,.05,col,'yYZ',.6,.9)
def sortie(r,u,v,w=.03): G.box('neon',r.p(u,v,w+.02),r.U,Y,r.W,.34,.13,.04,E((.02,1.,.30),7),'xXyYZ',.5,2.)          # bloc de secours vert
def fauteuil(o,ry=0.,col=(.42,.012,.014)):
    G.lathe('tissu',o+Y*.10,[(.30,0),(.36,.04),(.37,.28),(.33,.33),(0,.34)],16,col); c,s=math.cos(ry),math.sin(ry)
    T=[ry+math.pi/2+(k/6-.5)*3.5 for k in range(7)]; dd=lambda a: A([math.cos(a),0,math.sin(a)])      # dossier enveloppant
    for a,b in zip(T[:-1],T[1:]): u=nrm(dd(b)-dd(a)); w=dd((a+b)/2); G.box('tissu',o+w*.33+Y*.50,u,Y,w,.215,.50,.09,col,'xXyYzZ')
    for k in range(4): a=k*math.pi/2+.78; G.lathe('bois',o+A([math.cos(a)*.27,0,math.sin(a)*.27]),[(.02,0),(.028,.11)],6,(.10,.05,.02))
# ================================================================ HALL D'HONNEUR
def salle_des_actes(r,c):
    """entre deux colonnes : porte de chêne ; de part et d'autre, les deux peintures au-dessus du lambris et de son banc"""
    B=CHENE; ys,f=4.80,.46
    for s,t in((-1,'actes_convalescence'),(1,'actes_malade')):
        a,b=sorted((c+s*1.74,c+s*3.80)); toile_arc(r,a,b,1.55,ys,f-.03,UVT(t),-.13,col=(.80,.80,.80,0.)); lambris(r,a,b,1.56,True,w=-.16); archivolte(r,a,b,ys,f,.11,.05,'taille',PTC); G.lampe('vitrine',r.p((a+b)/2,4.7,.85),(1.,.80,.58),58,n=[float(v) for v in nrm(-Y*.75-r.W)],sx=1.5,sy=.12)
    archivolte(r,c-1.12,c+1.12,ys,f,.11,.05,'taille',PTC); w=-.16; l,h=1.92,2.72                              # porte à deux vantaux, imposte pleine
    r.bx('bois',c,h/2,w-.02,l,h,.05,tuple(x*.8 for x in B),'Z',.6,.5); r.bx('bois',c,h+.06,w+.06,l+.10,.14,.20,B,'xXyYZ',.6,.6); r.bx('bois',c,h+.46,w,l-.24,.68,.07,B,'xXYZ',.6,.6)
    for s in(-1,1):
        r.bx('bois',c+s*(l/2+.03),h/2+.1,w+.06,.10,h+.2,.16,B,'xXZ',.6,.6); r.bx('bois',c+s*.43,h+.46,w+.045,.66,.44,.03,tuple(x*1.25 for x in B),'xXyYZ',.6,.8); coin('taille',r,c+s*(l/2+.02),h+.16,h+.55,.10,.22,.05,.16,PTC,w)
        for v0,v1 in((.10,.44),(.52,1.26),(1.33,1.56),(1.64,2.60)): r.bx('bois',c+s*l*.245,(v0+v1)/2,w+.03,l*.40,v1-v0,.05,B,'xXyYZ',.6,.8); r.bx('bois',c+s*l*.245,(v0+v1)/2,w+.06,l*.31,(v1-v0)-.12,.03,tuple(x*1.3 for x in B),'xXyYZ',.6,.8)
        G.lathe('dore',r.p(c+s*.07,1.28,w+.07),[(0,-.035),(.035,0),(0,.035)],8,(.80,.60,.28))
    r.bx('bois',c,h/2,w+.04,.05,h,.07,B,'xXZ',.6,.8); lettres(r,c,4.06,.15,'SALLE DES ACTES','dore',(.40,.22,.05),w,.018)
    for s in(-1,1):
        o=r.p(c+s*1.43,0,.13); colonne(o,4.86,.33,True,(.84,.75,.60)); r.bx('taille',c+s*1.43,4.86+.02,.14,.80,.12,.62,PTC,'xXyYZ',.35,.6); console(r,c+s*1.43,5.50,.52,.56,.42)
    L_('point',r.p(c,4.55,.75),(1.,.80,.58),34,r=.15)
def hall():
    zone('hall'); sol('int',3336,1430,4094,1712); N=R(P(3532,1481),P(4092,1481)); S=R(P(4092,1664),P(3532,1664)); u=lambda r,x: abs((x-3532)*U_) if r is N else abs((4092-x)*U_); X=(3546,3628,3709,3798,3887,3982,4078); ys,f=4.45,.62
    demi=[(3587,2.6),(3668.5,2.6),(3753.5,2.9),(3842.5,2.9),(3934.5,3.1),(4030,3.1)]
    # ---- mur nord : arcs, paysages au-dessus du lambris de chêne
    ob=[(u(N,x)-l/2,u(N,x)+l/2,0,ys+f,f,.16) for x,l in demi]; interieur(N,HH,ob); T=[('hall_nord_1',(0,0,.47,1)),('hall_nord_1',(.53,0,1,1)),('hall_nord_2',(.0,0,.25,1)),('hall_nord_2',(.25,0,.50,1)),('hall_nord_2',(.50,0,.75,1)),('hall_nord_2',(.75,0,1,1))]
    for (a,b,_,_,_,_),(t,z) in zip(ob,T): toile_arc(N,a,b,1.55,ys,f,UVT(t,z=z),-.10,col=(.84,.84,.84,0.)); lambris(N,a,b,1.56,False,w=-.16); archivolte(N,a,b,ys,f,.18,.05,'taille',PTC); G.lampe('vitrine',N.p((a+b)/2,4.5,.8),(1.,.80,.58),40,n=[float(v) for v in nrm(-Y*.75-N.W)],sx=1.8,sy=.12)
    for x in X: pile(N,u(N,x),HH,.62,.16)
    # ---- mur sud : hautes fenêtres sur la nuit, puis la Salle des Actes
    fen=[(u(S,x)-.85,u(S,x)+.85,1.75,5.1,.55,.34) for x,_ in demi[:4]]; c=u(S,3984); ac=[(c-3.80,c-1.74,0,5.26,.46,.17),(c-1.12,c+1.12,0,5.26,.46,.17),(c+1.74,c+3.80,0,5.26,.46,.17)]; interieur(S,HH,fen+ac)
    for q in ac: G.grid('taille',S.p(q[0],0,-.17),S.p(q[1],0,-.17),S.p(q[1],5.28,-.17),S.p(q[0],5.28,-.17),4,9,(q[0]*.35,0,q[1]*.35,1.89),PT)
    salle_des_actes(S,c)
    for f_ in fen:
        m=(f_[0]+f_[1])/2; G.grid('vitre',S.p(f_[0],f_[2],-.30),S.p(f_[1],f_[2],-.30),S.p(f_[1],f_[3],-.30),S.p(f_[0],f_[3],-.30),2,4,UV('fen5'),(1.2,1.3,1.6,0.)); petits_carreaux(S,f_[0],f_[1],f_[2],f_[3],4,6,-.26,BLANC,.035,.55); archivolte(S,f_[0],f_[1],4.55,.55,.18,.06,'taille',PTC); S.bx('taille',m,1.70,.04,2.05,.12,.24,PTC,'xXyYZ',.35,.6); L_('fen',S.p(m,3.4,-.05),(.42,.62,1.),30,n=[float(x) for x in S.W],sx=1.5,sy=2.8); lambris(S,m-1.15,m+1.15,1.30,False)
    for x in X[:5]+(X[6],): pile(S,u(S,x),HH,.62,.16)
    for x in X[1:]: console(N,u(N,x),5.18,.44,.46,.40) if 0 else None
    # ---- bustes de marbre sur gaines, devant les pilastres
    B=[('rheteur',1.12),('marcaurele',1.),('auguste',1.35)]
    for i,x in enumerate(X[1:6]): n,s=B[i%3]; buste(n,P(x,1493.5),0 if n!='auguste' else .5,s)
    for i,x in enumerate(X[1:4]): n,s=B[(i+1)%3]; buste(n,P(x,1651.5),math.pi if n!='auguste' else math.pi+.5,s)
    buste('marcaurele',P(3564,1493.5),0,1.); buste('rheteur',P(3564,1651.5),math.pi,1.12)
    for x in(3590,3755,3934): table(P(x,1510))
    for x in(3590,3753): table(P(x,1637.5))
    for k,(x,y) in enumerate(((3590,1510),(3934,1510),(3753,1637.5))):      # livres et flacons sur les tables
        q=random.Random(k)
        for j in range(5): b=P(x,y,.80)+X_*(j*.42-.9)+Z_*q.uniform(-.2,.2); G.box('bois',b+Y*.03,X_,Y,Z_,.26,.05,.19,[(.25,.04,.03),(.05,.12,.07),(.05,.06,.14),(.30,.22,.10)][j%4],'xXYzZ'); G.lathe('marbre',b+Y*.055,[(0,0),(.05,0),(.055,.12),(.03,.15),(.032,.19),(0,.19)],10,[(.75,.72,.62),(.10,.22,.42),(.55,.25,.05)][j%3]) if j%2 else None
    for x,y,a in((3672,1508,.3),(3846,1508,-.2),(3838,1639,math.pi)): fauteuil(P(x,y),a)
    for x,y in PF.COL: colonne(P(x,y),HH-.40,.37,True,(.84,.75,.60))
    plafond(3522,1475,4096,1670,HH,(3530,3628,3709,3798,3887,3982),(1533,1611),col=(.88,.84,.76)); lustre(P(3709,1572,HH-.05),1.05); lustre(P(3990,1572,HH-.05),1.05)
    for r in(N,S):
        for x in(3546,3709,3887): applique(r,u(r,x),2.75) if 0 else None
    # ---- mur est, vers les arcades : baie cintrée entre deux colonnes, médaillons, vantaux ouverts, tympan vitré
    Ea=R(P(4092,1481),P(4092,1664)); y_=lambda y:(y-1481)*U_; interieur(Ea,HH,[(y_(1535),y_(1632),0,4.9,1.15,.62)],[],sou=False); archivolte(Ea,y_(1535),y_(1632),3.75,1.15,.26,.09,'taille',PTC); c=y_(1583.5)
    for s in(-1,1): anneau('taille',Ea,c+s*2.55,4.85,.20,.30,.07); disque('taille',Ea,c+s*2.55,4.85,.20,.03)
    for y in(1524,1643.5): colonne(P(4080,y),4.35,.29,True,(.84,.75,.60)); G.box('taille',P(4083,y,4.40),X_,Y,Z_,.80,.12,.78,PTC,'xXyYzZ',.35,.6); console(Ea,y_(y),5.05,.50,.56,.42)
    BR=(.10,.05,.022); Ea.bx('bois',c,3.72,-.30,(1632-1535)*U_,.14,.14,BR,'yYZz')
    ua,va,_,_=arc(-2.15,2.15,3.75,1.15,24)
    for k in range(-5,6): t=k*.39; h=float(np.interp(t,ua,va))-3.75; Ea.bx('bois',c+t,3.75+h/2,-.30,.09 if k==0 else .035,h,.05,BR,'xXZz')
    for v in(4.18,4.58): x=float(np.interp(v,va[:13],ua[:13])); Ea.bx('bois',c,v,-.30,-2*x,.035,.05,BR,'yYZz')
    for s in(-1,1):                                                 # vantaux rabattus contre le mur
        a=Ea.p(c+s*2.12,0,.03); d=nrm(Ea.W*.985+Ea.U*s*.17); q=R(a,a+d*1.45,inv=(s>0))
        for z in(1,-1):
            q2=q if z>0 else R(a,a+d*1.45,inv=not(s>0)); mur(q2,0,3.6,'bois',(.13,.062,.026),[(.22,1.23,1.25,3.35,0,.0)],.6,.6,.025); q2.bx('bois',.72,.68,.035,.95,.75,.02,(.10,.048,.02),'xXyYZ'); q2.bx('dore',.72,1.12,.05,1.0,.05,.05,(.78,.55,.22),'xXyYZ')
            G.grid('verre',q2.p(.22,1.25,.01),q2.p(1.23,1.25,.01),q2.p(1.23,3.35,.01),q2.p(.22,3.35,.01),1,1,(0,0,1,1),(.32,.37,.42,.2))
    sortie(Ea,c,3.86,-.26)
    yN,yS=1524.5,1627.5                                              # cordons : la piste passe entre les colonnes
    cordons([P(3345,yN),P(3515,yN)]); cordons([P(3545,yN),P(3872,yN)]); cordons([P(3902,yN),P(4064,yN)]); cordons([P(3345,yS),P(3515,yS)]); cordons([P(3545,yS),P(3872,yS)]); cordons([P(3902,yS),P(4064,yS)])
# ================================================================ ESPACE GROMAIRE, GALERIE MAURICE-MARIE JANOT
def travee(r,uc,toile,z=(0,0,1,1),cint=True,l=1.42):
    """grande arcature : fond blanc, panneau peint, claveau à médaillon, console à la clé, colonnette tronquée"""
    ys,f=4.12,.70; G.grid('platre',r.p(uc-l,0,-.36),r.p(uc+l,0,-.36),r.p(uc+l,ys+f+.05,-.36),r.p(uc-l,ys+f+.05,-.36),6,10,(0,0,1,1.7),(.94,.93,.90)); archivolte(r,uc-l,uc+l,ys,f,.24,.07,'taille',PTC); archivolte(r,uc-l-.24,uc+l+.24,ys,f+.24,.05,.13,'taille',PTC)
    console(r,uc,ys+f+.74,.46,.44,.34); r.bx('taille',uc,ys+f-.26,-.17,1.05,.52,.30,PT,'xXyZ',.35,.5); disque('taille',r,uc,ys+f-.24,.17,.05,PTB,-.02); coin('taille',r,uc,ys+f-.62,ys+f-.52,.84,1.05,.10,.30,PTC,-.32)
    for s in(-1,1): r.bx('taille',uc+s*(l+.17),ys-.09,.05,.42,.18,.14,PTC,'xXyYZ',.35,.6); coin('taille',r,uc+s*(l+.17),ys-.36,ys-.18,.30,.40,.02,.11,PTC)
    r.bx('taille',uc,.36,-.20,2*l,.72,.32,PTB,'YZ',.35,.5); G.lathe('taille',r.p(uc,.0,-.02),[(.34,0),(.34,.16),(.27,.20),(.29,.27),(.22,.32),(.215,.62),(.26,.66),(.26,.74),(0,.74)],20,PTB)
    b0,b1=uc-1.10,uc+1.10; v0,v1=.80,4.28; w=-.10; r.bx('platre',uc,(v0+v1)/2,w-.03,2.2,v1-v0,.06,(.96,.95,.93),'xXyYZ',.35,.5); uv=UVT(toile,z=z)
    if cint: toile_arc(r,uc-1.04,uc+1.04,v0+.04,v1-.32,.28,uv,w+.012)
    else: G.grid('tableau',r.p(uc-1.0,v0+.08,w+.012),r.p(uc+1.0,v0+.08,w+.012),r.p(uc+1.0,v1-.08,w+.012),r.p(uc-1.0,v1-.08,w+.012),5,8,uv,(1,1,1,0.))
    G.lampe('spot',r.p(uc,6.0,2.9),(1.,.84,.64),430,n=[float(v) for v in nrm(-Y*(6.0-2.5)-r.W*2.95)],a=.92)
def verriere_plafond(x0,y0,x1,y1,h,nx,ny):
    """plafond à caissons, un sur deux percé d'un puits ouvert sur le ciel de nuit"""
    dx,dy=(x1-x0)/nx,(y1-y0)/ny; C=(.86,.86,.85); b=.11; hb=.42
    for i in range(nx+1): G.box('platre',P(x0+dx*i,(y0+y1)/2,h-hb/2),X_,Y,Z_,2*b,hb,(y1-y0)*U_,C,'xXy',.35,.8)
    for j in range(ny+1): G.box('platre',P((x0+x1)/2,y0+dy*j,h-hb/2),X_,Y,Z_,(x1-x0)*U_,hb,2*b,C,'zZy',.35,.8)
    for i in range(nx):
        for j in range(ny):
            a,c,d,e=x0+dx*i,x0+dx*(i+1),y0+dy*j,y0+dy*(j+1); m=b/U_; a+=m;c-=m;d+=m;e-=m
            if (i+j)%2 or j in(0,ny-1): G.grid('platre',P(a,d,h),P(c,d,h),P(c,e,h),P(a,e,h),2,2,(0,0,.5,.5),C); continue
            H=h+.62; q=[P(a,d,h-.02),P(c,d,h-.02),P(c,e,h-.02),P(a,e,h-.02)]; t=[p*A([1,0,1])+Y*H for p in q]
            for k in range(4): n_=(k+1)%4; G.grid('platre',q[n_],q[k],t[k],t[n_],2,2,(0,0,.5,.2),(.95,.95,.96))
            G.grid('neon',P(a,d,H),P(c,d,H),P(c,e,H),P(a,e,H),1,1,(0,0,1,1),E((.14,.27,.75),.55)); cx,cy=(a+c)/2,(d+e)/2
            for s in(-.33,.33): G.box('metal',P(cx,cy,H-.03)+X_*s*(c-a)*U_,X_,Y,Z_,.05,.05,(e-d)*U_,(.05,.05,.055),'xXy')
            L_('puits',P(cx,cy,H-.06),(.40,.58,1.),13,n=[0,-1,0],sx=(c-a)*U_*.9,sy=(e-d)*U_*.9,d=[1.,0,0])
def tube_fluo(o,l,axe='z',c=(1.,.93,.78),i=20,w=34):
    a,d=(Z_,X_) if axe=='z' else (X_,Z_); G.box('metal',o+Y*.035,a,Y,d,l+.06,.05,.16,(.7,.7,.7),'xXzZy'); G.box('neon',o-Y*.01,a,Y,d,l,.045,.06,E(c,i),'xXyzZ',.5,1.); L_('neonp',o-Y*.06,c,w,n=[0,-1,0],sx=l,sy=.1,d=[float(v) for v in a])
def gromaire():
    zone('gromaire'); sol('int',2584,1425,3336,1712); sol('int',2816,1376,2900,1425); sol('int',2816,1712,2900,1762)
    N=R(P(3030,1434),P(3342,1434)); S=R(P(3338,1706),P(3030,1706))
    for r,T,ci in((S,('gromaire_zoologie','gromaire_chimiste','gromaire_plantes'),True),(N,('affiche_quinine','affiche_codeine','affiche_fluor'),False)):
        t=r.L/3; ce=[(i+.5)*t for i in range(3)]; interieur(r,HH,[(c-1.42,c+1.42,0,4.82,.70,.36) for c in ce],seg=.45); [travee(r,c,n,cint=ci) for c,n in zip(ce,T)]; [pile(r,x,HH,.86,.26) for x in(.46,t,2*t,r.L-.46)]
        cables([r.p(.9,0,1.05),r.p(t,0,1.05),r.p(2*t,0,1.05),r.p(r.L-.9,0,1.05)],2.4)
    o=P(3236,1686); objet('racine',o+Y*.02,.6,1.12,'metal',col=(.055,.070,.072)); G.box('metal',o+Y*.15,nrm(X_*.95+Z_*.3),Y,nrm(Z_*.95-X_*.3),.86,.30,.70,(.13,.045,.02),'xXYzZ',.3,.6); G.lampe('spot',P(3225,1655,5.6),(1.,.86,.68),110,n=[float(v) for v in nrm(o+Y*.7-P(3225,1655,5.6))],a=.5)
    # retours vers le hall d'honneur
    a=R(P(3342,1434),P(3342,1481)); interieur(a,HH,sou=False,seg=.5); b=R(P(3342,1481),P(3532,1481)); interieur(b,HH,pil=(.4,b.L-.4),seg=.5); porte(b,b.L*.5,1.9,2.7,plaque='pl9'); applique(b,b.L*.5-2.2,2.35); applique(b,b.L*.5+2.2,2.35)
    a=R(P(3338,1664),P(3338,1706)); interieur(a,HH,sou=False,seg=.5); b=R(P(3532,1664),P(3338,1664)); interieur(b,HH,pil=(.4,b.L-.4),seg=.5); porte(b,b.L*.5,1.9,2.7,plaque='pl8'); applique(b,b.L*.5-2.2,2.35); applique(b,b.L*.5+2.2,2.35)
    pilier(3342,1668,HH,.55); pilier(3345,1477,HH,.55)                 # angles sortants vers le hall d'honneur
    verriere_plafond(3032,1434,3340,1706,HH,8,7); plafond(3340,1475,3534,1670,HH,(3341,3436),(1481,1664),col=(.86,.86,.85))
    for x in(3100,3270):                                             # rails et projecteurs
        G.box('metal',P(x,1570,HH-.50),X_,Y,Z_,.05,.05,9.4,(.08,.08,.085),'xXyzZ')
        for y in(1482,1525,1615,1658): q=P(x,y,HH-.62); G.tube('metal',[q,q+nrm(-Y+Z_*(.9 if y>1570 else -.9))*.20],.05,10,(.75,.75,.76)); G.lathe('neon',q+nrm(-Y+Z_*(.9 if y>1570 else -.9))*.205,[(.0,0),(.04,.004)],10,E(CHAUD,40))
        L_('point',P(x,1570,HH-.9),(1.,.80,.56),125,r=.35)
    # ---- volées de pierre, rampe de bois clair et barreaux noirs
    HP=3.5; n=20; x0,x1=3030,2888; BO=(.46,.20,.055)
    for y0,y1,s in((1437,1514,1),(1610,1687,-1)):
        for k in range(n):
            xa,xb=x0+(x1-x0)*k/n,x0+(x1-x0)*(k+1)/n; h=HP*(k+1)/n; G.grid('marbre',P(xa,y1,h-HP/n),P(xa,y0,h-HP/n),P(xa,y0,h),P(xa,y1,h),4,1,(0,0,3,.2),(.46,.41,.33)); G.grid('marbre',P(xb,y1,h),P(xa,y1,h),P(xa,y0,h),P(xb,y0,h),1,4,(0,0,.3,3),(.60,.54,.44)); G.box('marbre',P(xa,(y0+y1)/2,h-.02)+X_*.02,X_,Y,Z_,.05,.04,(y1-y0)*U_,(.60,.54,.44),'Xy',.5,1.2)
        yy=y1 if s>0 else y0; m=14; r=R(P(x1,yy),P(x0,yy)) if s>0 else R(P(x0,yy),P(x1,yy)); g=lambda u: HP*(1-u/r.L if s>0 else u/r.L)+.12
        for i in range(m): ua,ub=r.L*i/m,r.L*(i+1)/m; G.grid('taille',r.p(ua,0,.0),r.p(ub,0,.0),r.p(ub,g(ub),.0),r.p(ua,g(ua),.0),1,max(1,int(g(ua)/.5)),(ua*.35,0,ub*.35,g(ua)*.35),PT); G.grid('marbre',r.p(ua,g(ua),.05),r.p(ub,g(ub),.05),r.p(ub,g(ub),-.25),r.p(ua,g(ua),-.25),1,1,(0,0,.3,.1),(.60,.56,.50)); G.grid('marbre',r.p(ua,g(ua)-.14,.05),r.p(ub,g(ub)-.14,.05),r.p(ub,g(ub),.05),r.p(ua,g(ua),.05),1,1,(0,0,.3,.1),(.60,.56,.50))
        yw=y0+4 if s>0 else y1-4
        for yq,sh in((yy-3*s,.16),(yw,.16)):
            q=lambda t,v: P(x0+(x1-x0)*t,yq)+Y*(HP*t+sh+v)
            for i in range(30): t=(i+.5)/30; G.tube('metal',[q(t,0),q(t,.84)],.011,4,CHAINE)
            G.tube('metal',[q(0,.10),q(1,.10)],.010,4,CHAINE); d=nrm(q(1,0)-q(0,0)); vv=nrm(np.cross(Z_,d)); vv=vv if vv[1]>0 else -vv; G.box('bois',(q(0,.88)+q(1,.88))/2,d,vv,np.cross(d,vv),float(np.linalg.norm(q(1,0)-q(0,0)))+.3,.055,.11,BO,'xXyYzZ',.6,.6)
        rr=R(P(2868,1434),P(x0,1434)) if s>0 else R(P(x0,1706),P(2868,1706)); interieur(rr,HH,sou=False,seg=.6)
        o=P(3037,1509.5 if s>0 else 1614.5); G.box('taille',o+Y*2.4,X_,Y,Z_,.62,4.8,.34,(.93,.86,.74),'xXzZ',.35,.5)      # pile entre le passage et la volée
        tube_fluo(P(3005,(y0+y1)/2,4.70),2.0,'z')
    # ---- grand linteau blanc portant l'enseigne, passage sous le palier
    r=R(P(3034,1706),P(3034,1434)); mur(r,4.76,HH,'platre',(.90,.90,.88),(),.6); G.box('platre',P(3022,1570,4.76),X_,Y,Z_,24*U_,.01,(1706-1434)*U_,(.88,.88,.86),'y',.35,.8); c=r.L/2-.05; r.bx('platre',c,5.35,.03,3.3,.64,.05,(.95,.95,.93),'xXyYZ'); G.grid('enseigne',r.p(c-1.6,5.07,.065),r.p(c+1.6,5.07,.065),r.p(c+1.6,5.63,.065),r.p(c-1.6,5.63,.065),3,1,UV('pl1'),(1,1,1,.62)); sortie(r,c,4.89); L_('ecran',r.p(c,5.35,.4),(1.,.95,.85),12,n=[float(v) for v in r.W],sx=2.2,sy=.4)
    r=R(P(3010,1614),P(3010,1506)); mur(r,HP-.34,4.77,'platre',(.88,.88,.86),(),.6); G.box('platre',P(2950,1560,HP-.17),X_,Y,Z_,126*U_,.34,108*U_,(.88,.88,.86),'Xy',.35,.55)
    G.box('platre',P(2736,1572,HP-.17),X_,Y,Z_,(2888-2584)*U_,.34,(1712-1425)*U_,(.88,.88,.86),'Xy',.35,.55)
    r=R(P(2870,1706),P(2870,1434)); mur(r,HP,HH,'platre',(.80,.78,.72),(),.6); [porte(R(P(2871,1706)+Y*HP,P(2871,1434)+Y*HP),r.L*t,1.7,2.1,(.62,.60,.55),imposte=0) for t in(.16,.84)]; sortie(R(P(2871,1706)+Y*HP,P(2871,1434)+Y*HP),r.L*.16,2.45); sortie(R(P(2871,1706)+Y*HP,P(2871,1434)+Y*HP),r.L*.84,2.45)
    N=R(P(2584,1486),P(2888,1486)); S=R(P(2888,1642),P(2584,1642)); v=lambda x:(x-2584)*U_; w=lambda x:(2888-x)*U_
    interieur(N,HP-.34,[(v(2636),v(2716),0,2.7,0,.12),(v(2818),v(2882),0,2.7,0,.4)],sou=False,cor=False,seg=.45); interieur(S,HP-.34,[(w(2882),w(2822),0,2.7,0,.4)],sou=False,cor=False,seg=.45)
    porte(S,w(2648),1.6,2.2,imposte=0,vitre=True); porte(S,w(2724),1.6,2.2,imposte=0,vitre=True); vitrine(N,v(2752),2.4,h=2.4,i=1); objet('extincteur',N.p(v(2800),1.0,.10),0,1.,'plast',col=(.55,.02,.02))
    for y,s in((1450,-1),(1690,1)):                                 # couloirs transversaux dans l'ombre
        a,b=(1486,1380) if s<0 else (1642,1760); W1=R(P(2818,a),P(2818,b)) if s<0 else R(P(2882,a),P(2882,b)); W2=R(P(2882,b),P(2882,a)) if s<0 else R(P(2818,b),P(2818,a)); mur(W1,0,2.9,'platre',SOU,(),.8); mur(W2,0,2.9,'platre',SOU,(),.8); e=R(P(2818,b),P(2882,b)) if s<0 else R(P(2882,b),P(2818,b)); mur(e,0,2.9,'platre',SOU,(),.8); porte(e,e.L/2,1.6,2.2,imposte=0,vitre=True); G.grid('platre',P(2818,min(a,b),2.9),P(2882,min(a,b),2.9),P(2882,max(a,b),2.9),P(2818,max(a,b),2.9),3,5,(0,0,1,1),SOU); tube_fluo(P(2850,(a+b)/2,2.84),1.2,'x',FROID)
    for x in(2640,2720,2800,2880,2960): tube_fluo(P(x,1562,HP-.40),2.2,'z',(1.,.92,.76),16,38)
    # paroi vitrée vers le perron
    r=R(P(2584,1642),P(2584,1486)); q=lambda y:(1642-y)*U_; K=(.05,.045,.04); hv=HP-.34
    for sgn in(0,1):
        rr=r if sgn==0 else R(P(2584,1486),P(2584,1642)); qq=q if sgn==0 else (lambda y:(y-1486)*U_)
        for y in(1487,1501,1516,1626,1634,1641): rr.bx('metal',qq(y),hv/2,.0,.07,hv,.10,K,'xXZ')
        for y0,y1 in((1486,1516),(1626,1642)):
            for h in(.03,1.0,2.35,hv-.04): rr.bx('metal',(qq(y0)+qq(y1))/2,h,.0,abs(qq(y0)-qq(y1)),.06,.09,K,'yYZ')
            a,b=sorted((qq(y0),qq(y1))); G.grid('verre',rr.p(a,0,.0),rr.p(b,0,.0),rr.p(b,hv,.0),rr.p(a,hv,.0),1,1,(0,0,1,1),(.8,.9,1.,.2))
        rr.bx('metal',(qq(1516)+qq(1626))/2,2.62,.0,110*U_,.10,.10,K,'yYZ'); a,b=sorted((qq(1516),qq(1626))); G.grid('verre',rr.p(a,2.66,.0),rr.p(b,2.66,.0),rr.p(b,hv,.0),rr.p(a,hv,.0),1,1,(0,0,1,1),(.8,.9,1.,.2)); sortie(rr,(a+b)/2,2.80)
    for y in(1512,1612): cables([P(3044,y),P(3044,y+(6 if y<1570 else -6))]) if 0 else None
    cordons([P(3345,1474),P(3345,1524.5)]) if 0 else None
# ================================================================ HALL DES ÉTUDIANTS
def anneau_led(o,rad=.62,h=.55,w=130,c=(1.,.90,.74)):
    G.lathe('metal',o-Y*h,[(rad-.05,.03),(rad,.03),(rad,-.03),(rad-.02,-.045)],32,(.85,.85,.84)); G.lathe('neon',o-Y*(h+.046),[(0,0),(rad-.02,0)],32,E(c,11)); [G.tube('metal',[o,o-Y*h+A([math.cos(a),0,math.sin(a)])*(rad-.05)],.004,3,(.7,.7,.7)) for a in(0,2.09,4.19)]; L_('point',o-Y*(h+.22),c,w,r=.28)
def banquette(o,ry,col,rad=1.15,ouv=2.0,table_=True):
    """banquette courbe à piètement noir ; ry : direction de l'ouverture"""
    n=9; T=[ry+math.pi+(k/(n-1)-.5)*(2*math.pi-ouv) for k in range(n)]; d=lambda a: A([math.cos(a),0,-math.sin(a)])
    for a,b in zip(T[:-1],T[1:]):
        m=(a+b)/2; u=nrm(d(b)-d(a)); w=d(m); l=2*rad*math.sin((b-a)/2); G.box('tissu',o+w*(rad-.10)*math.cos((b-a)/2)+Y*.38,u,Y,w,l*.98,.16,.56,col,'xXyYzZ'); G.box('tissu',o+w*(rad+.16)*math.cos((b-a)/2)+Y*.60,u,Y,w,l*1.20,.42,.14,col,'xXyYzZ')
    for a in T[::2]: q=o+d(a)*(rad+.08); G.tube('metal',[q,q+Y*.42],.018,5,CHAINE); q=o+d(a)*(rad-.32); G.tube('metal',[q,q+Y*.32],.018,5,CHAINE)
    if table_: G.lathe('metal',o,[(.24,0),(.24,.015),(.03,.03),(.03,.44),(.42,.455),(.42,.48),(0,.48)],24,(.02,.02,.022))
def rosette(o):
    for k in range(6): a=k*math.pi/3; G.lathe('taille',o+A([math.cos(a)*.045,-.02,math.sin(a)*.045]),[(0,-.02),(.028,0),(0,.02)],6,PTB)
def hallnord():
    zone('hallN'); y0,y1=812,988; XW,XE=3347,3538; sol('int',3345,560,3540,y1+3); ys,f=3.62,.72
    # ---- salle de pierre : fenêtres à l'ouest, peintures à l'est
    W=R(P(XW,y1),P(XW,790)); q=lambda y:(y1-y)*U_; fe=(q(977),q(920),1.95,ys+f,f,.30); interieur(W,HG,[(q(890),q(838),0,3.5,1.0,.35),fe],seg=.45); archivolte(W,q(890),q(838),2.5,1.0,.2,.07,'taille',PTC)
    G.grid('vitre',W.p(fe[0],fe[2],-.26),W.p(fe[1],fe[2],-.26),W.p(fe[1],fe[3],-.26),W.p(fe[0],fe[3],-.26),3,2,UV('fen5'),(1.,1.1,1.4,0.)); petits_carreaux(W,fe[0],fe[1],fe[2],fe[3],6,5,-.22,BLANC,.035,f); archivolte(W,fe[0],fe[1],ys,f,.18,.06,'taille',PTC); L_('fen',W.p((fe[0]+fe[1])/2,3.2,-.05),(.42,.62,1.),32,n=[float(x) for x in W.W],sx=2.4,sy=1.8); W.bx('platre',(fe[0]+fe[1])/2,.95,.02,fe[1]-fe[0],1.9,.05,BLANC,'xXYZ',.35,.5)
    E_=R(P(XE-2,790),P(XE-2,y1)); w=lambda y:(y-790)*U_; pe=(w(916),w(979),1.62,ys+f,f,.22); interieur(E_,HG,[(w(828),w(886),0,3.7,1.1,.55),pe],seg=.45); archivolte(E_,w(828),w(886),2.6,1.1,.2,.07,'taille',PTC); toile_arc(E_,pe[0],pe[1],pe[2],ys,f-.01,UVT('etudiants_dissection'),-.18); archivolte(E_,pe[0],pe[1],ys,f,.18,.06,'taille',PTC); E_.bx('taille',(pe[0]+pe[1])/2,1.56,.05,pe[1]-pe[0]+.3,.14,.24,PTC,'xXyYZ',.35,.6)
    G.lampe('spot',E_.p((pe[0]+pe[1])/2,4.9,2.7),(1.,.88,.72),190,n=[float(v) for v in nrm(-Y*2.0-E_.W*2.7)],a=1.05)
    S=R(P(XE,y1),P(XW,y1)); po=(S.L*.5-1.2,S.L*.5+1.2,1.62,ys+.45,.45,.22); interieur(S,HG,[po],pil=(.45,S.L-.45),seg=.45); toile_arc(S,po[0],po[1],po[2],ys,.44,UVT('etudiants_officine'),-.18); archivolte(S,po[0],po[1],ys,.45,.18,.06,'taille',PTC); S.bx('taille',S.L*.5,1.56,.05,2.7,.14,.24,PTC,'xXyYZ',.35,.6); G.lampe('spot',S.p(S.L*.5,4.9,2.7),(1.,.88,.72),150,n=[float(v) for v in nrm(-Y*2.0-S.W*2.7)],a=1.0)
    for y in(900,981): pile(W,q(y),HG,.50,.14); pile(E_,w(y),HG,.50,.14)
    for n,x,y,a in(('toge_b',XE-13,911.5,-math.pi/2-.25),('toge_a',XE-13,975,-math.pi/2+.25),('toge_b',XW+13,912.5,math.pi/2+.2),('toge_a',XW+12,975,math.pi/2-.2)): objet(n,P(x,y),a,1.20,'marbre',col=(.84,.80,.72),ox=creux); d=1 if x<3440 else -1; o=P(x+d*48,y-6,4.8); G.lampe('spot',o,(1.,.88,.72),80,n=[float(v) for v in nrm(P(x,y,1.5)-o)],a=.55)
    banquette(P(3496,947),math.pi,(.50,.17,.17)); banquette(P(3392,950),.35,(.015,.13,.065))
    # ---- linteau à trois arcs aveugles, porté par deux colonnes : la salle blanche derrière
    yl=804
    for r in(R(P(XW,yl+5),P(XE,yl+5)),R(P(XE,yl-5),P(XW,yl-5))):
        mur(r,3.42,HG,'taille',PT,(),.45); moulure(r,CORN,HG-.62,'taille',PTC); 
        for t in(1/6,.5,5/6): u=r.L*t; archivolte(r,u-1.02,u+1.02,3.72,.42,.14,.05,'taille',PTC); r.bx('taille',u,3.72,.03,2.04,.05,.05,PTC,'yYZ',.35,.6); None
    for r in(R(P(XW,yl+5),P(XE,yl+5)),R(P(XE,yl-5),P(XW,yl-5))): [r.bx('taille',r.L*t,4.0,.04,.34,.86,.08,PTC,'xXyYZ',.35,.6) for t in(1/3,2/3)]
    G.box('taille',P((XW+XE)/2,yl,3.42),X_,Y,Z_,(XE-XW)*U_,.01,10*U_,PT,'y',.35,.5)
    for x in(XW+63.5,XE-63.5): colonne(P(x,yl),3.44,.33,False,(.84,.77,.64))
    for r,u in((R(P(XW,yl+12),P(XW,yl-12)),12*U_),(R(P(XE-2,yl-12),P(XE-2,yl+12)),12*U_)): pile(r,u,3.44,.56,.20,.93)
    for x in(XW+4,XE-5): G.box('platre',P(x,792,HG/2),X_,Y,Z_,9*U_,HG,.06,(.90,.89,.86),'zZ',.35,.8)
    BM=(.90,.89,.86)
    for a,b in(((XW+8,792),(XW+8,562)),((XW+8,562),(XE-8,562)),((XE-8,562),(XE-8,792))): r=R(P(*a),P(*b)); mur(r,0,HG,'platre',BM,(),.6); moulure(r,PLIN,0,'platre',(.85,.84,.80)); moulure(r,CORN,HG-.62,'platre',BM)
    for r,t,z in((R(P(XW+8,792),P(XW+8,562)),'affiche_codeine',(0,0,1,1)),(R(P(XE-8,562),P(XE-8,792)),'affiche_quinine',(0,0,1,1))): u=r.L*(.32 if r.W[0]>0 else .68); r.bx('platre',u,2.45,.05,1.9,3.2,.08,(.95,.95,.93),'xXyYZ'); G.grid('tableau',r.p(u-.86,.98,.10),r.p(u+.86,.98,.10),r.p(u+.86,3.88,.10),r.p(u-.86,3.88,.10),4,7,UVT(t),(1,1,1,0.))
    for x in(3412,3472): colonne(P(x,626),HG-.05,.30,False,(.90,.89,.85))
    r=R(P(XW+8,562),P(XE-8,562)); porte(r,r.L/2,1.8,2.3,(.74,.73,.69),imposte=0,vitre=True); sortie(r,r.L/2,2.75)
    for x,y in((3390,700),(3390,660),(3496,690)): 
        o=P(x,y); G.box('bois',o+Y*.74,X_,Y,Z_,.85,.04,1.5,(.60,.42,.24),'xXyYzZ',.5,.6); [G.tube('metal',[o+A([a*.36,0,b*.62]),o+A([a*.32,.72,b*.6])],.018,4,(.12,.16,.14)) for a in(-1,1) for b in(-1,1)]
        for s in(-1,1): G.box('tissu',o+X_*s*.72+Y*.42,X_,Y,Z_,.36,.09,1.3,(.015,.13,.065),'xXyYzZ'); [G.tube('metal',[o+X_*s*.72+Z_*b*.5,o+X_*s*.72+Z_*b*.5+Y*.38],.014,4,CHAINE) for b in(-1,1)]
    banquette(P(3508,745),math.pi,(.015,.13,.065),1.0)
    # ---- plafond crème, poutres à rosettes, rail et anneaux lumineux
    CP=(.92,.88,.80); G.grid('platre',P(XW-2,558,HG),P(XE+2,558,HG),P(XE+2,y1+2,HG),P(XW-2,y1+2,HG),14,30,(0,0,3,7),CP)
    for y in(858,905,945): 
        G.box('taille',P((XW+XE)/2,y,HG-.15),X_,Y,Z_,(XE-XW)*U_,.30,.32,PTC,'zZy',.35,.6)
        for k in range(8): rosette(P(XW+(XE-XW)*(k+.5)/8,y,HG-.32))
    xm=(XW+XE)/2; G.box('metal',P(xm,775,HG-.36),X_,Y,Z_,.05,.05,18.5,(.90,.90,.89),'xXyzZ')
    for y in(610,680,750,835,880,930,965): q=P(xm,y,HG-.45); s=1 if y%20 else -1; d=nrm(-Y+X_*s*.7); G.tube('metal',[q,q+d*.17],.042,10,(.92,.92,.91)); G.lathe('neon',q+d*.172,[(0,0),(.034,.004)],10,E(CHAUD,40))
    anneau_led(P(xm,866,HG-.30),.60,.42,150); anneau_led(P(xm,740,HG),.60,.70,120); anneau_led(P(xm,640,HG),.60,.70,120)
    cordons([P(XW+75,819.5),P(XE-75,819.5)],1.4); cordons([P(XW+24,903.5),P(XE-24,903.5)],1.7)
# ================================================================ ARCADES
RDC=6.0; ETG=5.1; SEC=3.4                                            # hauteurs de la façade de la cour
def voute(x0,x1,ya,yb,hs,hc,n=16,m=12,col=(.95,.93,.88)):
    """voûte d'arêtes surbaissée : deux berceaux qui se coupent"""
    U0=np.linspace(-1,1,n+1); V0=np.linspace(-1,1,m+1); cx,cy=(x0+x1)/2,(ya+yb)/2; g=lambda t,ra: math.sqrt(max(0,ra*ra-t*t*1.0)); f=hc-hs; Ra=(1+f*f)/(2*f); prof=lambda t: hs+f-Ra+math.sqrt(Ra*Ra-t*t); H=np.array([[max(prof(u),prof(v)) for u in U0] for v in V0])
    for su in(0,1):                                                  # quatre voûtains séparés : arêtes vives
        for sv in(0,1):
            Q=[];N=[];T=[];F=[]
            iu=range(0,n//2+1) if su==0 else range(n//2,n+1); iv=range(0,m//2+1) if sv==0 else range(m//2,m+1); iu,iv=list(iu),list(iv)
            for k in(0,1):                                           # moitié « u » (berceau selon x) puis moitié « v »
                idx={}
                for j in iv:
                    for i in iu: idx[(i,j)]=len(Q); u,v=U0[i],V0[j]; Q.append(P(cx+u*(x1-x0)/2,cy+v*(yb-ya)/2,H[j,i])); s=(u if k==0 else v)/math.sqrt(Ra*Ra-(u if k==0 else v)**2); N.append(nrm(A([s/((x1-x0)*U_/2),-1,0]) if k==0 else A([0,-1,s/((yb-ya)*U_/2)]))); T.append((u*.8,v*.6))
                for j,j1 in zip(iv[:-1],iv[1:]):
                    for i,i1 in zip(iu[:-1],iu[1:]):
                        q=[(i,j),(i1,j),(i1,j1),(i,j1)]; tri=[(q[0],q[1],q[2]),(q[0],q[2],q[3])] if su==sv else [(q[0],q[1],q[3]),(q[1],q[2],q[3])]
                        for t in tri:
                            mu=sum(abs(U0[a]) for a,_ in t); mv=sum(abs(V0[b]) for _,b in t)
                            if (k==0)==(mu<mv+1e-9): F.append(tuple(idx[a] for a in t))
            Q=A(Q);N=A(N); G.add('platre',Q,N,A(T),col,Q+N*.03,F)
def papillon(o):
    """luminaire métallique des arcades : deux ailes courbes de part et d'autre de la source"""
    K=(.62,.62,.60); G.tube('metal',[o,o-Y*.42],.012,5,K); c=o-Y*.55; G.box('neon',c-Y*.02,X_,Y,Z_,.09,.26,.62,E((1.,.86,.62),20),'xXyzZ',.5,1.); G.box('metal',c+Y*.13,X_,Y,Z_,.16,.05,.72,K,'xXYzZ')
    for s in(-1,1):
        for a,b in((0,.33),(.33,.66),(.66,1.)): p=lambda t: c+X_*s*(.14+.30*t)+Y*(-.15+.30*t*t+.02); q0,q1=p(a),p(b); d=nrm(q1-q0); v=nrm(np.cross(Z_,d)); G.box('metal',(q0+q1)/2,d,v,Z_,float(np.linalg.norm(q1-q0))+.01,.012,.58,K,'yY')
    L_('point',c-Y*.34,(1.,.82,.57),85,r=.18)
def porte_blanche(r,u,h=3.55,l=1.42,w=-.24,insc=None):
    C=BLANC; r.bx('bois',u,1.12,w,l,2.24,.05,C,'xXZ',.6,.7); r.bx('bois',u,2.55,w,l,.66,.05,C,'xXZ',.6,.7); r.bx('bois',u,1.12,w+.03,.03,2.24,.03,(.45,.44,.41),'xXZ')
    for s in(-1,1):
        r.bx('bois',u+s*l*.25,.52,w+.035,l*.36,.62,.02,tuple(x*.93 for x in C),'xXyYZ'); a,b=sorted((u+s*l*.08,u+s*l*.42)); G.grid('vitre',r.p(a,1.05,w+.04),r.p(b,1.05,w+.04),r.p(b,2.02,w+.04),r.p(a,2.02,w+.04),1,1,UV('fen6'),(.35,.35,.4,.0)); petits_carreaux(r,a,b,1.05,2.02,2,3,w+.05,C,.025)
    G.grid('vitre',r.p(u-l/2,2.90,w+.02),r.p(u+l/2,2.90,w+.02),r.p(u+l/2,h,w+.02),r.p(u-l/2,h,w+.02),2,1,(*UV('fen1')[:2],UV('fen1')[2],UV('fen1')[1]+.10),(.6,.6,.6,.5)); r.bx('dore',u+.10,1.08,w+.05,.03,.12,.05,(.6,.45,.2),'xXyYZ')
    if insc: lettres(r,u,2.50,.075,insc,'metal',(.03,.03,.03),w+.026,.006)
def arcades():
    SANS_BOUT[0]=True; arcades_(); SANS_BOUT[0]=False
def arcades_():
    y0,y1=893.7,2250.; ARC=[(PILE[2*i+1],PILE[2*i+2]) for i in range(len(PILE)//2-1)]; hs,hc=4.30,5.62; zv=[(PILE[2*i]+PILE[2*i+1])/2 for i in range(len(PILE)//2)]
    for z,a,b in(('arcN',897.,1580.),('arcS',1580.,2246.)):
        zone(z); sol('ext',4086.5,a,4206,b)
        W=R(P(4094,b),P(4094,a)); u=lambda y:(b-y)*U_; K=[((ya+yb)/2,u((ya+yb)/2)) for ya,yb in ARC if a<(ya+yb)/2<b and not 1530<(ya+yb)/2<1640]
        ob=[(uc-.74,uc+.74,.0 if i%3==1 else 1.05,3.9,.34,.30) for i,(c,uc) in enumerate(K)]; oo=ob+[(max(0,q[0]),min(W.L,q[1]),0,3.75) for q in [(u(1632),u(1535))] if q[0]<W.L and q[1]>0]; interieur(W,HA,oo,seg=.45,cor=False)
        for i,q in enumerate(ob):
            archivolte(W,q[0],q[1],q[3]-q[4],q[4],.17,.05,'taille',PTC); c=(q[0]+q[1])/2; k=(0,5,1,4,2,6,0,7)[i%8]; yc=K[i][0]
            [W.bx('taille',c+s*.84,q[3]-q[4]-.08,.04,.24,.14,.10,PTC,'xXyYZ',.35,.6) for s in(-1,1)]
            if i%3==1: porte_blanche(W,c,insc={1:'ADMINISTRATION',4:'SCOLARITÉ',7:'SCOLARITÉ'}.get(i) if z=='arcN' else {1:'SCOLARITÉ',4:'ASSOCIATIONS',7:'SCOLARITÉ'}.get(i)); continue
            G.grid('vitre',W.p(q[0],q[2],-.27),W.p(q[1],q[2],-.27),W.p(q[1],q[3],-.27),W.p(q[0],q[3],-.27),2,3,UV('fen%d'%k),(1,1,1,.62 if k<4 else 0.)); petits_carreaux(W,q[0],q[1],q[2],q[3],4,5,-.22,BLANC,.03,q[4]); W.bx('taille',c,q[2]-.06,.05,1.75,.12,.18,PTC,'xXyYZ',.35,.6)
            if k<4: L_('fen',W.p(c,2.4,.1),CHAUD,16,n=[float(v) for v in W.W],sx=1.3,sy=2.)
        # piles carrées, impostes, murets
        for sgn in(0,1):
            Eg=R(P(4197,a),P(4197,b)) if sgn==0 else R(P(4215,b),P(4215,a)); g=(lambda y:(y-a)*U_) if sgn==0 else (lambda y:(b-y)*U_); oa=[]
            for ya,yb in ARC:
                p,q=sorted((g(ya),g(yb)))
                if q<0 or p>Eg.L: continue
                gr=1530<(ya+yb)/2<1640; oa.append((max(p,0),min(q,Eg.L),0,5.0 if gr else 4.72,(.95 if gr else .72) if not(p<0 or q>Eg.L) else 0,.40))
            mur(Eg,0,HA+.1 if sgn==0 else RDC,'taille',PT if sgn==0 else PX,oa,.5); [archivolte(Eg,q[0],q[1],q[3]-q[4],q[4],.24,.07,'taille',PTC) for q in oa if q[4]>0]
            ed=sorted([0.,Eg.L]+[x for q in oa for x in q[:2]])
            for p,q in zip(ed[::2],ed[1::2]):
                if q-p>.05: moulure(Eg,SOCLE,0,'taille',PTC,p,q); v=3.78; m=(p+q)/2; Eg.bx('taille',m,v+.09,.07,q-p+.14,.18,.16,PTC,'xXyYZ',.35,.6); coin('taille',Eg,m,v-.22,v,q-p,q-p+.12,.01,.12,PTC)
        for ya,yb in ARC:
            y=(ya+yb)/2
            if a<y<b and not 1530<y<1640 and y<2140: G.box('taille',P(4206,y,.27),X_,Y,Z_,.44,.54,(yb-ya)*U_,PX,'xX',.35,.5); G.box('taille',P(4206,y,.58),X_,Y,Z_,.60,.10,(yb-ya)*U_,PTC,'xXyY',.35,.6)
        for i in range(len(zv)-1):
            ya,yb=zv[i],zv[i+1]; m=(ya+yb)/2
            if a<=m<b: voute(4094,4197,ya,yb,hs,hc); None if 1530<m<1640 else papillon(P(4145.5,m,hc))
            if a<=ya<b:                                              # culots des voûtes
                for r,uu in((W,u(ya)),(R(P(4197,a),P(4197,b)),(ya-a)*U_)): console(r,uu,hs+.04,.40,.42,.30)
    zone('arcN'); W=R(P(4094,1660),P(4094,1505)); G.grid('enseigne',W.p((1660-1583.5)*U_-1.4,5.02,.08),W.p((1660-1583.5)*U_+1.4,5.02,.08),W.p((1660-1583.5)*U_+1.4,5.45,.08),W.p((1660-1583.5)*U_-1.4,5.45,.08),4,1,UV('pl0'),(1,1,1,.45)); archivolte(W,(1660-1632)*U_,(1660-1535)*U_,3.75,1.15,.22,.08,'taille',PTC)
    zone('arcS'); e=R(P(4197,2246),P(4094,2246)); interieur(e,HA+.1,seg=.6,cor=False); porte(e,e.L/2,2.,2.9,imposte=.9)
    zone('arcN','AC'); tuyau([P(4200,1536),P(4200,1608)],.055); zone('arcS','AB'); cordons([P(4100,1672),P(4197,1672)],1.4)
# ================================================================ COUR D'HONNEUR
def medaillon(r,u,v,nom,ra=.40):
    anneau('taille',r,u,v,ra,ra+.09,.09); disque('taille',r,u,v,ra,.03,PX); b=OB[nom]; V=b['V']-A([(b['V'][:,0].max()+b['V'][:,0].min())/2,b['V'][:,1].mean()+.05,b['V'][:,2].mean()]); s=ra*1.45/(b['V'][:,1].max()-b['V'][:,1].min()); M=np.stack([r.U,Y,r.W]); V2=(V*s*A([1,1,.42]))@M+r.p(u,v,.05); N=(b['N']*A([1,1,2.2])); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; N=N@M; G.add('marbre',V2,N,np.zeros((len(V2),2)),tuple(x*.62 for x in PX),V2+N*.02,b['F'])
def leger(nom,neuf,nt,tr=None):                                     # version allégée d'un objet, éventuellement transformée
    import fast_simplification as fs
    b=OB[nom]; V=b['V'].astype(np.float32); F=b['F'].astype(np.int32)
    if tr is not None: V=(V@tr.T).astype(np.float32)
    v,f=fs.simplify(np.ascontiguousarray(V),np.ascontiguousarray(F),target_count=nt,agg=5); v=np.asarray(v,float); fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); N=np.zeros_like(v); [np.add.at(N,f[:,i],fn) for i in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; OB[neuf]=dict(V=v,N=N,F=np.asarray(f),C=np.full((len(v),3),.7))
def rot(a): c,s=math.cos(a),math.sin(a); return A([[c,0,s],[0,1,0],[-s,0,c]])
leger('hygie','hygie_l',1500); leger('auguste','prof_a',420,rot(1.25)); leger('rheteur','prof_b',420,rot(-1.2)); leger('marcaurele','prof_c',420,rot(1.1)); leger('auguste','prof_d',420,rot(-.7))
for n_,t_ in(('toge_a',5600),('toge_b',5600),('vauquelin',7600),('parmentier',7600)): leger(n_,n_,t_)
leger('banc','banc_l',900)
def drapeau(o,r,s,cols):                                            # pavillon retombant sur sa hampe inclinée
    d=nrm(r.W*.62+Y*.55+r.U*s*.62); G.tube('bois',[o,o+d*1.9],.022,6,(.55,.42,.22)); G.lathe('dore',o+d*1.9,[(0,-.03),(.045,.02),(0,.12)],8,(.8,.6,.28)); n=len(cols); L=1.75
    for k,c in enumerate(cols):
        for z in(1,-1):
            for j in range(5):
                t=lambda q: o+d*(.55+1.25*q); f=lambda q,v: t(q)-Y*L*v+(r.U*math.sin(q*9+v*4)*.09+r.W*math.cos(q*7+v*3)*.07)*v-d*A([1,0,1])*(.55*q*v)
                a,b=k/n,(k+1)/n; p=[f(a,(j+1)/5),f(b,(j+1)/5),f(b,j/5),f(a,j/5)]; p=p if z>0 else [p[1],p[0],p[3],p[2]]; G.grid('tissu',*p,1,1,(0,0,1,1),c)
def horloge(r,u,v,ra=.56):
    disque('neon',r,u,v,ra,.10,E((1.,.93,.78),5.5),0.,32); anneau('metal',r,u,v,ra,ra+.07,.14,(.03,.03,.032),0.,32); K=(.012,.012,.014)
    for k in range(12): a=k*math.pi/6; d=r.U*math.sin(a)+Y*math.cos(a); G.box('metal',r.p(u,v,.108)+d*ra*.82,nrm(np.cross(d,r.W)),d,r.W,.045 if k%3 else .07,.13,.012,K,'xXyYZ')
    for a,l,e in((-1.12,.30,.055),(.52,.44,.035)): d=r.U*math.sin(a)+Y*math.cos(a); G.box('metal',r.p(u,v,.12)+d*l*.42,nrm(np.cross(d,r.W)),d,r.W,e,l,.012,K,'xXyYZ')
def fenetre_nuit(r,a,b,v0,v1,q,lit,w=-.22,nx=4,ny=4,f=0.,store=False):
    k=q.random(); fk=q.choice((0,1,2)) if k<lit else 4+q.randrange(4); it=q.uniform(.45,.9) if fk<4 else 0.; z=UV('fen%d'%fk); G.grid('vitre',r.p(a,v0,w),r.p(b,v0,w),r.p(b,v1,w),r.p(a,v1,w),1,1,(z[0],z[1]+(z[3]-z[1])*.2,z[2],z[3]),(1,1,1,it)); petits_carreaux(r,a,b,v0,v1,nx,ny,w+.04,BLANC,.032,f)
    if store: h=(v1-v0)*q.choice((0,.25,.45,.8,1.)); h and r.bx('platre',(a+b)/2,v1-h/2,w+.07,b-a-.05,h,.03,(.72,.70,.64),'yZ',.35,1.)
def facade_cour(r,axes,lar,num,pav=None,rdc=True,toit=True,lit=.42,u0=0.,u1=None,sauf=None,det=1.):
    """élévation de la cour : arcade, étage noble à arcs et médaillons, attique à larges fenêtres, toit de zinc à lucarnes. pav=(ua,ub) : avant-corps central"""
    u1=r.L if u1 is None else u1; q=random.Random(num); hw=lar/2; v1=RDC; v2=v1+ETG; v3=v2+SEC; dans=lambda c: pav and pav[0]<c<pav[1]; ax=[c for c in axes if not dans(c)]
    if rdc:
        O=[(c-hw*.78,c+hw*.78,0.,4.72,.72,.55) for c in ax if not(sauf and sauf[0]<c<sauf[1])]; oo=O+([(sauf[2],sauf[3],0,4.2,0,.4)] if sauf else []); mur(r,0,RDC,'taille',PX,oo,1.)
        for a,b,_,d,f,_ in O:
            archivolte(r,a,b,d-f,f,.22,.07,'taille',PTC); G.grid('taille',r.p(a,0,-.55),r.p(b,0,-.55),r.p(b,d,-.55),r.p(a,d,-.55),2,3,(a*.35,0,b*.35,d*.35),tuple(x*.8 for x in PX)); fenetre_nuit(r,(a+b)/2-.62,(a+b)/2+.62,1.1,3.9,q,lit,-.50,4,5,.3); r.bx('taille',(a+b)/2,.29,-.2,b-a,.58,.36,PX,'YZ',.35,.8)
        for c in ax: r.bx('taille',c-hw,3.87,.07,lar-2*hw*.78+.12,.18,.16,PTC,'xXyYZ',.35,.7)
    moulure(r,CORN,v1-.34,'taille',PTC,u0,u1,seg=1.8,e=1.25); moulure(r,BAND,v1-.62,'taille',PTC,u0,u1,seg=1.8)
    # étage noble
    fl=min(hw*.52,.98); O=[(c-fl,c+fl,v1+2.05,v1+2.05+.95+fl,fl,.24) for c in ax]; mur(r,v1,v2,'taille',PX,O+([((pav[0]+pav[1])/2-1.5,(pav[0]+pav[1])/2+1.5,v1+.1,v2-.1,0,0)] if pav else []),1.,u0=u0,u1=u1)
    for i,(a,b,s,d,f,_) in enumerate(O):
        c=(a+b)/2; fenetre_nuit(r,a,b,s,d,q,lit,-.22,4,4,f); archivolte(r,a,b,d-f,f,.13,.05,'taille',PTC); archivolte(r,c-hw*.80,c+hw*.80,d-f,hw*.80,.16,.09,'taille',PTC); r.bx('taille',c,s-.08,.05,2*hw*.80,.14,.16,PTC,'xXyYZ',.35,.8); medaillon(r,c,v1+1.10,'prof_'+'abcd'[(i*3+num)%4])
        for s_ in(-1,1): r.bx('taille',c+s_*hw*.90,v1+(d-f-v1)/2,.05,hw*.2,d-f-v1,.10,PX,'xXZ',.35,1.2); r.bx('taille',c+s_*hw*.90,d-f-.02,.08,hw*.2+.10,.16,.18,PTC,'xXyYZ',.35,.8)
    moulure(r,BAND,v2-.62,'taille',PTC,u0,u1,seg=1.8); moulure(r,CORN,v2-.32,'taille',PTC,u0,u1,seg=1.8,e=1.35)
    n=int((u1-u0)/(.58/det))
    for i in range(n): c=u0+(u1-u0)*(i+.5)/n; r.bx('taille',c,v2-.40,.17,.13,.20,.30,PTC,'xXyZ',.35,1.)      # modillons
    # attique
    O=[(c-hw*.70,c+hw*.70,v2+.92,v2+2.62,0,.20) for c in ax]; mur(r,v2,v3,'taille',PX,O,1.1,u0=u0,u1=u1)
    for a,b,s,d,_,_ in O: fenetre_nuit(r,a,b,s,d,q,lit*.8,-.18,2,3,0,True); r.bx('taille',(a+b)/2,s-.07,.05,b-a+.2,.12,.16,PTC,'xXyYZ',.35,1.)
    moulure(r,CORN,v3,'taille',PTC,u0,u1,seg=1.8,e=1.05); v=v3+.44
    if toit:
        zi=(.34,.38,.43); hm,rc=2.1,2.3; nn=max(1,int((u1-u0)/2.6)); G.grid('toit',r.p(u0,v,.1),r.p(u1,v,.1),r.p(u1,v+hm,-rc),r.p(u0,v+hm,-rc),nn,2,(0,0,(u1-u0)*.4,1.3),zi); G.grid('toit',r.p(u0,v+hm,-rc),r.p(u1,v+hm,-rc),r.p(u1,v+hm+.5,-6),r.p(u0,v+hm+.5,-6),nn,1,(0,0,(u1-u0)*.4,1.8),zi); r.bx('zinc',(u0+u1)/2,v+.05,.16,u1-u0,.16,.20,(.30,.34,.36),'yYZ',.5,3.)
        for i,c in enumerate(axes):
            if dans(c) and abs(c-(pav[0]+pav[1])/2)>1.6: continue
            L=1.5 if dans(c) else 1.15; hh=1.05; f=.32; w0=-.28; k=q.random(); fk=q.choice((0,1,2)) if k<lit*.6 else 4+q.randrange(4); z=UV('fen%d'%fk); G.grid('vitre',r.p(c-L/2+.12,v+.32,w0+.012),r.p(c+L/2-.12,v+.32,w0+.012),r.p(c+L/2-.12,v+.32+hh,w0+.012),r.p(c-L/2+.12,v+.32+hh,w0+.012),1,1,z,(1,1,1,.6 if fk<4 else 0)); ZC=(.50,.52,.52)
            r.bx('zinc',c,v+.26,w0-.05,L+.2,.12,.3,ZC,'xXyYZ',.5,2.); r.bx('zinc',c,v+.85,w0-.9,L,1.2,1.78,(.40,.43,.46),'xX',.5,2.); [r.bx('zinc',c+s*(L/2-.06),v+.86,w0,.12,1.2,.06,ZC,'xXZ',.5,2.) for s in(-1,1)]; archivolte(r,c-L/2+.08,c+L/2-.08,v+1.37,f*.8,.12,.10,'zinc',ZC,w0-.02)
            ua,va,_,_=arc(c-L/2,c+L/2,v+1.42,f,8)
            for (a,b),(e,g) in zip(zip(ua[:-1],va[:-1]),zip(ua[1:],va[1:])): G.grid('zinc',r.p(a,b+.05,w0+.05),r.p(e,g+.05,w0+.05),r.p(e,g+.05,w0-1.9),r.p(a,b+.05,w0-1.9),1,1,(0,0,1,1),ZC)
            G.grid('zinc',r.p(c-L/2+.1,v+1.36,w0),r.p(c+L/2-.1,v+1.36,w0),r.p(c+L/4,v+1.36+f*.8,w0),r.p(c-L/4,v+1.36+f*.8,w0),2,1,(0,0,1,1),ZC)
        for c in([pav[0]+1.7,pav[1]-1.7] if pav else [])+[u0+3.2+k*17. for k in range(int((u1-u0-4)/17)+1)]:      # souches et mitrons de terre cuite
            if dans(c) and not pav: continue
            r.bx('taille',c,v+hm+.35,-rc-.1,1.0,1.9,.62,PX,'xXYZ',.35,1.); r.bx('taille',c,v+hm+1.32,-rc-.1,1.15,.12,.76,PTC,'xXyYZ',.35,1.); [G.lathe('terre',r.p(c+(i-1)*.30,v+hm+1.38,-rc-.1),[(.10,0),(.14,.12),(.13,.30),(.09,.40),(.12,.46),(.10,.50),(0,.50)],9,(.40,.13,.055)) for i in range(3)]
    return v
def avant_corps(r,c):
    """avant-corps de la façade : colonnes jumelées, fenêtre à l'horloge, drapeaux, « FACVLTÉ DE PHARMACIE » entre deux groupes"""
    v1=RDC; v2=v1+ETG; v3=v2+SEC; CO=(.92,.86,.74); D=[2.42,3.78]; e0,e1=1.62,4.55
    for s in(-1,1):
        m=(e0+e1)/2*s+c; r.bx('taille',m,3.0,.10,e1-e0,6.0,.20,PX,'xXZ',.35,.7); r.bx('taille',m,.30,.36,e1-e0+.1,.60,.72,PTC,'xXYZ',.35,.7)
        for d in D:
            o=r.p(c+s*d,.60,.42); G.lathe('marbre',o,[(.42,0),(.42,.08),(.36,.14),(.38,.20),(.31,.27),(.31,.30),(.305,1.6),(.275,3.75),(.29,3.80),(.28,3.86),(.34,4.02),(.36,4.10)],22,CO); r.bx('taille',c+s*d,4.78,.40,.80,.16,.84,PTC,'xXyYZ',.35,.7)
            o=r.p(c+s*d,v1+.30,.42); G.lathe('marbre',o,[(.40,0),(.40,.08),(.34,.13),(.36,.19),(.30,.26),(.30,.30),(.295,1.5),(.255,3.55),(.27,3.60),(.26,3.66)],22,CO)
            r.bx('taille',c+s*d,v1+4.13,.42,.80,.16,.80,PTC,'xXyYZ',.35,.7)
            for t in(-1,1):                                           # volutes ioniques
                q=r.p(c+s*d+t*.33,v1+3.96,.42); [G.lathe('marbre',q+r.W*z,[(0,-.03),(.15,-.03),(.15,.03),(0,.03)],14,CO) if 0 else disque('marbre',r,c+s*d+t*.33,v1+3.94,.155,.06,CO,.62,16,.3) for z in(.3,)]
        console(r,c+s*3.1,2.9,.34,.30,.30) if 0 else applique(r,c+s*3.1,2.55,120)
        r.bx('taille',m,v1+2.55,.10,e1-e0,5.1,.20,PX,'xXZ',.35,.7); r.bx('taille',m,v1+.15,.42,e1-e0+.1,.30,.80,PTC,'xXYZ',.35,.7)
    r.bx('taille',c,5.35,.52,2*e1+.1,.95,1.04,PX,'xXyYZ',.35,.7); r.bx('taille',c,RDC-.02,.62,2*e1+.4,.24,1.34,PTC,'xXyYZ',.35,.7)
    lettres(r,c,v2-.74,.20,'LIBERTÉ  ÉGALITÉ  FRATERNITÉ','taille',(.55,.46,.34),1.045,.02,'oswald-600-normal',.22); r.bx('taille',c,v2-.62,.52,2*e1+.1,.78,1.04,PX,'xXyYZ',.35,.7); r.bx('taille',c,v2-.10,.66,2*e1+.5,.28,1.42,PTC,'xXyYZ',.35,.7)
    # fenêtre cintrée de l'étage, garde-corps, horloge
    a,b=c-1.12,c+1.12; vb=v1+.95; d=v1+4.0; f=1.05; mur(r,v1,v2,'taille',PX,[(a,b,vb,d,f,.34)],.7,u0=c-e0,u1=c+e0); q=random.Random(3); z=UV('fen0'); G.grid('vitre',r.p(a,vb,-.30),r.p(b,vb,-.30),r.p(b,d,-.30),r.p(a,d,-.30),3,4,z,(1,1,1,.75)); petits_carreaux(r,a,b,vb,d,6,7,-.25,BLANC,.035,f); archivolte(r,a,b,d-f,f,.26,.10,'taille',PTC); L_('fen',r.p(c,vb+1.4,.2),CHAUD,60,n=[float(v) for v in r.W],sx=2.,sy=2.6)
    horloge(r,c,d-1.05); L_('ecran',r.p(c,d-1.05,.5),(1.,.92,.76),20,n=[float(v) for v in r.W],sx=1.,sy=1.); r.bx('taille',c,v1+1.0,.62,2.7,.12,.24,PTC,'xXyYZ',.35,.7); r.bx('taille',c,v1+.30,.62,2.7,.12,.24,PTC,'xXyYZ',.35,.7)
    for i in range(12): r.bx('taille',c-1.2+2.4*(i+.5)/12,v1+.66,.62,.09,.62,.10,PTC,'xXZz',.35,.8)
    objet('prof_c',r.p(c,d+.16,.16),math.pi/2-1.1,.62,'marbre',col=tuple(x*.75 for x in PX))                                               # mascaron
    B=(.012,.04,.26); W_=(.75,.75,.73); RO=(.50,.02,.03); drapeau(r.p(c-.35,v1+1.15,.70),r,-1,[RO,W_,B]); drapeau(r.p(c+.35,v1+1.15,.70),r,1,[(.010,.035,.30),(.55,.42,.04),(.010,.035,.30)] if 0 else [(.010,.035,.30)]*3)
    # panneau de l'attique
    mur(r,v2,v3,'taille',PTC,(),.7,u0=c-e1,u1=c+e1,w=.06); r.bx('taille',c,v2+.32,.22,2*e1,.64,.44,PTC,'xXYZ',.35,.7); lettres(r,c,v2+2.52,.20,'UNIVERSITÉ DE PARIS','taille',(.44,.34,.20),.06,.03,'oswald-600-normal',.25)
    for t,h,k in(('FACVLTÉ',.44,v2+1.86),('DE',.20,v2+1.52),('PHARMACIE',.44,v2+.92)): lettres(r,c,k,h,t,'taille',(.36,.26,.15),.06,.06,'oswald-600-normal',.20)
    ry=math.atan2(r.W[0],r.W[2]); L_('filet',r.p(c,v2+.10,3.4),(1.,.80,.54),330,n=[float(v) for v in nrm(Y*.62-r.W)],sx=8.,sy=.10,d=[float(v) for v in r.U]); L_('filet',r.p(c,RDC+.45,1.1),(1.,.78,.50),60,n=[float(v) for v in nrm(Y-r.W*.55)],sx=8.,sy=.08,d=[float(v) for v in r.U])
    for s in(-1,1): [objet('hygie_l',r.p(c+s*(3.25+k*.72),v2+.62,.42),ry+(.35-k*.7)*s,1.16,'marbre',col=tuple(x*.80 for x in PX),ox=creux) for k in(0,1)]
    for s in(-1,1): G.lampe('spot',r.p(c+s*4.9,RDC+.35,1.5),CHAUD,210,n=[float(v) for v in nrm(Y*1.2-r.W*.55-r.U*s*.32)],a=1.1)
def palmier(o,s=1.,seed=0):
    q=np.random.default_rng(seed); G.box('pierre',o+Y*.32*s,X_,Y,Z_,1.0*s,.64*s,1.0*s,PI_,'xXYzZ',.35,.6); G.lathe('ecorce',o+Y*.6*s,[(.17*s,0),(.15*s,.35*s),(.10*s,.5*s)],8,(1,1,1))
    for k in range(20):                                              # palmes en éventail
        a=k*2.4+q.uniform(-.2,.2); e=q.uniform(-.1,1.25); d=A([math.cos(a)*math.cos(e),math.sin(e),math.sin(a)*math.cos(e)]); L=q.uniform(.55,.85)*s; b=o+Y*1.0*s; c=b+d*L-Y*.12*L; G.tube('ecorce',[b,c],[.014,.009],4,(.5,.7,.3)); w=nrm(np.cross(d,Y)+1e-6); n_=nrm(np.cross(w,d)); C=[(.030,.075,.018),(.055,.11,.028),(.09,.12,.035)][k%3]
        for i in range(13): t=(i-6)*.23; f=nrm(d*math.cos(t)+w*math.sin(t)); p=c+f*.58*s*(1-.25*abs(t)/1.4)-Y*.10*s; g=nrm(np.cross(f,n_))*.022*s; G.add('feuille',A([c-g*.3,(c+p)/2-g,p,(c+p)/2+g]),np.tile(n_,(4,1)),np.zeros((4,2)),(*C,1.),A([c,(c+p)/2,p,(c+p)/2])+n_*.05,[(0,1,2),(0,2,3)])
def cour():
    zone('cour'); [sol('gazon',x0,y0,x1,y1,.06) for y0,y1 in((993,1445),(1665,2118)) for x0,x1 in((4294,4552),(4672,4706))]; sol('ext',4206,897,4724,2256); sol('ext',4724,1420,4850,2256); sol('ext',4822,897,4850,1420); sol('matelas',4561,1186,4663,1480)
    for y0,y1 in((993,1445),(1665,2118)):                            # pelouses bordées de pierre
        for x0,x1 in((4294,4552),(4672,4706)):
            for a,b in(((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))): p,q=P(*a),P(*b); L=float(np.linalg.norm(q-p)); d=(q-p)/L; G.box('pierre',(p+q)/2+Y*.06,d,Y,np.cross(d,Y),L+.16,.13,.17,PI_,'xXYzZ',.35,1.4)
    # Vauquelin au nord, Parmentier au sud, bronzes tournés vers l'avenue
    for nom,y in(('vauquelin',1330),('parmentier',1815)):
        o=P(4410,y); G.box('taille',o+Y*.80,X_,Y,Z_,1.25,1.40,1.25,PTB,'xXzZ',.35,.6); G.box('taille',o+Y*1.56,X_,Y,Z_,1.38,.16,1.38,PTB,'xXyYzZ',.35,.6); G.box('taille',o+Y*.12,X_,Y,Z_,1.7,.20,1.7,PTC,'xXYzZ',.35,.8); objet(nom,o+Y*1.64,math.pi/2,1.22,'metal',col=(.105,.150,.122))
        for dx,dy in((44,-26),(44,26),(-38,0)): q=o+P(3000+dx,1500+dy,.18); G.box('metal',q,X_,Y,Z_,.18,.12,.18,(.03,.03,.03),'xXYzZ'); G.lampe('spot',q+Y*.1,(1.,.84,.62),340,n=[float(v) for v in nrm(o+Y*2.9-q)],a=.72)
    # ---- façade ouest, au-dessus des arcades
    r=R(P(4215,2242),P(4215,899)); u=lambda y:(2242-y)*U_; ax=[u((PILE[2*i+1]+PILE[2*i+2])/2) for i in range(len(PILE)//2-1)]; c=u(1571.85); ax=[a for a in ax if .8<a<r.L-.8]; facade_cour(r,ax,3.5,31,(c-4.7,c+4.7),rdc=False); avant_corps(r,c)
    # ---- ailes nord et sud
    Nn=R(P(4215,899),P(4826,899)); n=8; w=Nn.L/n; facade_cour(Nn,[(i+.5)*w for i in range(n)],w,32,None,True,False,lit=.45,sauf=((4738-4215)*U_-1.2,(4819-4215)*U_+1.4,(4738-4215)*U_,(4819-4215)*U_),det=.8)
    Ss=R(P(4826,2242),P(4215,2242)); facade_cour(Ss,[(i+.5)*w for i in range(n)],w,33,None,True,True,lit=.45,det=.8)
    for y in np.arange(930,2230,88.):                                # projecteurs au pied des piles
        if 1470<y<1675: continue
        G.lampe('spot',P(4224,y,.35),CHAUD,95,n=[float(v) for v in nrm(Y-X_*.10)],a=1.0)
    for c_ in ax:                                                    # projecteurs posés sur la corniche
        if abs(c_-c)>4.7: G.lampe('spot',r.p(c_,RDC+.25,.75),CHAUD,44,n=[float(v) for v in nrm(Y-r.W*.20)],a=1.35)
    for x in np.arange(4260,4820,84.):
        for y,s in((915,-1),(2226,1)):
            if y==915 and x>4705: continue
            G.lampe('spot',P(x,y,.3),CHAUD,85,n=[float(v) for v in nrm(Y+Z_*s*.18)],a=1.1)
    for y in(955,1010,1065,1120,1175,1230,1285,1340,1395,1450,1690,1745,1800,1855,1910,1965,2020,2075): objet('banc_l',P(4231,y),-math.pi/2,1.15,'bois',col=(.150,.050,.030)) 
    for x,y in((4270,960),(4270,1466),(4270,1648),(4689,1010),(4689,1428),(4689,1690),(4255,2110),(4689,2060)): reverbere(P(x,y),math.pi/2,1.05,430)
    for k,(x,y) in enumerate(((4530,1468),(4530,1648),(4330,975),(4500,975))): palmier(P(x,y),1.1,k)
    # grille de l'avenue et immeubles d'en face
    for a,b in((906,1510),(1634,2240)):
        n=int((b-a)*U_/.17)
        for i in range(n+1): q=P(4834,a+(b-a)*i/n,.4); G.tube('metal',[q,q+Y*2.5],.013,3,(.03,.04,.036))
        for h in(.55,2.6): G.tube('metal',[P(4834,a,h),P(4834,b,h)],.025,4,(.03,.04,.036))
        G.box('pierre',P(4834,(a+b)/2,.2),X_,Y,Z_,.45,.4,(b-a)*U_,PI_,'xXYzZ',.35,2.)
    for y in(906,1210,1510,1634,1940,2240): G.box('pierre',P(4834,y,1.6),X_,Y,Z_,.8,3.2,.8,PI_,'xXYzZ',.35,1.); G.box('pierre',P(4834,y,3.25),X_,Y,Z_,1.05,.2,1.05,PI_,'xXyYzZ',.35,1.)
    zone('loin'); G.grid('beton',P(4830,2700,-.1),P(5500,2700,-.1),P(5500,400,-.1),P(4830,400,-.1),8,24,(0,0,8,30),(.12,.12,.13))
    for k in range(6): facade(P(5330,520+k*330),P(5330,520+(k+1)*330),0,[(4.2,.6,2.8,1.7,0),*[(3.1,.6,2.1,1.2,0)]*4],num=60+k,lit=.42,seg=3.,col=(1.,.93,.80) if k%2 else PI_)
    for i,y in enumerate(range(700,2500,190)): arbre(P(5010,y),80+i,4.4,1.25,0,True); arbre(P(5200,y+90),110+i,4.4,1.25,0,True)
