# les lieux redessinés d'après les photos de Tice (24 décembre) ; chaque fonction rend des maillages ajoutés à l'ancien décor
import json,math,numpy as np
from heros import *
from maille import Mail
H0=3.8125; IMG=json.load(open('images.json')); LAC,HAC=4096.,2048.
def uv(n,x0=0,y0=0,x1=1,y1=1):      # rectangle d'image (y0 en haut) -> coordonnées de la planche
    X,Y,w,h=IMG[n]; e=1.2; return ((X+e+x0*(w-2*e))/LAC,1-(Y+e+y1*(h-2*e))/HAC,(X+e+x1*(w-2*e))/LAC,1-(Y+e+y0*(h-2*e))/HAC)
PIE=(255,244,224); BLC=(240,238,230); CREME=(238,226,196); BRUN=(78,48,34); OR=(221,176,96); NOIR=(38,38,40); ACAJ=(134,66,36); CHENE=(176,128,82); BLEU=(50,66,150); VERTC=(60,110,84)
def cadre(m,u0,u1,h0,h1,d,l,sail,col=OR,mat='dore'):
    m.boite(mat,u0-l,u1+l,h0-l,h0,d,d+sail,col,'hHDuU',sub=3); m.boite(mat,u0-l,u1+l,h1,h1+l,d,d+sail,col,'hHDuU',sub=3); m.boite(mat,u0-l,u0,h0,h1,d,d+sail,col,'uUD',sub=3); m.boite(mat,u1,u1+l,h0,h1,d,d+sail,col,'uUD',sub=3)
def toile(m,n,u0,u1,h0,h1,d,mat='tableau',**k): m.quad(mat,(u0,h0,d),(u1-u0,0,0),(0,h1-h0,0),(255,255,255),uv(n,**k),0 if mat=='tableau' else 255,.7)
def buste(m,u,d,h,col=(70,58,44),mat='dore',s=1.):
    m.tour(mat,(u,h,d),[(.0,0),(.12*s,0),(.12*s,.03*s),(.07*s,.09*s),(.09*s,.15*s),(.2*s,.22*s),(.23*s,.3*s),(.17*s,.4*s),(.075*s,.46*s),(.07*s,.52*s),(.1*s,.57*s),(.115*s,.66*s),(.1*s,.75*s),(.05*s,.81*s),(0,.825*s)],col,12)
def statue(m,u,d,h0,col=(214,208,196),mat='marbre'):
    m.boite(mat,u-.3,u+.3,h0,h0+.5,d-.3,d+.3,col); m.tour(mat,(u,h0+.5,d),[(.0,0),(.26,0),(.27,.12),(.22,.5),(.2,.9),(.24,1.15),(.25,1.32),(.17,1.44),(.07,1.5),(.065,1.56),(.095,1.62),(.105,1.72),(.08,1.82),(0,1.87)],col,14)
    for s in(-1,1): m.tube(mat,[(u+s*.23,h0+1.85,d),(u+s*.29,h0+1.6,d+.05),(u+s*.12,h0+1.45,d+.2)],.055,col,6)
def pot(m,u,d,h,s=1.,k=None,forme=0):
    """albarello ou pot à couvercle : corps en image de faïence"""
    pr=[[(.055,0),(.06,.02),(.05,.05),(.05,.15),(.062,.18),(.045,.2),(.05,.215)],[(.04,0),(.05,.015),(.035,.04),(.085,.12),(.1,.2),(.085,.27),(.045,.31),(.05,.33),(.055,.34),(.03,.36),(.012,.38),(0,.4)],[(.05,0),(.055,.02),(.055,.13),(.05,.15),(.058,.155),(.058,.17),(0,.18)]][forme]; n=7; P=[];N=[];V=[]; pr=np.array(pr)*s; m0,m1=pr[:,1].min(),pr[:,1].max(); x0,y0,x1,y1=uv('faience'); k=k if k is not None else 0
    for r,z in pr:
        for a in range(n+1): t=2*math.pi*a/n; P.append((u+r*math.sin(t),h+z,d+r*math.cos(t))); N.append((math.sin(t),.12,math.cos(t))); V.append((x0+(x1-x0)*((k+.5+(a/n*2-1)*.9)/4%1),y0+(y1-y0)*(z-m0)/(m1-m0)))
    q=lambda i,a:i*(n+1)+a; T=[x for i in range(len(pr)-1) for a in range(n) for x in((q(i,a),q(i,a+1),q(i+1,a+1)),(q(i,a),q(i+1,a+1),q(i+1,a)))]; m.tri('tableau',P,T,(255,255,255),V,0,np.array(N)/np.linalg.norm(N,axis=1,keepdims=True))
def lustre(m,u,h,d,H,r=.62):
    c=(150,112,58); m.tube('dore',[(u,h+.5,d),(u,H,d)],.012,c,4); m.tour('dore',(u,h-.12,d),[(0,0),(.05,.03),(.13,.12),(.12,.2),(.05,.26),(.06,.34),(.035,.42),(.05,.5),(.02,.62)],c,10)
    for k in range(10):
        a=2*math.pi*k/10; R=r if k%2 else r*.62; hh=h+(.05 if k%2 else .34); f=lambda x,y:(u+math.sin(a)*x,y,d+math.cos(a)*x); m.tube('dore',[f(.06,h+.1),f(R*.45,h-.08),f(R*.85,hh-.12),f(R,hh)],.011,c,4); m.tour('dore',f(R,hh),[(.0,0),(.05,.015),(.02,.03)],c,7); m.tour('plast',f(R,hh+.03),[(.014,0),(.014,.12)],(236,226,200),6); m.tour('neon',f(R,hh+.15),[(.008,0),(.017,.025),(.01,.055),(0,.07)],(255,206,140),6,200)
