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
# baie du restaurant universitaire vers la terrasse : le plan montre un mur (deux fenêtres)
refend('rdc',(2694,943),(2604,943),3.6,[(12,38,1.0,2.5,'fen'),(52,78,1.0,2.5,'fen')],PI,MU,5,piece('rdc',2700,1100),piece('rdc',2700,1100))
# grande baie de la bibliothèque d'où partait le câble
refend('e4',(4562,903),(4663,903),3.75,[(10,34,.9,2.8,'fen'),(38,63,.9,2.8,'fen'),(67,91,.9,2.8,'fen')],PI,MU,5,piece('e4',4600,800),piece('e4',4600,800))
def portes_de(l,x,y,r=40): return [d for d in DR if d['l']==l and math.hypot(d['ax'][0]-x,d['ax'][1]-y)<r]
def ferme(l,a,b,h,mi,me,doors,ep=5.):
    L=math.hypot(b[0]-a[0],b[1]-a[1]); ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; T=[]
    for d in doors: t=(d['ax'][0]-a[0])*ux+(d['ax'][1]-a[1])*uy; T.append((t-d['ax'][4]/2,t+d['ax'][4]/2,0,d['h'],'porte'))
    refend(l,a,b,h,T,mi,me,ep,piece(l,(a[0]+b[0])/2-uy*20,(a[1]+b[1])/2+ux*20),piece(l,(a[0]+b[0])/2+uy*20,(a[1]+b[1])/2-ux*20))
dd=[d for d in portes_de('rdc',4824,853) if d['ax'][4]>40]; ferme('rdc',(4824,896),(4824,806),4.75,PI,BO,dd)
ferme('rdc',(2585,1628),(2585,1514),3.0,MU,PI,[d for d in portes_de('rdc',2584,1572,60)])
dh=[d for d in portes_de('rdc',4095,1572,12)]; ferme('rdc',(4095,1534),(4095,1618),4.9,BO,BO,dh)
ferme('rdc',(3541,808),(3541,896),3.05,BO,BO,portes_de('rdc',3534,852,14))
refend('rdc',(4814,903),(4716,903),4.75,[],PI,PI,5,piece('rdc',4760,860),piece('rdc',4760,860))      # bout de la galerie nord : plein sur le plan
ferme('rdc',(2808,1434),(2808,1267),3.25,MU,MU,portes_de('rdc',2806,1333,46),6.)      # mur du CROUS vers la galerie Gromaire : la course l'avait ouvert, le plan y met deux portes
# doublons de portes au même endroit
vus=[];keep=[]
for v in sorted(VANT,key=lambda v:-v['L']):
    if any(w['l']==v['l'] and math.hypot(w['m'][0]-v['m'][0],w['m'][2]-v['m'][2])<.55 for w in vus): continue
    vus.append(v); keep.append(v)
print('vantaux uniques',len(keep),'/',len(VANT)); VANT[:]=keep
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
    if l=='ssol1': g=g.difference(AILE).difference(CAG)
    # une face par pièce du plan, pour savoir à quel lieu elle appartient
    D.plat(g,y,True,m,(255,255,255),q,-2,l,px=.2 if t in('int','carrel','parquet') else .4,dalle=14 if t in('int','carrel','parquet') else 30)
# palier du perron entre les deux escaliers du jardin
boxpx(2424,1548,2430,1596,-.32,1.0,PIERRE,(232,224,206),-2,'rdc')
for e in polys(box(3195,715,3370,822).difference(unary_union([p['g'] for p in PO if p['l']=='rdc' and not p['ext']]).buffer(2))): D.plat(e,-.004,True,HERBE,(255,255,255),1,-2,'rdc',px=.4)
AE=unary_union([p['g'] for p in P if p['l']=='ssol1' and p['g'].centroid.x<2200 and p['g'].centroid.y>1640 and p['t'] not in('outdoor','stairwell')])
for e in polys(AE.buffer(26,join_style=2).difference(AE.buffer(1.5,join_style=2)).intersection(box(1258,1640,2563,2540))): D.plat(e,-H0-.006,True,GRAVIER,(255,255,255),1,-2,'ssol1',px=.4)
for l_,x0,y0,x1,y1 in(('rdc',3356,556,3532,568),): boxpx(x0,y0,x1,y1,ALT[l_]-.05,ALT[l_]-.004,TERR,(255,255,255),piece(l_,(x0+x1)/2,y0-20),l_,'Y')
print('faces',len(D.F),'cartes',len(D.C)); print('texels',round(sum((math.ceil(c[3]/c[5])+2)*(math.ceil(c[4]/c[5])+2) for c in D.C)/1e6,2),'M')
if __name__=='__main__':
    pickle.dump(dict(D=D,VANT=VANT,FENP=FENP,PLACES=PLACES,COUPES=COUPES,PO=PO,DR=DR,SHELL=SHELL,AMPH=AMPH,HM=HM),open('bat3.pkl','wb'))
