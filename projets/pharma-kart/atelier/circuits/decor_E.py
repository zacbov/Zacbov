# Paquet E : espace Gromaire, couloirs hauts, amphithéâtres Moissan et Guignard
from commun3 import *
HP=C3.HP; AX=C3.ax; ZA=PF.mz(AX); CH=(.40,.175,.062); CHF=(.20,.085,.032); LA=(.75,.55,.25); HM=7.4
def surfaces(mat,Q,n,m,col,k=.5,flip=False):
    """grille n x m de points (n+1)*(m+1) : normales calculées"""
    Q=A(Q).reshape(n+1,m+1,3); du=np.gradient(Q,axis=0); dv=np.gradient(Q,axis=1); N=np.cross(du,dv).reshape(-1,3); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; N=-N if flip else N; V=Q.reshape(-1,3); F=[]
    for i in range(n):
        for j in range(m): a=i*(m+1)+j; F+=[(a,a+1,a+m+2),(a,a+m+2,a+m+1)]
    s=np.linalg.norm(np.diff(Q,axis=0),axis=2).sum(0).mean(); t=np.linalg.norm(np.diff(Q,axis=1),axis=2).sum(1).mean(); I,J=np.meshgrid(np.linspace(0,s*k,n+1),np.linspace(0,t*k,m+1),indexing='ij'); G.add(mat,V,N,np.stack([I.ravel(),J.ravel()],1),col,V+N*.02,F)
def balaye(mat,pts,prof,col,k=.5):
    """profil (saillie vers l'extérieur, hauteur) tiré le long d'une ligne de points"""
    pts=A(pts); d=np.gradient(pts,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); w=np.cross(d,Y); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    for (a0,h0),(a1,h1) in zip(prof[:-1],prof[1:]):
        V=[];N=[];T=[];F=[]; l=math.hypot(a1-a0,h1-h0)+1e-9
        for p,ww,s in zip(pts,w,L):
            nn=nrm(ww*(h1-h0)/l-Y*(a1-a0)/l); V+=[p+ww*a0+Y*h0,p+ww*a1+Y*h1]; N+=[nn,nn]; T+=[(s*k,0),(s*k,l*k)]
        for i in range(len(pts)-1): q=2*i; F+=[(q,q+2,q+3),(q,q+3,q+1)]
        V=A(V);N=A(N); G.add(mat,V,N,A(T),col,V+N*.02,F)
def ligne(mat,r,pts,rad=.012,col=(.92,.92,.86),w=.02): G.tube(mat,[r.p(u,v,w) for u,v in pts],rad,4,col)
def cercle(mat,r,u,v,ra,rb=None,n=20,**k): rb=rb or ra; ligne(mat,r,[(u+ra*math.cos(t),v+rb*math.sin(t)) for t in np.linspace(0,2*math.pi,n+1)],**k)
def globe(o,s=.2,w=90,l=1.0,c=(1.,.80,.54)): G.tube('dore',[o,o-Y*l],.012,5,LA); q=o-Y*(l+s); G.lathe('dore',q+Y*s*.86,[(s*.45,0),(s*.5,.03),(s*.2,.08),(0,.1)],12,LA); G.lathe('neon',q,[(s*math.sin(t)+1e-3,-s*math.cos(t)) for t in np.linspace(.05,2.75,9)],14,E(c,15)); L_('point',q-Y*.0,c,w,r=s)
def lampe_banc(o,vers):
    G.lathe('dore',o,[(.07,0),(.07,.015),(.015,.03),(.012,.26)],8,LA); q=o+Y*.29; a=nrm(np.cross(vers,Y)); G.box('plast',q,a,Y,vers,.30,.07,.13,(.03,.22,.11),'xXYzZ',.5,1.); G.box('neon',q-Y*.037,a,Y,vers,.26,.008,.09,E((1.,.86,.55),26),'y'); 
