# contrôle des luminaires : plafond juste au-dessus, 2 m de libre dessous, rien qui les traverse
import pickle,math,numpy as np
from base import *
from zones import *
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
class Sc:
    def __init__(s,sans_neon=True):
        K=s.K=pickle.load(open('bat3.pkl','rb')); Q=pickle.load(open('her2.pkl','rb'))['M']; V=[];T=[];n=0
        for f in K['D'].F: V.append(f[1]);T.append(f[2]+n);n+=len(f[1])
        for d in Q:
            if d['mat'] in('neon','vitre','verre'): continue
            V.append(d['p']);T.append(d['i']+n);n+=len(d['p'])
        s.S=rtcore_scene.EmbreeScene(); TriangleMesh(scene=s.S,vertices=np.vstack(V).astype(np.float32),indices=np.vstack(T).astype(np.int32))
    def r(s,o,d):
        d=np.asarray(d,np.float32); d=d/np.linalg.norm(d,axis=-1,keepdims=True); R=s.S.run(np.asarray(o,np.float32).reshape(-1,3),d.reshape(-1,3),output=1); return np.where(R['primID']<0,99.,R['tfar'])
def etat(s,x,y,z,ax,lo,la):
    o=np.array([x,y-.07,z]); h=s.r(o,[0,1,0])[0]; b=s.r(o,[0,-1,0])[0]
    u=np.array([0,0,1.]) if ax else np.array([1.,0,0]); v=np.array([u[2],0,u[0]]); P=[u,-u,v,-v]; k=[lo/2,lo/2,la/2,la/2]
    c=[s.r(o,q)[0]>e for q,e in zip(P,k)]
    return h,b,c
if __name__=='__main__':
    s=Sc(); L=pickle.load(open('lampes.pkl','rb')); n={}
    for l in L:
        if l[8]!='plafonnier': continue
        h,b,c=etat(s,*l[:6]); q=('plafond loin' if h>.2 else '')+('|bas' if b<2. else '')+('|traverse' if not all(c) else '')
        if q: n.setdefault(q,[]).append((round(l[0]/U+OX),round(l[2]/U+OZ),round(l[1],2),round(h,2),round(b,2),NOMS[l[7]]))
    print(sum(l[8]=='plafonnier' for l in L)); [print(k,len(v),v[:12]) for k,v in n.items()]
