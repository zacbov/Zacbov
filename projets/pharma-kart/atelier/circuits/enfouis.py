# Un sommet enfoui sous une pièce voisine (pilastre posé sur un mur, montant de porte...) n'a reçu aucune lumière : il reprend celle des sommets dégagés alentour, de même orientation
import pickle,numpy as np; from scipy.spatial import cKDTree
import os; PACK=os.environ['PACK']; D=pickle.load(open(PACK+'_decor.pkl','rb')); A_=D; L=np.load(PACK+'_som.npy').copy(); AO=np.load(PACK+'_ao_rep.npy'); K=sorted(D['m']); Z=D['zones']; o=0; I={}
for k in K: n=len(D['m'][k]['P']); I[k]=slice(o,o+n); o+=n
if len(AO)!=o:                                                       # géométrie retouchée depuis la cuisson : même report que pour la lumière
    o2=0; J={}
    for k in sorted(A_['m']): n=len(A_['m'][k]['P']); J[k]=AO[o2:o2+n]; o2+=n
    S=[]
    for k in K:
        b=D['m'][k]; a=A_['m'].get(k)
        if a is None: S.append(np.ones(len(b['P']))); continue
        S.append(J[k] if len(a['P'])==len(b['P']) else J[k][cKDTree(np.hstack([a['P'],a['N']*.4])).query(np.hstack([b['P'],b['N']*.4]))[1]])
    AO=np.concatenate(S)
ss=lambda x,a,b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); W=ss(AO,.12,.55); P=np.concatenate([D['m'][k]['P'] for k in K]); N=np.concatenate([D['m'][k]['N'] for k in K]); N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); mz=np.concatenate([np.full(len(D['m'][k]['P']),hash(Z[k[1]].split('@')[0])%9973) for k in K]); tot=0; R=L.copy()
FAM={'taille':0,'platre':0,'pierre':0,'marbre':0,'beton':0,'bois':0,'planche':0,'tissu':0,'plast':0,'vitre':0,'tableau':0,'livre':0,'enseigne':0,'zinc':0,'toit':0,'metal':0,'dore':0}; fam=np.concatenate([np.full(len(D['m'][k]['P']),FAM.get(k[0],-1)) for k in K])
for z in np.unique(mz):
    m=(mz==z)&(fam>=0); bon=np.nonzero(m&(W>.6))[0]; bad=np.nonzero(m&(W<.97))[0]
    if len(bon)<20 or not len(bad): continue
    T=cKDTree(np.hstack([P[bon],N[bon]*1.6])); d,j=T.query(np.hstack([P[bad],N[bad]*1.6]),k=16,workers=2); g=W[bon][j]/(d+.10)**2; c=(np.sqrt(np.maximum(L[bon][j],0))*g[...,None]).sum(1)/g.sum(1)[:,None]; f=(c*c)*.88; w=W[bad][:,None]; R[bad]=L[bad]*w+np.maximum(L[bad],f)*(1-w); tot+=len(bad)
ARC=np.concatenate([np.full(len(D['m'][k]['P']),Z[k[1]].split('@')[0] in('arcN','arcS')) for k in K]); R[ARC]*=.80; ENT=np.concatenate([np.full(len(D['m'][k]['P']),Z[k[1]].split('@')[0]=='entree') for k in K]); R[ENT]*=.70                 # arcades un peu plus feutrées
print('sommets repris',tot,'sur',len(L)); np.save(PACK+'_som.npy',R)