# ---------------------------------------------------------------- un amphithéâtre (dessiné au nord ; le sud en est le miroir)
CX,CY=3330,1265; R0,PAS,NR=96,22.5,8                                 # foyer des gradins, premier rang, pas des rangs (pixels), nombre de rangs
def coque():
    zone('amN'); PL=(.66,.60,.47)
    arc_=[(3130-math.sqrt(max(0,192**2-(y-1203)**2*.42)),y) for y in np.linspace(1412,994,19)]; x_=lambda y: float(np.interp(y,[p[1] for p in arc_][::-1],[p[0] for p in arc_][::-1]))
    # mur du fond, courbe, percé de l'entrée haute
    ya,yb=1303,1377; seg=[(a,b) for a,b in zip(arc_[:-1],arc_[1:])]
    def mc(y0,y1,h0,h1,mat,col,n=2,w=0.):
        ys=np.linspace(y0,y1,max(2,int(abs(y1-y0)/11))); Q=[[P(x_(y)+w,y,h0+(h1-h0)*j/max(1,round((h1-h0)/.5))) for j in range(max(1,round((h1-h0)/.5))+1)] for y in ys]; surfaces(mat,Q,len(ys)-1,len(Q[0])-1,col,.35)
    for y0,y1,h0,h1 in((1412,yb,HP,HM),(yb,ya,HP+2.7,HM),(ya,994,HP,HM)): mc(y0,y1,h0,h1,'platre',PL)
    for y0,y1 in((1412,yb+2),(ya-2,994)): mc(y0,y1,HP,HP+1.35,'bois',CH,w=.8); ys=np.linspace(y0,y1,max(2,int(abs(y1-y0)/18))); [G.box('bois',P(x_(y)+1.6,y,HP+.68),X_,Y,Z_,.04,1.35,.08,CHF,'XYzZ',.6) for y in ys]; balaye('bois',[P(x_(y)+1.5,y,HP+1.35) for y in np.linspace(y0,y1,14)][::-1],[(0,0),(.06,0),(.06,.07),(0,.07)],CHF); balaye('bois',[P(x_(y)+1.5,y,HP+1.35) for y in np.linspace(y0,y1,14)],[(0,0),(.06,0),(.06,.07),(0,.07)],CHF)
    for y in(ya,yb): G.box('bois',P(x_(y)-1,y,HP+1.35),X_,Y,Z_,.40,2.7,.16,CHF,'xXzZ',.6)
    G.box('bois',P(x_(1340),1340,HP+2.76),X_,Y,Z_,.5,.16,78*U_,CHF,'xXyY',.6)
    # murs latéraux et mur du tableau
    N=R(P(2972,994),P(3336,994)); Sd=R(P(3336,1412),P(2972,1412)); E_=R(P(3336,994),P(3336,1412)); ua,ub=(3336-3318)*U_,(3336-3262)*U_
    fen=[((x-2972)*U_-.75,(x-2972)*U_+.75,4.1,6.4,.75,.35) for x in(3090,3170,3250)]; mur(N,0,HM,'platre',PL,fen,.5); mur(Sd,0,HM,'platre',PL,[(ua,ub,0,3.2,.5,.95)],.5); mur(E_,0,HM,'platre',PL,(),.5)
    for f in fen: c=(f[0]+f[1])/2; G.grid('vitre',N.p(f[0],f[2],-.3),N.p(f[1],f[2],-.3),N.p(f[1],f[3],-.3),N.p(f[0],f[3],-.3),2,3,UV('fen5'),(1.6,1.7,2.,0.)); archivolte(N,f[0],f[1],f[3]-.75,.75,.15,.05,'platre',BL); L_('fen',N.p(c,5.2,.1),(.40,.60,1.),26,n=[float(v) for v in N.W],sx=1.4,sy=2.); [N.bx('bois',c+k*.38,5.1,-.2,.05,2.2,.05,CHF,'xXZz') for k in(-1,0,1)]
    for r,L0 in((N,N.L),(Sd,Sd.L),(E_,E_.L)): moulure(r,CORN,HM-.62,'platre',BL,seg=1.2)
    # lambris qui suit la pente
    g=lambda x: HP if x<3060 else HP*(3240-x)/180 if x<3240 else 0.
    for r,y,s in((N,994,1),(Sd,1412,-1)):
        n=26
        for i in range(n):
            xa,xb=2972+(3336-2972)*i/n,2972+(3336-2972)*(i+1)/n
            if s<0 and xb>3260 and xa<3320: continue
            a,b=P(xa,y+s*.8),P(xb,y+s*.8); q=[a+Y*(g(xa)-.05),b+Y*(g(xb)-.05),b+Y*(g(xb)+1.35),a+Y*(g(xa)+1.35)]; q=q if s>0 else [q[1],q[0],q[3],q[2]]; G.grid('bois',*q,2,3,(0,0,.5,.8),CH); u=nrm(b-a+Y*(g(xb)-g(xa))); v=np.cross(Z_,u); v=v if v[1]>0 else -v; G.box('bois',(a+b)/2+Y*((g(xa)+g(xb))/2+1.38)+Z_*s*.04,u,v,Z_,float(np.linalg.norm(b-a+Y*(g(xb)-g(xa))))+.02,.08,.12,CHF,'xXyYzZ',.6); G.box('bois',a+Y*(g(xa)+.65)+Z_*s*.03,X_,Y,Z_,.07,1.35,.04,CHF,'xXzZ',.6)
    G.grid('bois',E_.p(0,0,.03),E_.p(E_.L,0,.03),E_.p(E_.L,1.05,.03),E_.p(0,1.05,.03),30,2,(0,0,9,.6),CH); E_.bx('bois',E_.L/2,1.08,.07,E_.L,.08,.14,CHF,'yYZ',.6); [E_.bx('bois',u,.52,.05,.07,1.05,.04,CHF,'xXZ',.6) for u in np.linspace(.1,E_.L-.1,30)]
    for x in(3256,3324): G.box('bois',P(x,1410,1.6),X_,Y,Z_,.24,3.2,.18,CHF,'xXzZ',.6)
    # sols
    sol('parquet',2900,996,3060,1412,HP); sol('gradin',3060,996,3240,1118,HP,0.,'x'); sol('parquet',3240,994,3338,1414,0.); sol('int',3256,1412,3324,1436,0.)
    # gradins courbes : contremarche, plancher, banc, pupitre
    for k in range(NR):
        r0=R0+PAS*k; r1=r0+PAS; h=HP*(k+.5)/NR; hb=HP*(k-.5)/NR if k else 0.; def_=[]
        for rr in(r0,r1):
            t1=math.asin(min(1,141/rr)); t0=-t1; c=math.acos(min(1,88/rr)); t0,t1=max(t0,-c),min(t1,c); def_.append((t0,t1))
        pt=lambda rr,t,hh: P(CX-rr*math.cos(t),CY+rr*math.sin(t),hh); n=20; T0=np.linspace(*def_[0],n+1); T1=np.linspace(*def_[1],n+1)
        [surfaces('bois',[[pt(r0+z_,t,max(0,hb)),pt(r0+z_,t,h)] for t in T0],n,1,CH,.5,f_) for z_,f_ in((0,True),(-.3,False))]; surfaces('planche',[[pt(r0,a,h),pt(r1,b,h)] for a,b in zip(T0,T1)],n,1,(.30,.16,.08),.5,False)
        nez=[pt(r0,t,h) for t in T0]; balaye('dore',nez[::-1],[(0,-.03),(.02,-.03),(.02,.012),(-.05,.012)],LA)
        if k:
            m=int(6+k*1.4)
        pu=[pt(r0+2.2,t,h) for t in np.linspace(def_[0][0]*.97,def_[0][1]*.97,n+1)]; ba=[pt(r0+PAS*.62,t,h) for t in np.linspace(def_[0][0]*.95,def_[0][1]*.95,n+1)]
        for q in(pu,pu[::-1]): balaye('bois',q,[(-.02,.02),(.02,.02),(.02,.74),(-.02,.74)][1:3] if 0 else [(.02,.02),(.02,.74)],CH)
        balaye('bois',pu[::-1],[(.05,.70),(.05,.76),(-.34,.80),(-.34,.76),(.05,.70)],tuple(c*1.12 for c in CH)); balaye('bois',ba[::-1],[(.16,.40),(.16,.45),(-.18,.45),(-.18,.40),(.16,.40)],tuple(c*1.05 for c in CH)); balaye('bois',ba[::-1],[(.0,.0),(.0,.40)],CHF); balaye('bois',ba,[(.0,.0),(.0,.40)],CHF)
        for s,z in((0,-1),(1,1)):
            a,b=pt(r0,def_[0][s],0),pt(r1,def_[1][s],0); q=[a,b,b+Y*(h+.02),a+Y*(h+.02)]; m=max(1,int(h/.4)); nx=nrm(np.cross(q[1]-q[0],Y))*.03; G.grid('bois',*[z+nx for z in q],2,m,(0,0,.5,h*.5),CH); G.grid('bois',*[z-nx for z in(q[1],q[0],q[3],q[2])],2,m,(0,0,.5,h*.5),CH)
            c=pt(r0+1.,def_[0][s]*.975,h); d=nrm(b-a); G.box('bois',c+d*.22+Y*.40,d,Y,np.cross(d,Y),.52,.80,.05,CH,'xXYzZ',.5,.6)
        for t in np.linspace(def_[0][0]*.8,def_[0][1]*.8,3 if k<4 else 4):
            if k%2==0: lampe_banc(pt(r0+1.4,t,h+.80),nrm(A([math.cos(t),0,-math.sin(t)])))
        if k%2==0: q=pt(r0-4,0,h+1.15); L_('point',q,(1.,.80,.50),24,r=.3)
        rq=random.Random(k*5)
        for t in np.linspace(def_[0][0]*.9,def_[0][1]*.9,7+k):         # cahiers, livres et feuilles oubliés
            if rq.random()<.55: o=pt(r0+3.5,t+rq.uniform(-.02,.02),h+.80); a=t+rq.uniform(-.5,.5); u=A([math.sin(a),0,math.cos(a)]); G.box('plast' if rq.random()<.5 else 'bois',o+Y*.015,u,Y,np.cross(u,Y),.21,.02+.03*rq.random(),.28,rq.choice([(.86,.85,.80),(.55,.05,.05),(.06,.16,.38),(.85,.60,.10),(.10,.32,.20)]),'xXYzZ',.5,1.)
    # flanc des gradins, côté descente, et garde-corps du haut
    G.grid('planche',P(3050,1414,-.02),P(3250,1414,-.02),P(3250,1116,-.02),P(3050,1116,-.02),10,14,(0,0,5,7),(.12,.07,.04)); G.box('bois',P(3241.5,1119.5,.22),X_,Y,Z_,.10,.60,.16,CHF,'xXYzZ',.6)
    n=24
    for i in range(n):
        xa,xb=3062+(3241-3062)*i/n,3062+(3241-3062)*(i+1)/n; a,b=P(xa,1119.5),P(xb,1119.5); hh=lambda x:g(x)
        for s in(1,-1): q=[a+Y*(-.05),b+Y*(-.05),b+Y*(hh(xb)+.30),a+Y*(hh(xa)+.30)]; q=[z+Z_*(.04*-s) for z in q]; q=[q[1],q[0],q[3],q[2]] if s>0 else q; G.grid('bois',*q,1,5,(i*.1,0,i*.1+.1,2.),CH if s>0 else CHF)
        u=nrm(b-a+Y*(hh(xb)-hh(xa))); v=np.cross(Z_,u); v=v if v[1]>0 else -v; G.box('bois',(a+b)/2+Y*((hh(xa)+hh(xb))/2+.33),u,v,Z_,float(np.linalg.norm(b-a+Y*(hh(xb)-hh(xa))))+.02,.07,.17,CHF,'xXyYzZ',.6); G.tube('dore',[a+Y*(hh(xa)+.92),b+Y*(hh(xb)+.92)],.025,6,LA); (i%2==0) and G.tube('dore',[a+Y*(hh(xa)+.34),a+Y*(hh(xa)+.92)],.014,5,LA)
        if i%4==0: L_('filet',a+Y*(hh(xa)+.25)-Z_*.08,(1.,.72,.38),5,n=[0,-.6,-.8],sx=.5,sy=.05,d=[1.,0,0]); G.box('neon',a+Y*(hh(xa)+.16)-Z_*.05,X_,Y,Z_,.26,.05,.02,E((1.,.72,.38),30),'zxXyY')
    for y in(1118,1372): G.box('bois',P(3060,y,HP+.55),X_,Y,Z_,.18,1.1,.18,CHF,'xXYzZ',.6)
    G.box('bois',P(3061,1262,HP+.15),X_,Y,Z_,.08,.34,290*U_,CH,'xXY',.5,.6); G.tube('dore',[P(3061,1118,HP+.95),P(3061,1408,HP+.95)],.028,6,LA); [G.tube('dore',[P(3061,1118+i*14.5,HP+.3),P(3061,1118+i*14.5,HP+.95)],.014,5,LA) for i in range(21)]
    G.box('bois',P(3242,1262,.45),X_,Y,Z_,.05,.9,0.01,CH,'xX',.5,.6) if 0 else None
    # plafond à caissons et verrière centrale
    G.grid('platre',P(2935,994,HM),P(3336,994,HM),P(3336,1412,HM),P(2935,1412,HM),24,24,(0,0,6,6),(.80,.75,.66)); 
    for i in range(1,8): G.box('platre',P(2940+i*50,1203,HM-.16),X_,Y,Z_,.22,.32,418*U_,(.88,.83,.74),'xXy',.35,.9)
    for j in range(1,6): G.box('platre',P(3137,994+j*70,HM-.13),X_,Y,Z_,398*U_,.26,.20,(.88,.83,.74),'zZy',.35,.9)
    for i in range(1,7):
        for j in range(1,5):
            if (i in(3,4,5) and j in(2,3)): a,b,c,d=2940+i*50+4,2990+i*50-4,994+j*70+4,1064+j*70-4; G.grid('neon',P(a,c,HM-.04),P(b,c,HM-.04),P(b,d,HM-.04),P(a,d,HM-.04),1,1,(0,0,1,1),E((.16,.30,.80),.7)); L_('puits',P((a+b)/2,(c+d)/2,HM-.1),(.40,.58,1.),16,n=[0,-1,0],sx=1.7,sy=2.4,d=[1.,0,0])
    # globes d'opaline
    for x,y in((3010,1060),(3010,1330),(3150,1060),(3180,1200),(3180,1340),(3290,1060),(3290,1350)): globe(P(x,y,HM-.3),.19,58 if x<3250 else 46,1.0 if x>3040 else .9)
    # tableau noir à trois volets, rampe lumineuse, paillasse du professeur
    u0=(1245-994)*U_
    for k,(du,v,w,hh) in enumerate(((0,2.35,.10,1.9),(-3.15,2.35,.08,1.7),(3.15,2.35,.08,1.7))): l=3.1 if k==0 else 3.0; E_.bx('metal',u0+du,v,w,l,hh,.05,(.018,.040,.032),'xXyYZ',.5,.6); [E_.bx('bois',u0+du,v+s*hh/2,w+.02,l+.1,.09,.08,CHF,'xXyYZ',.6) for s in(-1,1)]; [E_.bx('bois',u0+du+s*l/2,v,w+.02,.09,hh+.08,.08,CHF,'xXyYZ',.6) for s in(-1,1)]
    E_.bx('dore',u0,3.62,.62,8.6,.06,.12,LA); E_.bx('neon',u0,3.585,.62,8.4,.012,.08,E((1.,.86,.62),50),'y'); G.lampe('vitrine',E_.p(u0,3.55,.62),(1.,.86,.64),120,n=[float(v) for v in nrm(-Y*.7-E_.W*.72)],sx=8.2,sy=.08)
    q=P(3322,1228); G.box('bois',q+Y*.45,X_,Y,Z_,.66,.90,114*U_,CH,'xXzZ',.5,.6); G.box('marbre',q+Y*.93,X_,Y,Z_,.80,.07,118*U_,(.70,.68,.63),'xXyYzZ',.5,.6); [G.box('bois',P(3314.3,1175+i*21,.45),X_,Y,Z_,.03,.7,.80,CHF,'xYyzZ',.6) for i in range(6)]
    rq=random.Random(4)
    for i in range(13): o=P(3322+rq.uniform(-5,5),1176+i*8.4,.965); c=[(.10,.30,.75),(.95,.45,.05),(.10,.60,.25),(.75,.08,.20),(.85,.82,.70),(.40,.12,.65)][i%6]; t=i%3; G.lathe('plast',o,[[(0,0),(.05,0),(.06,.05),(.045,.10),(.014,.14),(.014,.22),(.02,.23)],[(0,0),(.035,0),(.035,.16),(.04,.165)],[(0,0),(.07,0),(.012,.13),(.012,.19),(.018,.2)]][t],12,c); G.lathe('neon',o+Y*.012,[(.02,0),(.02,.03),(0,.03)],6,E(c,3))
    L_('point',P(3308,1228,1.35),(1.,.72,.45),26,r=.4)
