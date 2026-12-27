# calcule la lumière du jour gris (S) et celle des lampes (L) sur chaque texel et chaque sommet de l'ancien décor
import pickle,math,time,sys,os,numpy as np
from multiprocessing import Pool
import scene as sc
from scene import *
from embreex.mesh_construction import TriangleMesh
from embreex import rtcore_scene
q=pickle.load(open('prep.pkl','rb')); LAMP=[l for l in pickle.load(open('lampes.pkl','rb')) if l[8]!='applique']; HA=q['HA']; NR=int(sys.argv[1]) if len(sys.argv)>1 else 48; PASS=int(sys.argv[2]) if len(sys.argv)>2 else 3
# ---- géométrie complète
def normales(d):
    N=np.nan_to_num(d['nr'].astype(float)); L=np.linalg.norm(N,axis=1); m=L<.2
    if m.any():
        p=d['p'][d['i']]; g=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); a=np.zeros_like(N)
        for k in range(3): np.add.at(a,d['i'][:,k],g)
        a/=np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-12); a[np.linalg.norm(a,axis=1)<.5]=[0,1,0]; N[m]=a[m]
    return N
def seuls(d):      # sommets qui n'appartiennent qu'à des morceaux « fantômes »
    m=np.zeros(len(d['p']),bool); m[d['i'][d['fant']].ravel()]=1; m[d['i'][~d['fant']].ravel()]=0; return m
hg=[]
hv=[];ht=[];ha=[];n=0;hoff=[];hext=[];hn=[]; HEXT={'cour','jardin','terrO','terrE','loin','perron','arcN','arcS'}
for d in Q:
    if d['mat']=='verre': hoff.append(None); continue
    hoff.append(n); hv.append(d['p']); ht.append(d['i'][~d['fant']]+n); n+=len(d['p']); ha.append(np.full(int((~d['fant']).sum()),HALB.get(d['mat'],.3)*.9)); hext.append(np.full(len(d['p']),d['zone'] in HEXT)); hn.append(normales(d)); hg.append(seuls(d))
hv=np.vstack(hv);ht=np.vstack(ht);ha=np.concatenate(ha);hext=np.concatenate(hext);hn=np.vstack(hn); hn/=np.maximum(np.linalg.norm(hn,axis=1,keepdims=True),1e-6)
bv,bt=boites(); nD=len(q['V']); nTD=len(q['T']); nTH=len(ht)
AV=np.vstack([q['V'],hv,bv]).astype(np.float32); AT=np.vstack([q['T'],ht+nD,bt+nD+len(hv)]).astype(np.int32); print('triangles',len(AT))
TN=np.cross(AV[AT[:,1]]-AV[AT[:,0]],AV[AT[:,2]]-AV[AT[:,0]]); TN/=np.maximum(np.linalg.norm(TN,axis=1,keepdims=True),1e-12)
SCN=rtcore_scene.EmbreeScene(); TriangleMesh(scene=SCN,vertices=AV,indices=AT)
# ---- points à éclairer
hg=np.concatenate(hg); hpt=hv.astype(np.float32).copy(); hpt[hg]+=(hn[hg]*.45).astype(np.float32); print('sommets fantômes',hg.sum())
ys,xs=np.nonzero(q['M']); PT=np.vstack([q['P'][ys,xs],hpt]); NO=np.vstack([q['N'][ys,xs],hn.astype(np.float32)]); EXT=np.concatenate([q['E'][ys,xs]>0,hext]); nT=len(ys); LIN=np.full((HA,LARG),-1,np.int64); LIN[ys,xs]=np.arange(nT)
SO=np.load('sondes.npz'); nPV=len(PT); PT=np.vstack([PT,SO['P']]); NO=np.vstack([NO,SO['N']]); EXT=np.concatenate([EXT,SO['E']])
print('points',len(PT),'dont sommets',len(hv))
# ---- ouvertures : fenêtres du plan, fenêtres peintes de l'ancien décor, puits de lumière
PO_=[]   # centre, u, v, demi-largeurs, normale, opaque
for f,z,O_,u,w,h in K['FENP']:
    PO_.append((np.array(O_)+[0,h/2,0],np.array(u)*w/2,np.array([0,h/2,0]),np.cross(u,[0,1,0]),w*h,0))
for d in Q:
    if d['mat']!='vitre' or d['zone'] in HEXT: continue
    t=d['p'][d['i']]; nn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); a=np.linalg.norm(nn,axis=1)/2; nn/=np.maximum(2*a[:,None],1e-9); c=t.mean(1); k=np.round(c/[1.1,1.4,1.1]).astype(int)*1; k=np.c_[k,np.round(nn*2).astype(int)]
    _,inv=np.unique(k,axis=0,return_inverse=True); inv=inv.ravel()
    for g in range(inv.max()+1):
        m=inv==g; A_=a[m].sum()
        if A_<.12: continue
        cc=(c[m]*a[m][:,None]).sum(0)/A_; nx=(nn[m]*a[m][:,None]).sum(0); nx/=np.linalg.norm(nx)+1e-9; r=math.sqrt(A_)/2; up=np.array([0,1.,0]) if abs(nx[1])<.8 else np.array([1.,0,0]); uu=np.cross(up,nx); uu/=np.linalg.norm(uu); PO_.append((cc+nx*.03,uu*r,np.cross(nx,uu)*r,nx,A_,1))
