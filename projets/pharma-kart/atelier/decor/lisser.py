# Retire le grain de la cuisson : lumière des sommets lissée le long des surfaces de même orientation, sol débruité par OIDN
import numpy as np, scipy.sparse as sp, pickle, sys, ctypes, os
def lisse(P,N,F,L,it,k=4,ga=.6):
    n=len(P); q=np.unique(np.round(P*400).astype(np.int64),axis=0,return_inverse=True)[1].reshape(-1)                    # sommets confondus reliés entre eux
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]]); o=np.argsort(q,kind='stable'); s=q[o]; m=s[1:]==s[:-1]; j=np.stack([o[1:][m],o[:-1][m]],1); e=np.concatenate([e,j,j[:,::-1]])
    w=np.clip((N[e[:,0]]*N[e[:,1]]).sum(1),0,1)**k; A=sp.csr_matrix((w,(e[:,0],e[:,1])),shape=(n,n)); d=np.asarray(A.sum(1)).ravel(); v=np.sqrt(np.clip(L,0,None)); bon=d>1e-6
    for _ in range(it): m=A@v; m[bon]/=d[bon][:,None]; v[bon]=v[bon]*(1-ga)+m[bon]*ga
    return v*v
def debruite(im):
    lib='/usr/local/lib/libtbb.so.12.21'; ctypes.CDLL(lib,mode=ctypes.RTLD_GLOBAL); import oidn
    a=np.ascontiguousarray(im,np.float32); r=np.zeros_like(a); d=oidn.NewDevice(); oidn.CommitDevice(d); f=oidn.NewFilter(d,'RT'); oidn.SetSharedFilterImage(f,'color',a,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]); oidn.SetSharedFilterImage(f,'output',r,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0])
    try: oidn.SetFilter1b(f,'hdr',True)
    except Exception: pass
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); print('oidn',oidn.GetDeviceError(d)); return r
