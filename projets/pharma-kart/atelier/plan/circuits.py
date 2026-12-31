# Les circuits de la faculté : zones roulables par nappe (étage), altitudes, trajectoires, objets
# Coordonnées en pixels du plan 3D, altitudes en mètres. Une « nappe » = un morceau de sol sans superposition (cage d'escalier : une par volée).
import numpy as np, math, json
from PIL import Image,ImageDraw
from scipy import ndimage as nd
import plan_fac as PF
from plan_fac import U,H1,catmull,ruban_terrasse,LIEUX,TERR,SOCLES,RSOC,COL,RCOL
# ---- grand escalier nord-est (Vauquelin) : dix demi-volées jusqu'à la bibliothèque
DH=1.525; NV=10; HB=DH*NV; EX0,EX1,WX0,WX1=4098,4190,3998,4092; YN0,YN,YS,YS1=584,640,745,804
def volee(k):
    """dalle en pente de la demi-volée k (paires : est, vers le nord ; impaires : ouest, vers le sud)"""
    return (EX0,YN,EX1,YS,k*DH,(k+1)*DH,'z') if k%2==0 else (WX0,YN,WX1,YS,(k+1)*DH,k*DH,'z')
def palier(k):                                                       # palier d'arrivée de la demi-volée k
    h=(k+1)*DH; return (WX0,YN0,EX1,YN,h,h,'x') if k%2==0 else (WX0,YS,EX1,YS1,h,h,'x')
def bout(k,y0,y1):                                                 # morceau de volée entre deux ordonnées
    a=volee(k); f=lambda y: a[4]+(a[5]-a[4])*(a[3]-y)/(a[3]-a[1]); return (a[0],y0,a[2],y1,f(y1),f(y0),'z')