def disque(m,u,h,d,H,r=.62): m.tour('platre',(u,h+.045,d),[(r,0),(r,.05),(0,.06)],(230,230,226),28); m.tour('neon',(u,h,d),[(0,0),(r*.97,.0),(r,.045)],(255,240,210),28,150); m.tube('metal',[(u,h+.05,d),(u,H,d)],.008,(120,120,120),4)
def table(m,u,d,a,L=1.9):       # tables de chêne à pieds verts ou orange, bancs, chaises blanches
    c,s=math.cos(a),math.sin(a); O=m.O+m.a*u+m.n*d; q=Mail(m.z,m.nom); q.L=m.L; q.repere(O,m.a*c+m.n*s,-m.a*s+m.n*c)
    q.boite('bois',-L/2,L/2,.71,.75,-.4,.4,(204,152,98))
    for i,(x,z) in enumerate(((-L/2+.12,-.32),(L/2-.12,-.32),(-L/2+.12,.32),(L/2-.12,.32))): q.boite('plast',x-.03,x+.03,0,.71,z-.03,z+.03,(196,104,72) if i%2 else (104,132,112),'uUdD')
    for z in(-.72,.72):
        q.boite('bois',-L/2+.05,L/2-.05,.42,.46,z-.16,z+.16,(204,152,98))
        for x in(-L/2+.2,L/2-.2): q.boite('plast',x-.02,x+.02,0,.42,z-.12,z+.12,(104,132,112),'uUdD')
def chaise(m,u,d,a):
    c,s=math.cos(a),math.sin(a); q=Mail(m.z,m.nom); q.L=m.L; q.repere(m.O+m.a*u+m.n*d,m.a*c+m.n*s,-m.a*s+m.n*c); q.boite('bois',-.2,.2,.44,.465,-.2,.2,(204,152,98)); q.boite('bois',-.19,.19,.68,.84,-.21,-.19,(204,152,98))
    for x in(-.17,.17): q.tube('plast',[(x,0,.18),(x,.44,.16)],.012,(236,236,232),4); q.tube('plast',[(x,0,-.24),(x,.44,-.18),(x,.84,-.2)],.012,(236,236,232),4)
def colonne(m,u,d,H,r=.33,col=PIE,mat='taille'):
    m.boite(mat,u-r*1.45,u+r*1.45,0,.14,d-r*1.45,d+r*1.45,col); m.tour(mat,(u,.14,d),[(r*1.4,0),(r*1.42,.06),(r*1.3,.12),(r*1.12,.15),(r*1.18,.2),(r*1.05,.25),(r,.3),(r*.99,1.2),(r*.88,H-.62),(r*.97,H-.58),(r*.9,H-.54),(r*.9,H-.44),(r*1.22,H-.32),(r*1.24,H-.3)],col,20); m.boite(mat,u-r*1.36,u+r*1.36,H-.16,H,d-r*1.36,d+r*1.36,col)
def rambarde(m,u0,u1,d,h=.36):
    m.tube('metal',[(u0,h,d),(u1,h,d)],.022,NOIR,6)
    for u in np.linspace(u0+.15,u1-.15,3): m.tube('metal',[(u,0,d),(u,h,d)],.018,NOIR,5)
def porte_blanche(m,b,d,col=(236,226,196),pleine=False,verre='verre_nuit',imp=2.12):
    """double porte vitrée peinte en blanc, imposte cintrée (galerie nord)"""
    b0,b1,bas,ys,f=b; m.fond('vitrail',b,d,(255,255,255),uv(verre),150); m.croisee((b0,b1,imp+.06,ys,f),d,col,6,3,'platre'); l=(b1-b0)
    m.boite('platre',b0,b1,imp-.08,imp+.08,d,d+.12,col,'hHD',sub=3)
    for u0,u1 in((b0+.02,b0+l*.12),(b0+l*.13,b0+l*.495),(b0+l*.505,b1-l*.13),(b1-l*.12,b1-.02)):
        la=u1-u0>.3; m.boite('platre',u0,u1,0,.78 if not pleine or not la else 1.0,d,d+.06,col,'uUHD',sub=3)
        if la: m.boite('platre',u0+.09,u1-.09,.12,.68,d+.06,d+.075,(226,216,186),'uUhHD')
        for a,b_ in((u0,u0+.07),(u1-.07,u1)): m.boite('platre',a,b_,.7,imp-.08,d,d+.06,col,'uUD',sub=3)
        m.boite('platre',u0,u1,imp-.2,imp-.08,d,d+.06,col,'hD',sub=3)
        if la:
            for h in(1.08,1.4,1.7): m.boite('platre',u0,u1,h-.012,h+.012,d,d+.05,col,'hHD',sub=3)
            c=(u0+u1)/2; m.boite('platre',c-.012,c+.012,.78,imp-.1,d,d+.05,col,'uUD',sub=3)
    m.boite('dore',b0+l*.52,b0+l*.535,.95,1.2,d+.06,d+.1,(150,120,60))
def mur_baies(m,L,H,baies,genre,ep=.34,socle=True,col=PIE):
    """mur de pierre de la galerie : pilastres, arcs, consoles ; baies [(centre, largeur, bas, naissance, flèche)], genre : nom de ce qui les remplit"""
    B=[(c-w/2,c+w/2,bas,ys,f) for c,w,bas,ys,f in baies]; m.paroi('taille',0,L,0,H,B,0,col,ep)
    for b,g in zip(B,genre):
        m.archivolte('taille',b,0,.13,.045,col,jamb=False); 
        for u,s in((b[0],-1),(b[1],1)): m.boite('taille',min(u,u+s*.2),max(u,u+s*.2),b[3]-.16,b[3],0,.085,col); m.boite('taille',min(u,u+s*.17),max(u,u+s*.17),b[3]-.22,b[3]-.16,0,.055,col)
        if g: g(m,b,-ep+.02)
    for (a,b) in zip(B,B[1:]):          # consoles entre les baies
        c=(a[1]+b[0])/2
        if b[0]-a[1]>.45 and H>3: m.boite('taille',c-.13,c+.13,H-.42,H-.22,0,.2,col); m.boite('taille',c-.1,c+.1,H-.56,H-.42,0,.13,col); m.boite('taille',c-.06,c+.06,H-.66,H-.56,0,.07,col)
    if socle:
        u=0
        for b in B+[(L,L,0,0,0)]:
            f=b[0] if b[2]<.3 else None
            if f is None: continue
            if f-u>.05: m.boite('taille',u,f,0,.42,0,.07,col,'uUHD'); m.boite('taille',u,f,.42,.48,0,.04,col,'uUHD')
            u=b[1]
