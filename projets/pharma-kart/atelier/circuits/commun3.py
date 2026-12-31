# Outils communs aux trois paquets de décor (serres, amphis, parking)
from decor_fac import *
import decor_fac as DF, decor_photo as DP, decor_sup as DS, pickle, os
import circuits as CI, circ3 as C3
from decor_photo import tube_fluo,sortie,verriere_plafond,CHAINE
from decor_sup import guirlande,portail
PACK=os.environ.get('PACK','D'); del ZONES[:]                        # chaque paquet a ses propres zones
RC=pickle.load(open('../fac/circ_DEF.pkl','rb'))
def dist(x,y,n=0):
    """distance au bord de piste, en mètres (positive sur la piste)"""
    N=RC[PACK]['NP'][n]; return CI.ev(N,'D',A([[x,y]],float))[0] if np.isscalar(x) else CI.ev(N,'D',np.stack([x,y],1).astype(float))
def bords(poly,h=0.): return [P(x,y,h) for x,y in poly]
def ecrire():
    G.fin(); tot=tr=0; z={}
    for (mt,c),b in G.m.items():
        F=b['F']; Q=b['P'][F]; fn=np.cross(Q[:,1]-Q[:,0],Q[:,2]-Q[:,0]); mn=b['N'][F].sum(1); s=(fn*mn).sum(1)<0; F[s]=F[s][:,::-1]; ar=np.linalg.norm(fn,axis=1); b['F']=F[ar>1e-9]; tot+=len(b['P']); tr+=len(b['F']); z[ZONES[c]]=z.get(ZONES[c],0)+len(b['F'])
    print(PACK,'sommets',tot,'triangles',tr,'ampoules',len(G.amp),'lampes',len(G.lum),'dalles',len(SOLS)); print(z); pickle.dump(dict(m=G.m,lum=G.lum,amp=G.amp,sols=SOLS,zones=list(ZONES),AT=AT,TB=TB),open(PACK+'_decor.pkl','wb'))