def avions(seed):                                                    # avions de papier suspendus au-dessus des gradins
    q=np.random.default_rng(seed)
    for k in range(22):
        o=P(q.uniform(3040,3290),q.uniform(1030,1380),q.uniform(4.3,6.3)); az=q.uniform(-.7,.7)+math.pi; d=nrm(A([math.cos(az),q.uniform(-.25,.12),math.sin(az)])); s=nrm(np.cross(d,Y)); u=np.cross(s,d); L=q.uniform(.30,.48); c=[(.95,.94,.90),(.95,.94,.90),(.95,.75,.25),(.45,.75,.95),(.95,.45,.50)][k%5]
        for sg in(-1,1): V=A([o+d*L*.6,o-d*L*.4,o-d*L*.4+s*sg*L*.36+u*.03,o-d*L*.38-u*.07]); 
        for sg in(-1,1):
            for tri in((o+d*L*.6,o-d*L*.4+s*sg*.02,o-d*L*.4+s*sg*L*.36+u*.03),(o+d*L*.6,o-d*L*.4+s*sg*.02,o-d*L*.38-u*.08)): V=A(tri); n=nrm(np.cross(V[1]-V[0],V[2]-V[0])); n=n if n[1]>0 else -n; G.add('feuille',V,np.tile(n,(3,1)),np.zeros((3,2)),c,V+n*.03,[(0,1,2)])
        G.tube('metal',[o,A([o[0],HM-.3,o[2]])],.002,3,(.3,.3,.3))
