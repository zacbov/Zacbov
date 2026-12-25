# que voit-on à tel pixel ? sonde.py l:x:y:lacet(rad jeu)[:tan] 'u,v' ... (u,v de 0 à 1 dans la vue 16/9)
import sys,pickle,math,numpy as np
from base import *
from zones import *
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
K=pickle.load(open('bat3.pkl','rb')); Q=pickle.load(open('her2.pkl','rb'))['M']; V=[];T=[];W=[];n=0
for f in K['D'].F: V.append(f[1]);T.append(f[2]+n);n+=len(f[1]);W+=[('F',f[3],f[4],f[5],f[6],f[7],f[1])]*len(f[2])
for k,d in enumerate(Q): V.append(d['p']);T.append(d['i']+n);n+=len(d['p']);W+=[('M',k,d['mat'],d['nom'],NOMS[d['zone']] if isinstance(d['zone'],(int,np.integer)) else d['zone'],bool(d.get('photo')),d['p'][d['i'][0]])]*len(d['i'])
S=rtcore_scene.EmbreeScene(); V=np.vstack(V).astype(np.float32);T=np.vstack(T).astype(np.int32); TriangleMesh(scene=S,vertices=V,indices=T)
def pr(l,x,y,yaw,tan,pts,fov=75):
    O=np.array([mx(x),ALT[l]+1.62,mz(y)]); f=np.array([-math.sin(yaw),math.tan(tan),-math.cos(yaw)]);f/=np.linalg.norm(f);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f);k=math.tan(math.radians(fov/2))
    for a,b in pts:
        d=f+r*(a*2-1)*k*16/9+u*(1-2*b)*k; d/=np.linalg.norm(d); R=S.run(O[None].astype(np.float32),d[None].astype(np.float32),output=1); t=R['primID'][0]; h=O+d*R['tfar'][0]
        print((a,b),'rien' if t<0 else (W[t][:6],'d%.2f'%R['tfar'][0],'px %.0f,%.0f h%.2f'%(h[0]/U+OX,h[2]/U+OZ,h[1])))
if __name__=='__main__':
    q=sys.argv[1].split(':'); pr(q[0],*[float(v) for v in q[1:]],[tuple(float(v) for v in a.split(',')) for a in sys.argv[2:]])
