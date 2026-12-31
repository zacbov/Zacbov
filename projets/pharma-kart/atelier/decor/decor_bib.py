# Bibliothèque, d'après la photo : plafond à voûtains et longues rampes de néon, murs de rayonnages en chêne, grandes tables parallèles, fenêtres à stores
from decor_sup import *
from decor_photo import petits_carreaux,BLANC,CHAINE,sortie
CH=(.27,.130,.050); CHF=(.20,.092,.034); HET=(.44,.245,.100)           # chêne moyen, chêne ombré, hêtre clair des chaises
def rayonnage(r,a,b,h=3.75,p=.30,i=0,base=.10):
    """rayonnage mural : livres d'aujourd'hui en bas, reliures anciennes en haut"""
    l=b-a; n=max(1,round(l/1.0)); hb=min(h-.12,2.42)
    G.grid('bois',r.p(a,0,.02),r.p(b,0,.02),r.p(b,h,.02),r.p(a,h,.02),max(1,int(l/.7)),5,(0,0,l*.6,h*.6),tuple(c*.6 for c in CHF)); r.bx('bois',(a+b)/2,base/2,p/2,l,base,p,CHF,'xXYZ',.6,.7); r.bx('bois',(a+b)/2,h,p/2+.01,l+.06,.09,p+.05,CH,'xXyYZ',.6,.7)
    for k in range(n):
        c=a+(k+.5)*l/n; w=l/n-.045
        for t,v0,v1,m in(('livres2',base,hb,.50),('livres',hb+.03,h-.05,.50))[:2 if h>2.8 else 1]:
            z=UV(t); f=((i*3+k*7)%5)*.12; q0=z[0]+(z[2]-z[0])*f; q1=q0+(z[2]-z[0])*min(1-f,w*.32); vv=(z[1],z[3]) if t=='livres2' and h>1.5 else (z[1],z[1]+(z[3]-z[1])*(.40 if t=='livres' else (v1-v0)/2.32)); G.grid('livre',r.p(c-w/2,v0,p-.05),r.p(c+w/2,v0,p-.05),r.p(c+w/2,v1,p-.05),r.p(c-w/2,v1,p-.05),2,max(1,int((v1-v0)/.5)),(q0,vv[0],q1,vv[1]),(1,1,1))
        if h>2.8: r.bx('bois',c,hb+.01,p/2+.01,w,.04,p+.01,CH,'yYZ',.6,.7)
    for k in range(n+1): r.bx('bois',a+k*l/n,h/2,p/2+.012,.05,h,p+.02,CH,'xXZ',.6,.7)
def chaise(o,ry,col=HET):
    c,s=math.cos(ry),math.sin(ry); u,w=A([c,0,-s]),A([s,0,c]); B=lambda a,b,h,x,y,z,f='xXyYzZ': G.box('bois',o+u*a+w*b+Y*h,u,Y,w,x,y,z,col,f,.6,1.)
    for a in(-.18,.18): B(a,.17,.22,.04,.44,.04,'xXzZ'); B(a,-.19,.42,.04,.84,.04,'xXYzZ')
    G.box('bois',o+Y*.45,u,Y,w,.42,.035,.40,tuple(c*.7 for c in col),'xXyYzZ',.6,1.); [B(0,-.19,h,.34,.07,.025,'yYzZ') for h in(.60,.73)]; B(0,-.19,.835,.40,.05,.05)