fen=lambda n='verre_nuit',nx=4,ny=6,mat='bois',c=(120,84,56): (lambda m,b,d:(m.fond('vitrail',b,d,(255,255,255),uv(n),165),m.croisee(b,d,c,nx,ny,mat)))
def galerie_nord():
    m=Mail('galerie','galerie_nord'); y=893.; L=m.mur((4092,y),(3541,y),0); H=3.42
    X=[4092-3584]; c0=(4092-3584)*U; G=[];K=[]
    for k in range(7): c=c0-3.15*k; G.append((c,2.05,0.,2.36,.62)); 
    def vitrail(m,b,d):
        m.boite('platre',b[0],b[1],0,.46,d,d+.1,(214,200,160),'HD'); q=(b[0]+.03,b[1]-.03,.46,b[3],b[4]); X_,Y_,w,h=IMG['vitrail_botanique']; u0,v0,u1,v1=uv('vitrail_botanique',.045,.075,.985,1.); m.fond('vitrail',q,d+.09,(255,255,255),(u0,v0,u1,v1),255); m.archivolte('metal',q,d+.09,.035,.03,(150,124,78),True)
    def porte(m,b,d): porte_blanche(m,b,d)
    def libre(m,b,d):         # la vraie porte du jeu est derrière : seulement l'imposte et le cadre
        q=(b[0],b[1],2.2,b[3],b[4]); m.fond('vitrail',q,d,(255,255,255),uv('verre_nuit'),150); m.croisee(q,d,(236,226,196),6,2,'platre'); w=1.34
        for a,e in((b[0],(b[0]+b[1]-w)/2),((b[0]+b[1]+w)/2,b[1])): m.boite('platre',a,e,0,2.2,d,d+.07,(236,226,196),'uUD')
        m.boite('platre',b[0],b[1],2.1,2.24,d-.02,d+.1,(236,226,196),'hHD')
    ordre=[libre,porte,lambda m,b,d: porte_blanche(m,b,d,pleine=True),porte,vitrail,porte,porte]; mur_baies(m,L,H+.35,sorted(G),[g for _,g in sorted(zip([g[0] for g in G],ordre),key=lambda q:q[0])],.3)
    toile(m,'insc_parmentier',c0-3.15*2+1.12,c0-3.15*2+1.5,1.75,1.9,.012); toile(m,'insc_etudiants',c0+1.15,c0+1.75,1.75,1.92,.012)
    m.mur((3884,809.6),(3992,809.6),0); m.quad('taille',(0,2.6,0),(108*U,0,0),(0,.5,0),PIE,sub=.45); m.boite('taille',0,108*U,2.5,2.62,0,.07,PIE,'hHD'); L=m.mur((4092,y),(3541,y),0)      # haut du mur nord, resté ouvert
    # voûte surbaissée et ses lampes
    W=(893-812)*U; n=14; A=[(W/2-W/2*math.cos(math.pi*k/n),3.02+.62*math.sin(math.pi*k/n)**.8) for k in range(n+1)]; nu=14
    for i in range(nu):
        a,b=L*i/nu,L*(i+1)/nu
        for (d0,h0),(d1,h1) in zip(A,A[1:]): m.quad('platre',(a,h0,d0),(b-a,0,0),(0,h1-h0,d1-d0),(240,232,212),sub=2)
        u=(a+b)/2
        if i%2==0: m.tour('metal',(u,3.3,W/2),[(0,0),(.09,0),(.1,.06),(.02,.1),(.02,.34)],(90,86,76),10); m.boite('neon',u-.24,u+.24,3.42,3.44,W/2-.14,W/2+.14,(255,222,150),'hHuUdD',150)
    m.tube('metal',[(0,3.6,W/2),(L,3.6,W/2)],.012,(110,104,90),5)
    return m.sortie()
def galeries_cour():
    """deux longues galeries le long de la cour : de vraies fenêtres face aux alcôves"""
    o=[]
    for nom,p,q in(('galerie_sud',(4207,2258),(4812,2258)),('galerie_nord_est',(4812,890),(4207,890))):
        m=Mail('entree',nom); L=m.mur(p,q,0); c=[(abs(4253+76.4*k-p[0])*U,1.36,1.14,2.18,.42) for k in range(8) if 40<abs(4253+76.4*k-p[0])<585]; H=2.86 if 'sud' in nom else 3.55
        if H>3: c=[(a,w,b,2.3,.56) for a,w,b,y,f in c]
        mur_baies(m,L,H,sorted(c),[fen()]*len(c),.09); 
        for a,w,b,y,f in c: m.boite('taille',a-w/2-.1,a+w/2+.1,b-.09,b,0,.13,PIE)
        o+=m.sortie()
    return o
