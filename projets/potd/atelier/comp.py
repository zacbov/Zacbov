# repère les cordons et potelets du hall d'honneur (éléments isolés d'un maillage)
from lib import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
b,h,o=lire(S+'res/faculte.bin'); I=h['info']; U,OX,OZ=I['U'],I['OX'],I['OZ']
for m in h['m']:
    z=I['zones'][m['zone']]
    if z in('hall','gromaire','hallN','galerie','entree','arcN','arcS') and m['mat'] in('dore','tissu','metal','plast'):
        p,i=maille(b,h,o,m); q=np.round(p*500).astype(int); _,inv=np.unique(q,axis=0,return_inverse=True); inv=inv.ravel(); t=inv[i]
        n=inv.max()+1; g=coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(n,n)); k,lab=connected_components(g,False); lp=lab[inv]
        C=[]
        for c in range(k):
            s=p[lp==c]; a,d=s.min(0),s.max(0); C.append((round(a[0]/U+OX),round(d[0]/U+OX),round(a[2]/U+OZ),round(d[2]/U+OZ),round(a[1],2),round(d[1],2)))
        D=[c for c in C if c[5]<1.05]; print(z,m['nom'],k,'bas',len(D),D[:14])