def galerie_haute():
    """couloir du premier : demi-tour entre la volée et l'amphithéâtre"""
    zone('hautN'); C=(.86,.82,.74); H=HH
    sol('parquet',2700,1290,2900,AX,HP); sol('parquet',2900,1290,2902,1412,HP) if 0 else None
    r=R(P(2704,AX),P(2704,1294)); mur(r,HP,H,'platre',C,[((AX-y)*U_-.8,(AX-y)*U_+.8,HP+.9,HP+2.5,.5,.3) for y in(1345,1425,1510)],.5); [G.grid('vitre',r.p((AX-y)*U_-.8,HP+.9,-.25),r.p((AX-y)*U_+.8,HP+.9,-.25),r.p((AX-y)*U_+.8,HP+2.5,-.25),r.p((AX-y)*U_-.8,HP+2.5,-.25),2,2,UV('fen5'),(1.5,1.6,2.,0.)) for y in(1345,1425,1510)]; [L_('fen',r.p((AX-y)*U_,HP+1.7,.1),(.42,.62,1.),18,n=[1.,0,0],sx=1.4,sy=1.4) for y in(1345,1425,1510)]
    n=R(P(2704,1296),P(2942,1296)); mur(n,HP,H,'platre',C,(),.5); p=R(P(2968,1386),P(2816,1386)); mur(p,HP,H,'platre',C,(),.5); q=R(P(2816,1386),P(2816,1434)); mur(q,HP,H,'platre',C,(),.5); p2=R(P(2816,1434),P(2892,1434)); mur(p2,HP,H,'platre',C,(),.5)
    for w in(n,p,r): moulure(w,PLIN,HP,'marbre',(.20,.23,.19)); moulure(w,BAND,H-.3,'platre',BL)
    rr=R(P(2704,1296)+Y*HP,P(2942,1296)+Y*HP); vitrine(rr,2.0,2.4,h=2.2,i=1); vitrine(rr,5.0,2.4,h=2.2,i=2); vitrine(rr,8.0,2.4,h=2.2,i=0); applique(rr,3.5,1.9); applique(rr,6.5,1.9)
    pp=R(P(2968,1386)+Y*HP,P(2816,1386)+Y*HP); porte(pp,pp.L*.62,1.4,2.1,imposte=0); applique(pp,pp.L*.30,1.9)
    G.lathe('dore',P(2816,1410,HP),[(.05,0),(.05,.9),(0,.95)],10,LA)
    G.grid('platre',P(2704,1296,H),P(3034,1296,H),P(3034,AX,H),P(2704,AX,H),22,18,(0,0,5,4),(.90,.88,.82))
    for x,y in((2760,1345),(2870,1340),(2760,1440),(2850,1475),(2760,1540),(2960,1475)): globe(P(x,y,H),.15,36,.35)
    G.box('platre',P(2795,AX-60,HP-.17),X_,Y,Z_,190*U_,.34,130*U_,(.88,.88,.86),'y',.35,.8)
    garde(P(2889,1518,HP),P(2889,AX,HP)); garde(P(2710,1519,HP),P(2885,1519,HP)) if 0 else None; b=[P(x,y,HP) for x,y in((2716,1530),(2790,1518),(2880,1518))]; tuyau(b)
