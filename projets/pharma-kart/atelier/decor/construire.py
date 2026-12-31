# Construit tout le décor (tous les circuits) et l'enregistre
from decor_fac import *
import decor_fac as DF, decor_photo as DP, decor_sup as DS, decor_bib as DB
DP.hall(); portique(); DP.gromaire(); perron(); jardin(); terrasse(); DP.hallnord(); galerie(); entree(); DP.arcades(); DP.cour(); DS.biblio=DB.biblio; DS.nouveaux()
G.fin(); tot=tr=0; z={}
for (mt,c),b in G.m.items():
    F=b['F']; Q=b['P'][F]; fn=np.cross(Q[:,1]-Q[:,0],Q[:,2]-Q[:,0]); mn=b['N'][F].sum(1); s=(fn*mn).sum(1)<0; F[s]=F[s][:,::-1]; ar=np.linalg.norm(fn,axis=1); b['F']=F[ar>1e-9]; tot+=len(b['P']); tr+=len(b['F']); z[ZONES[c]]=z.get(ZONES[c],0)+len(b['F'])
print('sommets',tot,'triangles',tr,'ampoules',len(G.amp),'lampes',len(G.lum),'lots',len(G.m),'dalles',len(SOLS)); print(z)
pickle.dump(dict(m=G.m,lum=G.lum,amp=G.amp,sols=SOLS,zones=ZONES,AT=AT,TB=TB),open('decor_fac.pkl','wb'))