def ruban(P): c=catmull(P); d=np.gradient(c[:,:2],axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); n=np.stack([-d[:,1],d[:,0]],1); g,r=c[:,:2]+n*c[:,2:3],c[:,:2]-n*c[:,2:3]; return list(map(tuple,g))+list(map(tuple,r[::-1])),g,r
R4=lambda x0,y0,x1,y1: [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
L=LIEUX
# rubans extérieurs : (x, y, demi-largeur)
COURB=[(4773,1392,44),(4770,1440,46),(4742,1500,50),(4682,1546,52),(4590,1567,52),(4450,1572,50),(4330,1572,44),(4225,1572,34),(4180,1573,33)]
TERRB=[(2648,990,38),(2648,930,40),(2656,893,44),(2700,866,46),(2780,856,46),(2940,861,38),(3060,859,30),(3230,859,29),(3345,862,26)]
COURC=[(4612,1160,48),(4612,1400,48),(4612,1700,50),(4612,2050,48),(4597,2138,35),(4526,2188,38),(4400,2190,38),(4260,2187,34),(4170,2185,31)]
FEN=(4564,4660)                                                      # la grande fenêtre de la bibliothèque
BAIE=(4738,4819)                                                     # la baie du hall d'entrée, au-dessus de la cour anglaise
RESTO=(2566,2713,946,1484); ILOTS=[(2566,1270,2640,1410),(2647,1060,2715,1204),(2566,940,2614,990),(2566,1416,2614,1464)]     # restaurant : salle et îlots de tables
BIB=(4204,4738,616,903); ILOTB=[(4204,616,4306,744),(4353,762,4550,905),(4676,616,4740,905)]     # bibliothèque : rayonnages et tables
RIN=[(2100,1082,2445,2300)]
def nappes(c):
    if c in C3.NAP: return C3.NAP[c]()
    if c=='A':
        H=[(2405,1526,2445,1614,.16,0.,'x'),(2112,1526,2405,1614,H1,.16,'x'),(1974,1085,2034,1288,H1,0.,'z'),(1250,1085,2445,2300,H1,H1,'x')]
        return [dict(polys=[*L.values(),ruban(TERR)[0]],trous=[(x,y,RCOL) for x,y in COL]+[(x,y,RSOC) for x,y in SOCLES],H=H,d=0.)]
    if c=='B':
        P=[L[k] for k in('hall','baieE','gromE','gromM','gromO','porteT','hallN','porteN','galerie')]
        P+=[R4(4080,814,4196,886),R4(4190,814,4822,884),R4(BAIE[0]+3,878,BAIE[1]-2,912),R4(4729,900,4817,1432),ruban(COURB)[0],R4(4104,1536,4196,1640),R4(2636,1472,2716,1500),R4(*[RESTO[i] for i in(0,2,1,3)]),R4(2608,936,2690,952),ruban(TERRB)[0]]
        H=[(BAIE[0],866,BAIE[1],904,.32,0.,'z'),(4724,904,4822,1180,H1,H1,'x'),(4724,1180,4822,1420,0.,H1,'z')]
        T=[(x,y,RCOL) for x,y in COL]+[(x,y,RSOC) for x,y in SOCLES]+[(4204,896,9.5),(4196,801,9.)]+[('r',*q) for q in ILOTS]
        return [dict(polys=P,trous=T,H=H,d=0.)]
    ar=R4(4104,1660,4194,2234); N=[]
    for k in range(NV):
        E=k%2==0; f=volee(k); P=[R4(f[0]+4,f[1]-2,f[2]-4,f[3]+2)]; H=[f]; T=[]
        n=palier(k); H.append(n); P.append(R4(WX0+3,YN0+3,EX1-3,YN+4) if E else R4(WX0+3,YS-4,EX1-3,YS1-(13 if k==1 else 3)))
        if k<NV-1: g=volee(k+1); H.append(bout(k+1,YN,YN+46) if E else bout(k+1,YS-46,YS)); P.append(R4(g[0]+4,YN-4,g[2]-4,YN+45) if E else R4(g[0]+4,YS-45,g[2]-4,YS+4))
        if k>0: g=volee(k-1); m=palier(k-1); H+=[bout(k-1,YS-46,YS) if E else bout(k-1,YN,YN+46),m]; P+=[R4(g[0]+4,YS-45,g[2]-4,YS+4) if E else R4(g[0]+4,YN-4,g[2]-4,YN+45), R4(WX0+3,YS-4,EX1-3,YS1-(13 if k==2 else 3)) if E else R4(WX0+3,YN0+3,EX1-3,YN+4)]
        if k==0: P+=[R4(EX0+4,YS-4,EX1-3,820),R4(4104,806,4196,886),R4(4109,880,4193,935),R4(4104,908,4194,1668),ar,ruban(COURC)[0]]; 
        d=0. if k==0 else (k)*DH
        T=[(4095,YN+2+5*i,3.2) for i in range(int((YS-YN)/5))]        # rampe centrale
        if k==NV-1: P+=[R4(WX0+3,YS-4,4193,901),R4(4186,832,4270,899)]; H.append((WX0,YS,4400,905,HB,HB,'x'))
        N.append(dict(polys=P,trous=T,H=H,d=d,guide=[(4095,664+6*i,27) for i in range(11)]))
    f=volee(NV-1)
    N.append(dict(polys=[R4(WX0+4,YS-45,WX1-4,YS+4),R4(WX0+3,YS-4,4193,901),R4(4186,832,4210,899),R4(BIB[0]+4,BIB[2],BIB[1],BIB[3]-4),R4(FEN[0]+3,890,FEN[1]-3,1190),ruban([(4612,1160,48),(4612,1400,48),(4612,1700,50),(4612,1800,50)])[0]],trous=[('r',*q) for q in ILOTB],H=[(FEN[0],862,FEN[1],904,HB+.42,HB,'z'),f,(3990,580,4750,904,HB,HB,'x')],d=0.))
    return N
CTRL=dict(
 A=[(p[0],p[1],0) for p in [(3760,1576),(3500,1572),(3200,1572),(2950,1562),(2700,1568),(2440,1570),(2150,1570),(2040,1560),(1995,1480),(1990,1380),(2004,1290),(2004,1085)]+[tuple(q[:2]) for q in TERR]+[(3540,857),(3800,852),(4060,850),(4148,900),(4150,1100),(4150,1400),(4140,1520),(4060,1580),(3887,1572)]],
 B=[(p[0],p[1],0) for p in [(4773,1140),(4773,1300),(4771,1420),(4735,1500),(4640,1553),(4450,1572),(4200,1573),(4060,1580),(3887,1572),(3500,1572),(3200,1572),(2950,1564),(2780,1560),(2700,1535),(2676,1480),(2674,1400),(2668,1320),(2636,1230),(2607,1130),(2618,1030),(2648,942),(2680,885),(2780,856),(2940,861),(3230,859),(3345,862),(3540,857),(3800,852),(4060,850),(4300,850),(4560,850),(4700,852),(4765,880),(4777,930),(4773,1040)]],
 C=[(4148,1450,0),(4148,1200,0),(4148,1000,0),(4147,880,0),(4145,800,0),(4144,690,0)])
for k in range(NV):
    e,w=4142,4047
    if k%2==0: CTRL['C']+=([(e,690,k)] if k else [])+[(e-10,622,k),(4095,606,k),(w+10,622,k+1)]
    elif k<NV-1: CTRL['C']+=[(w,690,k),(w+10,768,k),(4095,784,k),(e-10,768,k+1)]
CTRL['C']+=[(4046,690,NV-1),(4048,790,NV-1),(4078,846,NV-1),(4140,866,NV),(4210,862,NV),(4280,825,NV),(4350,745,NV),(4450,712,NV),(4550,735,NV),(4604,810,NV),(4612,903,NV),(4612,1150,NV),(4612,1500,NV),(4612,1700,0),(4612,1950,0),(4600,2080,0),(4530,2168,0),(4400,2188,0),(4215,2187,0),(4162,2160,0),(4148,2080,0),(4148,1800,0),(4148,1600,0)]
MARGE=dict(A=.62,B=.60,C=.56)
import circ3 as C3
CTRL.update(C3.CTRL); MARGE.update(C3.MARGE)
def sdf(N,k=3,mg=36,guide=True):
    X=np.concatenate([np.array(p,float) for p in N['polys']]); x0,y0=(np.floor(X.min(0)/2)*2-mg).astype(int); x1,y1=(np.ceil(X.max(0)/2)*2+mg).astype(int); W,Hh=(x1-x0)*k,(y1-y0)*k
    im=Image.new('L',(W,Hh),0); d=ImageDraw.Draw(im); T=lambda P:[((x-x0)*k,(y-y0)*k) for x,y in P]
    for P in N['polys']: d.polygon(T(P),fill=255)
    for t in N['trous']:
        if t[0]=='r': d.rectangle([*T([(t[1],t[2])])[0],*T([(t[3],t[4])])[0]],fill=0)
        else: x,y,r=t; d.ellipse([*T([(x-r,y-r)])[0],*T([(x+r,y+r)])[0]],fill=0)
    a=np.asarray(im)>127; e=(nd.distance_transform_edt(a)-nd.distance_transform_edt(~a))/k*U; N['D']=e[k//2::k,k//2::k].astype(np.float32); N['o']=(int(x0),int(y0)); N['gy'],N['gx']=np.gradient(N['D']); N['Dt']=N['D']
    if guide and N.get('guide'): G=sdf(dict(polys=N['polys'],trous=N['trous']+N['guide']),k,mg,False); N['Dt'],N['gx'],N['gy']=G['D'],G['gx'],G['gy']
    return N
def haut(N,x,y):
    x=np.asarray(x,float);y=np.asarray(y,float); h=np.full(np.broadcast(x,y).shape,float(N['d'])); f=np.zeros(h.shape,bool)
    for x0,y0,x1,y1,h0,h1,a in N['H']:
        m=(x>=x0)&(x<=x1)&(y>=y0)&(y<=y1)&~f; t=(x-x0)/(x1-x0) if a=='x' else (y1-y)/(y1-y0); h=np.where(m,h0+(h1-h0)*t,h); f|=m
    return h
def ev(N,A,P): return nd.map_coordinates(N[A],[P[:,1]-N['o'][1],P[:,0]-N['o'][0]],order=1,mode='nearest')
def reech(P,q,n):
    Q=np.vstack([P,P[:1]]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; t=np.linspace(0,s[-1],n,endpoint=False); i=np.clip(np.searchsorted(s,t,'right')-1,0,len(P)-1); f=(t-s[i])/(s[i+1]-s[i]+1e-9); qq=np.r_[q,q[:1]]
    return np.stack([np.interp(t,s,Q[:,k]) for k in(0,1)],1),np.where(f<.5,qq[i],qq[i+1]),s[-1]
def trajectoire(c,NP,it=9000):
    K=np.array(CTRL[c],float); C=[];q=[]; n=len(K)
    for i in range(n):
        p0,p1,p2,p3=(K[(i+j)%n,:2] for j in(-1,0,1,2))
        for t in np.linspace(0,1,16,endpoint=False): C.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)); q.append(K[i,2] if t<.5 else K[(i+1)%n,2])
    P=np.array(C); q=np.array(q,int); M=900 if c not in 'CF' else 1300; P,q,Lg=reech(P,q,M); mg=MARGE[c]
    for z in range(it):
        a=np.roll(P,1,0)+np.roll(P,-1,0)-2*P; b=np.roll(a,1,0)+np.roll(a,-1,0)-2*a; P=P-.055*b+.0045*a
        if z%4==0:
            for j in range(len(NP)):
                m=q==j; 
                if not m.any(): continue
                N=NP[j]; d=ev(N,'Dt',P[m]); g=np.stack([ev(N,'gx',P[m]),ev(N,'gy',P[m])],1); g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9; k=np.maximum(0,mg-d); P[m]=P[m]+g*(k/U)[:,None]*.6
        if z%200==0: P,q,Lg=reech(P,q,M)
    i=np.argmin(np.hypot(P[:,0]-K[0,0],P[:,1]-K[0,1])+1e3*(q!=K[0,2])); P,q=np.roll(P,-i,0),np.roll(q,-i); P,q,Lg=reech(P,q,1200 if c not in 'CF' else 1700); return P,q,Lg
def altitude(P,q,NP,v=8.6,g=30/4.26):
    """altitude de la trajectoire, sauts compris (v : vitesse en m/s, g : pesanteur du jeu)"""
    h=np.array([float(haut(NP[j],*p)) for p,j in zip(P,q)]); ds=np.linalg.norm(np.roll(P,-1,0)-P,axis=1)*U; o=h.copy(); n=len(P); i=0
    while i<n-1:
        if o[i]-h[i+1]>.6:
            vy=v*max(0,(h[i]-h[i-2])/(ds[i-1]+ds[i-2])); y=h[i]; k=i+1
            while k<n and True:
                dt=ds[k-1]/v; vy-=g*dt; y+=vy*dt
                if y<=h[k]: break
                o[k]=y; k+=1
            i=k
        else: i+=1
    return o
def tout(c,verb=True):
    NP=[sdf(N) for N in nappes(c)]; P,q,Lg=trajectoire(c,NP); h=altitude(P,q,NP)
    d=np.concatenate([[float(ev(NP[j],'D',p[None])[0])] for p,j in zip(P,q)]); t=np.roll(P,-1,0)-np.roll(P,1,0); a=np.unwrap(np.arctan2(t[:,1],t[:,0])); k=np.abs(np.gradient(nd.gaussian_filter1d(a,2,mode='nearest')))/(Lg/len(P)*U)
    if verb: i=np.argsort(k[6:-6])[-1]+6; j=np.argmin(d); print(c,'tour',round(Lg*U,1),'m ; rayon mini',round(1/k[6:-6].max(),2),'m en',P[i].round(),'; marge mini',round(d.min(),2),'m en',P[j].round(),'; nappes',len(NP),'; altitude maxi',h.max().round(2))
    return dict(NP=NP,P=P,q=q,h=h,L=Lg*U,k=k)
if __name__=='__main__':
    import pickle,sys; R={}
    for c in(sys.argv[1] if len(sys.argv)>1 else 'ABC'): R[c]=tout(c)
    if len(sys.argv)<2: pickle.dump(R,open('circuits.pkl','wb'))
    elif len(sys.argv)>2: pickle.dump(R,open(sys.argv[2],'wb'))
    for c,r in R.items():
        x0,y0,x1,y1=(1880,560,4300,1720) if c=='A' else (2500,560,4860,1720) if c=='B' else (3960,560,4860,2280) if c=='C' else (1260,560,3260,1600) if c=='D' else (2640,980,3400,2160) if c=='E' else (960,880,3040,2160); I=Image.new('RGB',(x1-x0,y1-y0),(20,20,24)); a=np.asarray(I).copy()
        for N in r['NP']: ox,oy=N['o']; h,w=N['D'].shape; Yv,X=np.nonzero(N['D']>0); X=X+ox-x0; Yv=Yv+oy-y0; m=(X>=0)&(Yv>=0)&(X<a.shape[1])&(Yv<a.shape[0]); a[Yv[m],X[m]]=(70,72,84)
        I=Image.fromarray(a); d=ImageDraw.Draw(I); km=.45
        for p,k in zip(r['P'],r['k']): u=min(1,k/km); x,y=p[0]-x0,p[1]-y0; d.ellipse((x-1.6,y-1.6,x+1.6,y+1.6),fill=(int(80+175*u),int(230*(1-u)),40))
        I.save(f'circ_{c}.png')