def miroir(avant,noms,teinte):
    """copie en miroir ce qui a été ajouté depuis « avant » """
    for (mt,c),b in list(G.m.items()):
        k0=avant['m'].get((mt,c),0); k1=len(b['P'])
        if k1<=k0 or ZONES[c] not in noms: continue
        dst=ZONES.index(zone_id(noms[ZONES[c]])); 
        for i in range(k0,k1):
            f=A([1,1,-1.]); t=A([0,0,2*ZA]); C=b['C'][i].copy(); 
            if mt=='bois' and teinte is not None: C=C*A([*teinte,1.])
            G.ch=dst; F=b['F'][i]-b['F'][i].min(); G.add(mt,b['P'][i]*f+t,b['N'][i]*f,b['T'][i],C,b['I'][i]*f+t,F[:,::-1])
    for l in G.lum[avant['l']:len(G.lum)]:
        q=dict(l); q['p']=[l['p'][0],l['p'][1],2*ZA-l['p'][2]]
        for z in('n','d'): 
            if z in l: q[z]=[l[z][0],l[z][1],-l[z][2]]
        avant['q'].append(q)
    G.lum+=avant['q']; G.amp+=[(A([p[0],p[1],2*ZA-p[2]]),c,i) for p,c,i in G.amp[avant['a']:]]
    for s in SOLS[avant['s']:]: SOLS.append((s[0],s[1],2*AX-s[4],s[3],2*AX-s[2],*s[5:])) if len(SOLS)<avant['s']*2+99 and s not in avant['f'] else None