for l in HE.I['lum']:
    if l['t']=='puits': p=np.array(l['p'],float); PO_.append((p-[0,.05,0],np.array([.8,0,0]),np.array([0,0,.8]),np.array([0,-1.,0]),2.6,1))
print('ouvertures',len(PO_)); PC=np.array([p[0] for p in PO_]); PU=np.array([p[1] for p in PO_]); PV_=np.array([p[2] for p in PO_]); PN=np.array([p[3] for p in PO_]); PA=np.array([p[4] for p in PO_]); PQ=np.array([p[5] for p in PO_])
LP=np.array([l[:3] for l in LAMP],float); LA=np.array([[l[4]/2 if l[3]==0 else l[5]/2,l[5]/2 if l[3]==0 else l[4]/2] for l in LAMP]); LW=np.array([l[6] for l in LAMP]); LH=np.array([l[8]=='heros' for l in LAMP]); LP[~LH,1]-=.03
CIEL=lambda dy:(1+2*np.maximum(dy,0))/3*(9/7)/math.pi          # ciel couvert ; éclairement horizontal total = 1
Fst=lambda o,d,t=1e6: SCN.run(o.astype(np.float32),d.astype(np.float32),dists=np.full(len(o),t,np.float32) if np.isscalar(t) else t.astype(np.float32),query='OCCLUDED')
def premier(o,d): return SCN.run(o.astype(np.float32),d.astype(np.float32),query='DISTANCE')
rng=np.random.default_rng(5)
def direct(idx):
    P=PT[idx]+NO[idx]*.012; N=NO[idx]; n=len(idx); S_=np.zeros(n);L_=np.zeros(n); c=P.mean(0); R=np.linalg.norm(P-c,axis=1).max(); rg=np.random.default_rng(int(idx[0])+11)
    ex=EXT[idx].mean()>.5
    # lampes
    d=np.linalg.norm(LP-c,axis=1); k=np.nonzero(d<13+R)[0]; k=k[np.argsort(d[k]-0*LW[k])][:26]
    if len(k):
        ns=6; o=np.repeat(P,len(k)*ns,0); kk=np.tile(np.repeat(k,ns),n); j=rg.uniform(-1,1,(len(kk),2)); T=LP[kk]+np.c_[j[:,0]*LA[kk,0],np.zeros(len(kk)),j[:,1]*LA[kk,1]]+np.where(LH[kk],1,0)[:,None]*rg.normal(0,.14,(len(kk),3)); v=T-o; r2=(v*v).sum(1); r=np.sqrt(r2); v/=r[:,None]; NN=np.repeat(N,len(k)*ns,0)
        g=np.maximum(0,(v*NN).sum(1))*np.where(LH[kk],.5,np.maximum(0,v[:,1]))/np.maximum(r2,.12)*LW[kk]*2.6/ns; m=g>4e-4; vis=np.zeros(len(g))
        if m.any(): h=premier(o[m],v[m]); vis[m]=(h>=r[m]-.07)
        L_+=(g*vis).reshape(n,-1).sum(1)
    if not ex:
        d=np.linalg.norm(PC-c,axis=1); k=np.nonzero(d<17+R)[0]; k=k[((c-PC[k])*PN[k]).sum(1)*np.where(PQ[k]>0,1,0)+np.where(PQ[k]>0,0,1)>0] if len(k) else k; k=k[np.argsort(d[k]**2/PA[k])][:16]
        if len(k):
            ns=5; o=np.repeat(P,len(k)*ns,0); kk=np.tile(np.repeat(k,ns),n); j=rg.uniform(-1,1,(len(kk),2)); T=PC[kk]+PU[kk]*j[:,:1]+PV_[kk]*j[:,1:]; v=T-o; r2=(v*v).sum(1); r=np.sqrt(r2); v/=r[:,None]; NN=np.repeat(N,len(k)*ns,0)
            g=np.maximum(0,(v*NN).sum(1))*abs((v*PN[kk]).sum(1))/np.maximum(r2,.05)*PA[kk]/ns; m=g>2e-4; e=np.zeros(len(g))
            if m.any():
                h=premier(o[m],v[m]); op=PQ[kk[m]]>0; rm=r[m]; vm=v[m]
                e[m]=np.where(op,(h>=rm-.12)*.42/math.pi,np.where(h>=1e5,CIEL(vm[:,1]),np.where(h>=rm-.02,.085,0)))
            S_+=(g*e).reshape(n,-1).sum(1)
    return np.nan_to_num(S_),np.nan_to_num(L_)
def base_(N):
    a=np.where(abs(N[:,1:2])>.9,[[1.,0,0]],[[0,1.,0]]); u=np.cross(a,N); u/=np.linalg.norm(u,axis=1,keepdims=True); return u,np.cross(N,u)
