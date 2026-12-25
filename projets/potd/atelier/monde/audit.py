# contrôle des trous : depuis des milliers d'endroits où l'on peut se tenir, que voit-on qui ne devrait pas l'être ?
import sys,pickle,math,time,numpy as np
from pvs import *
from collections import defaultdict
NP=int(sys.argv[1]) if len(sys.argv)>1 else 6000; RR=int(sys.argv[2]) if len(sys.argv)>2 else 1500
from nav3 import corps,noeud,R as RN,G as GN,D as DN,h as HN,c as CN,ci as CI,cj as CJ,m as MN
V=[];T=[];I=[];F=[];DB=[];n=0
for k,f in enumerate(D.F): V.append(f[1]);T.append(f[2]+n);n+=len(f[1]);I.append(np.full(len(f[2]),FC[k]));F.append(np.full(len(f[2]),k));DB.append(np.zeros(len(f[2]),bool))
nF=len(D.F)
for a,d in enumerate(Q):
    if d['mat'] in('feuille','ecorce'): continue
    i=d['i'][~d['fant']]; V.append(d['p'].astype(np.float32));T.append(i+n);n+=len(d['p']);I.append(np.full(len(i),nC+ZN.index(d['zone'])));F.append(np.full(len(i),nF+a)); DB.append(np.full(len(i),d['mat'] in('taille','platre','pierre','bois','beton','vitre','verre','verriere','neon','marbre')))
nQ=nF+len(Q)
for a,(f,z,O_,u,w,hh) in enumerate(K['FENP']):
    o=np.array(O_);u=np.array(u); V.append(np.array([o-u*w/2,o+u*w/2,o+u*w/2+[0,hh,0],o-u*w/2+[0,hh,0]],np.float32));T.append(np.array([[0,1,2],[0,2,3]])+n);n+=4;I.append(np.full(2,-1));F.append(np.full(2,nQ+a));DB.append(np.ones(2,bool))
V=np.vstack(V).astype(np.float32);T=np.vstack(T).astype(np.int32);I=np.concatenate(I);F=np.concatenate(F);DB=np.concatenate(DB); NO=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
S=rtcore_scene.EmbreeScene(); TriangleMesh(scene=S,vertices=V,indices=T)
B=np.unpackbits(np.load('pvs.npz')['B'],axis=1)[:,:nC+nZ].astype(bool); gx,gy,gz,gex=SO['gx'],SO['gh'],SO['gz'],SO['ex']
vc=corps(RN,GN,DN,noeud(3700,1600,0),.21/MN); s=np.nonzero(vc)[0]; rg=np.random.default_rng(11); s=rg.choice(s,NP,False); PX=mx((CI[CN[s]]+.5)*2);PZ=mz((CJ[CN[s]]+.5)*2);PY=HN[s]
NV={l:ALT[l] for l in NIV if l!='entresol'}; lvl=[min(NV,key=lambda q:abs(NV[q]-y)) for y in PY]
if __name__=='__main__':
    ST=defaultdict(lambda:[0,set(),None]); tot=0; mauv=np.zeros(NP); t0=time.time()
    for i in range(NP):
        d2=(gx-PX[i])**2+(gz-PZ[i])**2; dy=abs(gy-PY[i]); q=np.nonzero((d2+dy*dy*4<3.4)&(dy<1.7))[0]
        if not len(q): q=[int(np.argmin(d2+dy*dy*9))]
        vis=B[q].any(0); ext=gex[q].any()
        y=rg.uniform(-.9,.9,RR); ph=rg.uniform(0,2*math.pi,RR); r=np.sqrt(1-y*y); d=np.c_[r*np.cos(ph),y,r*np.sin(ph)].astype(np.float32); o=np.tile(np.array([PX[i],PY[i]+1.62,PZ[i]],np.float32),(RR,1))
        res=S.run(o,d,output=1); t=res['primID']; tot+=RR; ok=t>=0; f=np.where(ok,F[t],-1); av=ok&((NO[t]*d).sum(1)<0); dos=ok&~av&~DB[t]; cac=ok&~dos&(I[t]>=0)&~vis[np.clip(I[t],0,None)]
        rien=~ok&(not ext)
        for cause,mk in(('dos',dos),('pvs',cac),('ciel',rien)):
            for j in np.nonzero(mk)[0]:
                p=o[j]+d[j]*res['tfar'][j] if ok[j] else o[j]
                key=(cause,int(f[j]) if cause=='dos' else int(I[t[j]]) if cause=='pvs' else lvl[i]+str(int(PX[i]//4))+'_'+str(int(PZ[i]//4))); a=ST[key]; a[0]+=1; a[1].add(i)
                if a[2] is None: a[2]=(lvl[i],round(PX[i]/U+OX),round(PZ[i]/U+OZ),round(p[0]/U+OX),round(p[2]/U+OZ),round(float(p[1])-NV[lvl[i]],2),round(float(res['tfar'][j]),1) if ok[j] else -1)
            mauv[i]+=mk.sum()
    print(round(time.time()-t0),'s ; rayons',tot,'positions touchées (>0,3 %)',(mauv/RR>.003).mean().round(3))
    for c in('dos','pvs','ciel'): L=[(k,a) for k,a in ST.items() if k[0]==c]; print(c,'rayons',sum(a[0] for _,a in L),'groupes',len(L),'positions',len(set().union(*[a[1] for _,a in L])) if L else 0)
    pickle.dump({k:(a[0],len(a[1]),a[2]) for k,a in ST.items()},open('audit.pkl','wb'))
    for c in('dos','pvs','ciel'):
        print('==',c)
        for k,a in sorted([(k,a) for k,a in ST.items() if k[0]==c],key=lambda q:-q[1][0])[:22]: print(a[0],len(a[1]),k[1],(('Q',Q[k[1]-nF]['mat'],Q[k[1]-nF]['zone']) if c=='dos' and k[1]>=nF else ('m',D.F[k[1]][3],'z',D.F[k[1]][6],D.F[k[1]][7]) if c=='dos' else ''),a[2])