def zone_id(n):
    if n not in ZONES: ZONES.append(n)
    return n
def etat(): return dict(m={k:len(b['P']) for k,b in G.m.items()},l=len(G.lum),a=len(G.amp),s=len(SOLS),q=[],f=[])
def craies():
    CR_=(.93,.93,.88); f='playfair-display-700-italic'
    zone('amN'); E_=R(P(3336,994),P(3336,1412)); u0=(1245-994)*U_; t=lambda u,v,h,s,**k: lettres(E_,u0+u,v,h,s,'plast',CR_,.13 if abs(u)<1.6 else .11,.006,f,.10)
    t(0,2.78,.19,'Amphithéâtre Moissan'); t(0,2.22,.20,'2 HF   =   H   +   F'); lettres(E_,u0+.18+.13,2.16,.09,'2','plast',CR_,.13,.006,f); lettres(E_,u0+1.19,2.16,.09,'2','plast',CR_,.13,.006,f); t(0,1.72,.20,'le fluor, 26 juin 1886')
    # case du fluor, à gauche ; appareil d'électrolyse, à droite
    ligne('plast',E_,[(u0-3.15+a,2.35+b) for a,b in((-.55,-.65),(.55,-.65),(.55,.65),(-.55,.65),(-.55,-.65))],w=.12); t(-3.15,2.10,.55,'F'); t(-3.5,2.72,.13,'9'); t(-3.15,1.82,.10,'18,998')
    U=u0+3.15; ligne('plast',E_,[(U-.6,2.9),(U-.6,2.0),(U-.45,1.75),(U+.45,1.75),(U+.6,2.0),(U+.6,2.9)],w=.12); ligne('plast',E_,[(U-.35,2.9),(U-.35,2.15),(U-.25,2.0),(U+.25,2.0),(U+.35,2.15),(U+.35,2.9)],w=.12); [ligne('plast',E_,[(U+s*.47,3.1),(U+s*.47,2.15)],w=.12,rad=.018) for s in(-1,1)]; lettres(E_,U-.85,2.9,.13,'+','plast',CR_,.11,.006,f); lettres(E_,U+.85,2.9,.13,'-','plast',CR_,.11,.006,f)
    zone('amS'); yS=lambda y:2*AX-y; E_=R(P(3336,yS(1412)),P(3336,yS(994))); u0=(1412-1245)*U_; t=lambda u,v,h,s,**k: lettres(E_,u0+u,v,h,s,'plast',CR_,.13 if abs(u)<1.6 else .11,.006,f,.10)
    t(0,2.78,.18,'Amphithéâtre Guignard'); t(0,2.25,.20,'double fécondation'); t(0,1.75,.20,'Léon Guignard, 1899')
    U=u0-3.15                                                         # sac embryonnaire
    cercle('plast',E_,U,2.35,.42,.68,26,w=.12); [cercle('plast',E_,U+a,2.35+b,.08,n=10,w=.12) for a,b in((0,-.5),(-.15,-.38),(.15,-.38),(0,.05),(.04,.13),(0,.55),(-.14,.42),(.14,.42))]
    U=u0+3.15                                                         # lis
    for k in range(6): a=k*math.pi/3+.2; ligne('plast',E_,[(U,2.6),(U+.25*math.cos(a-.25),2.6+.25*math.sin(a-.25)),(U+.52*math.cos(a),2.6+.42*math.sin(a)),(U+.25*math.cos(a+.25),2.6+.25*math.sin(a+.25)),(U,2.6)],w=.12)
    ligne('plast',E_,[(U,2.55),(U+.05,2.0),(U-.02,1.6)],w=.12)
