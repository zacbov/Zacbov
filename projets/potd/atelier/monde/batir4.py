# fermetures des ouvertures de la course, sols de l'ancien décor
from batir3 import *
def refend(l,a,b,h,trous,mi,me,ep=5.,zi=0,ze=0,y0=0):
    """mur à deux faces de a vers b (plan) ; face intérieure du côté gauche ; trous : (t0,t1,bas,haut,'fen'|'porte')"""
    L=math.hypot(b[0]-a[0],b[1]-a[1]); ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; y=ALT[l]+y0; u=np.array([ux,0,uy]); n=np.array([-uy,0,ux]); O=np.array([mx(a[0]),y,mz(a[1])])
    for s,(m,te,q),z in((1,mi,zi),(-1,me,ze)):
        c=D.carte(O+n*s*ep/2*U+(0 if s>0 else u*L*U),u*s,(0,1,0),L*U,h); r=(m,te,q,z,l); T=sorted([(t0,t1,p,k) for t0,t1,p,k,_ in trous] if s>0 else [(L-t1,L-t0,p,k) for t0,t1,p,k,_ in trous]); t=0
        for t0,t1,p,k in T: D.quad(c,t*U,t0*U,0,h,*r); D.quad(c,t0*U,t1*U,0,p,*r); D.quad(c,t0*U,t1*U,k,h,*r); t=t1
        D.quad(c,t*U,L*U,0,h,*r)
    for t0,t1,p,k,ty in trous:
        E=ep*U; r=(PLAF,(196,190,172),0,zi,l); D.rect(O+u*t0*U+n*E/2+[0,p,0],-n,(0,1,0),E,k-p,*r); D.rect(O+u*t1*U-n*E/2+[0,p,0],n,(0,1,0),E,k-p,*r); D.rect(O+u*t0*U-n*E/2+[0,k,0],u,n,(t1-t0)*U,E,*r)
        if p>.01: D.rect(O+u*t0*U+n*E/2+[0,p,0],u,-n,(t1-t0)*U,E,*r)
        if ty=='fen': FENP.append((dict(l=l,L=t1-t0,n=(-uy,ux)),zi,O+u*(t0+t1)/2*U+[0,p,0],u,(t1-t0)*U,k-p))
def piece(l,x,y): return next((p['i'] for p in PO if p['l']==l and p['g'].buffer(3).contains(Point(x,y))),0)
I_=lambda m,te,q=0:(m,te,q)
MU=I_(MUR,(208,202,186),1); PI=I_(PIERRE,(232,224,206),0); BO=I_(BOIS,(120,82,52),0)
# sols de l'ancien décor
TY={'int':(TERR,1),'ext':(GRAVIER,1),'carrel':(CARSOL,1),'parquet':(PARQ,1),'gazon':(HERBE,1),'eau':(VITRE,1)}
RETS={'rdc':RET+[(2300,1400,2584,1720),(1960,900,2050,1100),(4094,2236,4860,2300)],'e4':[(3990,590,4200,905)],'ssol1':[]}
AILE=unary_union([p['g'].buffer(6.5,join_style=2) for p in P if p['l'] in('ssol1',) and p['g'].centroid.x<2200 and p['g'].centroid.y>1640 and p['t'] not in('outdoor','stairwell')])
gs=defaultdict(list)
for s in INF['sols']:
    if s[0] not in TY or abs(s[5]-s[6])>.01: continue
    l,y=('rdc',s[5]) if abs(s[5])<.1 else ('e4',s[5]) if abs(s[5]-15.25)<.01 else ('ssol1',s[5]*H0/3.3) if s[5]<-3 else (None,0)
    if l is None: continue
    g=box(*s[1:5])
    for e in RETS[l]: g=g.difference(box(*e))
    gs[(s[0],l,round(y,3))].append(g)
CAG=unary_union([box(c['x'],c['y'],c['x']+c['w'],c['y']+c['h']) for k,c in CAGES.items() if k in('stJP','stJN','stJS')]+[box(2424,1548,2502,1596)])
for (t,l,y),g in gs.items():
    g=unary_union(g).buffer(.6,join_style=2).buffer(-.6,join_style=2); m,q=TY[t]
    if l=='ssol1': g=g.difference(Polygon([A_,(A_[0],2700),(2300,2700),(C_[0]+(C_[0]-A_[0])*.62,C_[1]+(C_[1]-A_[1])*.62)]))
    if l=='ssol1': g=g.difference(AILE).difference(CAG).difference(RAMPE_P)
    # une face par pièce du plan, pour savoir à quel lieu elle appartient
    D.plat(g,y,True,m,(255,255,255),q,-2,l,px=.2 if t in('int','carrel','parquet') else .4,dalle=14 if t in('int','carrel','parquet') else 30)