def hall_etudiants():
    o=[]; m=Mail('hallN','hall_etudiants')
    # murs peints de Charles Dufresne : deux de chaque côté
    def fresque(m,u,n,bord,w=2.25,h=2.72,b=.42):
        m.boite('platre',u-w/2-.12,u+w/2+.12,.0,.34,0,.1,BLC,'uUHD'); B=(u-w/2,u+w/2,b,b+h-.34,.34); m.fond('platre',B,.075,bord); m.archivolte('platre',B,0,.012,.076,BLC,True); I=(u-w/2+.2,u+w/2-.2,b+.2,b+h-.34-.12,.26)
        if n in('dufresne_2','dufresne_4'): m.fond('tableau',(B[0]+.012,B[1]-.012,B[2]+.012,B[3],B[4]-.012),.079,(255,255,255),uv(n),0)
        else: m.fond('tableau',I,.079,(255,255,255),uv(n),0); m.archivolte('platre',I,.077,.022,.004,(240,232,214),True)
        rambarde(m,u-w/2,u+w/2,.62)
    E,W=3530.,3369.
    L=m.mur((E,478),(E,800),0); y=lambda q:(q-478)*U        # mur est : à gauche quand on regarde vers Moissan
    # d vers l'intérieur : p->q vers le sud, la droite est l'ouest
    fresque(m,y(640),'dufresne_1',(112,160,188)); fresque(m,y(762),'dufresne_2',(196,92,60))
    m.boite('pierre',y(702)-.22,y(702)+.22,0,.16,.2,.64,(30,28,28)); m.tour('dore',(y(702),.16,.42),[(0,0),(.12,0),(.1,.1),(.09,.5),(.13,.8),(.1,1.),(.15,1.2),(.13,1.32),(.05,1.4),(.05,1.45),(.085,1.52),(.08,1.62),(0,1.7)],(84,62,40),12)      # statue de bronze
    m.mur((W,800),(W,478),0); y=lambda q:(800-q)*U
    fresque(m,y(590),'dufresne_3',(200,86,56)); fresque(m,y(768),'dufresne_4',(70,128,84),1.7,2.5)
    m.boite('plast',y(722)-.24,y(722)+.24,.7,2.1,.02,.035,(238,236,230),'uUhHD')
    for q in range(15): m.boite('plast',y(722)-.18,y(722)+.18-.05*(q%3),.85+q*.075,.862+q*.075,.035,.037,(120,120,120),'D')
    # colonnes de pierre entre la salle blanche et le passage voûté, statues, banquettes
    m.repere((mx(3450),0,mz(800)),(1,0,0),(0,0,1)); k=U
    for u in(-1.42,1.42): colonne(m,u,.28,2.8)
    m.boite('taille',(W-3450)*k,(E-3450)*k,2.8,3.5,.0,.62,PIE,'hdD'); m.boite('taille',(W-3450)*k,(E-3450)*k,2.98,3.04,-.05,.67,PIE,'hHdD')
    for u in(W+7,E-7): m.boite('taille',(u-3450)*k-.3,(u-3450)*k+.3,0,2.8,.02,.58,PIE,'uUdD'); m.boite('taille',(u-3450)*k-.34,(u-3450)*k+.34,2.62,2.8,-.03,.63,PIE)
    # mur de Moissan : porte de pierre au fond de l'axe
    m.mur((3536,956),(3412,956),0); L=(3536-3412)*k; c=(3536-3450)*k; b=(c-.86,c+.86,0,2.18,.0)
    m.paroi('taille',0,L,0,3.0,[b],0,PIE,.24); m.archivolte('taille',b,0,.2,.07,PIE,True); toile(m,'insc_moissan',c-1.12,c+1.12,2.36,2.72,.075); m.boite('taille',c-1.18,c+1.18,2.68,2.76,0,.16,PIE); m.archivolte('taille',(c-1.0,c+1.0,2.76,2.77,.2),0,.05,.05,PIE)
    m.quad('taille',(L,0,-.24),(-L/2+.86+(c-L/2),0,0),(0,0,0.0001),PIE) if False else None
    q=Mail('hallN','moissan_dos'); q.mur((3412,956+.24/k),(3536,956+.24/k),0); q.paroi('taille',0,L,0,3.0,[(L-c-.86,L-c+.86,0,2.18,0)],0,PIE,.02); o+=q.sortie()
    for u in(c-1.75,c+1.75): 
        if .4<u<L-.3: m.boite('tissu',u-.42,u+.42,.0,.42,.08,.62,(60,72,104)); 
    # tables, chaises, box vert, lampes rondes
    m.repere((mx(3334),0,mz(944)),(1,0,0),(0,0,1)); m.quad('pierre',(0,-.012,58*U),(208*U,0,0),(0,0,-58*U),(206,196,176))
    m.repere((mx(3450),0,mz(478)),(1,0,0),(0,0,1))
    for u,d,a in((-1.55,4.6,math.pi/2),(-1.55,7.4,math.pi/2),(-1.45,10.4,math.pi/2)): table(m,u,d,a); chaise(m,u+.95,d+.3,-math.pi/2); chaise(m,u,d-1.3,0)
    g=(34,92,66); m.boite('tissu',1.9,3.2,0,.42,12.0,12.5,g); m.boite('tissu',1.9,3.2,.42,1.0,12.4,12.6,g); m.boite('tissu',2.8,3.3,0,.42,10.7,12.0,g); m.boite('tissu',3.2,3.4,.42,1.0,10.7,12.6,g); table(m,1.75,11.2,math.pi/2,1.3)
    for d in(3.6,7.2,10.8,16.9): disque(m,0,2.75 if d<15 else 2.62,d,3.6)
    return o+m.sortie()
def escaliers():
    o=[]
    for z,y,s in(('galerie',800,1),):
        # cabine téléphonique, sous la volée du grand escalier nord-est
        m=Mail(z,'cabine'); m.repere((mx(4014),0,mz(792)),(1,0,0),(0,0,1)); w=.46; H=2.02
        m.boite('bois',-w,w,0,.08,-w,w,ACAJ); m.boite('bois',-w-.05,w+.05,H,H+.1,-w-.05,w+.05,ACAJ); m.boite('bois',-w-.09,w+.09,H+.1,H+.16,-w-.09,w+.09,ACAJ); m.boite('bois',-w,w,H+.16,H+.3,-w,w,(110,52,30))
        for a_,n_,O in(((1,0,0),(0,0,1),(0,0)),((0,0,1),(-1,0,0),(0,0)),((0,0,-1),(1,0,0),(0,0))):
            q=Mail(z,'cabine'); q.L=m.L; q.repere(m.O,a_,n_)
            for u0,u1 in((-w,-w+.09),(-.045,.045),(w-.09,w)): q.boite('bois',u0,u1,.08,H,w-.05,w,ACAJ,'uUD')
            for h0,h1 in((.08,.2),(.92,1.04),(1.86,H)): q.boite('bois',-w,w,h0,h1,w-.05,w-.002,ACAJ,'hHD')
            for u0,u1 in((-w+.09,-.045),(.045,w-.09)): q.boite('bois',u0,u1,.2,.92,w-.05,w-.03,(118,56,32),'D'); q.quad('vitrail',(u0,1.04,w-.035),(u1-u0,0,0),(0,.82,0),(150,160,180),uv('verre_jour'),50)
        m.boite('dore',.1,.13,.9,1.05,w,w+.04,(190,150,80))
        for i in range(2):          # banquettes rouges
            u=1.05+i*.95; m.boite('tissu',u-.46,u+.46,.14,.44,-.35,.35,(168,28,44)); m.boite('tissu',u-.46,u+.46,.44,.86,-.4,-.2,(168,28,44)); m.boite('metal',u-.4,u+.4,0,.14,-.3,.3,NOIR)
        o+=m.sortie()
    # vitrail des apothicaires, au-dessus du palier du grand escalier
    m=Mail('galerie','vitrail_escalier'); m.mur((4000,593),(4190,593),0); c=(4095-4000)*U; b=(c-1.15,c+1.15,2.75,4.6,1.15); m.archivolte('taille',b,.0,.2,.1,PIE,True); m.fond('vitrail',b,.05,(255,255,255),uv('vitrail_apothicaires'),255); m.boite('taille',c-1.45,c+1.45,2.6,2.75,0,.18,PIE); 
    for h in(3.4,4.05,4.7): m.boite('metal',c-1.15,c+1.15,h-.012,h+.012,.05,.075,NOIR,'hHD')
    return o+m.sortie()