def gromaireE():
    s=open('decor_photo.py',encoding='utf8').read(); i=s.index('def gromaire():'); j=s.index('# ================================================================ HALL DES ÉTUDIANTS',i); g=s[i:j].replace('def gromaire():','def gro_():')
    def r(a,b): nonlocal g; assert g.count(a)==1,(g.count(a),a[:80]); g=g.replace(a,b)
    r("[travee(r,c,n,cint=ci) for c,n in zip(ce,T)]","[travee(r,c,n,cint=ci) for c,n in zip(ce,T) if abs(float(r.p(c,0)[0])-PF.mx(3288))>1.]; pas_=[c for c in ce if abs(float(r.p(c,0)[0])-PF.mx(3288))<=1.][0]; portail_amphi(r,pas_)")
    r("cables([r.p(.9,0,1.05),r.p(t,0,1.05),r.p(2*t,0,1.05),r.p(r.L-.9,0,1.05)],2.4)","cables([r.p(q_,0,1.05) for q_ in((t+.1,2*t,r.L-.9) if r is S else (.9,t,2*t-.1))],2.4)")
    i=g.index("    r=R(P(2870,1706),P(2870,1434)); mur(r,HP,HH"); j=g.index("\n",i); g=g[:i]+g[j+1:]
    r("sol('int',2584,1425,3336,1712)","sol('int',3030,1425,3336,1712); sol('gradin',2888,1437,3030,1514,3.5,0.,'x'); sol('gradin',2888,1610,3030,1687,3.5,0.,'x')"); r("sol('int',2816,1376,2900,1425); sol('int',2816,1712,2900,1762)","sol('int',2584,1514,3030,1610)")
    i=g.index("        for k in range(n):\n            xa,xb=x0+(x1-x0)*k/n"); j=g.index("        yy=y1 if s>0 else y0; m=14",i); g=g[:i]+g[j:]
    ns={**globals(),**vars(DP)}; ns['portail_amphi']=portail_amphi; exec(g,ns); ns['gro_']()
    q=R(P(2590,1486),P(2590,1642)); q=q if q.W[0]>0 else R(P(2590,1642),P(2590,1486)); mur(q,0,3.2,'platre',(.80,.78,.72),(),.6); [porte(q,q.L*t,1.7,2.3,imposte=.4,vitre=True) for t in(.27,.73)]; sortie(q,q.L*.5,2.9)