# palier du perron entre les deux escaliers du jardin
boxpx(2424,1548,2430,1596,-.32,1.0,PIERRE,(232,224,206),-2,'rdc')
for e in polys(box(3195,715,3370,822).difference(unary_union([p['g'] for p in PO if p['l']=='rdc' and not p['ext']]).buffer(2))): D.plat(e,-.004,True,HERBE,(255,255,255),1,-2,'rdc',px=.4)
AE=unary_union([p['g'] for p in P if p['l']=='ssol1' and p['g'].centroid.x<2200 and p['g'].centroid.y>1640 and p['t'] not in('outdoor','stairwell')])
for e in polys(AE.buffer(26,join_style=2).difference(AE.buffer(1.5,join_style=2)).intersection(box(1258,1640,2563,2540)).intersection(unary_union([p['g'] for p in PO if p['l']=='ssol1' and p['t']=='outdoor']).buffer(4))): D.plat(e,-H0-.006,True,GRAVIER,(255,255,255),1,-2,'ssol1',px=.4)
for l_,x0,y0,x1,y1 in(('rdc',3356,556,3532,568),): boxpx(x0,y0,x1,y1,ALT[l_]-.05,ALT[l_]-.004,TERR,(255,255,255),piece(l_,(x0+x1)/2,y0-20),l_,'Y')
# mur d'enceinte : le plan arrête le jardin sur une limite que rien ne fermait
D.plat(RUE_.buffer(46,cap_style=2).intersection(box(300,400,1330,1800)).difference(RAMPE_P.buffer(-1)),-H0-.012,True,BITUME,(255,255,255),0,-2,'ssol1',px=.5)
JG=unary_union([p['g'] for p in P if p['l']=='ssol1' and p['g'].centroid.x<2560 and (p['t']=='outdoor' or 'pompiers' in p['n'])]).buffer(3,join_style=2); BAT=unary_union([FAC['ssol1'],FAC['rdc']]+[p['g'] for p in P if p['l'] in('ssol1','rdc') and p['t'] in('stair','stairwell')]).buffer(9)
ENC=0
for q in polys(JG):
    for e in [orient(q.simplify(.8),1.0).exterior]:
        lg=LineString(e.coords).difference(BAT)
        for sg in (lg.geoms if hasattr(lg,'geoms') else [lg]):
            cs=list(sg.coords)
            for a,b in zip(cs,cs[1:]):
                L=math.hypot(b[0]-a[0],b[1]-a[1])
                if L<4 or RUE_.distance(Point((a[0]+b[0])/2,(a[1]+b[1])/2))<34: continue
                ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; ENC+=L*U; g=LineString([a,b]).buffer(4,cap_style=3,join_style=2); y=ALT['ssol1']; h=2.9
                for f_,s_ in((1,1),(-1,-1)):
                    n=(-uy*s_,ux*s_); p0,p1=(a,b) if s_>0 else (b,a); D.rect((mx(p0[0]+n[0]*4),y-.3,mz(p0[1]+n[1]*4)),((p1[0]-p0[0])/L,0,(p1[1]-p0[1])/L),(0,1,0),L*U,h+.3,PIERRE,(206,198,182),0,-1,'ssol1',px=.5)
                D.plat(g,y+h,True,PIERRE,(196,190,176),0,-1,'ssol1',px=.5)
print("mur d'enceinte",round(ENC),'m')
from corrige import corrige; corrige(D,FENP,VANT,PO,HM,SHELL)
print('faces',len(D.F),'cartes',len(D.C)); print('texels',round(sum((math.ceil(c[3]/c[5])+2)*(math.ceil(c[4]/c[5])+2) for c in D.C)/1e6,2),'M')
if __name__=='__main__':
    pickle.dump({l:[(q['ax'],q['c'],q['d']) for q in v] for l,v in LIBRE.items()},open('libre.pkl','wb')); pickle.dump(dict(D=D,VANT=VANT,FENP=FENP,PLACES=PLACES,COUPES=COUPES,PO=PO,DR=DR,SHELL=SHELL,AMPH=AMPH,HM=HM,TOITB=__import__('corrige').TOITB),open('bat3.pkl','wb'))