def salle_actes(fens):
    """boiseries brunes à filets d'or, portraits, cheminée, tribune et lustres"""
    o=[]; m=Mail('hall','salle_actes'); X0,X1,Y0,Y1=3886.,4080.,1677.5,2144.; H=6.28; W=(X1-X0)*U; P=(Y1-Y0)*U
    def filet(m,u0,u1,h0,h1,d=.05): cadre(m,u0,u1,h0,h1,d,.022,.012)
    def lambris(m,u0,u1,portraits=True,k0=0):
        m.quad('bois',(u0,0,.045),(u1-u0,0,0),(0,H,0),BRUN)
        for h in(.12,1.28,1.36,4.62,4.72,5.3,5.42): m.boite('dore',u0,u1,h,h+.022,.045,.07,OR,'hHD',sub=3)
        m.boite('bois',u0,u1,1.28,1.38,.045,.1,BRUN,'hHD',sub=3); m.boite('bois',u0,u1,4.72,4.9,.045,.2,BRUN,'hHD',sub=3); m.boite('bois',u0,u1,5.42,H,.045,.3,BRUN,'hD',sub=3); n=max(1,round((u1-u0)/.92)); l=(u1-u0)/n
        for i in range(n):
            a=u0+l*i; filet(m,a+.1,a+l-.1,.25,1.15); filet(m,a+.1,a+l-.1,4.98,5.24)
            m.tour('dore',(a+l/2,5.82,.32),[(0,-.05),(.07,0),(0,.05)],OR,8)
            if portraits and l>.6:
                for j in range(3): w=min(.66,l-.2); q=(k0+i*3+j*5)%8; x=(q%4)/4; y=(q//4)/2; h0=1.58+j*1.02; toile(m,'actes_portraits',a+l/2-w/2,a+l/2+w/2,h0,h0+.8,.062,x0=x+.004,x1=x+.246,y0=y+.006,y1=y+.494); m.boite('bois',a+l/2-.2,a+l/2+.2,h0-.12,h0-.05,.045,.06,(30,24,34),'uUhHD'); m.boite('dore',a+l/2-.2,a+l/2+.2,h0-.125,h0-.12,.045,.062,OR,'D')
    # nord : porte et portrait de Nicolas Houël
    m.mur((X0,Y0),(X1,Y0),0); c=(3992-X0)*U; lambris(m,0,c-1.42); lambris(m,c+1.42,W,True,3); B=(c-.84,c+.84,0,2.36,0); m.paroi('bois',c-1.42,c+1.42,0,H,[B],.045,BRUN,.05); toile(m,'actes_porte',c-1.36,c+1.36,2.7,5.2,.055,x0=0,x1=1,y0=.0,y1=.645)
    cadre(m,c-.84,c+.84,-.05,2.36,.045,.09,.05); m.boite('dore',c-1.3,c+1.3,2.58,2.64,.045,.13,OR,'hHD'); m.boite('bois',c-1.42,c+1.42,5.42,H,.045,.3,BRUN,'hD')
    # côtés
    m.mur((X1,Y0),(X1,Y1),0); lambris(m,0,P)
    m.mur((X0,Y1),(X0,Y0),0); F=sorted(((Y1-a)*U,(Y1-b)*U) for b,a in fens); u=0
    for i,(a,b) in enumerate([*F,(P,P)]):
        if a-u>.3: lambris(m,u,a,a-u>.75,i*2)
        if b>a:
            for h0,h1 in((0,.92),(2.66,H)): m.quad('bois',(a,h0,.045),(b-a,0,0),(0,h1-h0,0),BRUN); 
            filet(m,a+.1,b-.1,2.95,4.5); cadre(m,a,b,.95,2.66,.045,.06,.04); m.boite('dore',a,b,.12,.142,.045,.07,OR,'hHD')
            for s in(a-.02,b-.2): m.boite('tissu',s,s+.22,.6,2.95,.1,.2,(20,48,38),'uUhHD')
        u=b
    # sud : la cheminée monumentale
    m.mur((X1,Y1),(X0,Y1),0); T=5.42; m.quad('tableau',(0,0,.05),(W,0,0),(0,T,0),(255,255,255),uv('actes_cheminee'),0,.6); m.boite('bois',0,W,T,H,.05,.3,BRUN,'hD'); m.boite('dore',0,W,T,T+.03,.05,.32,OR,'hHD')
    def rel(x0,y0,x1,y1,d):         # morceau d'image en relief
        u0,u1=W*x0,W*x1; h0,h1=T*(1-y1),T*(1-y0); m.quad('tableau',(u0,h0,d),(u1-u0,0,0),(0,h1-h0,0),(255,255,255),uv('actes_cheminee',x0,y0,x1,y1),0,.6); m.boite('bois',u0,u1,h0,h1,.05,d,BRUN,'uUhH')
    rel(.262,.175,.738,.86,.34); rel(.252,.83,.748,.875,.46); rel(.225,.175,.775,.215,.44)
    m.boite('pierre',W*.375,W*.625,.02,.98,.34,.36,(30,24,22),'D'); m.boite('pierre',W*.35,W*.375,0,1.02,.05,.42,(120,104,92)); m.boite('pierre',W*.625,W*.65,0,1.02,.05,.42,(120,104,92)); m.boite('pierre',W*.35,W*.65,1.02,1.16,.05,.42,(120,104,92)); m.boite('neon',W*.44,W*.56,.05,.12,.37,.39,(255,120,50),'D',60)
    # tribune d'acajou en arc
    R=4.6; A=[(W/2+R*math.sin(t),2.3+R*(1-math.cos(t))*-.55+1.25) for t in np.linspace(-.72,.72,8)]
    for (u0,d0),(u1,d1) in zip(A,A[1:]):
        L=math.hypot(u1-u0,d1-d0); q=Mail('hall','salle_actes'); q.L=m.L; a=(m.a*(u1-u0)+m.n*(d1-d0))/L; q.repere(m.O+m.a*u0+m.n*d0,a,np.cross([0,1.,0],a)*(-1 if np.dot(np.cross([0,1.,0],a),m.n)<0 else 1)); q.boite('bois',0,L,0,.98,-.04,.04,(140,62,36),sub=2); q.boite('bois',-.04,L+.04,.98,1.04,-.5,.12,(152,72,42)); q.boite('bois',.12,L-.12,.18,.84,.04,.06,(122,50,28),'uUhHD')
        for u in(.05,L-.05): q.tour('bois',(u,0,.09),[(.05,0),(.05,.06),(.036,.1),(.036,.86),(.05,.92),(.05,.98)],(128,52,30),8)
    for u,d in((W*.22,4.9),(W*.78,4.9),(W*.22,9.6),(W*.78,9.6),(W*.22,14.6),(W*.78,14.6)): lustre(m,u,3.35,d,H-.35)
    # plafond : poutres et solives brunes, filets d'or
    for k in range(6): d=P*(k+.0)/5; d=min(max(d,.2),P-.2); m.boite('bois',0,W,H-.42,H,d-.16,d+.16,BRUN,'hdD',sub=2); m.boite('dore',0,W,H-.43,H-.41,d-.17,d-.15,OR,'hd',sub=3); m.boite('dore',0,W,H-.43,H-.41,d+.15,d+.17,OR,'hD',sub=3)
    for k in range(22): u=W*(k+.5)/22; m.boite('bois',u-.06,u+.06,H-.2,H,0,P,(66,40,28),'huU',sub=4)
    return m.sortie()
def galerie_pots():
    """2e étage, côté cour : longues vitrines de chêne sous les fenêtres cintrées, grande porte de bois, vitrines de table"""
    y=2*H0; m=Mail('cour','galerie_pots'); XE=4185.; Y0,Y1=909.,1400.; L=m.mur((XE,Y0),(XE,Y1),y); H=3.43; h=2.02; pr=.46
    n=9; l=(L-.5)/n
    B=[(.25+l*(i+.5)-.62,.25+l*(i+.5)+.62,2.2,2.62,.6) for i in range(n)]; m.paroi('platre',0,L,0,H,B,.05,CREME,.05)
    for b in B: m.archivolte('platre',b,.05,.1,.05,CREME,True); m.fond('vitrail',b,.052,(255,255,255),uv('verre_jour'),150); m.croisee(b,.055,(120,90,64),3,4,'bois',.03)
    rg=np.random.default_rng(3); m.boite('bois',.2,L-.2,0,.16,.05,pr,CHENE,'HDuU'); m.boite('bois',.15,L-.15,h,h+.13,.05,pr+.07,CHENE); m.quad('platre',(.2,.16,.07),(L-.4,0,0),(0,h-.16,0),(226,214,170))
    for i in range(n+1): u=.25+l*i; m.boite('bois',u-.06,u+.06,.16,h,.05,pr,CHENE,'uUD')
    for j in range(4):
        z=.42+j*.41; m.boite('platre',.25,L-.25,z,z+.025,.07,pr-.06,(232,222,180),'hHD',sub=2)
        for i in range(n):
            a=.25+l*i+.14; q=0
            while a<.25+l*(i+1)-.1:
                s=rg.uniform(.9,1.25) if j<3 else .82
                if rg.random()<.86: pot(m,a+.02,.25+rg.uniform(-.03,.05),z+.025,s*(.85 if j else 1),int(rg.integers(0,4)),int(rg.integers(0,3)) if j<3 else 2)
                a+=rg.uniform(.15,.22)
    for i in range(n):          # châssis de fer et verre
        for k in range(1,4): u=.25+l*i+l*k/4; m.boite('metal',u-.011,u+.011,.18,h,pr-.03,pr-.01,NOIR,'uUD',sub=4)
        for z in(.2,1.1,h-.04): m.boite('metal',.31+l*i,.25+l*(i+1)-.06,z,z+.024,pr-.03,pr-.01,NOIR,'hHD',sub=4)
        m.quad('verre',(.31+l*i,.2,pr-.02),(l-.12,0,0),(0,h-.24,0),(228,242,255),None,40,3)
    for i in range(0,n): pot(m,.25+l*i+.05 if i else .5,.28,h+.13,1.55,i%4,1)
    # vitrines de table en fer noir, drap vert, et objets
    for i in range(6):
        u=2.2+i*2.9; d=1.75; a,b=u-.75,u+.75; e,f=d-.32,d+.32
        for x in(a,b):
            for z in(e,f): m.boite('metal',x-.018,x+.018,0,1.12,z-.018,z+.018,NOIR,'uUdD',sub=4)
        for z0 in(.3,.84,1.1):
            for z in(e,f): m.boite('metal',a,b,z0,z0+.03,z-.016,z+.016,NOIR,sub=4)
            for x in(a,b): m.boite('metal',x-.016,x+.016,z0,z0+.03,e,f,NOIR,sub=4)
        m.boite('tissu',a+.02,b-.02,.85,.88,e+.02,f-.02,(48,112,92)); m.quad('verre',(a,1.12,f),(b-a,0,0),(0,0,e-f),(228,242,255),None,40,3); m.quad('verre',(a,.88,f),(b-a,0,0),(0,.22,0),(228,242,255),None,40,3); m.quad('verre',(b,.88,e),(a-b,0,0),(0,.22,0),(228,242,255),None,40,3)
        for k in range(4): x=a+.2+k*.36; m.boite('livre' if False else 'platre',x-.1,x+.1,.88,.88+rg.uniform(.02,.06),d-.1,d+.1,[(206,190,150),(120,72,48),(226,220,200),(150,120,80)][k])
    m.tour('dore',(L-2.1,0,1.2),[(.3,0),(.3,.35),(.24,.42),(.27,.55),(.3,.75),(.2,.98),(.09,1.1),(.1,1.2),(.04,1.32),(0,1.36)],(150,84,54),16); m.tube('dore',[(L-2.1,1.2,1.2),(L-1.75,1.25,1.2),(L-1.45,.8,1.2)],.035,(150,84,54),7)       # alambic de cuivre
    # côté ouest : bustes, coupe au serpent ; portes de bois aux deux bouts
    o=m.sortie(); m=Mail('cour','galerie_pots_o'); m.mur((4055,1396),(4055,912),y)
    # bout nord : arc et imposte au-dessus de la vraie porte (4148)
    m.mur((4056,908.5),(4185,908.5),y); c=(4148-4056)*U; b=(c-.98,c+.98,0,2.36,.86); m.archivolte('platre',b,.0,.2,.09,CREME,True); q=(c-.98,c+.98,2.42,2.43,.8); m.fond('vitrail',q,.02,(255,255,255),uv('verre_jour'),130); m.croisee(q,.03,CHENE,6,3,'bois',.04); m.boite('bois',c-.98,c+.98,2.36,2.5,.0,.1,CHENE)
    for a,e in((c-.98,c-.83),(c+.83,c+.98)): m.boite('bois',a,e,0,2.36,0,.06,CHENE,'uUD')
    for u in(c-1.5,): m.boite('bois',u-.2,u+.2,0,1.1,.1,.5,CHENE); buste(m,u,.3,1.1)
    u=c-1.35; m.tube('metal',[(u-.2,2.75,.0),(u-.2,2.75,.5)],.012,NOIR,5); m.tour('metal',(u-.2,2.3,.5),[(0,0),(.1,.02),(.17,.09),(.18,.12),(0,.12)],NOIR,12); m.tube('metal',[(u-.2,2.75,.5),(u-.33,2.62,.5),(u-.3,2.45,.5),(u-.2,2.3,.5),(u-.16,2.15,.5),(u-.22,2.02,.5),(u-.18,1.92,.5)],.02,NOIR,6)
    return o+m.sortie()
def jardin():
    """allée centrale, rosiers sur obélisques, plates-bandes de plantes médicinales, serre de bois, banc au buste, laboratoire de botanique"""
    y=-H0; m=Mail('jardin','jardin_botanique'); rg=np.random.default_rng(8); m.repere((mx(1700),y,mz(1580)),(1,0,0),(0,0,1)); k=U; X=lambda q:(q-1700)*k; Z=lambda q:(q-1580)*k
    def feuillage(u,h,d,r,n,c,ph=None):
        P=[];T=[];N=[]
        for i in range(n):
            v=rg.normal(size=3); v/=np.linalg.norm(v); p=np.array([u,h,d])+v*r*np.array([1,.8,1])*rg.uniform(.35,1); a=rg.normal(size=3); a-=a@v*v; a/=np.linalg.norm(a)+1e-6; b=np.cross(v,a); s=.05+.05*rg.random(); j=len(P); P+=[p-a*s,p+b*s*1.6,p+a*s,p-b*s*.5]; N+=[v]*4; T+=[(j,j+1,j+2),(j,j+2,j+3)]
        m.tri('feuille',P,T,c,None,255,np.array(N))
    def obelisque(u,d,h=2.3):
        for a,b in((-1,-1),(1,-1),(1,1),(-1,1)): m.tube('bois',[(u+a*.3,0,d+b*.3),(u,h,d)],.018,(150,120,84),4)
        for z in(.5,1.,1.5): r=.3*(1-z/h); m.boite('bois',u-r,u+r,z,z+.03,d-r,d-r+.02,(150,120,84),'uUhHdD'); m.boite('bois',u-r,u+r,z,z+.03,d+r,d+r+.02,(150,120,84),'uUhHdD')
        feuillage(u,1.15,d,.62,46,(52,84,44)); feuillage(u,1.25,d,.6,22,(190,36,48))
    # allée : deux bandes de béton, herbe au milieu, de la serre au perron
    zc=Z(1590)
    for s in(-1,1): m.boite('beton',X(1330),X(2415),.0,.035,zc+s*.85-.3,zc+s*.85+.3,(178,176,168),'HuUdD',sub=3)
    for x in range(1420,2400,150):
        for s in(-1,1): obelisque(X(x),zc+s*2.1)
    # plates-bandes devant la formation continue, bordées de tuiles, étiquettes
    a=math.atan2(2235-1700,1770-1390); ca,sa=math.cos(a),math.sin(a); C=[(150,60,110),(210,180,60),(120,90,160),(230,230,220),(200,90,40)]; O=(1500.,1745.)
    for i in range(6):
        for j in range(3):
            px_,py_=O[0]+ca*(i*92+20)+sa*(j*50+38),O[1]+sa*(i*92+20)-ca*(j*50+38); q=Mail('jardin','plates_bandes'); q.L=m.L; q.repere((mx(px_),y,mz(py_)),(ca,0,sa),(-sa,0,ca)); L=3.3;W=1.25
            q.boite('terre',0,L,-.02,.09,0,W,(84,62,46),'H',sub=1.6)
            for d0,d1 in((-.04,0),(W,W+.04)): q.boite('terre',0,L,-.02,.15,d0,d1,(166,92,62),sub=3)
            for u0,u1 in((-.04,0),(L,L+.04)): q.boite('terre',u0,u1,-.02,.15,0,W,(166,92,62),sub=3)
            sv=m.L; m2=m; 
            for u in np.arange(.3,L,.55):
                for d in(.33,.92):
                    w=q.W([(u,0,d)])[0]; l=(w-m.O); r=rg.uniform(.1,.22); h=rg.uniform(.12,.4); feuillage(l@m.a,.1+h*.7,l@m.n,r+h*.3,11,[(60,96,48),(84,110,52),(96,104,70),(52,80,56)][rg.integers(4)]); 
                    if rg.random()<.45: feuillage(l@m.a,.15+h,l@m.n,r,5,C[rg.integers(5)])
                    if rg.random()<.6: q.boite('metal',u+.12,u+.13,.05,.3,d+.12,d+.13,(150,150,150),'uUdD'); q.boite('plast',u+.06,u+.19,.27,.35,d+.125,d+.135,(240,240,236),'dDH')
    # banc de pierre courbe et buste
    u0,d0=X(2230),Z(1770)
    for i in range(9): t=-1.0+i*.25; m.boite('pierre',u0+2.0*math.sin(t)-.27,u0+2.0*math.sin(t)+.27,0,.46,d0+2.0*math.cos(t)-.27,d0+2.0*math.cos(t)+.27,PIE)
    m.boite('pierre',u0-.42,u0+.42,0,1.75,d0-.42,d0+.42,PIE,sub=.9); m.boite('pierre',u0-.5,u0+.5,1.75,1.87,d0-.5,d0+.5,PIE); buste(m,u0,d0,1.87,(92,128,110),'marbre',1.25)
    # longue serre basse à claies de bois, au sud des serres vitrées
    a0,a1,b0,b1=X(1330),X(1900),Z(1640),Z(1672)
    m.boite('beton',a0,a1,0,.55,b0,b1,(180,176,164),'uUdDH',sub=2); n=int((a1-a0)/.16)
    for i in range(n): u=a0+.16*i; m.tri('bois',[(u,.55,b0),(u+.1,.55,b0),(u+.1,1.5,(b0+b1)/2),(u,1.5,(b0+b1)/2)],[(0,1,2),(0,2,3)],(164,140,108)); m.tri('bois',[(u,.55,b1),(u+.1,.55,b1),(u+.1,1.5,(b0+b1)/2),(u,1.5,(b0+b1)/2)],[(0,1,2),(0,2,3)],(164,140,108))
    m.boite('bois',a0,a1,1.48,1.54,(b0+b1)/2-.04,(b0+b1)/2+.04,(140,116,86),sub=3)
    return m.sortie()
def botanique(K):
    """formation continue : bâtiment de brique sous un toit de tuiles, entrée à fenêtre en saillie et enseigne de mosaïque"""
    from shapely.ops import unary_union
    from shapely.geometry import Polygon
    A=unary_union([p['g'].buffer(9,join_style=2) for p in K['PO'] if p['l']=='ssol1' and p['g'].centroid.x<1800 and p['g'].centroid.y>1660 and p['t'] not in('outdoor','stairwell')]); R=np.array(A.minimum_rotated_rectangle.exterior.coords)[:4]
    if np.linalg.norm(R[1]-R[0])<np.linalg.norm(R[2]-R[1]): R=np.roll(R,-1,0)
    y=K['TOITB']; m=Mail('jardin','toit_botanique'); L=m.mur(tuple(R[0]),tuple(R[1]),y); W=np.linalg.norm(R[2]-R[1])*U; s=1 if np.dot((mx(R[2][0])-mx(R[1][0]),mz(R[2][1])-mz(R[1][1])),(m.n[0],m.n[2]))>0 else -1; H=2.7; e=.45; T=(196,104,74)
    c=W/2*s; b0=-e*s; b1=W*s+e*s; k=.9*H
    P=[(-e,0,b0),(L+e,0,b0),(L-k,H,c),(k,H,c),(-e,0,b1),(L+e,0,b1)]; F=[(0,1,2),(0,2,3),(5,4,3),(5,3,2),(4,0,3),(1,5,2)]; F=F if s<0 else [f[::-1] for f in F]
    n=14
    for q0,q1,q2,q3 in(((-e,0,b0),(L+e,0,b0),(L-k,H,c),(k,H,c)),((L+e,0,b1),(-e,0,b1),(k,H,c),(L-k,H,c))):
        q=[np.array(v,float) for v in(q0,q1,q2,q3)]
        for i in range(n):
            a,b=q[0]+(q[1]-q[0])*i/n,q[0]+(q[1]-q[0])*(i+1)/n; c0,c1=q[3]+(q[2]-q[3])*i/n,q[3]+(q[2]-q[3])*(i+1)/n; l0,l1=np.linalg.norm(q[1]-q[0])*i/n,np.linalg.norm(q[1]-q[0])*(i+1)/n; g=math.hypot(H,W/2); m.tri('toit',[a,b,c1,c0],[(0,1,2),(0,2,3)],T,[(l0*.8,0),(l1*.8,0),(l1*.8,g*.8),(l0*.8,g*.8)])
    for f in((4,0,3),(1,5,2)): m.tri('toit',[P[i] for i in f],[(0,1,2)],T,[(0,0),(W*.8,0),(W*.4,2)])
    m.boite('taille',-e,L+e,-.16,.0,min(b0,b1),max(b0,b1),(226,206,176),sub=3)
    for u in(L*.25,L*.75): m.boite('taille',u-.35,u+.35,H-1.,H+.7,c-.3,c+.3,(176,96,74)); m.boite('taille',u-.42,u+.42,H+.7,H+.82,c-.37,c+.37,PIE)
    # enseigne et fenêtre en saillie, face au jardin, près de la porte (1530,1885)
    q=Mail('jardin','enseigne_botanique'); a=np.array([R[1][0]-R[0][0],R[1][1]-R[0][1]]); a/=np.linalg.norm(a); a=a if a[1]>0 else -a; J=np.array([a[1],-a[0]]); Pt=np.array([1567.,1950.]); Q0=max(((np.dot(r,J)) for r in R)); Pt=Pt+J*(Q0-np.dot(Pt,J)); q.repere((mx(Pt[0]),-H0,mz(Pt[1])),(-a[0],0,-a[1]),(J[0],0,J[1])); toile(q,'insc_botanique',-1.5,1.5,2.75,3.4,.14); cadre(q,-1.5,1.5,2.75,3.4,.05,.08,.12,(226,206,176),'taille')
    return m.sortie()+q.sortie()
def rampes_gromaire():
    """garde-corps des escaliers jumeaux : limons de pierre, barreaux de fer, main courante de bois"""
    m=Mail('gromaire','rampes_gromaire'); m.repere((mx(3018),0,0),(-1,0,0),(0,0,1)); L=108*U; H=H0
    for y in(1461.5,1514.5,1623.5,1676.5):
        d=mz(y); f=lambda u:H*u/L; n=16
        m.tube('bois',[(-.1,.98,d),(.0,1.0,d),(L,H+1.0,d),(L+.3,H+1.0,d)],.035,(120,66,38),7)
        for i in range(n+1): u=L*i/n; m.tube('metal',[(u,f(u)+.05,d),(u,f(u)+.98,d)],.013,NOIR,5)
        m.tube('metal',[(0,.16,d),(L,H+.16,d)],.014,NOIR,5)
        m.tour('taille',(-.12,0,d),[(.17,0),(.17,.1),(.13,.14),(.13,.92),(.18,.98),(.18,1.06),(.1,1.16),(0,1.2)],PIE,10)
    return m.sortie()
def lieux(K):
    f=[]
    for w in K['FENP']:
        if w[1] in(592,): c=w[2][2]/U+OZ; f.append((c-w[4]/U/2,c+w[4]/U/2))
    M=[]
    for g in(galerie_nord,galeries_cour,hall_etudiants,escaliers,lambda:salle_actes(f),galerie_pots,jardin,rampes_gromaire,lambda:botanique(K)): r=g(); M+=r; print('  photo',r[0]['nom'],sum(len(d['i']) for d in r))
    return M