def portail_amphi(r,c):
    """à la place d'une arcature : passage vers l'amphithéâtre"""
    archivolte(r,c-1.42,c+1.42,4.12,.70,.24,.07,'taille',PTC); console(r,c,5.56,.46,.44,.34); w=-.30
    for s in(-1,1): r.bx('bois',c+s*1.34,1.62,w,.17,3.24,.20,CHF,'xXZ',.6); a=r.p(c+s*1.24,0,-.05); d=nrm(r.W*.97+r.U*s*.24); 
    r.bx('bois',c,3.30,w,2.84,.20,.22,CHF,'xXyYZ',.6); nom='AMPHITHÉÂTRE MOISSAN' if r.W[2]>0 else 'AMPHITHÉÂTRE GUIGNARD'; r.bx('bois',c,3.62,w,2.84,.46,.10,CH,'xXyYZ',.6); lettres(r,c,3.55,.15,nom,'dore',(.95,.72,.30),w+.055,.015); G.grid('verre',r.p(c-1.40,3.86,w),r.p(c+1.40,3.86,w),r.p(c+1.40,4.80,w),r.p(c-1.40,4.80,w),2,1,(0,0,1,1),(1.,.8,.5,.3)); L_('ecran',r.p(c,3.9,.25),CHAUD,20,n=[float(v) for v in r.W],sx=2.4,sy=.3); sortie(r,c,3.20,w+.12)
if __name__=='__main__':
    z0=len(ZONES); DP.hall(); gromaireE(); av=etat(); coque(); avions(3); galerie_haute(); ns=SOLS[av['s']:]; miroir(av,dict(amN='amS',hautN='hautS'),(.92,.62,.52)); 
    del SOLS[av['s']:]; SOLS.extend(ns); SOLS.extend([(s[0],s[1],2*AX-s[4],s[3],2*AX-s[2],*s[5:]) for s in ns])
    craies(); zone('gromaire'); portail(3286,1302,0.,'z',3.55)
    # boudins : deux voies qui se croisent, impossible de se tromper d'escalier
    from matplotlib.path import Path as PA; rb=[C3.ruban(C3.GRO),C3.ruban(C3.mir(C3.GRO))]
    for k in(0,1):
        autre=PA(rb[1-k][0])
        for c in rb[k][1:]:
            L=[q for q in c if 3034<q[0]<3331 and 1466<q[1]<2*AX-1466]; run=[]
            for q in L+[None]:
                if q is not None and not autre.contains_point(q): run.append(P(*q)); continue
                if len(run)>3: tuyau(run)
                run=[]
    for x in(3100,3190,3280): guirlande(P(x,1440,5.2),P(x,1700,5.2),.6,22,2.4)
    ecrire()