ES=EL=None
CO=[(sc.C[i][0],sc.C[i][1],sc.C[i][2],sc.C[i][3],sc.C[i][4]) for i in range(sc.nC)]; CO_O=np.array([c[0] for c in CO]);CO_a=np.array([c[1] for c in CO]);CO_b=np.array([c[2] for c in CO]);CO_w=np.array([c[3] for c in CO]);CO_h=np.array([c[4] for c in CO])
def lire(t,X_):
    """éclairement déjà connu aux points touchés (triangle, position) ; multiplié par l'albédo"""
    s=np.zeros(len(t));l=np.zeros(len(t)); a=t<nTD
    if a.any():
        c=q['TC'][t[a]]; r=X_[a]-CO_O[c]; u=np.clip(((r*CO_a[c]).sum(1)/CO_w[c]*sc.W[c]).astype(int),0,sc.W[c]-1)+q['X'][c]; v=np.clip(((r*CO_b[c]).sum(1)/CO_h[c]*sc.Hh[c]).astype(int),0,sc.Hh[c]-1)+q['Y'][c]; k=LIN[v,u]; al=q['AL'][t[a]]*(k>=0); s[a]=ES[k]*al; l[a]=EL[k]*al
    b=(t>=nTD)&(t<nTD+nTH)
    if b.any(): i=t[b]-nTD; k=ht[i]+nT; s[b]=ES[k].mean(1)*ha[i]; l[b]=EL[k].mean(1)*ha[i]
    m=t>=nTD+nTH; s[m]=.03; l[m]=.03
    return s,l
def indirect(a):
    idx,gr=a; P=PT[idx]+NO[idx]*.012; N=NO[idx]; n=len(idx); rg=np.random.default_rng(int(idx[0])*7+gr); m=6; k=NR//m; o=np.repeat(P,NR,0); NN=np.repeat(N,NR,0); u,v=base_(N); u=np.repeat(u,NR,0); v=np.repeat(v,NR,0)
    i,j=np.meshgrid(np.arange(m),np.arange(k)); r1=(np.tile(i.ravel(),n)+rg.random(NR*n))/m; r2=(np.tile(j.ravel(),n)+rg.random(NR*n))/k; r=np.sqrt(r1); ph=2*math.pi*r2; d=u*(r*np.cos(ph))[:,None]+v*(r*np.sin(ph))[:,None]+NN*np.sqrt(1-r1)[:,None]
    out=SCN.run(o.astype(np.float32),d.astype(np.float32),output=1); t=out['primID']; h=out['tfar']; hit=t>=0; s=np.zeros(len(o));l=np.zeros(len(o)); e=np.repeat(EXT[idx],NR)
    s[~hit]=np.where(e[~hit],CIEL(d[~hit,1])*math.pi,0.)
    if hit.any():
        X_=o[hit]+d[hit]*h[hit][:,None]; s_,l_=lire(t[hit],X_); f=((TN[t[hit]]*d[hit]).sum(1)<0); s[hit]=s_*f; l[hit]=l_*f
    return np.nan_to_num(s).reshape(n,NR).mean(1),np.nan_to_num(l).reshape(n,NR).mean(1)
def lots(cote,taille):
    k=np.floor(PT/cote).astype(int); k-=k.min(0); key=(k[:,0]*4096+k[:,2])*64+k[:,1]; key=key*2+EXT; o=np.argsort(key,kind='stable'); b=np.nonzero(np.diff(key[o]))[0]+1; r=[]
    for g in np.split(o,b):
        for i in range(0,len(g),taille): r.append(g[i:i+taille])
    return r
if __name__=='__main__':
    t0=time.time(); G1=lots(3.0,2500); print('lots',len(G1)); D_S=np.zeros(len(PT));D_L=np.zeros(len(PT))
    with Pool(2) as p:
        for g,(s,l) in zip(G1,p.imap(direct,G1,chunksize=16)): D_S[g]=s;D_L[g]=l
    print('direct',round(time.time()-t0),'s',D_S[EXT==0].mean(),D_L.mean(),flush=True); np.savez('direct.npz',D_S=D_S,D_L=D_L)
    ES,EL=D_S.copy(),D_L.copy(); G2=[g for g in lots(6.0,6000)]; I_S=I_L=0
    for ps in range(PASS):
        a=np.zeros(len(PT));b=np.zeros(len(PT))
        with Pool(2) as p:
            for g,(s,l) in zip(G2,p.imap(indirect,[(g,ps) for g in G2],chunksize=8)): a[g]=s;b[g]=l
        if ps>1: I_S=(I_S*(ps-1)+a)/ps; I_L=(I_L*(ps-1)+b)/ps
        else: I_S,I_L=a,b
        ES=(D_S+I_S).astype(np.float32); EL=(D_L+I_L).astype(np.float32); print('passe',ps,round(time.time()-t0),'s',ES.mean(),EL.mean(),flush=True)
    np.savez('lum.npz',D_S=D_S.astype(np.float32),D_L=D_L.astype(np.float32),I_S=I_S.astype(np.float32),I_L=I_L.astype(np.float32),nT=nT,nPV=nPV,xs=xs,ys=ys); print('fini',round(time.time()-t0))
