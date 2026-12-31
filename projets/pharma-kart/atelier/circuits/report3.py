# Décor retouché après la cuisson : chaque sommet reprend la lumière du sommet le plus proche de l'ancien décor (même matière, même zone)
import os,pickle,numpy as np; from scipy.spatial import cKDTree
p=os.environ['PACK']; V=pickle.load(open(p+'_decor_cuit.pkl','rb')); D=pickle.load(open(p+'_decor.pkl','rb')); 
for f in('_som_brut','_ao'):
    L=np.load(p+f+'.npy'); o=0; J={}
    for k in sorted(V['m']): n=len(V['m'][k]['P']); J[(k[0],V['zones'][k[1]])]=(V['m'][k],L[o:o+n]); o+=n
    S=[]; m=0
    for k in sorted(D['m']):
        b=D['m'][k]; a,l=J.get((k[0],D['zones'][k[1]]),(None,None))
        if a is None: a=dict(P=np.concatenate([x['P'] for x,_ in J.values()]),N=np.concatenate([x['N'] for x,_ in J.values()])); l=np.concatenate([y for _,y in J.values()])
        if len(a['P'])==len(b['P']) and np.allclose(a['P'],b['P'],atol=1e-3): S.append(l); continue
        d,i=cKDTree(np.hstack([a['P'],a['N']*.4])).query(np.hstack([b['P'],b['N']*.4])); S.append(l[i]); m+=int((d>.02).sum())
    np.save(p+('_som_rep.npy' if f=='_som_brut' else '_ao_rep.npy'),np.concatenate(S)); print(p,f,'sommets déplacés',m)
