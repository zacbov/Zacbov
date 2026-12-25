# ce que l'on voit depuis chaque sonde : morceaux du bâtiment neuf et zones de l'ancien décor
import pickle,math,time,sys,numpy as np
from base import *
import scene as sc
from embreex.mesh_construction import TriangleMesh
from embreex import rtcore_scene
K=sc.K; D=sc.D; Q=sc.Q; SO=np.load('sondes.npz'); NLV=['ssol2','ssol1','rdc','e1','e2','e3','e4','e5','entresol']
# ---- morceaux : une pièce, ou un carré de 20 m d'une grande pièce ; façades par carrés de 24 m
CLE={}; FC=np.zeros(len(D.F),int)
for k,(c,v,t,m,te,q,z,l) in enumerate(D.F):
    g=v.mean(0); lv=NLV.index(l) if l in NLV else 2
    cle=(lv,int(z),int(g[0]//20),int(g[2]//20)) if z>=0 else (lv if z==-2 else lv//2*2,int(z),int(g[0]//24),int(g[2]//24)); FC[k]=CLE.setdefault(cle,len(CLE))
MOR=list(CLE); ZN=sorted({d['zone'] for d in Q}); nC=len(MOR); nZ=len(ZN)
if __name__=='__main__':
    print('morceaux',nC,'zones',nZ); V=[];T=[];I=[];n=0
    for k,f in enumerate(D.F): V.append(f[1]);T.append(f[2]+n);n+=len(f[1]);I.append(np.full(len(f[2]),FC[k]))
    for d in Q:
        if d['mat'] in('feuille','ecorce','verriere','vitre','verre','neon'): continue
        i=d['i'][~d['fant']]; V.append(d['p'].astype(np.float32));T.append(i+n);n+=len(d['p']);I.append(np.full(len(i),nC+ZN.index(d['zone'])))
    V=np.vstack(V).astype(np.float32);T=np.vstack(T).astype(np.int32);I=np.concatenate(I); NO=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); S=rtcore_scene.EmbreeScene(); TriangleMesh(scene=S,vertices=V,indices=T)
    nG=len(SO['gx']); NB=(nC+nZ+7)//8; B=np.zeros((nG,nC+nZ),bool); R=int(sys.argv[1]) if len(sys.argv)>1 else 3000; t0=time.time(); rg=np.random.default_rng(3)
    # directions quasi régulières, moins de rayons vers le zénith et le sol
    LOT=80; MIN_=np.arange(nC+nZ)>=nC      # l'envers d'un mur neuf arrête la vue (les murs se dessinent des deux côtés) ; celui d'un objet ancien non
    for a in range(0,nG,LOT):
        b=min(nG,a+LOT); m=b-a; o=np.c_[SO['gx'][a:b],SO['gh'][a:b]+1.5,SO['gz'][a:b]].astype(np.float32); o=np.repeat(o,R,0); o[:,0]+=rg.uniform(-.22,.22,len(o)); o[:,2]+=rg.uniform(-.22,.22,len(o)); o[:,1]+=rg.uniform(-.5,.25,len(o))
        y=rg.uniform(-1,1,len(o)); y=np.sign(y)*abs(y)**1.5; ph=rg.uniform(0,2*math.pi,len(o)); r=np.sqrt(1-y*y); d=np.c_[r*np.cos(ph),y,r*np.sin(ph)].astype(np.float32); g=np.repeat(np.arange(a,b),R)
        for it in range(5):
            res=S.run(o,d,output=1); t=res['primID']; k=t>=0
            if not k.any(): break
            o=o[k];d=d[k];g=g[k];t=t[k];h=res['tfar'][k]; B[g,I[t]]=1; r2=MIN_[I[t]]&((NO[t]*d).sum(1)>0)
            if not r2.any(): break
            o=o[r2]+d[r2]*(h[r2]+.004)[:,None]; d=d[r2]; g=g[r2]
    print('rayons',round(time.time()-t0),'s ; vus en moyenne',B.sum(1).mean(),'max',B.sum(1).max())
    np.savez_compressed('pvs.npz',B=np.packbits(B,axis=1)); pickle.dump((MOR,ZN,FC),open('morceaux.pkl','wb'))
