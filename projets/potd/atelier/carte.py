# Carte de marche : à partir du décor cuit lui-même (ce que l'on voit est ce qui bloque)
from lib import *
import pickle
b,h,o=lire(S+'decor.bin'); I=h['info']; U,OX,OZ=I['U'],I['OX'],I['OZ']
PAS=2                               # pixels du plan par case (2 px = 8,9 cm)
sols=[s[:8] for s in I['sols']]
def couche(rects,x0,y0,x1,y1):
    w,hh=int((x1-x0)/PAS),int((y1-y0)/PAS); H=np.full((hh,w),-99.,np.float32); T=np.zeros((hh,w),np.uint8)
    X=x0+(np.arange(w)+.5)*PAS; Y=y0+(np.arange(hh)+.5)*PAS
    for k,(t,a,b_,c,d,h0,h1,ax) in rects:
        i=np.where((X>=a)&(X<=c))[0]; j=np.where((Y>=b_)&(Y<=d))[0]
        if len(i)==0 or len(j)==0: continue
        f=(X[i]-a)/(c-a) if ax=='x' else 1-(Y[j]-b_)/(d-b_)
        v=h0+(h1-h0)*f; v=np.broadcast_to(v[None,:],(len(j),len(i))) if ax=='x' else np.broadcast_to(v[:,None],(len(j),len(i)))
        sl=np.ix_(j,i); m=v>H[sl]; q=H[sl]; q[m]=v[m]; H[sl]=q; tt=T[sl]; tt[m]=k+1; T[sl]=tt
    return dict(o=(x0,y0),w=w,h=hh,H=H,T=T)
R=list(enumerate(sols)); L=[]
bas=[(k,s) for k,s in R if max(s[5],s[6])<=.9 and s[0]!='eau' and not(s[0]=='tapis')]
L.append(couche(bas,1250,550,4850,2300))
for n in range(5):
    lo,hi=3.05*n,3.05*(n+1); q=[]
    for k,s in R:
        a,c=min(s[5],s[6]),max(s[5],s[6])
        if max(s[5],s[6])<=.9: continue
        if s[0]=='tapis' and a>=lo-.01 and c<=hi+.01: q.append((k,s))
        elif s[0]=='int' and s[1]<4000 and abs(a-c)<.01 and (abs(a-lo-1.525)<.01 or abs(a-hi)<.01): q.append((k,s))
        elif n==4 and (s[0]=='parquet' or (s[0]=='bois' and a>15)): q.append((k,s))
    L.append(couche(q,3990,576,4748 if n==4 else 4204,910)); print(n+1,[sols[k][0] for k,_ in q])
# obstacles : points échantillonnés sur tous les triangles
IGN={'feuille','neon'}
P=[]
for m in h['m']:
    z=I['zones'][m['zone']]
    if m['mat'] in IGN or z=='loin': continue
    p,i=maille(b,h,o,m); a,B,c=p[i[:,0]],p[i[:,1]],p[i[:,2]]
    e=np.maximum(np.linalg.norm(B-a,axis=1),np.maximum(np.linalg.norm(c-a,axis=1),np.linalg.norm(c-B,axis=1)))
    n=np.clip(np.ceil(e/.055).astype(int),1,900)
    for k in np.unique(n):
        s=np.where(n==k)[0]
        for part in np.array_split(s,max(1,len(s)*(k+1)*(k+2)//2//4000000+1)):
            u,v=np.meshgrid(np.arange(k+1),np.arange(k+1),indexing='ij'); g=u+v<=k; u=u[g]/k; v=v[g]/k
            q=a[part][:,None]+(B[part]-a[part])[:,None]*u[None,:,None]+(c[part]-a[part])[:,None]*v[None,:,None]
            q=q.reshape(-1,3); X=q[:,0]/U+OX; Y=q[:,2]/U+OZ
            for l in L:
                i0=((X-l['o'][0])/PAS).astype(int); j0=((Y-l['o'][1])/PAS).astype(int); ok=(i0>=0)&(j0>=0)&(i0<l['w'])&(j0<l['h'])
                if not ok.any(): continue
                i1,j1,y1=i0[ok],j0[ok],q[ok,1]; d=y1-l['H'][j1,i1]
                B_=l.setdefault('B',np.zeros((l['h'],l['w']),bool)); t=(d>.34)&(d<1.72); B_[j1[t],i1[t]]=True
                M=l.setdefault('M',np.zeros((l['h'],l['w']),bool)); t=(d>1.0)&(d<1.72); M[j1[t],i1[t]]=True
                T=l.setdefault('Ht',np.zeros((l['h'],l['w']),np.float32)); t=(d>.10)&(d<2.6); np.maximum.at(T,(j1[t],i1[t]),d[t])
pickle.dump(L,open(S+'couches.pkl','wb'))
for l in L: print(l['w'],l['h'],(l['H']>-50).mean(),l['B'].mean())