def grande_table(x0,x1,y,lg=1.15,axe='x',livres_=True,seed=0):
    q=np.random.default_rng(seed); L=(x1-x0)*U_; a,d=(X_,Z_) if axe=='x' else (Z_,X_); o=P((x0+x1)/2,y,HB) if axe=='x' else P(y,(x0+x1)/2,HB); n=max(2,round(L/2.1))
    G.box('bois',o+Y*.755,a,Y,d,L,.05,lg,tuple(c*.62 for c in CH),'xXyYzZ',.5,.6); G.box('bois',o+Y*.68,a,Y,d,L-.16,.10,lg-.18,CHF,'xXzZ',.5,.7)
    for k in range(n+1):
        for s in(-1,1): G.box('bois',o+a*(-L/2+.10+(L-.20)*k/n)+d*s*(lg/2-.13)+Y*.36,a,Y,d,.08,.72,.08,CHF,'xXzZ',.6,.8)
    for k in range(1,n*2): G.box('bois',o+a*(-L/2+L*k/(2*n))+Y*.782,a,Y,d,.012,.004,lg-.1,(.12,.05,.02),'Y')
    m=int(L/.66)
    for k in range(m):
        for s in(-1,1):
            if q.random()<.10: continue
            rec=q.uniform(0,.10) if q.random()<.8 else .28; p=o+a*(-L/2+.33+(L-.66)*k/max(1,m-1))+d*s*(lg/2+.14+rec); chaise(p,(math.pi if s>0 else 0)+(0 if axe=='x' else math.pi/2)+q.uniform(-.10,.10))
    if livres_:
        for k in range(int(L/1.2)): p=o+a*q.uniform(-L/2+.3,L/2-.3)+d*q.uniform(-.35,.35)+Y*.80; t=q.uniform(-.5,.5); G.box('tissu',p,nrm(a*math.cos(t)+d*math.sin(t)),Y,nrm(d*math.cos(t)-a*math.sin(t)),.30,.035,.22,[(.45,.06,.05),(.05,.14,.32),(.08,.26,.16),(.70,.62,.46),(.62,.26,.05)][k%5],'xXYzZ')
    return o,a,d,L
def perroquet(o):
    K=(.10,.055,.03); G.tube('bois',[o,o+Y*1.75],.025,7,K)
    for k in range(4):
        a=k*math.pi/2+.4; d=A([math.cos(a),0,math.sin(a)]); G.tube('bois',[o+Y*.30,o+d*.18+Y*.12,o+d*.27],.018,5,K); G.tube('bois',[o+Y*1.60,o+d*.14+Y*1.56,o+d*.22+Y*1.72],.014,5,K); G.tube('bois',[o+Y*1.70,o+d*.08+Y*1.82],.012,5,K)
def ordinateur(o,ry,c=(.02,.16,.05)):
    co,s=math.cos(ry),math.sin(ry); u,w=A([co,0,-s]),A([s,0,co]); K=(.02,.02,.022); G.box('plast',o+Y*.02,u,Y,w,.24,.02,.20,K,'xXYzZ'); G.box('plast',o+Y*.16-w*.03,u,Y,w,.05,.28,.04,K,'xXzZ'); G.box('plast',o+Y*.38,u,Y,w,.56,.34,.04,K,'xXyYzZ'); G.box('neon',o+Y*.38+w*.022,u,Y,w,.52,.30,.004,E(c,2.2),'Z',.5,1.); G.box('plast',o+w*.24+Y*.012,u,Y,w,.42,.02,.14,(.03,.03,.033),'xXYzZ')
