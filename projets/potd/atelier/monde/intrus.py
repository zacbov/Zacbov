import pickle,numpy as np
from base import *
from shapely import contains_xy
from collections import Counter,defaultdict
K=pickle.load(open('bat3.pkl','rb')); M=pickle.load(open('her2.pkl','rb'))['M']
c=Counter()
for d in M: c[(d['zone'],d['mat'])]+=len(d['i'])
z=defaultdict(dict)
for (a,b),n in c.items(): z[a][b]=n
for a in z: print(a,sum(z[a].values()),z[a])
for l,ids in(('e1',(754,761,809,891,893)),('e2',(915,920,953,958)),('e3',(1125,1310)),('e4',(1359,1394,1412)),('e5',(1520,)),('ssol1',(133,310))):
    for p in K['PO']:
        if p['i'] not in ids: continue
        G=p['neuf'].buffer(-3); y0,y1=ALT[l]+.05,ALT[l]+p['H']-.05; r=np.random.default_rng(1).dirichlet((1,1,1),40)
        for d in M:
            q=d['p'][d['i']]; X=q[:,:,0]/U+OX; Z=q[:,:,2]/U+OZ; x0,z0,x1,z1=G.bounds
            b=(q[:,:,1].max(1)>y0)&(q[:,:,1].min(1)<y1)&(X.max(1)>x0)&(X.min(1)<x1)&(Z.max(1)>z0)&(Z.min(1)<z1); i=np.nonzero(b)[0]
            if not len(i): continue
            s=np.einsum('kj,njc->nkc',r,q[i]); ins=contains_xy(G,s[:,:,0]/U+OX,s[:,:,2]/U+OZ)&(s[:,:,1]>y0)&(s[:,:,1]<y1); s=s[ins]
            if len(s)<30: continue
            print(l,p['n'][:22],p['i'],[int(v) for v in p['g'].bounds],d['nom'],'x',np.percentile(s[:,0]/U+OX,(0,25,50,75,100)).astype(int),'y',np.percentile(s[:,2]/U+OZ,(0,25,50,75,100)).astype(int),'h',np.round(np.percentile(s[:,1]-ALT[l],(0,50,100)),1))
