# corrections d'après les photos : ce que le plan dessine en trop est retiré ici, en un seul endroit facile à relire
import numpy as np
from base import *
TOITB=0.
# (niveau, x0,y0,x1,y1, bas,haut) en pixels du plan et mètres : les murs neufs entièrement compris dedans disparaissent
RETIRE=[
 ('rdc',4190,888,4226,2240,.02,9),        # piliers du plan sous les arcades ouest : ceux de l'ancien décor, relevés sur photo, suffisent
 ('rdc',4190,884,4820,926,.02,9),         # aile nord de la cour : la façade à alcôves est déjà là
 ('rdc',4190,2226,4830,2262,.02,9),       # aile sud de la cour
 ('rdc',3600,884,4093,907,.02,9),         # galerie nord : remplacé par le mur aux portes blanches (photo P1210036)
 ('rdc',4207,2255,4814,2270,.02,2.9),
 ('rdc',3360,786,3426,822,.0,9),('rdc',3470,786,3538,820,.0,9),('rdc',3405,905,3475,920,.0,9),      # hall des étudiants : massifs lus comme des murs, ce sont des colonnes
 ('rdc',3992.5,805,4001.5,838,.02,9),      # bout de mur seul entre la galerie nord et la cabine téléphonique
 ('rdc',3342,958,3398,996,.02,9),         # passage du hall vers le couloir de l'amphithéâtre Moissan
 ('rdc',2886,1435,3052,1524,.0,9,'murs'),('rdc',2886,1606,3052,1690,.0,9,'murs'),      # escaliers jumeaux : murs d'échiffre qui les enfermaient
 ('e2',4180,907,4191.4,1404,.0,9,'dedans'),          # galerie des pots : mur des vitrines, refait d'après la photo
]
FENETRES=[('e2',4170,905,4200,1404)]                        # fenêtres remplacées
PORTES=[('rdc',3920,2148),('rdc',4064,2148),('rdc',3650,897),('rdc',3746,900),('rdc',4028,912)]       # fausses portes recouvertes par un décor
def corrige(D,FENP,VANT,PO,HM,SHELL):
    n=len(D.F); G=[]
    for f in D.F:
        v=f[1]; x,z=v[:,0]/U+OX,v[:,2]/U+OZ; ho=v[:,1].max()-v[:,1].min()<.02
        y=v[:,1]-ALT.get(f[7],0); k=any(f[7]==l and x.min()>x0 and x.max()<x1 and z.min()>y0 and z.max()<y1 and (not ho or y.min()>.05) for l,x0,y0,x1,y1,b,h,*q in RETIRE if not q or (f[6]>=0 if q[0]=='dedans' else f[3] in(MUR,PLAF) and tuple(f[4])!=(200,196,182)))
        if not k: G.append(f)
    k=[i for i,(f,z,O_,u,w,h) in enumerate(FENP) if any(f['l']==l and x0<O_[0]/U+OX<x1 and y0<O_[2]/U+OZ<y1 for l,x0,y0,x1,y1 in FENETRES)]
    for i in k[::-1]: del FENP[i]
    k=[i for i,v in enumerate(VANT) if any(v['l']==l and abs(v['m'][0]/U+OX-x)<5 and abs(v['m'][2]/U+OZ-y)<5 for l,x,y in PORTES)]; print('fenêtres remplacées, portes recouvertes',len(k))
    for i in k[::-1]: del VANT[i]
    # la galerie sud débordait sous les alcôves : sols et plafonds coupés au nu du mur
    from shapely.geometry import box as bx
    from shapely.ops import unary_union
    for i in range(len(G)-1,-1,-1):
        f=G[i]; v=f[1]
        if f[7]!='rdc' or v[:,1].max()-v[:,1].min()>.02: continue
        x,z=v[:,0]/U+OX,v[:,2]/U+OZ
        if x.max()<4207 or x.min()>4830 or z.min()>2256 or z.max()<2230 or z.max()>2700 or x.max()-x.min()<1: continue
        g=unary_union([Polygon(np.c_[x,z][t]).buffer(.01) for t in f[2]]); r=g.difference(bx(4207,2150,4830,2256))
        if g.area-r.area<5 or f[6]<0: continue
        haut=np.cross(v[f[2][0][1]]-v[f[2][0][0]],v[f[2][0][2]]-v[f[2][0][0]])[1]>0; n0=len(D.F); y=float(v[0,1]); D.F.append(None); D.F.pop()
        for e in polys(r): D.tri(e,y,haut,*f[3:])
        N=D.F[n0:]; del D.F[n0:]; G[i:i+1]=N
    # aile de la formation continue : brique rouge (photo fac_automne)
    A=unary_union([p['g'].buffer(14,join_style=2) for p in PO if p['l']=='ssol1' and p['g'].centroid.x<1800 and p['g'].centroid.y>1660 and p['t'] not in('outdoor','stairwell')]).buffer(6); top=-9.; A=unary_union([A]+[q.buffer(8) for l in('ssol1','entresol') if l in SHELL for q in polys(SHELL[l]) if q.centroid.x<2200 and q.centroid.y>1640])
    for i,f in enumerate(G):
        if f[6]!=-1 or f[7] not in('ssol1','rdc','entresol'): continue
        c=f[1].mean(0)
        if A.contains(Point(c[0]/U+OX,c[2]/U+OZ)):
            top=max(top,float(f[1][:,1].max()))
            if f[3]==PIERRE and tuple(f[4])==(232,224,206): G[i]=(*f[:4],(178,92,70),*f[5:])
    D.F[:]=G; print('haut de la formation continue',top); global TOITB; TOITB=top; print('faces retirées',n-len(G))
