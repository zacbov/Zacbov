# limite de la faculté sur la rue d'Assas : grille sur muret, long portail au bout de la rampe, chaussée et immeubles d'en face
import numpy as np, math
from heros import *
from maille import Mail
from shapely.geometry import LineString
A_,B_,C_=(392.,474.),(1118.,1546.),(1266.,1762.)      # grille de A à B, portail de B à C (pixels du plan)
Y=-3.8125; FER=(46,52,50); PIE=(255,249,236)
def grille(m,L,portes=(),bas=.55,haut=2.9,pas=.155):
    n=max(1,round(L/6.)); 
    m.boite('pierre',0,L,-.2,bas,-.17,.17,PIE,'dDH',sub=2.2); m.boite('pierre',0,L,bas,bas+.08,-.21,.21,PIE,'dDHh',sub=2.2)
    for k in range(n+1): u=L*k/n; m.boite('pierre',u-.27,u+.27,-.2,3.05,-.27,.27,PIE,sub=1.6); m.boite('pierre',u-.34,u+.34,3.05,3.19,-.34,.34,PIE); m.tour('pierre',(u,3.19,0),[(.05,0),(.16,.06),(.2,.2),(.15,.33),(0,.39)],PIE,8)
    for h in(bas+.2,haut-.35): m.boite('metal',0,L,h,h+.05,-.02,.02,FER,'dDHh',sub=3)
    for k in range(int(L/pas)):
        u=(k+.5)*pas
        if min(abs(u-L*j/n) for j in range(n+1))<.3: continue
        m.boite('metal',u-.012,u+.012,bas+.08,haut,-.012,.012,FER,'uUdD',sub=9); m.tri('metal',[(u-.03,haut,0),(u+.03,haut,0),(u,haut+.16,0),(u-.03,haut,0),(u+.03,haut,0),(u,haut+.16,0)],[(0,1,2),(4,3,5)],(150,120,60))
def portail(m,L):
    for u,w in((0,.42),(L,.42),(L*.80,.3)): m.boite('pierre',u-w,u+w,-.3,3.5,-w,w,PIE,sub=1.6); m.boite('pierre',u-w-.08,u+w+.08,3.5,3.7,-w-.08,w+.08,PIE); m.tour('pierre',(u,3.7,0),[(.08,0),(.24,.1),(.28,.28),(.2,.45),(0,.55)],PIE,10)
    V=[(.42,L*.40),(L*.40,L*.80-.3),(L*.80+.3,L-.42)]
    for i,(a,b) in enumerate(V):
        a+=.03;b-=.03; h=lambda u: 2.75+(.35*math.sin(math.pi*min(1,max(0,(u-.42)/(L*.8-.72)))) if i<2 else 0)
        m.boite('metal',a,b,.06,1.15,-.025,.025,(38,60,52),sub=1.5)
        for q in(.06,1.12,2.2): m.boite('metal',a,b,q,q+.07,-.045,.045,FER,'dDHh',sub=2)
        for q in(a,b-.08): m.boite('metal',q,q+.08,0,h(q),-.045,.045,FER,sub=4)
        n=max(2,round((b-a)/.13))
        for k in range(1,n): u=a+(b-a)*k/n; m.boite('metal',u-.013,u+.013,1.15,h(u),-.013,.013,FER,'uUdD',sub=9); m.tri('metal',[(u-.032,h(u),0),(u+.032,h(u),0),(u,h(u)+.17,0),(u-.032,h(u),0),(u+.032,h(u),0),(u,h(u)+.17,0)],[(0,1,2),(4,3,5)],(150,120,60))
        for k in range(1,4): u=a+(b-a)*k/4; m.boite('metal',u-.2,u+.2,.3,.95,.025,.04,(52,78,68),'uUhHD')       # caissons de tôle
    m.boite('metal',L*.4-.5,L*.4+.5,1.28,1.36,.05,.11,(160,150,120)); m.boite('metal',L*.4-.09,L*.4+.09,1.2,1.46,.06,.13,(70,60,40))           # barre et cadenas
def ajoute(M,RUE):
    d=np.array([C_[0]-A_[0],C_[1]-A_[1]]); Lr=np.linalg.norm(d); d/=Lr; nj=np.array([d[1],-d[0]])       # nj : vers le jardin
    m=Mail('jardin','rue'); grille(m,m.mur(B_,A_,Y)); portail(m,m.mur(C_,B_,Y))
    # chaussée, trottoirs
    q=np.array(A_)-d*700; e=np.array(C_)+d*1300; m.mur(tuple(e),tuple(q),Y); L=np.hypot(*(e-q))*U
    m.quad('beton',(0,-.02,-.2),(L,0,0),(0,0,-2.6),(150,148,142),sub=5); m.quad('beton',(0,-.14,-2.8),(L,0,0),(0,.12,0),(165,163,156),sub=5); m.quad('beton',(0,-.15,-2.8),(L,0,0),(0,0,-8.),(62,62,66),sub=5); m.quad('beton',(0,-.15,-10.8),(L,0,0),(0,.13,0),(165,163,156),sub=5); m.quad('beton',(0,-.02,-10.8),(L,0,0),(0,0,-3.6),(150,148,142),sub=5)
    M+=m.sortie()
    # immeubles d'en face : la rangée retirée du jardin, tournée parallèlement à la rue
    th=math.atan2(nj[1],nj[0]); c,s=math.cos(th),math.sin(th); mid=(np.array(A_)+np.array(C_))/2-nj*(14.3/U)
    for r in RUE:
        for k in(-1.03,0.,1.03):
            p=r['p'].copy(); p[:,1]=np.where(p[:,1]<0,p[:,1]*3.8125/3.3-.03,p[:,1]); x=px(p[:,0])-1262; y=py(p[:,2])-1695+k*1190; X=mid[0]+c*x-s*y; Z=mid[1]+s*x+c*y; p[:,0]=mx(X);p[:,2]=mz(Z); n=r['nr'].copy(); n[:,0],n[:,2]=c*r['nr'][:,0]-s*r['nr'][:,2],s*r['nr'][:,0]+c*r['nr'][:,2]
            M.append(dict(r,p=p,nr=n,zone='loin',nom=r['nom']+f'_rue{k:.0f}'))
