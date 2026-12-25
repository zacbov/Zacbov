# ce que rencontre un rayon horizontal : python3 quoi.py "x,y,dx,dy,niv[,h]" ...
import sys,pickle
from base import *
import scene as sc
from embreex.mesh_construction import TriangleMesh
from embreex import rtcore_scene
V=[];T=[];S=[];n=0
for k,f in enumerate(sc.D.F): V.append(f[1]);T.append(f[2]+n);n+=len(f[1]);S+=[('neuf',k)]*len(f[2])
for k,d in enumerate(sc.Q): V.append(d['p'].astype(np.float32));T.append(d['i']+n);n+=len(d['p']);S+=[('hero',k)]*len(d['i'])
bv,bt=sc.boites(); V.append(bv.astype(np.float32));T.append(bt+n);S+=[('meuble',k) for k in range(len(bt))]
V=np.vstack(V).astype(np.float32);T=np.vstack(T).astype(np.int32)
SCN=rtcore_scene.EmbreeScene(); TriangleMesh(scene=SCN,vertices=V,indices=T)
for a in sys.argv[1:]:
    q=a.split(','); x,y,dx,dy=map(float,q[:4]); alt=ALT[q[4]] if q[4] in ALT else float(q[4]); hs=[float(q[5])] if len(q)>5 else [.36,1.35]
    for h in hs:
        o=np.array([[mx(x),alt+h,mz(y)]],np.float32); d=np.array([[dx,0,dy]],np.float32); d/=np.linalg.norm(d); print('==',a,h)
        for _ in range(4):
            r=SCN.run(o,d,output=1); t=int(r['primID'][0]); L=float(r['tfar'][0])
            if t<0: print('  rien'); break
            p=o[0]+d[0]*L; s=S[t]; e=''
            if s[0]=='neuf': f=sc.D.F[s[1]]; e=(f[3],f[4],f[6])
            elif s[0]=='hero': f=sc.Q[s[1]]; e=(f['mat'],f['zone'],f['nom'])
            tri=V[T[t]]
            print('  ',round(p[0]/U+OX,1),round(p[2]/U+OZ,1),s,e,np.round(tri.min(0),2).tolist(),np.round(tri.max(0),2).tolist())
            o=(p+d[0]*.003)[None].astype(np.float32)
