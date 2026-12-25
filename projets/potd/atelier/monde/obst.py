import sys; A=sys.argv[1:]; sys.argv=['quoi.py']
import quoi; from quoi import V,T,sc; SS=quoi.S
from collections import Counter
from base import *
K=sc.K; TM=V[T]; lo=TM.min(1);hi=TM.max(1)
for a in A:
    v=K['VANT'][int(a)]; x,y,z=v['m'];u=np.array(v['u']);n=np.array(v['n']); C=Counter(); L=v['L']
    P=(TM-np.array([x,y,z])); uu=P[...,0]*u[0]+P[...,2]*u[1]; nn=P[...,0]*n[0]+P[...,2]*n[1]; hh=P[...,1]
    m=(uu.max(1)>-L/2+.08)&(uu.min(1)<L/2-.08)&(nn.max(1)>-.75)&(nn.min(1)<.75)&(hh.max(1)>.12)&(hh.min(1)<1.7)
    for t in np.nonzero(m)[0]:
        s=SS[t]; e=('neuf',sc.D.F[s[1]][3],sc.D.F[s[1]][6]) if s[0]=='neuf' else ('hero',sc.Q[s[1]]['nom'],bool(sc.Q[s[1]]['fant'][0]) if False else '') if s[0]=='hero' else ('meuble',)
        C[e]+=1; k=(round(float(uu[t].min()),2),round(float(uu[t].max()),2),round(float(nn[t].min()),2),round(float(nn[t].max()),2),round(float(hh[t].min()),2),round(float(hh[t].max()),2)); C[('ex',)+e]=k if ('ex',)+e not in C else tuple(min(p,q) if i%2==0 else max(p,q) for i,(p,q) in enumerate(zip(C[('ex',)+e],k)))
    print(a,v['l'],v['nom'][:20],round(L,2)); [print('   ',e,c,C[('ex',)+e]) for e,c in list(C.items()) if e[0]!='ex']
