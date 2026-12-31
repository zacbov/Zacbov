# Circuit « Faculté, rez-de-chaussée » : coordonnées, zone roulable, hauteurs, trajectoire
import numpy as np, json, math
from PIL import Image,ImageDraw
from scipy import ndimage as nd
U=.0443                                                             # mètres par pixel du plan 3D
OX,OZ=3000.,1500.
mx=lambda x:(x-OX)*U
mz=lambda y:(y-OZ)*U
H1=-3.3                                                             # jardin bas
LIEUX=dict(
 hall=[(3328,1527),(4048,1527),(4058,1539),(4066,1539),(4066,1630),(4058,1630),(4052,1625),(3328,1625)], baieE=[(4056,1539),(4110,1539),(4110,1630),(4056,1630)],
 gromE=[(3030,1517),(3047,1517),(3071,1490),(3100,1485.5),(3130,1481.5),(3160,1477.5),(3333,1479),(3333,1666),(3160,1666),(3130,1660),(3100,1652.5),(3071,1645),(3047,1607),(3030,1607)], gromM=[(2878,1517),(3036,1517),(3036,1607),(2878,1607)], gromO=[(2590,1494),(2885,1494),(2885,1638),(2590,1638)],
 baieO=[(2565,1517),(2600,1517),(2600,1625),(2565,1625)], perron=[(2446,1522),(2572,1522),(2572,1618),(2446,1618)], rampe1=[(2100,1530),(2450,1530),(2450,1610),(2100,1610)],
 jardin=[(2136,1504),(2106,1525),(2106,1614),(2134,1635),(1965,1636),(1948,1612),(1945,1540),(1945,1335),(1968,1290),(2030,1290),(2030,1378),(2040,1384),(2070,1448)], rampe2=[(1976,1075),(2032,1075),(2032,1296),(1976,1296)], passerelle=[(1974,900),(2034,900),(2034,1085),(1974,1085)],
 porteT=[(3325,838),(3362,838),(3362,890),(3325,890)], hallN=[(3358,824),(3532,824),(3532,900),(3358,900)], porteN=[(3520,828),(3552,828),(3552,886),(3520,886)], galerie=[(3550,816),(4110,816),(4110,887),(3550,887)],
 coin=[(4080,814),(4196,814),(4196,884),(4193,886),(4193,935),(4109,935),(4109,886),(4080,886)], arcades=[(4104,908),(4194,908),(4194,1668),(4104,1668)])
# terrasse : ruban de largeur variable le long d'une courbe
TERR=[(2004,960,30),(2004,905,32),(2010,835,46),(2050,735,56),(2140,668,58),(2270,642,56),(2400,662,54),(2520,722,52),(2640,798,50),(2780,850,46),(2940,861,38),(3060,859,30),(3230,859,29),(3345,862,26)]
COL=[(3530,1533),(3530,1611),(3887,1533),(3887,1611)]; RCOL=12.
SOCLES=[(3676,887),(3776,887),(3876,887),(3676,816),(3872,816)]; RSOC=8.5                    # socles des bustes de la galerie
RAMPES=[dict(axe='x',a=2445,b=2405,ha=0,hb=.16,l0=1526,l1=1614),dict(axe='x',a=2405,b=2112,ha=.16,hb=H1,l0=1526,l1=1614),dict(axe='z',a=1288,b=1085,ha=H1,hb=0,l0=1974,l1=2034)]
def catmull(P,n=24):
    P=np.array(P,float); o=[]
    for i in range(len(P)-1):
        p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
    o.append(P[-1]); return np.array(o)
def ruban_terrasse():
    c=catmull(TERR); d=np.gradient(c[:,:2],axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); n=np.stack([-d[:,1],d[:,0]],1); return c[:,:2]+n*c[:,2:3],c[:,:2]-n*c[:,2:3],c
def hauteur(x,y):
    """altitude du sol (m) en pixels du plan"""
    x=np.asarray(x,float);y=np.asarray(y,float); h=np.zeros(np.broadcast(x,y).shape); h=np.where((x<2445)&(y>1082),H1,h)
    for r in RAMPES:
        s,l=(x,y) if r['axe']=='x' else (y,x); lo,hi=min(r['a'],r['b']),max(r['a'],r['b']); m=(s>=lo)&(s<=hi)&(l>=r['l0'])&(l<=r['l1']); h=np.where(m,r['ha']+(r['hb']-r['ha'])*(s-r['a'])/(r['b']-r['a']),h)
    return h