def biblio():
    zone('biblio'); X0,X1,Y0,Y1=4201,4741,612,897; h=4.4; MU=(.90,.80,.62); fa,fb=CI.FEN; sol('parquet',4198,Y0,X1,904,HB,p=1); sol('bois',fa,862,fb,904,HB+.42,HB,'z',p=1)
    N=R(P(X0,Y0,HB),P(X1,Y0,HB)); E_=R(P(X1,Y0,HB),P(X1,Y1,HB)); S=R(P(X1,Y1,HB),P(X0,Y1,HB)); W=R(P(X0,Y1,HB),P(X0,Y0,HB)); s=lambda x:(X1-x)*U_; n_=lambda x:(x-X0)*U_; e_=lambda y:(y-Y0)*U_
    # ---- murs, fenêtres rectangulaires à stores
    fen=[(s(c)-1.15,s(c)+1.15,1.10,3.35,0,.05) for c in(4262,4400,4505)]; fe=[(e_(c)-1.35,e_(c)+1.35,1.10,3.35,0,.22) for c in(660,754.5,849)]; ob=[(s(fb),s(fa),0,3.45,1.1,.30)]
    kw=dict(seg=.5,col=MU,sou=False,mat='platre',cor=False); interieur(S,h,ob+fen,**kw); interieur(N,h,**kw); interieur(E_,h,fe,**kw); interieur(W,h,[(0.02,(Y1-832)*U_,0,2.95,.7,.15)],**kw)
    q=random.Random(5); BR=(.13,.10,.075)
    for r,L,g in((S,fen,.16),(E_,fe,0.)):
        for a,b,v0,v1,_,_ in L:
            z=UV('fen%d'%(4+q.randrange(4))); G.grid('vitre',r.p(a,v0,-.2+g),r.p(b,v0,-.2+g),r.p(b,v1,-.2+g),r.p(a,v1,-.2+g),1,1,z,(1.,1.,1.1,0)); r.bx('bois',(a+b)/2,v1-.42,-.14+g,b-a,.05,.06,BR,'yYZ',.6,.8); [r.bx('bois',a+(b-a)*t,(v0+v1)/2,-.14+g,.05,v1-v0,.06,BR,'xXZ',.6,.8) for t in(.012,.34,.67,.988)]; r.bx('bois',(a+b)/2,v0-.04,.05,b-a+.24,.07,.24,CH,'xXyYZ',.6,.8)
            for k in range(3):
                hs=q.choice((0,.6,1.1,1.75)); c=a+(b-a)*(k+.5)/3
                if hs: r.bx('tissu',c,v1-.45-hs/2,-.10+g,(b-a)/3-.07,hs,.012,(.62,.50,.34),'yZ',.4,1.)
    # ---- plafond : voûtains surbaissés entre poutres, rampes de néon sur toute la longueur
    nv=6; dy=(Y1-Y0)/nv; f=.36; hp=h-.34; lx=(X1-X0)*U_; m=34; CP=(.93,.91,.85)
    for i in range(nv):
        ya=Y0+dy*i; l=dy*U_; Ra=(l*l/4+f*f)/(2*f); Q=[];NN=[];T=[];F=[]; k=8
        for j in range(k+1):
            t=(j/k-.5)*l; z=hp+f-Ra+math.sqrt(Ra*Ra-t*t)
            for g in range(m+1): Q.append(P(X0+(X1-X0)*g/m,ya+dy*j/k,HB+z)); NN.append(nrm(A([0,-math.sqrt(Ra*Ra-t*t),-t]))); T.append((g/m*lx*.35,j*.12))
        for j in range(k):
            for g in range(m): b=j*(m+1)+g; F+=[(b,b+1,b+m+2),(b,b+m+2,b+m+1)]
        Q=A(Q);NN=A(NN); G.add('platre',Q,NN,A(T),CP,Q+NN*.03,F)
        for x,r_ in((X0,1),(X1,-1)): pass
    for i in range(nv+1):
        y=Y0+dy*i; bo=i in(0,nv); G.box('metal',P((X0+X1)/2,y,HB+hp+.02),X_,Y,Z_,lx,.20,.30 if not bo else .24,(.22,.155,.075),'xXyzZ',.5,1.2); G.box('platre',P((X0+X1)/2,y,HB+hp+.17),X_,Y,Z_,lx,.12,.44,CP,'yzZ',.35,1.2)
        if bo: continue
        G.box('metal',P((X0+X1)/2,y,HB+hp-.13),X_,Y,Z_,lx-.5,.08,.24,(.72,.72,.70),'xXzZ',.5,1.5)
        for g in range(12):
            c=P(X0+(X1-X0)*(g+.5)/12,y,HB+hp-.17); G.box('neon',c,X_,Y,Z_,lx/12-.06,.03,.19,E((1.,.92,.76),8),'yzZ',.5,1.2)
            if g%2==0: L_('neonp',c+X_*lx/24-Y*.03,(1.,.89,.72),11.5,n=[0,-1,0],sx=lx/6-.2,sy=.18,d=[1.,0,0])
    # ---- la grande fenêtre du saut : cadre, éclats, enseigne, tremplin
    ua,ub=s(fb),s(fa); B=CHF
    for u in(ua-.05,ub+.05): S.bx('bois',u,1.72,.03,.16,3.44,.16,B,'xXZ',.6,.6)
    archivolte(S,ua,ub,2.35,1.1,.20,.09,'bois',B); G.grid('enseigne',S.p((ua+ub)/2-1.9,3.56,.07),S.p((ua+ub)/2+1.9,3.56,.07),S.p((ua+ub)/2+1.9,3.99,.07),S.p((ua+ub)/2-1.9,3.99,.07),6,1,UV('saut'),(1,1,1,1.)); L_('ecran',S.p((ua+ub)/2,3.4,.3),(1.,.4,.12),40,n=[float(v) for v in S.W],sx=3.6,sy=.4)
    for x in(fa+1.5,fb-1.5): G.box('neon',P(x,883,HB+.27),X_,Y,nrm(Z_+Y*.226),.03,.03,1.85,E((1.,.30,.05),15),'xXyYzZ',.5,2.); G.lampe('filet',P(x,883,HB+.36),(1.,.35,.08),8,n=[0,1,0],sx=1.8,sy=.05,d=[0,0,1.])
    # ---- rayonnages : tout le mur nord, entre les fenêtres à l'est, bas sous les fenêtres
    for i in range(6): a,b=n_(4205+(4738-4205)*i/6)+.06,n_(4205+(4738-4205)*(i+1)/6)-.06; rayonnage(N,a,b,3.72,.30,i); N.bx('bois',b+.06,1.88,.17,.16,3.76,.36,CH,'xXZ',.6,.7)
    rayonnage(W,W.L-e_(818),W.L-.35,3.72,.24,3)
    for a,b in((e_(615),e_(625)),(e_(693),e_(721)),(e_(788),e_(815)),(e_(883),e_(896))): rayonnage(E_,a+.02,b-.02,3.45,.30,int(a))
    for c in(660,754.5,849): rayonnage(E_,e_(c)-1.4,e_(c)+1.4,.98,.32,int(c)); E_.bx('bois',e_(c),1.02,.18,3.0,.05,.40,CH,'xXyYZ',.6,.7)
    a,b=s(4549),s(4355); rayonnage(S,a,b,.98,.30,2); S.bx('bois',(a+b)/2,1.02,.17,b-a+.05,.05,.38,CH,'xXyYZ',.6,.7); a,b=s(4738),s(4677); rayonnage(S,a,b,.98,.30,7); S.bx('bois',(a+b)/2,1.02,.17,b-a+.05,.05,.38,CH,'xXyYZ',.6,.7)
    for a_,b_ in((P(4206,739.5,HB),P(4302,739.5,HB)),(P(4302,735.5,HB),P(4206,735.5,HB)),(P(4299,622,HB),P(4299,736,HB)),(P(4303,736,HB),P(4303,622,HB))):      # étagères basses du coin informatique
        r=R(a_,b_); r=r if (r.W[2]>0)==(abs(a_[2]-P(0,739.5)[2])<.01) or abs(r.W[0])>.5 else R(b_,a_)
        if abs(r.W[0])>.5: r=r if (r.W[0]>0)==(abs(a_[0]-P(4303,0)[0])<.01) else R(b_,a_)
        rayonnage(r,0,r.L,.98,.13,int(a_[0])%7)
    G.box('bois',P(4254,737.5,HB+1.02),X_,Y,Z_,4.4,.05,.46,CH,'xXyYzZ',.6,.7); G.box('bois',P(4301,680,HB+1.02),X_,Y,Z_,.46,.05,5.2,CH,'xXyYzZ',.6,.7)
    # ---- longues tables de chêne et leurs chaises
    for k,(x0,x1,y) in enumerate(((4360,4544,794),(4360,4544,853))):
        o,a,d,L=grande_table(x0,x1,y,1.15,'x',True,k)
        for t in(-.30,.30): lampe_verte(o+a*L*t+Y*.79)
    for k,y in enumerate((652,703)): grande_table(4212,4284,y,1.0,'x',False,5+k)
    for y,x in((652,4228),(652,4256),(703,4242)): ordinateur(P(x,y-5,HB+.79),0,(.02,.16,.05) if x==4256 else (.05,.12,.26))
    grande_table(640,800,4703,1.05,'z',True,9); lampe_verte(P(4703,720,HB+.79))
    for x,y in((4361,770),(4543,770),(4361,884),(4686,872)): perroquet(P(x,y,HB))
    objet('extincteur',E_.p(e_(876),.9,.34),0,1.,'plast',col=(.55,.02,.02)); sortie(W,W.L*.33,3.2)
    # ---- vu de la cour : la grande fenêtre éclairée dans la toiture
    zone('cour'); q=R(P(4215,899),P(4826,899)); c=(4612-4215)*U_; l=(fb-fa)*U_; Zc=(.40,.44,.50); v0=HB-.03; L=q.L
    for a_,b_ in((0,c-l/2-.2),(c+l/2+.2,L)): n=max(1,int((b_-a_)/2.6)); G.grid('toit',q.p(a_,v0,-.02),q.p(b_,v0,-.02),q.p(b_,v0+4.6,-.02),q.p(a_,v0+4.6,-.02),n,3,(0,0,(b_-a_)*.4,1.9),(.30,.33,.38))
    G.grid('toit',q.p(0,v0+4.6,.12),q.p(L,v0+4.6,.12),q.p(L,v0+5.9,-5),q.p(0,v0+5.9,-5),10,1,(0,0,L*.4,2.),(.30,.33,.38)); q.bx('zinc',L/2,v0+4.6,.06,L,.12,.22,(.42,.46,.48),'xXyYZ',.5,2.5)
    for i in(0,1,2,3): u=(i+.5)*L/7; q.bx('zinc',u,v0+1.75,.12,1.35,2.5,.28,(.42,.46,.52),'xXZ',.5,3); q.bx('zinc',u,v0+3.08,.16,1.6,.16,.42,(.45,.48,.50),'xXyYZ',.5,3); G.grid('vitre',q.p(u-.5,v0+.75,.27),q.p(u+.5,v0+.75,.27),q.p(u+.5,v0+2.8,.27),q.p(u-.5,v0+2.8,.27),1,1,UV('fen%d'%(i%3)),(1,1,1,.7)); petits_carreaux(q,u-.5,u+.5,v0+.75,v0+2.8,3,4,.30,BLANC,.03)
    for sg in(-1,1): q.bx('zinc',c+sg*(l/2+.16),HB+1.75,.10,.32,3.7,.34,Zc,'xXZ',.5,.8)
    q.bx('zinc',c,HB+3.70,.20,l+1.0,.34,.60,(.42,.46,.48),'xXyYZ',.5,.9); q.bx('pierre',c,HB-.16,.10,l+.7,.28,.50,PI_,'xXyYZ',.35,.8); a=UV('livres2'); G.grid('vitre',q.p(c-l/2,HB,.02),q.p(c+l/2,HB,.02),q.p(c+l/2,HB+3.55,.02),q.p(c-l/2,HB+3.55,.02),4,3,a,(1,1,1,.55))
    G.grid('enseigne',q.p(c-2.1,HB-1.05,.30),q.p(c+2.1,HB-1.05,.30),q.p(c+2.1,HB-.60,.30),q.p(c-2.1,HB-.60,.30),6,1,UV('bibl'),(1,1,1,1.)); L_('ecran',q.p(c,HB+1.6,.35),(1.,.84,.62),190,n=[0,-.35,1.],sx=3.8,sy=3.0)
