# lecture du décor existant (maillages en mètres, repère du jeu)
import json,numpy as np
S='/tmp/claude-0/s/242061180331/scratchpad/'
H=json.load(open(S+'H.json')); B=open(S+'corps.bin','rb').read(); I=H['info']; U,OX,OZ=I['U'],I['OX'],I['OZ']; ZB=I['zones']
def pos(m): return np.frombuffer(B,np.uint16,m['n']*4,m['p']).reshape(-1,4)[:,:3]/65535.*m['s']+np.array(m['o'])
def idx(m):
    i=np.frombuffer(B,np.uint16 if m['iw']==16 else np.uint32,m['t']*3,m['i']).reshape(-1,3).astype(np.int64)
    if m['nom']=='platre6':      # panneau du jeu de course posé devant les fenêtres du hall des étudiants, côté jardin
        t=pos(m)[i]; x=t[:,:,0]/U+OX; z=t[:,:,2]/U+OZ; i=i[~((x.min(1)>3345)&(x.max(1)<3361)&(z.min(1)>555)&(z.max(1)<800))]
    return i
px=lambda x:x/U+OX; py=lambda z:z/U+OZ; mx=lambda p:(p-OX)*U; mz=lambda p:(p-OZ)*U
