# petite retouche de géométrie après cuisson : chaque sommet reprend la lumière du sommet cuit le plus proche (même matière, même zone, même orientation)
import pickle,numpy as np; from scipy.spatial import cKDTree
A=pickle.load(open('decor_v2.pkl','rb')); B=pickle.load(open('decor_fac.pkl','rb')); L=np.load('cuitf_som_brut.npy'); o=0; R={}
for k in sorted(A['m']): n=len(A['m'][k]['P']); R[k]=L[o:o+n]; o+=n
S=[]
for k in sorted(B['m']):
    a,b=A['m'].get(k),B['m'][k]
    if a is None: S.append(np.tile([[.030,.037,.052]],(len(b['P']),1)).astype(np.float32)); print(k,'lot nouveau : clair de lune uniforme',len(b['P'])); continue      # toitures ajoutées après cuisson
    if len(a['P'])==len(b['P']) and np.abs(a['P']-b['P']).max()<.2: S.append(R[k]); continue
    q=lambda g: np.hstack([g['P'],g['N']*.4]); d,i=cKDTree(q(a)).query(q(b)); print(k,'repris',len(b['P']),'écart maxi',round(float(d.max()),2)); S.append(R[k][i])
np.save('cuitf_som.npy',np.concatenate(S))
