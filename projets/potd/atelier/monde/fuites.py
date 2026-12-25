# d'où sortent les rayons fautifs : point où ils traversent un mur, un plafond ou un sol du plan
from audit import *
import shapely
from shapely import STRtree
WD={}
for l in NV:
    WD[l]=W[l] if 'W' in globals() else None
P_,PO_,A_,W_=pickle.load(open('reseau.pkl','rb')); 
if __name__=='__main__':
    C=defaultdict(lambda:[0,set(),None]); RR=1500; cat=defaultdict(int)
    OUVg={l:[(p['g'],p) for p in K['PO'] if p['l']==l] for l in NV}; HT={l:shapely.STRtree([g for g,_ in OUVg[l]]) for l in NV}
    for l in NV: shapely.prepare(W_[l])
    for i in range(NP):
        d2=(gx-PX[i])**2+(gz-PZ[i])**2; dy=abs(gy-PY[i]); q=np.nonzero((d2+dy*dy*4<3.4)&(dy<1.7))[0]; ext=gex[q].any() if len(q) else False
        if ext: continue
        y=rg.uniform(-.9,.9,RR); ph=rg.uniform(0,2*math.pi,RR); r=np.sqrt(1-y*y); d=np.c_[r*np.cos(ph),y,r*np.sin(ph)].astype(np.float32); o=np.tile(np.array([PX[i],PY[i]+1.62,PZ[i]],np.float32),(RR,1))
        res=S.run(o,d,output=1); t=res['primID']; ok=t>=0; av=(NO[t]*d).sum(1)<0; bad=np.nonzero((ok&~av&~DB[t])|~ok)[0]
        l=lvl[i]; tree=HT[l]
        for j in bad:
            tm=float(res['tfar'][j]) if ok[j] else 60.; n=max(2,int(tm/.06)); u=np.linspace(0,tm,n); X=(o[j,0]+d[j,0]*u)/U+OX; Z=(o[j,2]+d[j,2]*u)/U+OZ; Y=o[j,1]+d[j,1]*u-NV[l]
            dans=np.zeros(n,bool); H=np.zeros(n)
            m=shapely.contains_xy(W_[l],X,Z)&(Y>-.2)&(Y<3.6)
            k=int(np.argmax(m)) if m.any() else -1
            kc='mur' if k>=0 else 'autre'
            yy=float(Y[k]); hors=np.nonzero((Y<-.05)|(Y>3.5))[0]
            if len(hors) and (k<0 or hors[0]<k): k=int(hors[0]); kc='sol' if Y[k]<0 else 'plafond'
            if ok[j] and k>=0 and tm-u[k]<.75: cat['proche']+=1; continue
            f=int(F[t[j]]) if ok[j] else -1; src='ciel' if f<0 else 'ancien' if f>=nF else 'neuf'
            cat[(kc,src)]+=1; key=(kc,l,int(X[k]//24),int(Z[k]//24)); a=C[key]; a[0]+=1; a[1].add(i)
            if a[2] is None: a[2]=(round(PX[i]/U+OX),round(PZ[i]/U+OZ),'->',round(X[k]),round(Z[k]),round(float(Y[k]),2),src,(D.F[f][3],D.F[f][6],D.F[f][7]) if 0<=f<nF else (Q[f-nF]['mat'],Q[f-nF]['zone']) if f>=0 else '')
    print(dict(cat)); print(len(C)); pickle.dump({k:(a[0],len(a[1]),a[2]) for k,a in C.items()},open('fuites.pkl','wb'))
    for k,a in sorted(C.items(),key=lambda q:-q[1][0])[:45]: print(a[0],len(a[1]),k,a[2])
    print({l:sum(1 for k in C if k[1]==l) for l in NV})
