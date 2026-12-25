from heros import *
import trimesh
V=[];F=[];n=0;Z=[]
for m in H['m']:
    if m['mat'] in('verre','neon','feuille'): continue
    p=pos(m); V.append(p); F.append(idx(m)+n); n+=len(p); Z+=[m['zone']]*m['t']
T=trimesh.Trimesh(np.vstack(V),np.vstack(F),process=False); Z=np.array(Z)
from trimesh.ray.ray_pyembree import RayMeshIntersector
R=RayMeshIntersector(T)
for nom,(x0,y0,x1,y1,h) in dict(galerie=(3550,815,4700,890,.2),arcN=(4110,920,4195,1500,.2),arcS=(4110,1650,4195,2230,.2),hall=(3560,1440,4080,1700,.2),gromaire=(2600,1440,3330,1700,.2),hallN=(3360,560,3530,980,.2),resto=(2575,955,2805,1470,.2),esc=(4000,600,4190,800,.2),biblio=(4210,620,4740,895,15.5),terrE=(2600,560,3330,930,.2)).items():
    X,Y=np.meshgrid(np.linspace(x0,x1,40),np.linspace(y0,y1,12)); O=np.c_[mx(X.ravel()),np.full(X.size,h+1.5),mz(Y.ravel())]; D=np.tile([0,1.,0],(len(O),1))
    loc,ir,it=R.intersects_location(O,D,multiple_hits=False); y=loc[:,1]; print(nom,'touchés',len(y),'/',len(O),'plafond',np.round(np.percentile(y,[2,25,50,75,98]),2) if len(y) else None)
for s in I['sols']: print([round(q,2) if isinstance(q,float) else q for q in s[:8]],end=' ')
print(); print({k:(v if len(str(v))<200 else len(v)) for k,v in I.items()}); print(I['lum'][:4],len(I['lum']))