# ---- zone roulable -> champ de distance
GX0,GY0,GX1,GY1,GP=1900,560,4260,1720,1.0                           # 1 px du plan = 4,4 cm
def zone():
    k=3; W,Hh=int((GX1-GX0)*k/GP),int((GY1-GY0)*k/GP); im=Image.new('L',(W,Hh),0); d=ImageDraw.Draw(im); T=lambda P:[((x-GX0)*k,(y-GY0)*k) for x,y in P]
    for P in LIEUX.values(): d.polygon(T(P),fill=255)
    g,dr,_=ruban_terrasse(); d.polygon(T(list(map(tuple,g))+list(map(tuple,dr[::-1]))),fill=255)
    for x,y in COL: d.ellipse([*T([(x-RCOL,y-RCOL)])[0],*T([(x+RCOL,y+RCOL)])[0]],fill=0)
    for x,y in SOCLES: d.ellipse([*T([(x-RSOC,y-RSOC)])[0],*T([(x+RSOC,y+RSOC)])[0]],fill=0)
    a=np.asarray(im)>127; e=(nd.distance_transform_edt(a)-nd.distance_transform_edt(~a))/k*U; return e[k//2::k,k//2::k]
class Champ:
    def __init__(s,D): s.D=D; s.gy,s.gx=np.gradient(D)
    def e(s,A,P): return nd.map_coordinates(A,[P[:,1]-GY0,P[:,0]-GX0],order=1,mode='nearest')
    def d(s,P): return s.e(s.D,P)
    def g(s,P): g=np.stack([s.e(s.gx,P),s.e(s.gy,P)],1); return g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)
def reech(P,n):
    Q=np.vstack([P,P[:1]]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; t=np.linspace(0,s[-1],n,endpoint=False); return np.stack([np.interp(t,s,Q[:,k]) for k in(0,1)],1),s[-1]
def trajectoire(D,marge=.62):
    C=Champ(D); T=catmull(TERR)[:,:2]
    P=np.vstack([[(3760,1576),(3500,1572),(3200,1572),(2950,1562),(2700,1568),(2440,1570),(2150,1570),(2040,1560),(1995,1480),(1990,1380),(2004,1290),(2004,1085)],T[8:],[(3540,857),(3800,852),(4060,850),(4148,900),(4150,1100),(4150,1400),(4140,1520),(4060,1580),(3887,1572)]])
    P,L=reech(P,900)
    for it in range(9000):
        a=np.roll(P,1,0)+np.roll(P,-1,0)-2*P; b=np.roll(a,1,0)+np.roll(a,-1,0)-2*a; P=P-.055*b+.0045*a
        if it%4==0: d=C.d(P); m=np.minimum(marge,.95*np.maximum(marge*.55,0)+marge); k=np.maximum(0,m-d); P=P+C.g(P)*(k/U)[:,None]*.6
        if it%200==0: P,L=reech(P,900)
    i=np.argmin(np.hypot(P[:,0]-3760,P[:,1]-1576)); P=np.roll(P,-i,0); return reech(P,1200)
def decoupe(S):
    """dalles sans recouvrement : à altitude voisine, la dernière déclarée l'emporte (rampes et bassin d'abord)"""
    pr=lambda t:{'bois':0,'gradin':0,'acier':0,'eau':1,'carrel':1,'matelas':1}.get(t[0],2); S=sorted(S,key=pr); O=[]
    for i,(t,x0,y0,x1,y1,h0,h1,axe) in enumerate(S):
        if pr(S[i])==0: O.append(S[i]); continue
        L=[(x0,y0,x1,y1)]
        for u in S[:i]:
            if pr(u)==0 or abs((u[5]+u[6])/2-(h0+h1)/2)>.3: continue
            N=[]
            for a,b,c,d in L:
                p,q,r,s=max(a,u[1]),max(b,u[2]),min(c,u[3]),min(d,u[4])
                if p>=r or q>=s: N.append((a,b,c,d)); continue
                N+=[z for z in((a,b,c,q),(a,s,c,d),(a,q,p,s),(r,q,c,s)) if z[2]-z[0]>.01 and z[3]-z[1]>.01]
            L=N
        O+=[(t,*z,h0,h1,axe) for z in L]
    return O
if __name__=='__main__':
    D=zone(); P,L=trajectoire(D); C=Champ(D); d=np.roll(P,-1,0)-np.roll(P,1,0); a=np.unwrap(np.arctan2(d[:,1],d[:,0])); k=np.abs(np.gradient(nd.gaussian_filter1d(a,2,mode='nearest')))/(L/len(P)*U); print('tour',round(L*U,1),'m ; rayon mini',round(1/k[5:-5].max(),2),'m ; marge mini',C.d(P).min().round(2),'m')
    im=Image.fromarray(np.uint8(np.clip(D/2.5*255,0,255))).convert('RGB'); q=ImageDraw.Draw(im)
    for i,p in enumerate(P): c=(255,int(255*max(0,1-k[i]*3)),40); x,y=p[0]-GX0,p[1]-GY0; q.ellipse((x-2,y-2,x+2,y+2),fill=c)
    im.save('piste.png'); np.savez('piste_fac.npz',P=P,L=L*U,D=D)
