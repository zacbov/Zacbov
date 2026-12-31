# Efface les taches noires : un sommet de mur enfermé derrière une façade (faces invisibles dans le jeu, mais opaques pour Blender) reprend la lumière du mur voisin
import pickle,numpy as np; from scipy.spatial import cKDTree
D=pickle.load(open('decor_fac.pkl','rb')); L=np.load('cuitf_som.npy').copy(); Z=D['zones']; NEUFS={'resto','esc','escH','biblio'}; DED=NEUFS|{'entree','galerie'}; o=0; I={}
for k in sorted(D['m']): n=len(D['m'][k]['P']); I[k]=(o,o+n); o+=n
lum=lambda a: a@np.array([.2126,.7152,.0722]); ks=[k for k in I if Z[k[1]].split('@')[0] in DED]
murs=[k for k in ks if k[0] in('platre','marbre','taille')]; P=np.concatenate([D['m'][k]['P'] for k in murs]); N=np.concatenate([D['m'][k]['N'] for k in murs]); C=np.concatenate([L[slice(*I[k])] for k in murs]); b=lum(C)>.045; P,N,C=P[b],N[b],C[b]; N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); T=cKDTree(np.hstack([P,N*3])); tot={}
for k in ks:
    if k[0] in('neon','feuille','verre'): continue
    g=D['m'][k]; s=slice(*I[k]); l=L[s]; mur=k[0] in('platre','marbre','vitre','bois','pierre','taille'); q=g['N']/(np.linalg.norm(g['N'],axis=1,keepdims=True)+1e-9); sombre=lum(l)<(.12 if mur else .02); i=np.nonzero(sombre)[0]
    if not len(i): continue
    if mur: d,j=T.query(np.hstack([g['P'][i],q[i]*3]),k=14,distance_upper_bound=2.2)
    else: d,j=cKDTree(P).query(g['P'][i],k=14,distance_upper_bound=.9)
    ok=np.isfinite(d); w=np.where(ok,1/(d+.15),0); sw=w.sum(1); ref=(np.where(ok,j,0)); col=(C[ref]*w[...,None]).sum(1)/np.maximum(sw,1e-9)[:,None]
    if Z[k[1]].split('@')[0] not in NEUFS: ok&=((g['P'][i,0]/.0443+3000)>4600)[:,None]        # le reste du rez-de-chaussée garde sa lumière d'origine
    m=(ok.sum(1)>=5)&(lum(l[i])<(.16 if mur else .05)*lum(col)); f=.85 if k[0]!='vitre' else .55; a=l.copy(); a[i[m]]=col[m]*(f if mur else .45); L[s]=a; tot[(Z[k[1]],k[0])]=(int(m.sum()),len(l))
for k,v in sorted(tot.items(),key=lambda a:-a[1][0])[:24]: print(k,v)
for k in ks:                                                         # extincteur du restaurant, encastré dans le mur pendant la cuisson
    if k[0]=='plast' and Z[k[1]]=='resto': c=D['m'][k]['C']; m=(c[:,0]>.3)&(c[:,1]<.05)&(lum(L[slice(*I[k])])<.08); a=L[slice(*I[k])].copy(); a[m]=(.34,.29,.22); L[slice(*I[k])]=a; print('extincteur',int(m.sum()))
np.save('cuitf_som.npy',L)
